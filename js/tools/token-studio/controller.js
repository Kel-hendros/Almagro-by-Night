import { portraitBox, drawToken, downloadToken } from "./render.js";

export function mount(root) {
  const ui = Object.fromEntries(
    [...root.querySelectorAll("[data-ts]")].map(el => [el.dataset.ts, el])
  );
  const stage = root.querySelector(".ts-marble");
  const frames = [...root.querySelectorAll("[data-frame]")];
  let selected, fullFrame, photo, box, drag;
  let request = 0;

  function paint(x = box?.dx, y = box?.dy) {
    if (photo) {
      box = portraitBox(photo.naturalWidth, photo.naturalHeight, Number(ui.zoom.value), x, y);
    }
    if (selected) {
      drawToken(ui.preview, fullFrame, photo, box);
      drawToken(ui.mini, fullFrame, photo, box);
    }
  }

  function reset() {
    drag = null;
    ui.zoom.value = "1";
    paint(0, 0);
  }

  function changePhoto(image) {
    photo = image;
    ui.status.textContent = "";
    ui.pick.hidden = !!photo;
    ui.remove.hidden = ui.controls.hidden = !photo;
    ui.preview.classList.toggle("is-loaded", !!photo);
    ui.choose.textContent = photo ? "Cambiar retrato" : "Elegir retrato";
    ui.download.textContent = photo ? "Descargar ficha" : "Descargar marco";
    ui.hint.textContent = photo ? "Arrastrá el retrato o usá las flechas." : "El mármol solo aparece en la vista previa.";
    reset();
  }

  async function loadPhoto(file) {
    if (!file) return;
    const id = ++request;
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) {
      ui.status.textContent = "Elegí una imagen JPG, PNG, WebP o AVIF.";
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (id === request && root.isConnected) changePhoto(image);
    } catch {
      if (id === request) ui.status.textContent = "No se pudo leer esa imagen. Probá con otra.";
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // Decode the full resolution PNG only when selected. A later click wins.
  let frameRequest = 0;
  async function selectFrame(button) {
    const id = ++frameRequest;
    const image = new Image();
    image.src = "js/tools/token-studio/assets/" + button.dataset.frame + ".png";
    ui.download.disabled = true;
    ui.status.textContent = "";
    try {
      await image.decode();
      if (id !== frameRequest || !root.isConnected) return;
      fullFrame = image;
      selected = button;
      frames.forEach(item => item.setAttribute("aria-pressed", String(item === selected)));
      ui.name.textContent = selected.textContent.trim();
      paint();
    } catch {
      if (id === frameRequest) {
        ui.status.textContent = "No se pudo cargar el marco " + button.textContent.trim() + ".";
      }
    } finally {
      if (id === frameRequest) ui.download.disabled = !selected;
    }
  }

  for (const button of frames) {
    button.addEventListener("click", () => selectFrame(button));
  }
  selectFrame(frames.find(item => item.getAttribute("aria-pressed") === "true") || frames[0]);

  ui.pick.addEventListener("click", () => ui.file.click());
  ui.choose.addEventListener("click", () => ui.file.click());
  ui.file.addEventListener("change", () => {
    loadPhoto(ui.file.files[0]);
    ui.file.value = "";
  });
  ui.remove.addEventListener("click", () => {
    request++;
    changePhoto(null);
  });
  ui.zoom.addEventListener("input", () => paint());
  ui.reset.addEventListener("click", reset);
  root.addEventListener("dragover", event => {
    event.preventDefault();
    stage.classList.add("is-dragging");
  });
  root.addEventListener("dragleave", event => {
    if (!root.contains(event.relatedTarget)) stage.classList.remove("is-dragging");
  });
  root.addEventListener("drop", event => {
    event.preventDefault();
    stage.classList.remove("is-dragging");
    loadPhoto(event.dataTransfer.files[0]);
  });

  ui.preview.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    if (!photo) return ui.file.click();
    ui.preview.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, box };
  });
  ui.preview.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const side = ui.preview.getBoundingClientRect().width;
    paint(drag.box.dx + (event.clientX - drag.x) / side, drag.box.dy + (event.clientY - drag.y) / side);
  });
  ui.preview.addEventListener("lostpointercapture", () => { drag = null; });
  ui.preview.addEventListener("keydown", event => {
    if (!photo && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      return ui.file.click();
    }
    if (!photo || !event.key.startsWith("Arrow")) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.04 : 0.005;
    paint(box.dx + step * ((event.key === "ArrowRight") - (event.key === "ArrowLeft")),
          box.dy + step * ((event.key === "ArrowDown") - (event.key === "ArrowUp")));
  });
  ui.download.addEventListener("click", () => {
    try {
      downloadToken(ui.preview, Number(ui.size.value), (photo ? "Ficha-" : "Marco-") + selected.dataset.frame);
    } catch {
      ui.status.textContent = "No se pudo exportar el PNG. Probá de nuevo con una imagen local.";
    }
  });
}
