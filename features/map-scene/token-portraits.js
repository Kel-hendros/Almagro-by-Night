// El borrador vive en TokenDialogHost. La foto y los dos lienzos solo viven en el diálogo.
(function (global) {
  const ns = global.ABNMapScene = global.ABNMapScene || {};
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const meters = n => n.toLocaleString("es-AR", { maximumFractionDigits: 2 }) + " m";
  const W = 180, H = 214;

  ns.tokenPortraits = function (id, url, source, preview) {
    const { element, icon } = ns.atlasControls;
    const node = element("section", "atlas-edit-token__section token-portraits");
    const pair = element("div", "token-portraits__pair");
    const hint = element("span", "atlas-edit-token__hint");
    node.append(element("h4", "atlas-edit-token__section-label", "Retratos"), pair, hint);
    const image = new Image();
    let state, layout, model, ready = false, dead = false, failed = false;
    const controls = [create("circle", "Circular"), create("arch", "Pedestal 3D")];

    function create(kind, title) {
      const circle = kind === "circle";
      const wrap = element("div", "token-portraits__item");
      const canvas = element("canvas");
      canvas.width = W * 2;
      canvas.height = H * 2;
      canvas.setAttribute("aria-label", title + ". Arrastrá o usá las flechas para encuadrar.");
      const g = canvas.getContext("2d");
      g.scale(2, 2);
      const line = element("div", "token-portraits__controls");
      const slider = element("input");
      slider.type = "range";
      slider.min = circle ? 1 : .5;
      slider.max = 6;
      slider.step = .01;
      slider.setAttribute("aria-label", "Zoom · " + title);
      const output = element("output");
      const reset = element("button", "btn btn--ghost btn--icon");
      reset.type = "button";
      reset.title = "Restablecer " + title.toLowerCase();
      reset.setAttribute("aria-label", reset.title);
      reset.append(icon("rotate-ccw"));
      line.append(slider, output, reset);
      wrap.append(element("span", "atlas-edit-token__label", title), canvas, line);
      pair.append(wrap);
      let drag, zoom, width, height;
      const set = frame => state.set({ ...state.frames, [kind]: frame });

      function change(x, y, z) {
        const w = image.naturalWidth, h = image.naturalHeight;
        const half = circle ? Math.min(w, h) / (2 * z) : 0;
        set({ x: clamp(x, half, w-half)/w, y: clamp(y, half, h-half)/h, zoom: z });
      }
      slider.addEventListener("input", () => {
        const box = layout[kind];
        // Al acercarse a una figura entera mantener el punto donde suele estar la cara.
        const z = Number(slider.value);
        const y = circle ? box.y : box.y + (image.naturalHeight/z - box.height)*.38;
        change(box.x, y, z);
      });
      reset.addEventListener("click", () => set(undefined));
      canvas.addEventListener("pointerdown", e => {
        if (!ready || !e.isPrimary || e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, box: layout[kind] };
      });
      function pan(box, dx, dy) {
        change(box.x - dx * box.width / width, box.y - dy * box.height / height, zoom);
      }
      canvas.addEventListener("pointermove", e => {
        if (drag?.id !== e.pointerId) return;
        const factor = W / canvas.getBoundingClientRect().width;
        pan(drag.box, (e.clientX-drag.x)*factor, (e.clientY-drag.y)*factor);
      });
      canvas.addEventListener("lostpointercapture", () => { drag = null; });
      canvas.addEventListener("keydown", e => {
        const d = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[e.key];
        if (!d || !ready) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        pan(layout[kind], d[0]*step, d[1]*step);
      });

      function draw() {
        const box = layout[kind];
        const w = image.naturalWidth, h = image.naturalHeight;
        zoom = ready ? (circle ? Math.max(1,Math.min(w,h)/box.width) : h/box.height) : 1;
        const size = Math.min(81, 177/state.height, 139/state.diameter);
        width = circle ? 130 : state.diameter*size;
        height = circle ? 130 : layout.rise*size;
        const left = (W-width)/2;
        const foot = layout.thickness*size;
        const top = circle ? (H-height)/2 : 188-height-foot;
        const color = "#" + state.color.toString(16).padStart(6,"0");
        canvas.tabIndex = ready ? 0 : -1;
        canvas.classList.toggle("is-draggable", ready);
        slider.disabled = !ready;
        slider.max = Math.max(Number(slider.max),Math.ceil(zoom));
        slider.value = zoom;
        output.textContent = ready ? Math.round(zoom*100)+"%" : "—";
        reset.disabled = !state.frames[kind];
        g.clearRect(0,0,W,H);
        if (model && !circle) {
          model.draw(g,state,size,188);
        } else {
          g.save();
          g.beginPath();
          if (circle) g.arc(W/2,H/2,width/2,0,Math.PI*2);
          else g.roundRect(left,top,width,height,[width*.49,width*.49,width*.025,width*.025]);
          g.fillStyle = "#101315";
          g.fill();
          g.lineWidth = circle ? 7 : 3;
          g.strokeStyle = circle ? color : "#b99559";
          g.stroke();
          g.clip();
          if (ready) {
            const sx = width/box.width, sy = height/box.height;
            const x = W/2 - box.x*sx, y = top + height/2 - box.y*sy;
            if (source) {
              const c = layout.crop;
              g.beginPath();
              g.rect(x+c.left*sx, y+c.top*sy, c.width*sx, c.height*sy);
              g.clip();
              g.filter = "brightness("+Math.pow(layout.gain,1/2.2)+")";
            }
            g.drawImage(image,x,y,w*sx,h*sy);
          } else {
            g.textAlign = "center";
            g.fillStyle = "#ecd9b2";
            g.font = Math.min(height,width)*.55 + "px Georgia";
            g.fillText(state.name.trim()[0] || "?",W/2,top+height*.64);
          }
          g.restore();
          if (circle) return;
          const metal = g.createLinearGradient(left,0,left+width,0);
          ["#735130","#dcb877","#a27b49","#f2cd90","#72512e"].forEach((v,i)=>metal.addColorStop(i/4,v));
          g.fillStyle = metal;
          g.beginPath();
          g.roundRect(left,188-foot,width,foot+2,3);
          g.fill();
          g.fillStyle = color;
          g.fillRect(left,188-foot*.75,width,foot*.5);
        }
        g.fillStyle = "#e3d7bc";
        g.font = "12px system-ui";
        g.textAlign = "center";
        g.fillText(meters(state.height),W/2,206);
        const eye = 188-state.eye*size;
        g.strokeStyle = "#e2bf7a";
        g.beginPath();
        g.moveTo(left-13,eye);
        g.lineTo(left-3,eye);
        g.stroke();
        g.beginPath();
        g.arc(left-14,eye,2.4,0,Math.PI*2);
        g.fill();
      }
      return draw;
    }

    function render() {
      if (!state || dead) return;
      layout = state.layout(id,url,source,image.naturalWidth || 256,image.naturalHeight || 256,
        state.frames,state.height,state.diameter);
      controls.forEach(draw => draw());
      hint.textContent = (ready ? "Arrastrá cada imagen para encuadrarla" : failed ? "No se pudo cargar el retrato." : url ? "Cargando retrato…" : "Esta ficha usa iniciales.") +
        "  ·  Ojos a " + meters(state.eye);
    }
    if (url) {
      if (preview) image.crossOrigin = "anonymous";
      image.onload = async () => {
        ready = true;
        render();
        if (!preview) return;
        try {
          const mounted = await preview(id, image, W*2, H*2);
          if (dead) return mounted.dispose();
          model = mounted;
          render();
          node.dataset.preview = "3d";
        } catch (error) {
          model?.dispose();
          model = null;
          console.warn("Vista previa en lienzo", error);
          render();
        }
      };
      image.onerror = () => { failed = true; render(); };
      image.src = url;
    }
    return {
      node,
      update(next) { state = next; render(); },
      destroy() { dead = true; model?.dispose(); image.onload = image.onerror = null; },
    };
  };
})(window);
