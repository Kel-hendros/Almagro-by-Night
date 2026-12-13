import { preview, importScenario } from "./import.js";

export async function showImport(file, config, openEncounter) {
  const dialog = document.createElement("dialog");
  dialog.className = "app-modal scenario-import";
  dialog.setAttribute("aria-labelledby","scenario-import-title");
  dialog.innerHTML = `
    <form>
      <header class="app-modal-header">
        <h3 class="app-modal-title" id="scenario-import-title">Importar escenario</h3>
        <button type="button" class="btn-modal-close" aria-label="Cerrar"><i data-lucide="x"></i></button>
      </header>
      <div class="scenario-details" hidden>
        <figure><canvas aria-label="Vista previa del escenario"></canvas><figcaption></figcaption></figure>
        <div>
          <label class="app-label" for="scenario-name">Nombre del encuentro</label>
          <input id="scenario-name" class="app-input" maxlength="120" required>
          <dl></dl>
          <div class="scenario-library"><strong>Biblioteca de decorados</strong><p></p></div>
        </div>
      </div>
      <div class="scenario-message" role="status">Leyendo el escenario…</div>
      <footer class="app-modal-actions">
        <button type="button" class="btn btn--ghost">Cancelar</button>
        <button type="submit" class="btn btn--primary" disabled>Importar escenario</button>
      </footer>
    </form>`;
  const find = selector => dialog.querySelector(selector);
  const status = find('[role="status"]');
  const message = value => { status.textContent = value; };
  const name = find("input");
  const submit = find('[type="submit"]');
  const controls = dialog.querySelectorAll('[type="button"]');
  let entry, saving = false;
  const fail = error => {
    console.error("Importación de escenario",error);
    status.setAttribute("role","alert");
    message(error instanceof TypeError || error instanceof SyntaxError || error instanceof DOMException
      ? "No se pudo leer el archivo. Revisá el formato .babn y sus imágenes." : error.message);
  };
  controls.forEach(btn=>btn.onclick=()=>dialog.close());
  dialog.oncancel = event=>{ if (saving) event.preventDefault(); };
  dialog.onclose = ()=>dialog.remove();
  find("form").onsubmit = async event => {
    event.preventDefault();
    if (!entry || saving || !name.value.trim()) return;
    saving = submit.disabled = name.disabled = true;
    controls.forEach(btn=>btn.disabled=true);
    status.setAttribute("role","status");
    message("Comprobando la biblioteca…");
    try {
      const sceneId = await importScenario(config,entry,name.value.trim(),message);
      if (!dialog.isConnected) return;
      dialog.close();
      openEncounter({sceneId});
    } catch (error) {
      saving = submit.disabled = name.disabled = false;
      controls.forEach(btn=>btn.disabled=false);
      fail(error);
    }
  };
  document.getElementById("cd-mesa-encounters-list").parentElement.append(dialog);
  window.lucide?.createIcons({nodes:[dialog]});
  dialog.showModal();
  try {
    entry = await preview(file,config,find("canvas"));
    if (!dialog.open) return;
    const {known,pieces,width,height,plan} = entry;
    const {scene,walls,pins,lights,instances} = plan;
    name.value = entry.name.slice(0,120);
    name.oninput = ()=>{submit.disabled=!name.value.trim();};
    const m = n=>Number(n.toFixed(2)).toLocaleString("es-AR");
    const factor = scene.grid_meters_per_cell / scene.grid_size;
    find("figcaption").textContent = m(width*factor)+" × "+m(height*factor)+" m · Grilla de "+m(scene.grid_meters_per_cell)+" m";
    const doors = walls.filter(w=>w.type==="door").length;
    const windows = walls.filter(w=>w.type==="solid" && w.blocks==="movement").length;
    for (const [label,count] of [["Muros",walls.length-doors-windows],["Puertas",doors],["Ventanas",windows],
      ["Luces",lights.length],["POI",pins.length],["Decorados",instances.length]]) {
      const dt=document.createElement("dt"),dd=document.createElement("dd");
      dt.textContent=label;
      dd.textContent=String(count);
      find("dl").append(dt,dd);
    }
    find(".scenario-library p").textContent = (pieces.length-known.size)+" nuevos · "+known.size+" reutilizados";
    message("Se creará un encuentro en diseño, sin personajes. La partida en juego seguirá igual.");
    find(".scenario-details").hidden=false;
    name.oninput();
    name.focus();
  } catch (error) { entry=null; fail(error); }
}
