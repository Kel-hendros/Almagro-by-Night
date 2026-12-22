// Rebuild from the repo root with Node and Playwright (Chrome).
// 64 full transparent frames, a single texture atlas for Pixi and a looping WebP for HTML.
import {chromium} from 'playwright';
import fs from 'node:fs';

function render({size, count}) {
  const canvas = n => Object.assign(document.createElement("canvas"), {width:n, height:n});
  const frame = canvas(size*2), c = frame.getContext("2d");
  const small = canvas(size), ctx = small.getContext("2d");
  const sheet = canvas(size*8), atlas = sheet.getContext("2d");
  ctx.imageSmoothingQuality = 'high';
  c.scale(frame.width/512,frame.height/512);
  const {sin,cos,PI,atan2,exp,pow,sqrt} = Math, TAU=2*PI;
  const curve = (x,y,a,b,angle,color) => {
    c.beginPath(); c.ellipse(x,y,a,b,angle,0,TAU); c.fillStyle=color;c.fill();
  };
  const glow=(x,y,r,rgb,strength=1)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+rgb+','+strength+')');g.addColorStop(1,'rgba('+rgb+',0)');
    curve(x,y,r,r,0,g);
  };
  function stroke(points,col,width) {
    c.beginPath();
    points.forEach(([x,y],i)=> i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.strokeStyle=col;c.lineWidth=width;c.lineJoin=c.lineCap='round';c.stroke();
  }
  function draw(t) {
    c.clearRect(0,0,512,512);
    const y0=384;
    const point=(a,r)=>{
      const w=1+.037*sin(5*a-2*t)+.026*cos(9*a+t)+.024*sin(13*a-3*t);
      return [256+r*cos(a)*w,y0+0.385*r*sin(a)*w];
    };
    function pool(r,col) {
      c.beginPath();
      for(let i=0;i<241;i++)c.lineTo(...point(i/240*TAU,r));
      c.closePath();c.fillStyle=col;c.fill();
    }
    c.save();c.translate(256,y0);c.scale(1,.44);glow(0,0,238,"37,4,68",.98);c.restore();
    pool(179,'#180d30');pool(171,'#6f41a4');pool(164,'#0a0416');pool(139,'#281145');pool(130,'#03020a');
    // Broken, counter-rotating ripples folded into the opening.
    for(let j=0;j<18;j++) {
      const r=105+j*4, a=(j%2?t:-t)+j*2.4;
      const path=Array.from({length:54},(_,i)=>point(a+i*.024,r+i*.19));
      stroke(path,['#48226e','#190c2b','#9c67ef','#15072a','#edcaff','#6628a6'][j%6],j%3===1?7:2.4);
    }
    // Wisps and sparks peeling away from the pool.
    for(let j=0;j<22;j++){
      const side=j%2===0?1:-1, h=(j*37%145)+48, x=256+side*(75+j*31%92);
      const path=Array.from({length:51},(_,i)=>{
        const f=i/50;
        return [x+side*(f*18+sin(f*6+t+j*3)*f*31),y0-f*h+sin(j)*18];
      });
      for(let i=0;i<50;i++) {
        c.globalAlpha=(1-i/50)*.8;
        stroke([path[i],path[i+1]],j%4===0?'#7337ac':'#130825',1+pow(1-i/50,2)*21);
      }
      c.globalAlpha=1;
    }
    for(let i=0;i<41;i++){
      const v=(t/TAU*(1+i%2)+i*.237)%1;
      const x=256+(i%2?1:-1)*(74+sin(i*76)*82+v*36+12*sin(i+v*6));
      const y=y0-v*(120+210*(.5+cos(i*47)*.5));
      c.globalAlpha=sin(v*PI);
      glow(x,y,12,"156,83,255");curve(x,y,1+i%3,2+i%4,.35,'#efd3ff');
    }
    c.globalAlpha=1;
    const bend=sin(t), curl=cos(t), twist=sin(t*2+.56);
    // Catmull-Rom spine, radius and travelling torsion from the base to the curled tip.
    const knots=[[268,460,75],[256,387,75],[234+18*bend,316,66],[177+17*bend,255+10*curl,53],
      [190+30*bend,186+14*curl,43],[292+39*bend,143+15*curl,31],
      [338+36*bend,92+13*curl,23],[312+21*bend,52+9*twist,16],
      [251+17*bend,47+5*twist,10],[209+24*curl,75+16*twist,5],[213+32*curl,103+16*twist,.15],[242+42*curl,123,0]];
    function spine(f){
      const u=Math.min(f,.9999999)*(knots.length-3);
      const j=Math.floor(u),s=u-j;
      return knots[0].map((_,k)=>{
        const [a,b,d,e]=knots.slice(j,j+4).map(p=>p[k]);
        return b+.5*s*(d-a+s*(2*a-5*b+4*d-e+s*(3*(b-d)+e-a)));
      });
    }
    const steps=310,strip=[];
    for(let i=0;i<=steps;i++) {
      const f=i/steps, [x,y,w]=spine(f),[x1,y1]=spine(Math.min(1,f+.0004)),[x0,y2]=spine(Math.max(0,f-.0004));
      const a=atan2(y1-y2,x1-x0)+PI/2;
      const r=w*(1+.014*sin(f*TAU*23-2*t));
      strip.push({x,y,a,r,p:(k)=>[x+cos(a)*r*k,y+sin(a)*r*k]});
    }
    // Rim light, deep ink core, reflected light across the inner curve.
    function ribbon(start,end,paint){
      const lo=[],hi=[];
      strip.forEach(({p},i)=>{
        const f=i/steps;
        const wave=sin(11*f-t)*.091+sin(4*f+t)*.055;
        const offset=k=> k+wave*(1-k*k);
        lo.push(p(offset(start)));hi.push(p(offset(end)));
      });
      c.beginPath();for(const pt of [...lo,...hi.reverse()]) c.lineTo(...pt);
      c.closePath();c.fillStyle=paint;c.fill();
    }
    c.shadowBlur=27;c.shadowColor='#a073ff';
    ribbon(-1,1,'#05030d');c.shadowBlur=0;
    const stops=[[0,[229,219,255]],[.045,[159,118,252]],[.105,[61,31,132]],[.17,[113,79,175]],[.26,[42,27,76]],[.41,[11,8,26]],[.63,[4,3,12]],[.84,[29,11,49]],[.96,[125,52,176]],[1,[229,146,255]]];
    for(let i=0;i<94;i++){
      const v=i/94;
      const j=stops.findIndex(([s])=>s>v),[a,l]=stops[j-1],[b,h]=stops[j];
      const color=l.map((q,k)=>Math.round(q+(h[k]-q)*(v-a)/(b-a)));
      ribbon(2*v-1,Math.min(1,2*v-1+3/94),'rgb('+color+')');
    }
    for(let j=0;j<54;j++){
      const u=(j*.173)%1, len=6+j%34, k=-.97+1.9*((j*.412)%1);
      const line=strip.slice(Math.floor(u*steps),Math.floor(u*steps)+len).map(({p},i)=>p(k+.04*sin(u*7-t+i*.07)));
      stroke(line,j%3?'#15092470':'#d6b7ff65',.7+(1-u)*1.9);
    }
    // Two rows of recessed suckers, tapering with the arm.
    for(const side of [0,1]) {
      for(let u=.018+side*.048;u<.924;u+=.093*(1-u*.86)) {
        const {r,p,a}=strip[Math.round(steps*u)];
        const phase=(side ? .68 : .17)+sin(u*9-t)*.23;
        const [x,y]=p(phase), size=r*(side ? .187 : .248);
        const w=size*sqrt(1-phase*phase);
        c.save();c.translate(x,y);c.rotate(a);
        curve(0,1,w*1.23,size*1.24,0,'#06020e');
        const g=c.createLinearGradient(-w,-size,w,size);
        [[0,'#fff2ff'],[.28,'#d8a1ff'],[.49,'#9856df'],[.72,'#3d166e'],[1,'#cb70fe']].forEach(([f,v])=>g.addColorStop(f,v));
        curve(0,0,w,size,0,g);
        curve(0,0,w*.59,size*.62,0,'#180823');
        curve(-w*.05,size*.1,w*.4,size*.37,0,'#050108');
        curve(-w*.47,-size*.57,w*.28,size*.14,-.68,'#ffedff');
        c.restore();
      }
    }
    // The front edge overlaps the trunk. The base sinks into black.
    const fade=c.createLinearGradient(0,326,0,400);
    fade.addColorStop(0,'#03010a00');fade.addColorStop(.97,'#03010a');
    c.beginPath();c.ellipse(256,y0,120,43,0,0,TAU);c.fillStyle=fade;c.fill();
    for(let j=0;j<9;j++) {
      const line=Array.from({length:85},(_,i)=>point(.03+i*.036,80+j*10+5*sin(t*2+i/12+j)));
      stroke(line,j%3?'#0c061c':'#331658',j%3?8:5);
      stroke(line.slice(14+j,37+j*3),j%3?'#6f34ba':'#d9a8ff',2.5);
    }
  }
  const frames=[];
  for(let i=0;i<count;i++){
    draw(i/count*TAU);
    ctx.clearRect(0,0,size,size);ctx.drawImage(frame,0,0,size,size);
    atlas.drawImage(small,(i%8)*size,Math.floor(i/8)*size);
    frames.push(small.toDataURL('image/webp',.87).split(',')[1]);
  }
  return {frames,sheet:sheet.toDataURL('image/webp',.89).split(',')[1]};
}

const browser=await chromium.launch({channel:'chrome'});
const size=256,count=64;
const result=await (await browser.newPage()).evaluate(render,{size,count}).finally(()=>browser.close());
const bytes=(n,len)=>{const b=Buffer.alloc(len);b.writeUIntLE(n,0,len);return b};
const chunk=(name,data)=>Buffer.concat([Buffer.from(name),bytes(data.length,4),data,Buffer.alloc(data.length%2)]);
const wh=Buffer.concat([bytes(size-1,3),bytes(size-1,3)]);
const parts=[Buffer.from('WEBP'),chunk('VP8X',Buffer.concat([bytes(18,4),wh])),chunk('ANIM',Buffer.alloc(6))];
for (const f of result.frames) {
  const b=Buffer.from(f,'base64');
  const start=b.indexOf('ALPH',12);
  if(start<0)throw Error('Expected WebP alpha channel');
  parts.push(chunk('ANMF', Buffer.concat([Buffer.alloc(6),wh,bytes(50,3),bytes(2,1),b.subarray(start)])));
}
fs.mkdirSync('images/map-powers',{recursive:true});
fs.writeFileSync('images/map-powers/brazo-del-abismo.webp',chunk('RIFF',Buffer.concat(parts)));
fs.writeFileSync('images/map-powers/brazo-del-abismo-frames.webp',Buffer.from(result.sheet,'base64'));
