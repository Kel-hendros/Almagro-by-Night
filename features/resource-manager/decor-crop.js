// Coordenadas en píxeles del original. La escala de la vista previa no afecta al PNG.
(function (global) {
  function canvasFor(image, box) {
    const canvas = document.createElement("canvas");
    canvas.width = box.right - box.left;
    canvas.height = box.bottom - box.top;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, -box.left, -box.top);
    return canvas;
  }

  // Mantener incluso los píxeles semitransparentes de sombras y contornos.
  function visibleBounds(image, full) {
    const canvas = canvasFor(image, full);
    const { width, height } = canvas;
    const ctx = canvas.getContext("2d");
    let left = width, top = height, right = 0, bottom = 0;
    for (let row = 0; row < height; row += 128) {
      const { data } = ctx.getImageData(0, row, width, Math.min(128, height - row));
      for (let i = 3; i < data.length; i += 4) {
        if (!data[i]) continue;
        const pixel = (i - 3) / 4;
        const x = pixel % width;
        const y = row + Math.floor(pixel / width);
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y + 1);
      }
    }
    canvas.width = 0;
    return right ? { left, top, right, bottom } : null;
  }

  function createCrop(dialog, onChange) {
    const image = dialog.querySelector(".ct-crop-image img");
    const frame = image.parentElement;
    const selection = frame.querySelector(".ct-crop-box");
    const trim = dialog.querySelector('[data-crop="trim"]');
    const reset = dialog.querySelector('[data-crop="reset"]');
    const label = dialog.querySelector(".ct-crop-size");
    const hint = dialog.querySelector(".ct-crop-hint");
    const help = "Arrastrá los bordes para ajustar el recorte o el centro para moverlo.";
    let box, full, drag, bounds, source;
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

    function draw(next) {
      box = next;
      const width = box.right - box.left;
      const height = box.bottom - box.top;
      const changed = width !== full.right || height !== full.bottom;
      selection.style.inset = [
        box.top / full.bottom, 1 - box.right / full.right,
        1 - box.bottom / full.bottom, box.left / full.right,
      ].map((n) => (100 * n) + "%").join(" ");
      label.textContent = width + " × " + height + " px";
      reset.disabled = !changed;
      hint.textContent = help;
      onChange(changed);
    }

    function adjust(edge, start, dx, dy) {
      const next = { ...start };
      if (edge === "move") {
        dx = clamp(dx, -start.left, full.right - start.right);
        dy = clamp(dy, -start.top, full.bottom - start.bottom);
        next.left += dx;
        next.right += dx;
        next.top += dy;
        next.bottom += dy;
      } else {
        if (edge.includes("w")) next.left = clamp(start.left + dx, 0, start.right - 1);
        if (edge.includes("e")) next.right = clamp(start.right + dx, start.left + 1, full.right);
        if (edge.includes("n")) next.top = clamp(start.top + dy, 0, start.bottom - 1);
        if (edge.includes("s")) next.bottom = clamp(start.bottom + dy, start.top + 1, full.bottom);
      }
      draw(next);
    }

    const edges = { n: "superior", s: "inferior", e: "derecho", w: "izquierdo",
      nw: "superior izquierdo", ne: "superior derecho", sw: "inferior izquierdo", se: "inferior derecho" };
    for (const [edge, name] of Object.entries(edges)) {
      const handle = document.createElement("button");
      handle.type = "button";
      handle.dataset.edge = edge;
      handle.setAttribute("aria-label", "Ajustar borde " + name + " con las flechas");
      handle.style.left = edge.includes("w") ? "0" : edge.includes("e") ? "100%" : "50%";
      handle.style.top = edge.includes("n") ? "0" : edge.includes("s") ? "100%" : "50%";
      handle.style.cursor = edge + "-resize";
      selection.append(handle);
    }
    selection.onkeydown = (event) => {
      const step = event.shiftKey ? 10 : 1;
      const delta = { ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0] }[event.key];
      if (!delta) return;
      event.preventDefault();
      adjust(event.target.dataset.edge, box, ...delta);
    };
    selection.onpointerdown = (event) => {
      if (event.button !== 0 || drag) return;
      event.preventDefault();
      selection.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, box,
        edge: event.target.dataset.edge || "move", rect: image.getBoundingClientRect() };
    };
    selection.onpointermove = (event) => {
      if (drag?.id !== event.pointerId) return;
      adjust(drag.edge, drag.box, Math.round((event.clientX - drag.x) * full.right / drag.rect.width),
        Math.round((event.clientY - drag.y) * full.bottom / drag.rect.height));
    };
    selection.onlostpointercapture = () => { drag = null; };
    reset.onclick = () => draw(full);
    trim.onclick = () => {
      try {
        bounds ??= visibleBounds(image, full);
        if (!bounds) {
          hint.textContent = "La imagen es completamente transparente.";
          return;
        }
        draw(bounds);
        if (reset.disabled) hint.textContent = "La imagen ya ocupa todo el espacio.";
      } catch {
        hint.textContent = "No se pudieron detectar los márgenes. Ajustá los bordes a mano.";
      }
    };

    function clear() {
      source = null;
      drag = box = full = bounds = null;
      frame.hidden = true;
      image.removeAttribute("src");
      trim.disabled = reset.disabled = true;
      label.textContent = "";
    }

    async function load(url) {
      clear();
      const request = source = {};
      hint.textContent = "Cargando imagen…";
      image.crossOrigin = "anonymous";
      image.src = url;
      try {
        await image.decode();
        if (request !== source) return;
        const { naturalWidth: right, naturalHeight: bottom } = image;
        if (!right || !bottom) throw new Error();
        full = { left: 0, top: 0, right, bottom };
        frame.style.setProperty("--ratio", right / bottom);
        frame.hidden = false;
        trim.disabled = false;
        draw(full);
      } catch {
        if (request === source) hint.textContent = "No se pudo abrir la imagen para recortarla.";
      }
    }

    async function exportFile() {
      const canvas = canvasFor(image, box);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("No se pudo generar el PNG.");
      return new File([blob], "recorte.png", { type: "image/png" });
    }
    return { load, clear, exportFile };
  }

  global.ABNDecorCrop = { create: createCrop };
})(window);
