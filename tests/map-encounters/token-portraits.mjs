// Desde la raíz con el motor compilado. Sin cuenta, red ni escrituras de partida.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:1050,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.setContent('<div id="map" style="height:320px"></div><div id="map-scene-token-dialog"></div>');
  for (const path of ['map-engine/dist/abn-map-engine.js','features/map-scene/atlas-controls.js',
    'features/map-scene/token-portraits.js','features/map-scene/token-dialog.js']) await page.addScriptTag({path});
  await page.evaluate(async()=>{
    const image=document.createElement('canvas');
    image.width=200;
    image.height=400;
    const g=image.getContext('2d');
    g.fillStyle='red';g.fillRect(0,0,200,200);
    g.fillStyle='blue';g.fillRect(0,200,200,200);
    const view=window.view=await ABNMapEngine.MapView.create({
      container:document.querySelector('#map'),gridSize:100,
      onTokenDialog:dialog=>ABNMapScene.tokenDialog.show(dialog),
    });
    const token={id:'pj',size:1,x:1300,y:1000,color:0x993333,name:'Retrato',imageUrl:image.toDataURL()};
    const state=window.state=view.store.getState;
    state().putToken(token);
    state().putToken({...token,id:'copy',x:1700});
    view.tokenDialog.edit('pj');
  });
  await page.waitForSelector('.token-portraits .is-draggable');
  const circle=page.locator('.token-portraits canvas').first();
  const arch=page.locator('.token-portraits canvas').last();
  const fields=page.locator('.token-portraits input');
  const draft=()=>page.evaluate(()=>view.tokenDialog.open.values.frames);
  const open=async()=>{
    await page.evaluate(()=>view.tokenDialog.edit('pj'));
    await page.waitForSelector('.token-portraits .is-draggable');
  };
  const save=()=>page.locator('.atlas-modal-footer button').last().click();
  await fields.first().press('PageUp');
  for(let n=0;n<12;n++) await circle.press('Shift+ArrowDown');
  await arch.press('ArrowRight');
  const frames=await draft();
  assert(frames.circle.y<.5 && frames.arch.x<.5);
  assert.equal(await page.evaluate(()=>state().tokens.pj.portraitFrames),undefined);
  await page.locator('.atlas-modal-footer button').first().click();
  await open();
  assert.deepEqual(await draft(),{});
  await page.evaluate(frames=>view.tokenDialog.dialog().portrait.set(frames),frames);
  await page.getByLabel('Estatura (m)',{exact:true}).fill('2.08');
  await page.getByLabel('Ojos desde los pies (m)',{exact:true}).fill('2.5');
  assert.equal(await page.evaluate(()=>view.tokenDialog.dialog().portrait.eye),2.08);
  await page.evaluate(()=>state().moveToken('pj',1200,800));
  await save();
  await page.waitForFunction(()=>view.tokens.views.get('pj')?.cropped);
  const result=await page.evaluate(()=>{
    const c=view.tokens.views.get('pj').cropped.source.resource;
    const {bodyHeight,x,y,portraitFrames}=state().tokens.pj;
    return {bodyHeight,x,y,portraitFrames,other:!!state().tokens.copy.portraitFrames,
      red:c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[0]};
  });
  assert.deepEqual(result,{bodyHeight:2.08,x:1200,y:800,portraitFrames:frames,other:false,red:255});
  await open();
  assert.deepEqual(await draft(),frames);
  await page.getByLabel('Restablecer circular').click();
  assert.deepEqual(await draft(),{arch:frames.arch});
  await page.getByLabel('Restablecer pedestal 3d').click();
  await save();
  assert.equal(await page.evaluate(()=>state().tokens.pj.portraitFrames),undefined);
  await page.evaluate(()=>view.destroy());
  assert.deepEqual(errors,[]);
  console.log('OK encuadres independientes, cancelar, guardar, ojos, Pixi, copia, posición remota y restablecer');
} finally { await browser.close(); }
