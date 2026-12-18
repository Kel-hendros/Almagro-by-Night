import * as T from 'three/webgpu';

// Un retrato por ficha del encuentro. El archivo del mapa no incluye el reparto.
export function portrait(token, crop) {
  const root = new T.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 896;
  const ctx = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  function paint(image) {
    ctx.clearRect(0,0,512,896);
    const arch = (pad, fill) => {
      ctx.beginPath();
      ctx.arc(256,256,256-pad,Math.PI,2*Math.PI);
      ctx.lineTo(512-pad,896-pad);
      ctx.lineTo(pad,896-pad);
      ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
    };
    ctx.save();
    arch(0,'#26170e'); arch(4,'#d4af67'); arch(10,'#4e2b18');
    arch(17,'#c6a05b'); arch(20,'#152323');
    ctx.clip();
    if (image) {
      const [x,y,w,h] = crop ?? [0,0,image.width,image.height];
      const scale = Math.max(472/w,856/h);
      ctx.drawImage(image,x,y,w,h,256-w*scale/2,20,w*scale,h*scale);
    } else {
      ctx.fillStyle = '#ecd9b2'; ctx.font = '190px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(token.name?.[0] ?? '?',256,480);
    }
    ctx.restore();
    map.needsUpdate = true;
  }
  paint();
  if (token.imageUrl) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => paint(image);
    image.src = token.imageUrl;
  }
  const face = new T.Mesh(new T.PlaneGeometry(.55,.96), new T.MeshStandardMaterial({
    map, side:T.DoubleSide, alphaTest:.5, roughness:.72,
    emissive:0xffffff, emissiveMap:map, emissiveIntensity:.48,
  }));
  face.castShadow = true;
  face.position.y = .52;
  const foot = new T.Mesh(new T.CylinderGeometry(.19,.21,.05,48),
    new T.MeshStandardMaterial({color:0xba8d4c,metalness:.57,roughness:.39}));
  foot.position.y = .025;
  root.add(face,foot);
  root.userData.image = token.imageUrl;
  return root;
}
