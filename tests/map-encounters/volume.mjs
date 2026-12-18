// Desde la raíz, con el motor compilado y Playwright disponible. No toca la base.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resolve } from 'node:path';

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({contentType:'text/html',body:'<body style="margin:0"><div id="map" style="height:100vh"></div></body>'});
    if (path === '/volume.js') return route.fulfill({path:resolve('map-engine/dist/abn-volume.js')});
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
    window.attach = async () => {
      const canvas = document.createElement('canvas');
      canvas.style.cssText='position:absolute;inset:0;pointer-events:none;width:100%;height:100%';
      container.appendChild(canvas);
      window.layer = await mount(canvas,view,err=>{throw err;});
      window.layer.show(45,true);
    };
  });
  await page.waitForFunction(()=>window.pos);
  const position = () => page.evaluate(()=>window.pos);
  const start = await position();
  const measure = () => page.evaluate(()=>view.travelLeg([{x:625,y:525}],{x:625,y:675},1,undefined,'pj').meters);
  const meters = await measure();
  assert.equal(meters,3);
  await page.evaluate(()=>window.attach());
  await page.waitForFunction(y=>Math.abs(window.pos.y-y)>2,start.y);
  assert.equal(await measure(),meters);
  const drag = async (dx,dy,above=0) => {
    const {x,y} = await position();
    await page.evaluate(()=>{window.drop=null;});
    await page.mouse.move(x,y-above);
    await page.mouse.down();
    await page.mouse.move(x+dx,y+dy-above,{steps:10});
    await page.mouse.up();
    await page.waitForFunction(()=>window.drop);
    return page.evaluate(()=>window.drop);
  };
  // Agarrar el peón por la cabeza. Una pared por debajo de los ojos todavía frena el paso.
  const blocked = await drag(144,0,30);
  assert(blocked.x < 750 && blocked.y===525);
  await page.evaluate(()=>state().putWall({...wall,type:'door',open:true}));
  await page.waitForTimeout(250);
  const open = await drag(91,61);
  assert(open.x>750);
  assert.equal(open.y,675);
  await page.evaluate(()=>layer.destroy());
  assert.equal(await page.locator('canvas').count(),1);
  await page.evaluate(async()=>{await window.attach();layer.show(25,false);layer.destroy();});
  assert.equal(await page.locator('canvas').count(),1);
  assert.deepEqual(await page.evaluate(()=>[state().tokens.pj.x,state().tokens.pj.y]),[open.x,open.y]);
  assert.deepEqual(errors,[]);
  console.log('OK proyección, medida, agarre del peón, muro, puerta, grilla y vuelta a 2D');
} finally {
  await browser.close();
}
