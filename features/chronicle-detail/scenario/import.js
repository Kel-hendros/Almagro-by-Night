import { archive } from "./archive.js";
import { normalize } from "./manifest.js";
import { silhouetteOf } from "../../../map-engine/dist/abn-decor.js";

const MAX_PIXELS = 64 * 1024 * 1024;
async function loadImage(zip, path) {
  if (!/\.(png|jpe?g|webp)$/i.test(path)) throw new Error("Usá imágenes PNG, JPG o WebP.");
  const raw = await zip.read(path);
  const mime = raw[0] === 137 && raw[1] === 80 ? "png" : raw[0] === 255 && raw[1] === 216 ? "jpeg"
    : String.fromCharCode(...raw.slice(0,4), ...raw.slice(8,12)) === "RIFFWEBP" ? "webp" : null;
  if (!mime) throw new Error("Formato de imagen no compatible.");
  const blob = new Blob([raw], { type: "image/" + mime });
  const bitmap = await createImageBitmap(blob);
  if (bitmap.width * bitmap.height > MAX_PIXELS || Math.max(bitmap.width, bitmap.height) > 16384) {
    bitmap.close();
    throw new Error("Una imagen supera el tamaño máximo.");
  }
  return { blob, bitmap, ext:mime };
}

// No dependen del nombre, la posición ni las marcas de tiempo que añade Blender.
async function version(asset, bitmap) {
  const c = document.createElement("canvas");
  c.width = bitmap.width;
  c.height = bitmap.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(bitmap,0,0);
  const pixels = ctx.getImageData(0,0,c.width,c.height).data;
  const hash = await crypto.subtle.digest("SHA-256",pixels);
  const props = JSON.stringify([asset.key,c.width,c.height,asset.size,asset.pivot]);
  const input = await new Blob([props,hash]).arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256",input);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,"0")).join("");
}

async function knownAssets(config, assets) {
  const known = new Map();
  for (let i=0; i<assets.length; i+=50) {
    const {data,error} = await window.supabase.from("encounter_design_assets")
      .select("id,name,image_path,scenario_key").eq("category","decor")
      .eq("chronicle_id",config.chronicleId).eq("owner_user_id",config.currentUserId)
      .in("scenario_key",assets.slice(i,i+50).map(a=>a.version));
    if (error) throw new Error("No se pudo consultar la biblioteca de decorados.");
    for (const row of data) known.set(row.scenario_key,row);
  }
  return known;
}

export async function preview(file, config, canvas) {
  const zip = await archive(file);
  const result = normalize(zip.manifest);
  const {width,height,plan,assets} = result;
  const bg = await loadImage(zip,result.image);
  if (bg.bitmap.width !== width || bg.bitmap.height !== height) {
    bg.bitmap.close();
    throw new Error("Las dimensiones del plano difieren de las indicadas en el archivo.");
  }
  const ratio = Math.min(1,1200/width,900/height);
  canvas.width = Math.max(1,Math.round(width*ratio));
  canvas.height = Math.max(1,Math.round(height*ratio));
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio,ratio);
  ctx.drawImage(bg.bitmap,0,0);
  bg.bitmap.close();
  let pixels = 0;
  const paths = new Set([result.image]);
  try {
    for (const asset of assets.values()) {
      if (paths.has(asset.image)) throw new Error("Usá un solo identificador por imagen en la biblioteca.");
      paths.add(asset.image);
      const image = await loadImage(zip,asset.image);
      Object.assign(asset,image);
      pixels += image.bitmap.width * image.bitmap.height;
      if (pixels > MAX_PIXELS) throw new Error("La biblioteca supera los 64 megapíxeles.");
      if (asset.pixels && (asset.pixels[0] !== image.bitmap.width || asset.pixels[1] !== image.bitmap.height))
        throw new Error("Revisá las dimensiones de " + asset.name + ".");
      asset.version = await version(asset,image.bitmap);
    }
    for (const item of plan.instances) {
      const w = item.width * plan.scene.grid_size;
      ctx.save();
      ctx.translate(item.x,item.y);
      ctx.rotate(item.rotation*Math.PI/180);
      ctx.globalAlpha = item.hidden ? .35 : 1;
      ctx.drawImage(assets.get(item.key).bitmap,-w/2,-w/(2*item.aspect),w,w/item.aspect);
      ctx.restore();
    }
  } finally {
    for (const asset of assets.values()) asset.bitmap?.close();
  }
  const pieces = [...assets.values()];
  const known = await knownAssets(config,pieces);
  return { name:result.name || file.name.replace(/\.(babn|zip)$/i,""),width,height,plan,bg,pieces,known };
}

export async function importScenario(config, entry, name, progress) {
  const {chronicleId} = config;
  const {bg,pieces,plan} = entry;
  const db = window.supabase;
  const known = await knownAssets(config,pieces);
  const pending = pieces.filter(a=>!known.has(a.version));
  const bytes = pending.reduce((n,a)=>n+a.blob.size,bg.blob.size);
  const quota = await db.rpc("check_chronicle_storage_quota", {p_chronicle_id:chronicleId,p_incoming_bytes:bytes});
  if (quota.error || quota.data?.error) throw new Error("No se pudo comprobar el espacio de la crónica.");
  if (quota.data?.allowed === false) throw new Error("No hay espacio suficiente en la crónica.");
  const uploaded = [];
  async function upload(bucket, image) {
    const path = "chronicle/" + chronicleId + "/" + bucket + "/" + crypto.randomUUID() + "." + image.ext;
    const {error} = await db.storage.from(bucket).upload(path,image.blob,{upsert:false});
    if (error) throw new Error("No se pudo subir " + (image.name || "el plano") + ".");
    uploaded.push({bucket,path});
    return path;
  }
  const url = (bucket,path) => db.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  let rollback = true;
  try {
    const assets = [];
    for (const piece of pieces) {
      const {key,version,name} = piece;
      const prior = known.get(version);
      const row = {key,version,name};
      if (prior) row.path = prior.image_path;
      else {
        progress("Preparando " + name + "…");
        row.silhouette = await silhouetteOf(piece.blob);
        row.meters = Math.max(...piece.size);
        row.path = await upload("encounter-assets",piece);
      }
      row.url = url("encounter-assets",row.path);
      assets.push(row);
    }
    progress("Guardando el escenario…");
    const background_url = url("encounter-backgrounds",await upload("encounter-backgrounds",bg));
    // Si se pierde la conexión después de enviar la transacción, podría estar confirmada.
    rollback = false;
    const {data,error} = await db.rpc("import_map_scenario", {
      p_chronicle_id:chronicleId, p_name:name,
      p_plan:{format:"babn.scenario/1",...plan,scene:{...plan.scene,background_url},assets},
    });
    if (error) {
      rollback = Boolean(error.code);
      console.error("import_map_scenario",error);
      throw new Error(error.code === "23505" ? "La biblioteca cambió. Volvé a importar para reutilizar las piezas."
        : rollback ? "No se pudo guardar el escenario. Revisá los datos y permisos de la crónica."
        : "No se recibió confirmación. Revisá la lista antes de reintentar.");
    }
    return data.scene_id;
  } catch (err) {
    if (rollback) await Promise.allSettled(uploaded.map(({bucket,path})=>db.storage.from(bucket).remove([path])));
    throw err;
  }
}
