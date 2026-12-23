// Centro relativo a la foto original. El zoom del círculo parte del lado menor,
// el del arco parte del alto de la foto. No se almacenan píxeles del dispositivo.
export type PortraitKind = 'circle' | 'arch';
export type Framing = { x: number; y: number; zoom: number };
export type PortraitFrames = Partial<Record<PortraitKind, Framing>>;
type Source = {
  portraits?: Record<string, number[]>;
  closeups?: Record<string, number[]>;
  portraitStyles?: Record<string, { coverage?: number; gain?: number }>;
};

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

export function readFrames(value: unknown): PortraitFrames | undefined {
  const frames: PortraitFrames = {};
  for (const key of ['circle', 'arch'] as const) {
    const frame = (value as PortraitFrames | null)?.[key];
    if (!frame || ![frame.x, frame.y, frame.zoom].every(Number.isFinite)) continue;
    frames[key] = { x: clamp(frame.x, 0, 1), y: clamp(frame.y, 0, 1), zoom: clamp(frame.zoom, key === 'circle' ? 1 : .5, 12) };
  }
  return frames.circle || frames.arch ? frames : undefined;
}

export function circleBox(w: number, h: number, frame: Framing) {
  const size = Math.min(w, h) / frame.zoom;
  const x = clamp(frame.x * w, size / 2, w - size / 2);
  const y = clamp(frame.y * h, size / 2, h - size / 2);
  return { x, y, width: size, height: size };
}

export function portraitLayout(id: string, url: string, source: Source | undefined, w: number, h: number,
  frames: PortraitFrames | undefined, height: number, diameter: number) {
  const file = url.split(/[?#]/)[0]!.split('/').pop()!;
  const [left=0, top=0, width=w, cropHeight=h] = source?.portraits?.[id] ?? [];
  const style = source?.portraitStyles?.[file];
  const side = Math.min(width, cropHeight) * .72;
  const [fx=left+(width-side)/2, fy=top+cropHeight*.05, size=side] = source?.closeups?.[file] ?? [];
  const thickness = Math.min(.095, diameter*.105);
  const rise = Math.max(.01, height-thickness);
  const ratio = Math.max(1, rise/diameter);
  const coverage = style?.coverage ? style.coverage*(1.85-thickness)/1.85/rise : 1;
  const defaultHeight = cropHeight/coverage;
  const arch = frames?.arch;
  const span = arch ? h/arch.zoom : defaultHeight;
  const circle = frames?.circle ? circleBox(w,h,frames.circle) : source
    ? { x: fx+size/2, y: fy+size/2, width:size, height:size }
    : { x:w/2, y:h/2, width:w, height:h };
  return { circle, arch: { x:arch ? arch.x*w : left+width/2, y:arch ? arch.y*h : top+span/2,
    width:span/ratio, height:span }, thickness, rise, ratio, coverage, gain:style?.gain ?? 1,
    crop: {left,top,width,height:cropHeight} };
}
