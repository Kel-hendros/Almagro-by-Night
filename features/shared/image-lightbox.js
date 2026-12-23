(function initImageLightbox(global) {
  const root = (global.ABNShared = global.ABNShared || {});
  const lightboxState = createLightboxState();

  function createLightboxState() {
    return {
      overlay: null,
      stage: null,
      image: null,
      zoomInBtn: null,
      zoomOutBtn: null,
      zoomLabel: null,
      closeBtn: null,
      isOpen: false,
      scale: 1,
      minScale: 1,
      maxScale: 5,
      offsetX: 0,
      offsetY: 0,
      dragging: false,
      pointerId: null,
      dragStartX: 0,
      dragStartY: 0,
      dragOriginX: 0,
      dragOriginY: 0,
      resizeHandler: null,
    };
  }

  function ensureLightboxDom() {
    if (lightboxState.overlay) return;

    const overlay = document.createElement("dialog");
    overlay.className = "image-lightbox-overlay";
    overlay.setAttribute("aria-label", "Imagen ampliada");
    overlay.innerHTML = `
      <div class="image-lightbox-shell">
        <div class="image-lightbox-toolbar">
          <div class="image-lightbox-zoom-group">
            <button type="button" class="btn btn--ghost image-lightbox-zoom-out" aria-label="Alejar">
              <i data-lucide="minus"></i>
            </button>
            <span class="image-lightbox-zoom-label">100%</span>
            <button type="button" class="btn btn--ghost image-lightbox-zoom-in" aria-label="Acercar">
              <i data-lucide="plus"></i>
            </button>
          </div>
          <button type="button" class="btn-modal-close image-lightbox-close" aria-label="Cerrar imagen" autofocus>
            <i data-lucide="x"></i>
          </button>
        </div>
        <div class="image-lightbox-stage">
          <img class="image-lightbox-image" alt="Imagen ampliada">
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    lightboxState.overlay = overlay;
    lightboxState.stage = overlay.querySelector(".image-lightbox-stage");
    lightboxState.image = overlay.querySelector(".image-lightbox-image");
    lightboxState.zoomInBtn = overlay.querySelector(".image-lightbox-zoom-in");
    lightboxState.zoomOutBtn = overlay.querySelector(".image-lightbox-zoom-out");
    lightboxState.zoomLabel = overlay.querySelector(".image-lightbox-zoom-label");
    lightboxState.closeBtn = overlay.querySelector(".image-lightbox-close");

    lightboxState.zoomInBtn?.addEventListener("click", () => setLightboxScale(lightboxState.scale + 0.25));
    lightboxState.zoomOutBtn?.addEventListener("click", () => setLightboxScale(lightboxState.scale - 0.25));
    lightboxState.closeBtn?.addEventListener("click", () => closeImageLightbox());
    overlay.addEventListener("keydown", event => {
      if (event.key === "Escape") event.stopPropagation();
    });
    overlay.addEventListener("cancel", event => {
      event.preventDefault();
      closeImageLightbox();
    });

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        closeImageLightbox();
      }
    });

    lightboxState.stage?.addEventListener(
      "wheel",
      (event) => {
        if (!lightboxState.isOpen) return;
        event.preventDefault();
        const nextScale = lightboxState.scale + (event.deltaY < 0 ? 0.2 : -0.2);
        setLightboxScale(nextScale);
      },
      { passive: false }
    );

    lightboxState.stage?.addEventListener("pointerdown", onLightboxPointerDown);
    lightboxState.stage?.addEventListener("pointermove", onLightboxPointerMove);
    lightboxState.stage?.addEventListener("pointerup", onLightboxPointerUp);
    lightboxState.stage?.addEventListener("pointercancel", onLightboxPointerUp);

    if (global.lucide?.createIcons) {
      global.lucide.createIcons({ nodes: [overlay] });
    }
  }

  function clampLightboxOffsets() {
    const stage = lightboxState.stage;
    const image = lightboxState.image;
    if (!stage || !image) return;

    const stageRect = stage.getBoundingClientRect();
    const baseWidth = image.offsetWidth || 0;
    const baseHeight = image.offsetHeight || 0;

    const maxOffsetX = Math.max(0, (baseWidth * lightboxState.scale - stageRect.width) / 2);
    const maxOffsetY = Math.max(0, (baseHeight * lightboxState.scale - stageRect.height) / 2);

    lightboxState.offsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, lightboxState.offsetX));
    lightboxState.offsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, lightboxState.offsetY));
  }

  function renderLightboxTransform() {
    const image = lightboxState.image;
    if (!image) return;

    clampLightboxOffsets();
    image.style.transform = `translate(${lightboxState.offsetX}px, ${lightboxState.offsetY}px) scale(${lightboxState.scale})`;
    image.classList.toggle("is-draggable", lightboxState.scale > 1.01);

    if (lightboxState.zoomLabel) {
      lightboxState.zoomLabel.textContent = `${Math.round(lightboxState.scale * 100)}%`;
    }
    if (lightboxState.zoomOutBtn) {
      lightboxState.zoomOutBtn.disabled = lightboxState.scale <= lightboxState.minScale;
    }
    if (lightboxState.zoomInBtn) {
      lightboxState.zoomInBtn.disabled = lightboxState.scale >= lightboxState.maxScale;
    }
  }

  function resetLightboxView() {
    lightboxState.scale = 1;
    lightboxState.offsetX = 0;
    lightboxState.offsetY = 0;
    renderLightboxTransform();
  }

  function setLightboxScale(nextScale) {
    lightboxState.scale = Math.max(lightboxState.minScale, Math.min(lightboxState.maxScale, nextScale));
    if (lightboxState.scale <= 1.01) {
      lightboxState.offsetX = 0;
      lightboxState.offsetY = 0;
    }
    renderLightboxTransform();
  }

  function onLightboxPointerDown(event) {
    if (!lightboxState.isOpen || lightboxState.scale <= 1.01) return;
    if (event.button !== 0) return;

    lightboxState.dragging = true;
    lightboxState.pointerId = event.pointerId;
    lightboxState.dragStartX = event.clientX;
    lightboxState.dragStartY = event.clientY;
    lightboxState.dragOriginX = lightboxState.offsetX;
    lightboxState.dragOriginY = lightboxState.offsetY;
    lightboxState.stage?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }

  function onLightboxPointerMove(event) {
    if (!lightboxState.dragging || event.pointerId !== lightboxState.pointerId) return;

    lightboxState.offsetX = lightboxState.dragOriginX + (event.clientX - lightboxState.dragStartX);
    lightboxState.offsetY = lightboxState.dragOriginY + (event.clientY - lightboxState.dragStartY);
    renderLightboxTransform();
  }

  function onLightboxPointerUp(event) {
    if (event.pointerId !== lightboxState.pointerId) return;

    lightboxState.dragging = false;
    lightboxState.pointerId = null;
    lightboxState.stage?.releasePointerCapture?.(event.pointerId);
  }

  function closeImageLightbox() {
    if (!lightboxState.isOpen) return;

    lightboxState.isOpen = false;
    lightboxState.dragging = false;
    lightboxState.pointerId = null;
    lightboxState.overlay.close();
    if (lightboxState.image) {
      lightboxState.image.removeAttribute("src");
      lightboxState.image.style.transform = "";
    }

    if (lightboxState.resizeHandler) {
      global.removeEventListener("resize", lightboxState.resizeHandler);
      lightboxState.resizeHandler = null;
    }
  }

  function openImageLightbox(src) {
    const imageUrl = String(src || "").trim();
    if (!imageUrl) return;

    ensureLightboxDom();
    if (!lightboxState.overlay || !lightboxState.image) return;

    closeImageLightbox();

    lightboxState.isOpen = true;
    lightboxState.overlay.showModal();
    resetLightboxView();
    lightboxState.image.src = imageUrl;

    lightboxState.resizeHandler = () => {
      if (lightboxState.isOpen) {
        renderLightboxTransform();
      }
    };
    global.addEventListener("resize", lightboxState.resizeHandler);
  }

  function bind(image) {
    if (!image || image.closest("a, button")) return;
    image.classList.add("zoomable-image");
    image.tabIndex = 0;
    image.setAttribute("role", "button");
    image.setAttribute("aria-haspopup", "dialog");
    image.setAttribute("aria-label", image.alt ? "Ampliar imagen · " + image.alt : "Ampliar imagen");
    const open = () => openImageLightbox(image.currentSrc || image.getAttribute("src"));
    image.addEventListener("click", open);
    image.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
  }

  root.imageLightbox = { bind, close: closeImageLightbox };
})(window);
