// features/resource-manager/resource-manager.js — Gestión de Recursos (Templates + Decorados)

(function () {
  const state = {
    templates: [],
    decorAssets: [],
    user: null,
    currentChronicleId: null,
    templateFilter: null,
    templateTagFilter: null,
    templateTagFilterLabel: "",
    templateEdit: {
      data: {},
      type: "npc",
      tags: [],
      groups: null,
      tagComposerOpen: false,
    },
    decorEditTags: [],
    decorEditTagComposerOpen: false,
  };
  const CHRONICLE_STORAGE_LIMIT_REACHED_MESSAGE =
    "Has alcanzado el límite de almacenamiento de esta Crónica.\nPuedes borrar elementos que ya no utilices para liberar espacio o pasar a un plan superior para aumentar tu límite.";

  let lists = {};
  let modalTemplate = null;
  let currentTemplateMeta = { readonly: false, canDelete: false, name: "" };

  function getTagSystem() {
    return window.ABNShared?.tags || null;
  }

  function formatTagLabel(rawTag) {
    const tagSystem = getTagSystem();
    if (tagSystem?.formatLabel) {
      return tagSystem.formatLabel(rawTag, { displayMode: "title" });
    }
    return String(rawTag || "").trim();
  }

  function renderTagMarkup(tags) {
    if (!Array.isArray(tags) || !tags.length) {
      return '<span class="ct-decor-no-tags">Sin tags</span>';
    }

    return tags
      .map((tag) => `<span class="abn-tag">${escapeHtml(formatTagLabel(tag))}</span>`)
      .join("");
  }

  // --- Initialization ---
  function init({ host, chronicleId, currentUserId }) {
    state.user = { id: currentUserId };
    state.currentChronicleId = chronicleId;
    lists = {
      templates: host.querySelector("#templates-list"),
      decor: host.querySelector("#decor-list"),
    };
    modalTemplate = host.querySelector("#modal-template");
    window.lucide?.createIcons({ nodes: [host] });
    setupSearch();
    setupModalListeners();
    setupDecorListeners();
    const loaded = new Set();
    return (section) => {
      if (!loaded.has(section)) {
        loaded.add(section);
        if (section === "templates") void loadTemplates();
        else void loadDecorAssets();
      }
      host.querySelectorAll(".app-tab-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === `view-${section}`);
      });
    };
  }

  // --- Search / Filter ---
  function setupSearch() {
    const searchTemplates = document.getElementById("search-templates");
    const searchDecor = document.getElementById("search-decor");
    const filterSystem = document.getElementById("filter-templates-system");
    const filterUser = document.getElementById("filter-templates-user");

    if (searchTemplates) {
      searchTemplates.addEventListener("input", () => renderTemplates());
    }
    if (searchDecor) {
      searchDecor.addEventListener("input", () => renderDecorAssets());
    }
    if (filterSystem) {
      filterSystem.addEventListener("click", () => {
        toggleTemplateFilter("system");
      });
    }
    if (filterUser) {
      filterUser.addEventListener("click", () => {
        toggleTemplateFilter("user");
      });
    }
    syncTemplateFilterButtons();
  }

  function matchesSearch(query, name, tags) {
    if (!query) return true;
    const q = query.toLowerCase();
    if (name.toLowerCase().includes(q)) return true;
    if (Array.isArray(tags) && tags.some((t) => t.toLowerCase().includes(q))) return true;
    return false;
  }

  // =============================================
  // TEMPLATES
  // =============================================
  async function loadTemplates() {
    if (!state.user?.id) {
      state.templates = [];
      lists.templates.innerHTML = "<p>No se pudo resolver tu usuario.</p>";
      return;
    }
    lists.templates.innerHTML = "<p>Cargando...</p>";
    const { data, error } = await supabase
      .from("templates")
      .select("*")
      .eq("type", "npc")
      .or(`user_id.eq.${state.user.id},is_system.eq.true`)
      .order("name");

    if (error) {
      console.error(error);
      lists.templates.innerHTML =
        '<p class="error">Error al cargar arquetipos</p>';
      return;
    }

    state.templates = data || [];
    renderTemplates();
  }

  function renderTemplates() {
    if (state.templates.length === 0) {
      renderTemplateTagFilters([]);
      lists.templates.innerHTML = "<p>No hay arquetipos creados.</p>";
      return;
    }

    const scopedTemplates = state.templates.filter((tpl) =>
      matchesTemplateFilter(tpl) && matchesTemplateSearch(tpl)
    );
    renderTemplateTagFilters(scopedTemplates);

    const filtered = scopedTemplates.filter((tpl) => matchesTemplateTagFilter(tpl));

    if (filtered.length === 0) {
      lists.templates.innerHTML = "<p>Sin resultados para esta búsqueda.</p>";
      return;
    }

    lists.templates.innerHTML = "";
    // Sort: system templates first, then user templates
    const sorted = [...filtered].sort((a, b) => {
      if (a.is_system && !b.is_system) return -1;
      if (!a.is_system && b.is_system) return 1;
      return (a.name || "").localeCompare(b.name || "");
    });

    sorted.forEach((tpl) => {
      const card = document.createElement("div");
      const isSystem = !!tpl.is_system;
      card.className =
        "ct-card ct-card--interactive" + (isSystem ? " ct-card--system" : "");
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute(
        "aria-label",
        `${isSystem ? "Ver" : "Editar"} arquetipo ${tpl.name || ""}`.trim()
      );

      const tags = Array.isArray(tpl.data?.tags) ? tpl.data.tags : [];
      const tagsHtml = renderTagMarkup(tags);

      const typeBadge = isSystem
        ? '<span class="ct-template-type ct-template-type--system">Sistema</span>'
        : '<span class="ct-template-type">PNJ</span>';

      card.innerHTML = `
        <div class="ct-card-header">
          <h3>${escapeHtml(tpl.name)}</h3>
          ${typeBadge}
        </div>
        <div class="ct-decor-tags">${tagsHtml}</div>
      `;

      const openCard = () => openTemplateModal(tpl, { readonly: isSystem });
      card.addEventListener("click", openCard);
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openCard();
        }
      });

      lists.templates.appendChild(card);
    });
  }

  async function deleteTemplate(id) {
    const { error } = await supabase
      .from("templates")
      .delete()
      .eq("id", id)
      .eq("user_id", state.user.id);
    if (error) {
      alert("Error al eliminar: " + error.message);
    } else {
      await loadTemplates();
    }
  }

  function matchesTemplateFilter(tpl) {
    if (!state.templateFilter) return true;
    if (state.templateFilter === "system") return !!tpl?.is_system;
    if (state.templateFilter === "user") return !tpl?.is_system;
    return true;
  }

  function matchesTemplateSearch(tpl) {
    const query = (document.getElementById("search-templates")?.value || "").trim();
    return matchesSearch(query, tpl?.name || "", tpl?.data?.tags);
  }

  function matchesTemplateTagFilter(tpl) {
    if (!state.templateTagFilter) return true;
    const tags = getNormalizedTemplateTags(tpl);
    return tags.some((tag) => tag.key === state.templateTagFilter);
  }

  function toggleTemplateFilter(filterKey) {
    if (filterKey !== "system" && filterKey !== "user") {
      return;
    }
    state.templateFilter = state.templateFilter === filterKey ? null : filterKey;
    syncTemplateFilterButtons();
    renderTemplates();
  }

  function syncTemplateFilterButtons() {
    ["system", "user"].forEach((key) => {
      const button = document.querySelector(`.ct-filter-btn[data-filter="${key}"]`);
      if (!button) return;
      const enabled = state.templateFilter === key;
      button.classList.toggle("is-active", enabled);
      button.setAttribute("aria-pressed", enabled ? "true" : "false");
    });
  }

  function toggleTemplateTagFilter(tagKey, tagLabel) {
    if (!tagKey) return;
    if (state.templateTagFilter === tagKey) {
      state.templateTagFilter = null;
      state.templateTagFilterLabel = "";
    } else {
      state.templateTagFilter = tagKey;
      state.templateTagFilterLabel = tagLabel || tagKey;
    }
    renderTemplates();
  }

  function renderTemplateTagFilters(baseTemplates) {
    const container = document.getElementById("template-tags-filters");
    const tagSystem = getTagSystem();
    if (!container || !tagSystem) return;

    const tagStats = tagSystem.collectStats(baseTemplates, {
      getTags: (tpl) => tpl?.data?.tags,
      selectedTag: state.templateTagFilter,
      selectedLabel: state.templateTagFilterLabel,
    });

    tagSystem.renderFilterBar({
      container,
      stats: tagStats,
      selectedTag: state.templateTagFilter,
      onToggle: (key, label) => toggleTemplateTagFilter(key, label),
      displayMode: "title",
    });
  }

  function getNormalizedTemplateTags(tpl) {
    const tagSystem = getTagSystem();
    if (tagSystem?.getTagObjects) {
      return tagSystem.getTagObjects(tpl?.data?.tags);
    }

    const tags = Array.isArray(tpl?.data?.tags) ? tpl.data.tags : [];
    return tags
      .map((tag) => ({ key: String(tag || "").trim().toLowerCase(), label: String(tag || "").trim() }))
      .filter((tag) => tag.key);
  }

  // --- TEMPLATE MODAL ---
  let currentTemplateId = null;

  function openTemplateModal(tpl = null, opts = {}) {
    const readonly = !!opts.readonly;
    const containerId = "tpl-stats-container";
    const containerEl = document.getElementById(containerId);
    const modal = document.getElementById("modal-template");
    const modalInner = modal.querySelector(".ct-modal");

    if (!containerEl) {
      console.error("Template container not found: " + containerId);
      return;
    }
    containerEl.innerHTML = "";

    // Read-only class toggle
    modalInner.classList.toggle("ct-modal--readonly", readonly);
    currentTemplateMeta = {
      readonly,
      canDelete: !!(tpl && tpl.id && !readonly && !tpl.is_system),
      name: tpl?.name || "",
    };

    currentTemplateId = tpl ? tpl.id : null;
    document.getElementById("tpl-id").value = currentTemplateId || "";
    document.getElementById("tpl-name").value = tpl ? tpl.name : "";
    document.getElementById("tpl-notes").value =
      tpl && tpl.data ? tpl.data.notes || "" : "";

    // Modal title
    document.getElementById("modal-template-title").textContent =
      readonly ? (tpl ? tpl.name : "Arquetipo") : (tpl ? "Editar arquetipo" : "Nuevo arquetipo");

    // Hide/show save button
    const saveBtn = modal.querySelector('button[type="submit"]');
    if (saveBtn) saveBtn.classList.toggle("hidden", readonly);

    // Show duplicate button only when viewing an existing template
    const dupBtn = document.getElementById("btn-duplicate-template");
    if (dupBtn) dupBtn.classList.toggle("hidden", !tpl);

    const deleteBtn = document.getElementById("btn-delete-template");
    if (deleteBtn) {
      deleteBtn.classList.toggle("hidden", !currentTemplateMeta.canDelete);
      deleteBtn.textContent = "Eliminar";
    }

    // Change cancel button text
    const cancelBtn = document.getElementById("btn-cancel-template");
    if (cancelBtn) cancelBtn.textContent = readonly ? "Cerrar" : "Cancelar";

    // Determine type
    state.templateEdit.type =
      tpl && tpl.type
        ? tpl.type
        : tpl && tpl.data && tpl.data.type
        ? tpl.data.type
        : "npc";

    // Initialize tags
    state.templateEdit.tags = (tpl && tpl.data && tpl.data.tags) ? [...tpl.data.tags] : [];
    state.templateEdit.tagComposerOpen = false;
    renderTagsInput();

    // Initialize edit data and groups from template or definitions
    state.templateEdit.data = {};
    const defs = window.TEMPLATE_DEFINITIONS[state.templateEdit.type] || window.TEMPLATE_DEFINITIONS.npc;

    if (tpl && tpl.data && tpl.data.groups && tpl.data.groups.length) {
      // Use the template's own groups (supports custom abilities)
      state.templateEdit.groups = JSON.parse(JSON.stringify(tpl.data.groups));
    } else {
      // New template: use TEMPLATE_DEFINITIONS as skeleton
      state.templateEdit.groups = JSON.parse(JSON.stringify(defs.groups));
    }

    state.templateEdit.groups.forEach((g) => {
      g.fields.forEach((f) => {
        state.templateEdit.data[f.name] = f.value;
      });
    });

    // Type Selector
    const typeWrap = document.getElementById("tpl-type-container");
    if (typeWrap) {
      typeWrap.innerHTML = "";

      const typeSelect = document.createElement("select");
      typeSelect.id = "tpl-type-select";
      typeSelect.className = "ct-select";
      typeSelect.setAttribute("aria-label", "Tipo de arquetipo");

      Object.keys(window.TEMPLATE_DEFINITIONS).forEach((key) => {
        const opt = document.createElement("option");
        opt.value = key;
        opt.textContent = key.toUpperCase();
        if (key === state.templateEdit.type) opt.selected = true;
        typeSelect.appendChild(opt);
      });

      typeSelect.addEventListener("change", (e) => {
        state.templateEdit.type = e.target.value;
        // Switching type resets to TEMPLATE_DEFINITIONS skeleton
        const newDefs = window.TEMPLATE_DEFINITIONS[e.target.value] || window.TEMPLATE_DEFINITIONS.npc;
        state.templateEdit.groups = JSON.parse(JSON.stringify(newDefs.groups));
        state.templateEdit.data = {};
        state.templateEdit.groups.forEach((g) => {
          g.fields.forEach((f) => {
            state.templateEdit.data[f.name] = f.value;
          });
        });
        renderTemplateForm(containerEl);
      });

      typeWrap.appendChild(typeSelect);
    }

    renderTemplateForm(containerEl);
    modal.classList.remove("hidden");
  }

  function renderTemplateForm(container) {
    let formDiv = container.querySelector(".ct-form-content");
    if (!formDiv) {
      formDiv = document.createElement("div");
      formDiv.className = "ct-form-content";
      container.appendChild(formDiv);
    }
    formDiv.innerHTML = "";

    const groups = state.templateEdit.groups || [];

    groups.forEach((group) => {
      const fieldset = document.createElement("fieldset");
      fieldset.className = "ae-group-fieldset";

      const legend = document.createElement("legend");
      legend.textContent = group.name;
      fieldset.appendChild(legend);

      const grid = document.createElement("div");
      grid.className = "ae-stat-grid-3col";

      const byType = {};
      group.fields.forEach((f) => {
        if (!byType[f.type]) byType[f.type] = [];
        byType[f.type].push(f);
      });

      Object.keys(byType).forEach((typeName) => {
        const col = document.createElement("div");
        col.className = "ae-stat-col";

        const h4 = document.createElement("h4");
        h4.textContent = typeName;
        col.appendChild(h4);

        byType[typeName].forEach((field) => {
          const row = document.createElement("div");
          row.className = "ae-stat-row";

          const label = document.createElement("span");
          label.className = "stat-label";
          label.textContent = field.name;

          const valSpan = document.createElement("span");
          valSpan.className = "stat-val editable-stat";

          let val = state.templateEdit.data[field.name];
          if (val === undefined) val = field.value || 0;
          state.templateEdit.data[field.name] = val;

          valSpan.textContent = val;
          valSpan.dataset.stat = field.name;

          valSpan.addEventListener("click", () => {
            const currentInt = parseInt(valSpan.textContent) || 0;
            if (window.AE_Picker) {
              window.AE_Picker.open(valSpan, currentInt, (newVal) => {
                valSpan.textContent = newVal;
                state.templateEdit.data[field.name] = newVal;
              });
            } else {
              const manual = prompt(field.name, currentInt);
              if (manual !== null) {
                valSpan.textContent = manual;
                state.templateEdit.data[field.name] = parseInt(manual);
              }
            }
          });

          row.appendChild(label);
          row.appendChild(valSpan);
          col.appendChild(row);
        });
        grid.appendChild(col);
      });
      fieldset.appendChild(grid);
      formDiv.appendChild(fieldset);
    });
  }

  function renderTagsInput() {
    const container = document.getElementById("tpl-tags-container");
    const tagSystem = getTagSystem();
    if (!container || !tagSystem) return;

    tagSystem.renderEditor({
      container,
      tags: state.templateEdit.tags,
      composerOpen: state.templateEdit.tagComposerOpen,
      editable: true,
      displayMode: "title",
      placeholder: "Nuevo tag",
      onComposerToggle: (isOpen) => {
        state.templateEdit.tagComposerOpen = isOpen;
        renderTagsInput();
      },
      onChange: (nextTags) => {
        state.templateEdit.tags = nextTags;
        state.templateEdit.tagComposerOpen = false;
        renderTagsInput();
      },
    });
  }

  async function saveTemplate() {
    const id = document.getElementById("tpl-id").value;
    const name = document.getElementById("tpl-name").value;
    const notes = document.getElementById("tpl-notes").value;

    if (!name) {
      alert("El nombre es requerido");
      return;
    }

    const type = state.templateEdit.type || "npc";
    const groups = JSON.parse(JSON.stringify(state.templateEdit.groups || []));

    groups.forEach((group) => {
      group.fields.forEach((field) => {
        let val = state.templateEdit.data[field.name];
        if (val === undefined) val = field.value || 0;
        field.value = val;
      });
    });

    const maxHealth =
      state.templateEdit.data["Salud máxima"] ||
      state.templateEdit.data["Salud"] ||
      7;

    const payload = {
      user_id: state.user.id,
      name: name,
      type: type,
      data: {
        maxHealth: maxHealth,
        groups: groups,
        notes: notes,
        tags: state.templateEdit.tags || [],
      },
    };

    let error;
    if (id) {
      const res = await supabase
        .from("templates")
        .update(payload)
        .eq("id", id)
        .eq("user_id", state.user.id);
      error = res.error;
    } else {
      const res = await supabase.from("templates").insert(payload);
      error = res.error;
    }

    if (error) {
      alert("Error al guardar arquetipo: " + error.message);
    } else {
      document.getElementById("modal-template").classList.add("hidden");
      await loadTemplates();
    }
  }

  function duplicateCurrentTemplate() {
    const name = document.getElementById("tpl-name").value;
    const notes = document.getElementById("tpl-notes").value;

    // Clone current groups with their actual values
    const clonedGroups = JSON.parse(JSON.stringify(state.templateEdit.groups || []));
    clonedGroups.forEach((g) => {
      g.fields.forEach((f) => {
        const val = state.templateEdit.data[f.name];
        if (val !== undefined) f.value = val;
      });
    });

    // Build a fake template object from current modal state
    const fakeTpl = {
      id: null,
      type: state.templateEdit.type || "npc",
      name: name ? name + " (copia)" : "Copia",
      data: {
        notes: notes,
        tags: [...(state.templateEdit.tags || [])],
        groups: clonedGroups,
      },
    };

    // Open as a new editable template (no id = insert on save)
    openTemplateModal(fakeTpl);
  }

  async function handleDeleteCurrentTemplate() {
    if (!currentTemplateId || !currentTemplateMeta.canDelete) return;
    const confirmed = confirm(
      `¿Eliminar arquetipo "${currentTemplateMeta.name}"? Esta acción no se puede deshacer.`
    );
    if (!confirmed) return;

    modalTemplate?.classList.add("hidden");
    await deleteTemplate(currentTemplateId);
  }

  // =============================================
  // DECORADOS (Design Assets)
  // =============================================

  function getAssetPublicUrl(imagePath) {
    if (!imagePath) return "";
    const { data } = supabase.storage
      .from("encounter-assets")
      .getPublicUrl(imagePath);
    return data?.publicUrl || "";
  }

  async function loadDecorAssets() {
    if (!state.user?.id) {
      state.decorAssets = [];
      if (lists.decor) lists.decor.innerHTML = "<p>No se pudo resolver tu usuario.</p>";
      return;
    }
    if (lists.decor) lists.decor.innerHTML = "<p>Cargando...</p>";

    let data = [];
    let error = null;
    if (state.currentChronicleId) {
      const scoped = await supabase
        .from("encounter_design_assets")
        .select("*")
        .eq("chronicle_id", state.currentChronicleId)
        .order("created_at", { ascending: false });
      if (scoped.error) {
        error = scoped.error;
      } else {
        data = scoped.data || [];
      }

      const legacy = await supabase
        .from("encounter_design_assets")
        .select("*")
        .is("chronicle_id", null)
        .eq("owner_user_id", state.user.id)
        .order("created_at", { ascending: false });
      if (!legacy.error && Array.isArray(legacy.data) && legacy.data.length) {
        data = [...data, ...legacy.data];
      }
    } else {
      const all = await supabase
        .from("encounter_design_assets")
        .select("*")
        .order("created_at", { ascending: false });
      data = all.data || [];
      error = all.error || null;
    }

    if (error) {
      console.error(error);
      if (lists.decor) lists.decor.innerHTML = '<p class="error">Error al cargar decorados</p>';
      return;
    }

    state.decorAssets = data || [];
    renderDecorAssets();
  }

  function renderDecorAssets() {
    if (!lists.decor) return;

    if (state.decorAssets.length === 0) {
      lists.decor.innerHTML = "<p>No hay decorados subidos.</p>";
      return;
    }

    const query = (document.getElementById("search-decor")?.value || "").trim();
    const filtered = state.decorAssets.filter((asset) =>
      matchesSearch(query, asset.name || "", asset.tags)
    );

    if (filtered.length === 0) {
      lists.decor.innerHTML = "<p>Sin resultados para esta búsqueda.</p>";
      return;
    }

    lists.decor.innerHTML = "";
    filtered.forEach((asset) => {
      const card = document.createElement("div");
      card.className = "ct-card ct-card--decor";

      const imgUrl = getAssetPublicUrl(asset.image_path);
      const tags = Array.isArray(asset.tags) ? asset.tags : [];
      const tagsHtml = renderTagMarkup(tags);
      const isOwner = asset.owner_user_id === state.user?.id;

      card.innerHTML = `
        <div class="ct-decor-thumb-wrap">
          <img class="ct-decor-thumb" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(asset.name)}" loading="lazy">
        </div>
        <div class="ct-decor-info">
          <h3>${escapeHtml(asset.name)}</h3>
          ${asset.length_meters > 0 ? `<p class="ct-decor-measure">Lado mayor · ${asset.length_meters.toLocaleString("es-AR", { maximumFractionDigits: asset.length_meters < 0.01 ? 4 : 2 })} m</p>` : ""}
          <div class="ct-decor-tags">${tagsHtml}</div>
        </div>
        ${isOwner ? `<div class="ct-card-actions">
          <button class="btn btn--ghost btn-edit-decor" data-id="${asset.id}">Editar</button>
          <button class="btn btn--danger btn-delete-decor" data-id="${asset.id}">Eliminar</button>
        </div>` : ""}
      `;

      if (isOwner) {
        card.querySelector(".btn-edit-decor")?.addEventListener("click", () => {
          openDecorEditor(asset);
        });
        card.querySelector(".btn-delete-decor")?.addEventListener("click", async () => {
          if (confirm(`¿Eliminar decorado "${asset.name}"? Se borrará la imagen del almacenamiento.`)) {
            await deleteDecorAsset(asset);
          }
        });
      }

      lists.decor.appendChild(card);
    });
  }

  let openDecorEditor;

  function setupDecorListeners() {
    const dialog = document.getElementById("modal-decor");
    const form = dialog.querySelector("form");
    const name = form.querySelector("#decor-edit-name");
    const lengthInput = form.querySelector("#decor-edit-length");
    lengthInput.oninput = () => lengthInput.setCustomValidity("");
    const submit = form.querySelector('[type="submit"]');
    const error = form.querySelector(".ct-decor-error");
    const note = form.querySelector(".ct-crop-note");
    const input = document.getElementById("decor-upload-input");
    let asset, file, previewUrl, cropped, saving;
    function changed(next) {
      cropped = next;
      const copy = asset && cropped;
      submit.textContent = copy ? "Guardar copia" : "Guardar";
      note.hidden = !copy;
    }
    const crop = window.ABNDecorCrop.create(dialog, changed);
    openDecorEditor = (existing, upload = null) => {
      asset = existing;
      file = upload;
      error.textContent = "";
      changed(false);
      form.querySelector("#decor-title").textContent = asset ? "Editar decorado" : "Subir decorado";
      name.value = asset ? asset.name : file.name.replace(/\.[a-z0-9]+$/i, "");
      lengthInput.setCustomValidity("");
      lengthInput.value = asset?.length_meters == null ? "" : asset.length_meters.toLocaleString("es-AR", { useGrouping: false, maximumFractionDigits: asset.length_meters < 0.01 ? 4 : 2 });
      lengthInput.defaultValue = lengthInput.value;
      state.decorEditTags = asset ? [...(asset.tags || [])] : ["decoracion", "mapa"];
      state.decorEditTagComposerOpen = false;
      renderDecorEditTags();
      if (file) previewUrl = URL.createObjectURL(file);
      crop.load(previewUrl || getAssetPublicUrl(asset.image_path));
      dialog.showModal();
      name.focus();
    };
    document.getElementById("btn-upload-decor").onclick = () => input.click();
    input.onchange = () => {
      const upload = input.files[0];
      input.value = "";
      if (upload) openDecorEditor(null, upload);
    };
    dialog.oncancel = (event) => { if (saving) event.preventDefault(); };
    dialog.onclose = () => {
      crop.clear();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = asset = file = null;
    };
    form.querySelector(".btn-modal-close").onclick = form.querySelector("#btn-cancel-decor").onclick = () => dialog.close();
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (saving || !name.value.trim()) return;
      const raw = lengthInput.value.trim().replace(",", ".");
      // Cambiar el nombre o recortar no debe redondear la medida del original.
      const lengthMeters = asset && lengthInput.value === lengthInput.defaultValue
        ? asset.length_meters : raw ? Number(raw) : null;
      if (raw && (!/^(?:[0-9]+[.]?[0-9]*|[.][0-9]+)$/.test(raw) || !Number.isFinite(lengthMeters) || lengthMeters <= 0)) {
        lengthInput.setCustomValidity("Ingresá una medida mayor que cero en metros o dejá el campo vacío.");
        lengthInput.reportValidity();
        return;
      }
      saving = form.inert = true;
      error.textContent = "";
      const title = name.value.trim();
      const tags = [...state.decorEditTags];
      try {
        if (file || cropped) {
          const label = asset && title === asset.name ? title + " (recorte)" : title;
          const category = asset?.category || "decor";
          await uploadDecorAsset(cropped ? await crop.exportFile() : file, label, tags, category, lengthMeters);
        } else {
          const result = await supabase.from("encounter_design_assets")
            .update({ name: title, tags, length_meters: lengthMeters }).eq("id", asset.id).eq("owner_user_id", state.user.id);
          if (result.error) throw result.error;
        }
        dialog.close();
        await loadDecorAssets();
      } catch (failure) {
        error.textContent = failure.message || "No se pudo guardar el decorado. Volvé a intentar.";
      } finally {
        saving = form.inert = false;
      }
    };
  }

  async function ensureChronicleQuota(chronicleId, incomingBytes) {
    if (!chronicleId) {
      return {
        ok: false,
        reason: "missing_chronicle",
        message: "Selecciona una crónica activa antes de subir assets.",
      };
    }
    const { data, error } = await supabase.rpc("check_chronicle_storage_quota", {
      p_chronicle_id: chronicleId,
      p_incoming_bytes: Number(incomingBytes || 0),
    });
    if (error) {
      return {
        ok: false,
        reason: "quota_check_failed",
        message: `No se pudo validar cuota: ${error.message}`,
      };
    }
    if (data?.error) {
      if (data.error === "not_authorized") {
        return {
          ok: false,
          reason: "not_authorized",
          message: "No tenés permisos en esta crónica para subir archivos.",
        };
      }
      return {
        ok: false,
        reason: "quota_check_failed",
        message: `No se pudo validar cuota (${data.error}).`,
      };
    }
    if (data && data.allowed === false) {
      return {
        ok: false,
        reason: "limit_reached",
        message: CHRONICLE_STORAGE_LIMIT_REACHED_MESSAGE,
      };
    }
    return { ok: true, reason: null, message: "" };
  }

  async function uploadDecorAsset(file, name, tags, category, lengthMeters) {
    const cleanName = String(file.name || "asset")
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    const quota = await ensureChronicleQuota(state.currentChronicleId, file.size);
    if (!quota.ok) throw new Error(quota.message);
    // Procesar el archivo definitivo, también si proviene del recortador.
    const { silhouetteOf } = await import("../../map-engine/dist/abn-decor.js");
    const silhouette = await silhouetteOf(file);
    const path = `chronicle/${state.currentChronicleId}/encounter-assets/${crypto.randomUUID()}-${cleanName}`;
    const storage = supabase.storage.from("encounter-assets");
    const upload = await storage.upload(path, file, { upsert: false });
    if (upload.error) throw upload.error;
    const { error } = await supabase.from("encounter_design_assets").insert({
      owner_user_id: state.user.id,
      chronicle_id: state.currentChronicleId,
      name,
      image_path: path,
      silhouette,
      length_meters: lengthMeters,
      category,
      tags,
      is_shared: false,
    });
    if (error) {
      // Limpiar únicamente el archivo nuevo si Postgres rechazó el alta.
      if (error.code) await storage.remove([path]);
      throw error;
    }
  }

  function renderDecorEditTags() {
    const container = document.getElementById("decor-edit-tags-container");
    const tagSystem = getTagSystem();
    if (!container || !tagSystem) return;

    tagSystem.renderEditor({
      container,
      tags: state.decorEditTags,
      composerOpen: state.decorEditTagComposerOpen,
      editable: true,
      displayMode: "title",
      placeholder: "Nuevo tag",
      onComposerToggle: (isOpen) => {
        state.decorEditTagComposerOpen = isOpen;
        renderDecorEditTags();
      },
      onChange: (nextTags) => {
        state.decorEditTags = nextTags;
        state.decorEditTagComposerOpen = false;
        renderDecorEditTags();
      },
    });
  }

  async function deleteDecorAsset(asset) {
    // Delete from storage first
    if (asset.image_path) {
      await supabase.storage.from("encounter-assets").remove([asset.image_path]);
    }

    const { error } = await supabase
      .from("encounter_design_assets")
      .delete()
      .eq("id", asset.id)
      .eq("owner_user_id", state.user.id);

    if (error) {
      alert("Error al eliminar: " + error.message);
      return;
    }

    await loadDecorAssets();
  }

  // --- SETUP LISTENERS ---
  function setupModalListeners() {
    const btnCreate = document.getElementById("btn-create-template");
    const form = document.getElementById("form-template");

    if (btnCreate) {
      btnCreate.addEventListener("click", () => openTemplateModal(null));
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        saveTemplate();
      });
    }

    const btnCancel = document.getElementById("btn-cancel-template");
    if (btnCancel) {
      btnCancel.addEventListener("click", () => {
        modalTemplate.classList.add("hidden");
      });
    }

    const btnDuplicate = document.getElementById("btn-duplicate-template");
    if (btnDuplicate) {
      btnDuplicate.addEventListener("click", () => {
        duplicateCurrentTemplate();
      });
    }

    const btnDelete = document.getElementById("btn-delete-template");
    if (btnDelete) {
      btnDelete.addEventListener("click", () => {
        handleDeleteCurrentTemplate();
      });
    }
  }

  window.ABNChronicleDetail.initResourceManager = init;
})();
