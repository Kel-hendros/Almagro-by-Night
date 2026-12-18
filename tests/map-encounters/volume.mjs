// Desde la raíz, con el motor compilado y Playwright disponible. No toca la base.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resolve } from 'node:path';

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  let downloads = 0;
  // Dos instancias de un mismo GLB autocontenido, sin depender del gabinete local.
  const file = 'a'.repeat(64) + '.glb';
  const matrix = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  const room = {format:'babn.room/1',eye:[0,3,7],target:[0,0,0],tanHalfFov:.5,ambient:.5,
    instances:['a','b'].map((id,i)=>({id,asset:'door',matrix:matrix.map((n,j)=>j===3 ? i*3 : n)}))};
  // Hoja delante de los ojos del PJ, a un metro de distancia.
  const data = {room,models:{door:file},catalog:{door:{kind:'door',angle:90}}};
  const vertices = new Float32Array([-1.5,0,-.7, -1.5,0,.5, -1.5,2.4,.5,
    -1.5,0,-.7, -1.5,2.4,.5, -1.5,2.4,-.7]);
  const length = vertices.byteLength;
  const json = JSON.stringify({asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],
    nodes:[{name:'leaf',extras:{role:'leaf'},mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],
    accessors:[{bufferView:0,componentType:5126,count:6,type:'VEC3',min:[-1.5,0,-.7],max:[-1.5,2.4,.5]}],
    buffers:[{byteLength:length}],bufferViews:[{buffer:0,byteLength:length}]});
  const chunk = json.padEnd(Math.ceil(json.length/4)*4);
  const header = new Uint32Array([0x46546c67,2,28+chunk.length+length,chunk.length,0x4e4f534a]);
  const binary = new Uint32Array([length,0x004e4942]);
  const glb = Buffer.concat([Buffer.from(header.buffer),Buffer.from(chunk),Buffer.from(binary.buffer),Buffer.from(vertices.buffer)]);
  page.on('console', msg=>{if (/Shader Error|program not linked|MAX_TEXTURE_IMAGE_UNITS/.test(msg.text())) errors.push(msg.text().slice(0,200));});
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({contentType:'text/html',body:'<body style="margin:0"><div id="map" style="height:100vh"></div></body>'});
    if (path === '/volume.js') return route.fulfill({path:resolve('map-engine/dist/abn-volume.js')});
    if (path === '/room.json') return route.fulfill({json:data});
    if (path === '/empty.json') return route.fulfill({json:{}});
    if (path === '/'+file) {
      downloads++;
      return route.fulfill({body:glb,contentType:'model/gltf-binary'});
    }
    return route.abort();
  });
  await page.goto('http://localhost/');
  await page.addScriptTag({path:resolve('map-engine/dist/abn-map-engine.js')});
  await page.evaluate(async () => {
    const { MapView } = window.ABNMapEngine;
    const container = document.querySelector('#map');
    const view = window.view = await MapView.create({
      container, gridSize:100, playerView:()=>!window.gm, controlsToken:t=>t.id==='pj', canEdit:()=>!!window.gm,
      onDoorRequest:(id,pj)=>{window.ask={id,pj};window.requests=(window.requests||0)+1;},
      onTokenDrag:(id,x,y)=>window.path?.push({x,y}),
      onTokenDrop:(id,x,y)=>{ window.dropCount=(window.dropCount??0)+1; window.drop={x,y}; view.store.getState().moveToken(id,x,y); },
    });
    const state = window.state = view.store.getState;
    const grid = state().grid;
    const wall = window.wall = { id:'wall',x1:1500,y1:0,x2:1500,y2:2000,type:'solid',wallHeight:1.2 };
    state().replaceScene({grid, tokens:[
      { id:'pj', characterSheetId:'pj', name:'PJ', size:1, color:0x226688, x:1250,y:1050, vision:{enabled:true} },
      { id:'other', name:'Otro', size:1, color:0x663311, x:1750,y:1050 },
    ],walls:[wall],lighting:{enabled:true,ambient:1,exploredMemory:false}});
    view.setTool('move');
    view.followToken('pj',(x,y,r)=>{ if (r) window.pos={x,y}; });
    const { mount } = await import('/volume.js');
    const source = {origin:[1500,1000],bindings:{a:'door'}};
    await mount(document.createElement('canvas'),view,null,source,'http://localhost/empty.json')
      .then(()=>{throw Error('Aceptó una sala vacía');},err=>{if (!err.message.includes('vacía')) throw err;});
    window.attach = async () => {
      const canvas = document.createElement('canvas');
      canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%';
      container.prepend(canvas);
      window.layer = await mount(canvas,view,err=>{throw err;},source,'http://localhost/room.json');
      window.layer.show();
    };
  });
  await page.waitForFunction(()=>window.pos);
  await page.addStyleTag({ content: 'canvas:is([data-camera=room],[data-camera=first]){z-index:1}canvas[data-camera=plan]{pointer-events:none}.mesa-token{position:absolute;pointer-events:none}.mesa-openings{width:100%;height:100%;z-index:2}.mesa-openings,.mesa-rulers{position:absolute;inset:0;pointer-events:none;overflow:hidden}' });
  const stroke = async (button,x,y,dx,dy) => {
    await page.mouse.move(x,y);
    await page.mouse.down({button});
    await page.mouse.move(x+dx,y+dy,{steps:6});
    await page.mouse.up({button});
    await page.waitForTimeout(160);
  };
  const wheel=async (pixels,x=480,y=320)=>{
    await page.mouse.move(x,y);
    await page.mouse.wheel(0,pixels);
    await page.waitForTimeout(810);
  };
  const center = () => page.evaluate(()=>[view.viewport.center.x,view.viewport.center.y]);
  const checkPan = async () => {
    const initial = await center();
    await stroke('left',110,140,95,40);
    assert.deepEqual(await center(),initial,'El izquierdo movió el mapa');
    await stroke('right',110,140,95,40);
    assert.notDeepEqual(await center(),initial,'El derecho no lo desplazó');
    await page.evaluate(()=>view.fit());
    await page.waitForTimeout(480);
  };
  await checkPan();
  const position = () => page.evaluate(()=>window.pos);
  const start = await position();
  const measure = () => page.evaluate(()=>view.travelLeg([{x:1250,y:1050}],{x:1250,y:1350},1,undefined,'pj').meters);
  const meters = await measure();
  assert.equal(meters,3);
  await page.evaluate(()=>window.attach());
  await page.waitForSelector('canvas[data-ready="true"]');
  assert.equal(downloads,1);
  await page.evaluate(()=>{window.gm=true;view.refreshPermissions()});
  await page.waitForTimeout(650);
  await page.waitForSelector('canvas[data-camera=plan]');
  const flatHighlight = () => page.evaluate(()=>view.viewport.getChildByLabel('selectionHighlight',true)?.renderable);
  await page.mouse.click(start.x,start.y);
  await page.waitForTimeout(240);
  assert.deepEqual(await page.evaluate(()=>view.selectedTokens),['pj']);
  assert.equal(await flatHighlight(),false,'El medallón 3D conserva el aro plano');
  await page.evaluate(()=>view.clearSelection());
  await wheel(-530);
  // En primera persona el narrador desplaza su cámara, sin tocar las fichas.
  await page.evaluate(()=>{window.frontStop=layer.followPing({x:1500,y:670,hue:2},x=>{window.frontX=x;})});
  await wheel(-650);
  await page.waitForSelector('canvas[data-camera=first]');
  const walk=async key=>{
    await page.keyboard.down(key);
    await page.waitForTimeout(350);
    await page.keyboard.up(key);
    await page.waitForTimeout(90);
  };
  const from=await page.evaluate(()=>window.frontX);
  await walk('d');
  assert(await page.evaluate(()=>window.frontX)<from-12);
  assert.equal(await page.evaluate(()=>window.drop),undefined);
  await page.evaluate(()=>{window.frontStop();layer.reset()});
  await page.waitForSelector('canvas[data-camera=plan]');
  await wheel(-530);
  // El mismo punto de Atlas sigue al suelo al girar, y al pasar al plano.
  await page.evaluate(()=>{
    window.unmarkOffset=layer.followPing({x:1600,y:1000,hue:33},x=>{window.offsetX=x;});
    window.unmark=layer.followPing({x:1500,y:1000,hue:44},(x,y,spatial)=>{window.mark={x,y,spatial};});
  });
  await page.waitForFunction(()=>window.mark?.spatial && window.offsetX>480 && Math.abs(window.mark.x-480)<1);
  // A igual punto del GLB, duplicar la casilla duplica el pedestal y reduce
  // la distancia medida a la mitad. No debe desplazar el punto ni el token.
  const calibration = async size => {
    await page.evaluate(size=>state().setGrid({...state().grid,size}),size);
    await page.waitForFunction(size=>view.tokens.visibleToken('pj')?.radius===size/2,size);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    return page.evaluate(()=>{
      const {x,y}=state().tokens.pj;
      const meters=view.travelLeg([{x,y}],{x:x+700,y},undefined,undefined,'pj').meters;
      return {x,y,meters,mark:window.offsetX};
    });
  };
  const normal=await calibration(100);
  assert.equal(normal.meters,7);
  assert.deepEqual(await calibration(200),{...normal,meters:3.5});
  assert.deepEqual(await calibration(100),normal);
  // La regla usa el mismo gesto de Atlas desde un ángulo intermedio.
  // Uno de los puntos está a un metro del centro de la escena.
  await page.evaluate(()=>{
    // El primer gesto al dejar el botón de la barra no se cancela por su blur.
    document.body.appendChild(document.createElement('button')).focus();
    view.setMeasureMode('ruler');
    view.setMeasureSnap(false);
    view.setMeasureTool({keep:true,players:false});
    view.setTool('measure');
  });
  await page.waitForFunction(()=>window.mark.spatial && window.offsetX>480);
  const startRuler=await page.evaluate(()=>({x:window.mark.x,y:window.mark.y,end:window.offsetX}));
  await stroke('left',startRuler.x,startRuler.y,startRuler.end-startRuler.x,0);
  const readRulers=()=>page.evaluate(()=>view.spatialRulers());
  const kept=await readRulers();
  assert.equal(kept.length,1,JSON.stringify(kept));
  assert(Math.abs(kept[0].points[1].x-kept[0].points[0].x-100)<1,JSON.stringify(kept));
  assert.equal(kept[0].text,'1m');
  const track=()=>page.locator('.mesa-rulers path').getAttribute('d');
  const beforeTurn=await track();
  await stroke('right',200,220,75,40);
  assert.notEqual(await track(),beforeTurn);
  assert.deepEqual(await readRulers(),kept);
  assert.equal(await page.evaluate(()=>window.drop),undefined);
  await page.evaluate(()=>{window.gm=false;view.refreshPermissions()});
  await page.waitForTimeout(180);
  assert.deepEqual(await readRulers(),[]);
  await page.evaluate(()=>{
    window.gm=true;
    view.refreshPermissions();
    view.clearMeasures();
    view.setMeasureTool({keep:false,players:true});
    view.setTool('move');
    layer.reset();

  });
  await page.waitForTimeout(200);
  await wheel(-530);
  await page.evaluate(()=>window.unmarkOffset());
  // El derecho traslada el encuadre y el izquierdo sigue agarrando la ficha.
  await stroke('right',175,230,90,45);
  await page.waitForFunction(()=>Math.abs(window.mark.x-480)>10);
  assert.equal(await page.evaluate(()=>window.drop),undefined);
  assert.deepEqual(await page.evaluate(()=>view.selectedTokens),[]);
  await page.evaluate(()=>layer.reset());
  await page.waitForTimeout(150);
  await wheel(-530);
  await page.evaluate(()=>{
    window.unpj=layer.followPing({x:1250,y:1050,hue:33},(x,y)=>{window.pj={x,y}});
  });
  await page.waitForFunction(()=>window.pj);
  const {x:px,y:py}=await page.evaluate(()=>window.pj);
  const step=(480-px)/2.5;
  // Comprobar el material de la pieza ya proyectada, lejos del centro de la cámara.
  const portraitShot = async () => (await page.screenshot({clip:{
    x:Math.max(0,Math.floor(px-90)),y:Math.max(0,Math.floor(py-190)),width:180,height:230,
  }})).toString('base64');
  const unlit = await portraitShot();
  await page.mouse.click(px,py-25);
  assert.deepEqual(await page.evaluate(()=>view.selectedTokens),['pj']);
  await page.waitForTimeout(360);
  assert.equal(await page.locator('.mesa-token.is-selected').count(),0);
  assert.equal(await flatHighlight(),false);
  const lit = await portraitShot();
  const brightened = await page.evaluate(async shots => {
    const [before,after] = await Promise.all(shots.map(async data=>{
      const png = new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'});
      const bitmap = await createImageBitmap(png);
      const ctx = new OffscreenCanvas(bitmap.width,bitmap.height).getContext('2d');
      ctx.drawImage(bitmap,0,0);
      bitmap.close();
      return ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
    }));
    let count=0;
    for(let i=0;i<before.length;i+=4) if(after[i]-before[i]>25 && after[i+1]-before[i+1]>12) count++;
    return count;
  },[unlit,lit]);
  assert(brightened>70,'La selección no iluminó el pedestal y el display');
  await page.evaluate(()=>{view.setSelectSnap(false);window.path=[];});
  // La mesa puede perder la captura antes del pointerup (p. ej. por una superposición).
  // El gesto sigue activo y debe persistir exactamente una vez al soltar.
  await page.evaluate(()=>{
    const canvas=document.querySelector('canvas[data-camera=room]');
    canvas.addEventListener('gotpointercapture',e=>canvas.releasePointerCapture(e.pointerId),{once:true});
    window.releases=0;
    canvas.addEventListener('lostpointercapture',()=>window.releases++,{once:true});
  });
  await stroke('left',px,py-25,step*.23,0);
  assert.deepEqual(await page.evaluate(()=>[window.releases,window.dropCount]),[1,1]);
  const {path,drop} = await page.evaluate(()=>({path:window.path,drop:window.drop}));
  assert(path.length>0 && path.every(p=>p.x>=1250 && p.x<1300 && Math.abs(p.y-1050)<.01),
    'El mapa de fondo también interpretó el arrastre');
  assert(drop.x>1250 && drop.x<1300,'Un movimiento corto volvió al centro de la casilla');
  assert.deepEqual(drop,path.at(-1));
  assert.deepEqual(await page.evaluate(()=>[state().tokens.pj.x,state().tokens.pj.y]),[drop.x,drop.y]);
  const distance = await page.evaluate(()=>view.travelLeg([{x:1250,y:1050}],window.drop,1,undefined,'pj').meters);
  assert(Math.abs(distance-(drop.x-1250)/100)<.001);
  await page.evaluate(()=>{view.setSelectSnap(true);state().moveToken('pj',1250,1050);window.drop=null;});
  await page.waitForTimeout(550);
  await stroke('left',px,py-25,step,0);
  assert.deepEqual(await page.evaluate(()=>window.drop),{x:1350,y:1050});
  await page.evaluate(()=>{view.clearSelection();state().moveToken('pj',1250,1050);window.drop=null;});
  await page.waitForTimeout(550);
  await page.evaluate(()=>{window.gm=false;view.refreshPermissions()});
  await page.waitForTimeout(250);
  await page.evaluate(()=>{
    state().putWall({id:'door',x1:1350,y1:930,x2:1350,y2:1050,type:'door'});
    // Nueve sombras con dos texturas cada una excederían los 16 samplers de WebGL 2.
    for(let n=0;n<9;n++) state().putLight({id:'lamp'+n,x:1200+n*10,y:960,bright:1,dim:4,
      color:'#ffaa55',intensity:1,elevation:1.4,animation:'none'});
  });
  await page.waitForFunction(()=>view.tools.nearby.has('door'));
  // Las ventanas son informativas. No marcar ni lo oculto tras un muro
  // ni una puerta secreta. Una traba no cambia el símbolo para el jugador.
  await page.evaluate(()=>{
    const wall=state().walls.door;
    state().putWall({...wall,locked:true});
    state().putWall({...wall,id:'secret',x1:1150,x2:1150,secret:true});
    state().putWall({...wall,id:'glass',type:'solid',blocks:'movement',x1:1200,x2:1300,y1:890,y2:890});
    state().putWall({...wall,id:'hidden',type:'solid',blocks:'movement',x1:1440,x2:1440});
  });
  const icons=page.locator('.mesa-openings [data-opening]');
  const request=page.locator('.mesa-openings [data-request]');
  await page.waitForSelector('[data-opening=window]');
  assert.equal(await request.count(),0,'Doble marca sobre la puerta de Pixi en planta');
  await wheel(-410);
  await request.waitFor();
  assert.deepEqual(await icons.evaluateAll(list=>list.map(n=>n.dataset.opening).sort()),['closed','window']);
  const mark=await request.boundingBox();
  await page.mouse.click(mark.x+mark.width/2,mark.y+mark.height/2);
  assert.equal(await page.evaluate(()=>window.requests),1);
  await page.evaluate(()=>{
    window.ask=null;
    state().putWall({...state().walls.door,open:true});
  });
  await page.waitForSelector('[data-opening=open]');
  assert.equal(await request.count(),0);
  await page.evaluate(()=>{
    for(const id of ['secret','glass','hidden']) state().removeWall(id);
    state().putWall({...state().walls.door,open:false,locked:false});
  });
  await request.waitFor();
  await page.evaluate(()=>layer.reset());
  await page.waitForSelector('canvas[data-camera=plan]');
  // Volver desde una vista muy descentrada, orbitar y mirar a la puerta.
  await stroke('right',200,300,500,15);
  await wheel(-710,130,500);
  const pj=await page.evaluate(()=>window.pj);
  assert(Math.abs(pj.x-480)<70,JSON.stringify(pj));
  await page.keyboard.down('Shift');
  await stroke('right',130,310,396,0);
  await page.keyboard.up('Shift');
  await wheel(-510);
  await page.waitForSelector('canvas[data-camera=first]');
  await request.waitFor();
  const firstMark=await request.boundingBox();
  assert.notEqual(firstMark.x,mark.x);
  await page.mouse.click(firstMark.x+firstMark.width/2,firstMark.y+firstMark.height/2);
  assert.equal(await page.evaluate(()=>window.requests),2);
  await page.evaluate(()=>{window.ask=null;});
  // Mirar desde el personaje permite pedir la puerta pero no caminar con WASD.
  const fixed=await page.evaluate(()=>window.mark.x);
  await walk('d');
  assert.equal(await page.evaluate(()=>window.mark.x),fixed);
  await page.mouse.click(480,320);
  assert.deepEqual(await page.evaluate(()=>window.ask),{id:'door',pj:'pj'});
  assert.equal(await page.evaluate(()=>!!state().walls.door.open),false);
  await page.evaluate(()=>{
    state().removeWall('door');
    window.ask=null;
    state().putLight({...state().lights.lamp0,hidden:true});
  });
  await page.waitForTimeout(220);
  assert.equal(await icons.count(),0);
  await page.evaluate(()=>state().putLight({...state().lights.lamp0,hidden:false}));
  await stroke('left',420,180,140,30);
  await stroke('right',420,180,140,30);
  assert.equal(await page.evaluate(()=>window.drop),null);
  await page.keyboard.press('Escape');
  await page.waitForSelector('canvas[data-camera=room]');
  await page.evaluate(()=>{window.unpj();layer.reset();view.fit()});
  await page.waitForSelector('canvas[data-camera="plan"]');
  await page.waitForFunction(()=>!window.mark.spatial);
  await page.evaluate(()=>window.unmark());
  // En el extremo cenital el mismo gesto lo resuelve Pixi, una sola vez.
  await page.evaluate(()=>{view.setTool('measure');view.setMeasureSnap(false);});
  await stroke('left',325,280,125,30);
  const flat=await readRulers();
  assert.equal(flat.length,1);
  const zoom=await page.evaluate(()=>view.viewport.scale.x);
  assert(Math.abs(flat[0].points[1].x-flat[0].points[0].x-125/zoom)<1,JSON.stringify([flat,zoom,await center()]));
  assert.equal(await page.locator('.mesa-rulers').count(),0);
  await page.evaluate(()=>view.setTool('move'));
  await checkPan();
  const discVisible = () => page.evaluate(()=>view.tokens.containers().pj.getChildByLabel('tokenArtDisc',true).renderable);
  assert.equal(await discVisible(),false);
  await wheel(-300);
  await wheel(300);
  await page.waitForSelector('canvas[data-camera="plan"]');
  const back=await position();
  assert(Math.abs(back.x-480)<Math.abs(start.x-480),'El zoom no recuperó al PJ');
  await page.evaluate(()=>view.fit());
  await page.waitForTimeout(300);
  assert.deepEqual(await position(),start);
  assert.equal(await measure(),meters);
  const drag = async (dx,dy) => {
    const {x,y} = await position();
    await page.evaluate(()=>{window.drop=null;});
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+dx,y+dy,{steps:10});
    await page.mouse.up();
    await page.waitForFunction(()=>window.drop);
    return page.evaluate(()=>window.drop);
  };
  // Mover la ficha en cenital. Una pared por debajo de los ojos todavía frena el paso.
  const blocked = await drag(144,0);
  assert(blocked.x < 1500 && blocked.y===1050);
  await page.evaluate(()=>state().putWall({...wall,type:'door',open:true}));
  await page.waitForTimeout(250);
  const open = await drag(91,86);
  assert(open.x>1500);
  assert.equal(open.y,1350);
  await page.evaluate(()=>layer.destroy());
  assert.equal(await discVisible(),true);
  assert.equal(await page.locator('.mesa-openings').count(),0);
  assert.equal(await page.locator('canvas').count(),1);
  await page.evaluate(async()=>{await window.attach();layer.destroy();});
  assert.equal(await page.locator('canvas').count(),1);
  assert.deepEqual(await page.evaluate(()=>[state().tokens.pj.x,state().tokens.pj.y]),[open.x,open.y]);
  // Dos tramos de piso contiguos. El zaguán se encuadra y acepta
  // indicadores en planta aunque la capa de las azoteas esté apagada.
  for (const kind of ['floor','hall']) {
    data.models[kind]=file;
    data.catalog[kind]={kind};
  }
  room.instances=['floor','hall'].map((asset,i)=>({
    id:asset,asset,matrix:[0,1,0,-1.2, -1,0,0,-1.5, 0,0,1,.1-i*1.2, 0,0,0,1],
  }));
  await page.evaluate(async()=>{window.gm=true;view.refreshPermissions();await window.attach();});
  await page.waitForSelector('canvas[data-ready="true"]');
  const hall=await page.evaluate(()=>{
    const p=view.viewport.toScreen(1500,880);
    return {y:view.viewport.center.y,hit:layer.pingPosition(p.x,p.y)};
  });
  assert(Math.abs(hall.y-940)<.1,'El encuadre dejó afuera el zaguán');
  assert(hall.hit && hall.hit.y>820 && hall.hit.y<940,'El zaguán no recibe indicadores en planta');
  await page.evaluate(()=>layer.destroy());
  // Sin nombres especiales, una misma pieza forma un plano en U.
  const tile=(id,x,z)=>({id,asset:'floor',matrix:[0,1,0,x-1.2, -1,0,0,-1.5, 0,0,1,z+.1, 0,0,0,1]});
  room.instances=[tile('1',-2.4,0),tile('2',0,0),tile('3',2.4,0),tile('4',-2.4,-1.2),tile('5',2.4,-1.2)];
  await page.evaluate(()=>window.attach());
  await page.waitForSelector('canvas[data-ready="true"]');
  const hits=await page.evaluate(()=>[-1,0,1].map(i=>{
    const p=view.viewport.toScreen(1500+i*240,880);
    return !!layer.pingPosition(p.x,p.y);
  }));
  assert.deepEqual(hits,[true,false,true],'El espacio entre pisos no pertenece al mapa');
  // La marca del turno, la selección y la placa siguen el panel 3D. El narrador
  // distingue un oculto y el jugador no ve ni su nombre ni sus indicadores.
  await page.evaluate(()=>{
    state().moveToken('pj',1450,1000);
    state().moveToken('other',1580,980);
    state().patchToken('pj',{showNameplate:true});
    state().patchToken('other',{name:'Reservado',showNameplate:true,hidden:true,elevation:.2});
    window.stopMarker=view.followToken('other',(x,y,r,s,l,marker)=>{window.otherMarker=marker??null;});
    window.stopTravel=view.trackFloorRange(()=>({kind:'travel',tokenId:'pj',x:1450,y:1000,radius:1.5,free:.7}));
    window.stopSilence=view.trackFloorRange(()=>({kind:'silence',tokenId:'other',radius:2}));
  });
  await page.waitForTimeout(450);
  await wheel(-310);
  await page.waitForFunction(()=>window.otherMarker?.radius>0,null,{timeout:4000});
  const privateTag=page.locator('.mesa-token.is-hidden-token');
  assert.match(await privateTag.textContent(),/Reservado.*↑.*Oculto/);
  const before=await page.evaluate(()=>window.otherMarker.x);
  await stroke('right',330,270,45,20);
  await page.waitForFunction(x=>Math.abs(window.otherMarker?.x-x)>10,before,{timeout:3000});
  await page.evaluate(()=>{window.gm=false;view.refreshPermissions()});
  await page.waitForSelector('canvas[data-camera=plan]');
  assert.equal(await page.locator('.mesa-token').count(),0);
  await wheel(-310);
  await page.waitForFunction(()=>document.querySelector('.mesa-token')?.textContent==='PJ',null,{timeout:4000});
  assert.equal(await page.evaluate(()=>window.otherMarker),null);
  assert.deepEqual(await page.locator('.mesa-token').allTextContents(),['PJ']);
  await wheel(-800);
  await page.waitForSelector('canvas[data-camera=first]');
  assert.equal(await page.locator('.mesa-token').count(),0);
  await page.evaluate(()=>{stopMarker();stopTravel();stopSilence();layer.destroy();});
  assert.equal(await page.locator('.mesa-token').count(),0);
  room.instances.push(tile('1',0,-1.2));
  await assert.rejects(page.evaluate(()=>window.attach()),/repetida/);
  assert.deepEqual(errors,[]);
  console.log('OK navegación 2D y 3D, órbita, cámara libre, ojos del jugador, arrastre, GLB, reutilización, medida, fichas, muro, puerta, grilla y desmontaje');
} finally {
  await browser.close();
}
