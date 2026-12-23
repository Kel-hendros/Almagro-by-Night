// ZIP clásico de un escenario. Solo se leen entradas por nombre y nunca se extraen al disco.
const MB = 1024 * 1024;
const decoder = new TextDecoder("utf-8", { fatal: true });
const table = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let n = 0; n < 8; n++) i = (i >>> 1) ^ ((i & 1) ? 0xedb88320 : 0);
  return i;
});
function crc32(bytes) {
  let sum = -1;
  for (const byte of bytes) sum = table[(sum ^ byte) & 255] ^ (sum >>> 8);
  return ~sum >>> 0;
}
function check(valid) {
  if (!valid) throw new Error("Archivo .babn incompleto, dañado o en un formato no compatible.");
}
export async function archive(file) {
  if (file.size > 128 * MB) throw new Error("El archivo supera los 128 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const u16 = i => view.getUint16(i, true);
  const u32 = i => view.getUint32(i, true);
  const nameOf = (i, n) => decoder.decode(bytes.subarray(i, i + n));
  let end = bytes.length - 22;
  while (end >= 0 && (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.length)) end--;
  check(end >= 0 && !u32(end + 4) && u16(end + 8) === u16(end + 10));
  const start = u32(end + 16);
  const count = u16(end + 10);
  check(count <= 1024 && start + u32(end + 12) === end);
  const entries = new Map();
  let total = 0, pos = start;
  for (let i = 0; i < count; i++) {
    check(pos + 46 <= end && u32(pos) === 0x02014b50);
    const method = u16(pos + 10), crc = u32(pos + 16);
    const length = u32(pos + 20), size = u32(pos + 24);
    const name = nameOf(pos + 46, u16(pos + 28));
    const header = u32(pos + 42);
    total += size;
    check(!(u16(pos + 8) & 1) && [0, 8].includes(method) && size <= 64 * MB && total <= 256 * MB);
    check(name && !name.startsWith("/") && !name.includes("..") && !/[\\:\0]/.test(name) && !entries.has(name));
    check(header + 30 <= start && u32(header) === 0x04034b50 && u16(header + 8) === method);
    const offset = header + 30 + u16(header + 26) + u16(header + 28);
    check(offset + length <= start && nameOf(header + 30, u16(header + 26)) === name);
    entries.set(name, { offset, length, size, method, crc });
    pos += 46 + u16(pos + 28) + u16(pos + 30) + u16(pos + 32);
  }
  check(pos === end);
  async function read(name, limit = 64 * MB) {
    const entry = entries.get(name);
    if (!entry) throw new Error("Falta un archivo del escenario: " + name);
    const { offset, length, size, method, crc } = entry;
    check(size && size <= limit);
    let raw = bytes.subarray(offset, offset + length);
    if (method === 8) {
      const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      raw = new Uint8Array(size);
      let written = 0;
      const reader = stream.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          check(written + value.length <= size);
          raw.set(value, written);
          written += value.length;
        }
        check(written === size);
      } finally { await reader.cancel(); }
    }
    check(raw.length === size && crc32(raw) === crc);
    return raw;
  }
  const json = ["escena.json", "Escena.babn.json"].find(name => entries.has(name));
  if (!json) throw new Error("Falta escena.json en la raíz del archivo .babn.");
  const manifest = JSON.parse(decoder.decode(await read(json, 4 * MB)));
  return { manifest, read };
}
