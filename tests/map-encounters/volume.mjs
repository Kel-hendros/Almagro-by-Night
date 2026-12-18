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
  const room = {format:'babn.room/1',eye:[0,2,4],target:[0,0,0],tanHalfFov:.5,ambient:.5,
    instances:['a','b'].map(id=>({id,asset:'floor',matrix}))};
  const data = {room,models:{floor:file},catalog:{floor:{kind:'floor'}}};
  const json = JSON.stringify({asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'floor'}]});
  const chunk = json.padEnd(Math.ceil(json.length/4)*4);
  const header = new Uint32Array([0x46546c67,2,20+chunk.length,chunk.length,0x4e4f534a]);
  const glb = Buffer.concat([Buffer.from(header.buffer),Buffer.from(chunk)]);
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
      container, gridSize:50, playerView:()=>true, controlsToken:t=>t.id==='pj', canEdit:()=>false,
      onTokenDrop:(id,x,y)=>{ window.drop={x,y}; view.store.getState().moveToken(id,x,y); },
    });
    const state = window.state = view.store.getState;
    const grid = state().grid;
    const wall = window.wall = { id:'wall',x1:750,y1:0,x2:750,y2:1000,type:'solid',wallHeight:1.2 };
    state().replaceScene({grid, tokens:[
      { id:'pj', name:'PJ', size:1, color:0x226688, x:625,y:525, vision:{enabled:true} },
      { id:'other', name:'Otro', size:1, color:0x663311, x:875,y:525 },
    ],walls:[wall],lighting:{enabled:true,ambient:1,exploredMemory:false}});
    view.setTool('move');
    view.followToken('pj',(x,y,r)=>{ if (r) window.pos={x,y}; });
    const { mount } = await import('/volume.js');
    const source = {origin:[750,500]};
    await mount(document.createElement('canvas'),view,null,source,'http://localhost/empty.json')
      .then(()=>{throw Error('Aceptó una sala vacía');},err=>{if (!err.message.includes('vacía')) throw err;});
    window.attach = async () => {
      const canvas = document.createElement('canvas');
      canvas.style.cssText='position:absolute;inset:0;pointer-events:none;width:100%;height:100%';
      container.prepend(canvas);
      window.layer = await mount(canvas,view,err=>{throw err;},source,'http://localhost/room.json');
      window.layer.show(false);
    };
  });
  await page.waitForFunction(()=>window.pos);
  const position = () => page.evaluate(()=>window.pos);
  const start = await position();
  const measure = () => page.evaluate(()=>view.travelLeg([{x:625,y:525}],{x:625,y:675},1,undefined,'pj').meters);
  const meters = await measure();
  assert.equal(meters,3);
  await page.evaluate(()=>window.attach());
  await page.waitForSelector('canvas[data-ready="true"]');
  assert.equal(downloads,1);
  await page.evaluate(()=>layer.show(true));
  await page.waitForSelector('canvas[data-camera="plan"]');
  const discVisible = () => page.evaluate(()=>view.tokens.containers().pj.getChildByLabel('tokenArtDisc',true).renderable);
  assert.equal(await discVisible(),false);
  await page.evaluate(()=>layer.show(false));
  await page.waitForTimeout(150);
  await page.evaluate(()=>layer.show(true));
  await page.waitForSelector('canvas[data-camera="plan"]');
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
  assert(blocked.x < 750 && blocked.y===525);
  await page.evaluate(()=>state().putWall({...wall,type:'door',open:true}));
  await page.waitForTimeout(250);
  const open = await drag(91,86);
  assert(open.x>750);
  assert.equal(open.y,675);
  await page.evaluate(()=>layer.destroy());
  assert.equal(await discVisible(),true);
  assert.equal(await page.locator('canvas').count(),1);
  await page.evaluate(async()=>{await window.attach();layer.show(true);layer.destroy();});
  assert.equal(await page.locator('canvas').count(),1);
  assert.deepEqual(await page.evaluate(()=>[state().tokens.pj.x,state().tokens.pj.y]),[open.x,open.y]);
  assert.deepEqual(errors,[]);
  console.log('OK GLB, reutilización, medida, fichas, muro, puerta, grilla y desmontaje');
} finally {
  await browser.close();
}
