// The portrait edge falls inside a continuous opaque band of every frame, including the translucent glass.
const DIAMETER = 0.82;

export function portraitBox(width, height, zoom, x, y) {
  const scale = (DIAMETER * zoom) / Math.min(width, height);
  const w = width * scale;
  const h = height * scale;
  function limit(value, size) {
    const edge = Math.max(0, (size - DIAMETER) / 2);
    return Math.max(-edge, Math.min(edge, value));
  }
  const dx = limit(x, w);
  const dy = limit(y, h);
  return { dx, dy, left: (1 - w) / 2 + dx, top: (1 - h) / 2 + dy, w, h };
}

export function drawToken(canvas, frame, photo, box) {
  const ctx = canvas.getContext("2d");
  const side = canvas.width;
  ctx.clearRect(0, 0, side, side);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (photo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(side / 2, side / 2, (DIAMETER * side) / 2, 0, 2 * Math.PI);
    ctx.clip();
    ctx.drawImage(photo, box.left * side, box.top * side, box.w * side, box.h * side);
    ctx.restore();
  }
  ctx.drawImage(frame, 0, 0, side, side);
}

export function downloadToken(canvas, pixels, filename) {
  const output = document.createElement("canvas");
  output.width = output.height = pixels;
  const ctx = output.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(canvas, 0, 0, pixels, pixels);
  const link = document.createElement("a");
  link.href = output.toDataURL("image/png");
  link.download = filename + "-" + pixels + ".png";
  document.body.append(link);
  link.click();
  link.remove();
}
