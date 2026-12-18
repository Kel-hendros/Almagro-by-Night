import * as T from 'three/webgpu';

// Sólo el dibujo depende de la cámara. La regla de Atlas recibe los puntos
// del plano y decide dónde ajustar, cuánto miden y qué trazos conservar.
export function projectedRulers(canvas,view,[ox,oy],unit,level,floor) {
  const plane=new T.Plane(new T.Vector3(0,1,0),-level);
  const ray=new T.Raycaster(), hit=new T.Vector3(), pointer=new T.Vector2();
  const overlay=document.createElement('div');
  overlay.className='mesa-rulers';
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  overlay.append(svg);
  let lastPoint, signature;

  function point(e,camera) {
    const rect=canvas.getBoundingClientRect();
    pointer.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
    ray.setFromCamera(pointer,camera);
    if (e.type==='pointerdown') lastPoint=null;
    // El horizonte no debe producir distancias enormes ni perder el pointerup.
    if (ray.ray.intersectPlane(plane,hit) && hit.distanceTo(camera.position)<camera.far) {
      if (!floor.isEmpty()) hit.clamp(floor.min,floor.max);
      lastPoint={x:ox+hit.x*unit,y:oy+hit.z*unit};
    } else if (e.type!=='pointerup' || !lastPoint) return false;
    view.projectMeasure(e,lastPoint);
    return true;
  }

  function draw(camera,width,height) {
    const rulers=camera && view.spatialRulers();
    if (!rulers?.length) {
      if (signature) { overlay.remove(); signature=null; }
      return;
    }
    const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const key=JSON.stringify([rulers,matrix.elements,width,height]);
    if (signature===key) return;
    signature=key;
    if (!overlay.parentNode) canvas.after(overlay);
    overlay.replaceChildren(svg);
    svg.replaceChildren();
    const vector=p=>new T.Vector4((p.x-ox)/unit,level,(p.y-oy)/unit,1).applyMatrix4(matrix);
    const screen=p=>[(1+p.x/p.w)*width/2,(1-p.y/p.w)*height/2];
    const label=(v,text,small)=>{
      if (v.w<=camera.near) return;
      const [x,y]=screen(v);
      if (x<0 || x>width || y<0 || y>height) return;
      const tag=document.createElement(small?'small':'strong');
      tag.style.left=T.MathUtils.clamp(x,40,width-40)+'px';
      tag.style.top=T.MathUtils.clamp(y-10,30,height)+'px';
      tag.textContent=text;
      overlay.append(tag);
    };
    for (const {points,color,text,legs} of rulers) {
      const path=document.createElementNS(svg.namespaceURI,'path');
      const vertices=points.map(vector);
      let d='';
      for (let i=1;i<vertices.length;i++) {
        const a=vertices[i-1].clone(), b=vertices[i].clone();
        if (Math.max(a.w,b.w)<=camera.near) continue;
        // Recortar antes de dividir por w, también cuando un extremo queda a espaldas del jugador.
        if (a.w<camera.near) a.lerp(b,(camera.near-a.w)/(b.w-a.w));
        if (b.w<camera.near) b.lerp(a,(camera.near-b.w)/(a.w-b.w));
        d+='M'+screen(a)+'L'+screen(b);
        if (legs.length) label(a.lerp(b,.5),legs[i-1].distance,true);
      }
      path.setAttribute('d',d);
      if (color) path.style.stroke=color;
      svg.append(path);
      for (const v of vertices) {
        if (v.w<=camera.near) continue;
        const dot=document.createElementNS(svg.namespaceURI,'circle');
        const [x,y]=screen(v);
        dot.setAttribute('cx',x);
        dot.setAttribute('cy',y);
        dot.setAttribute('r',4);
        if (color) dot.style.fill=color;
        svg.append(dot);
      }
      if (vertices.length) label(vertices.at(-1),text,false);
    }
  }
  return {point,draw,destroy:()=>overlay.remove()};
}
