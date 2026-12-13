(function () {
  "use strict";

  var STORAGE_KEY = "tablero_gestion_24_v1";
  var TOTAL_BLOCKS = 24;
  var LOST_BLOCK_ID = "objetos_perdidos";
  var VALID_STATUSES = ["pendiente", "en_trabajo", "realizado"];
  var LOST_STATUSES = ["guardado", "retirado", "perdido", "desechado"];
  var LOST_SHIFTS = ["Mañana", "Tarde", "Noche"];

  var STATUS_META = {
    neutral: { label: "Vacío" },
    pendiente: { label: "Pendiente" },
    en_trabajo: { label: "En trabajo" },
    realizado: { label: "Realizado" },
    guardado: { label: "Guardado" },
    retirado: { label: "Retirado" },
    perdido: { label: "Perdido" },
    desechado: { label: "Desechado" }
  };

  var DRAWER_FILTER_LABELS = {
    todos: "Todos",
    pendiente: "Pendientes",
    en_trabajo: "En trabajo",
    realizado: "Realizados",
    guardado: "Guardado",
    retirado: "Retirado",
    perdido: "Perdido",
    desechado: "Desechado"
  };

  var state = {
    blocks: createEmptyBlocks(),
    lostItems: [],
    activeBlockId: null,
    drawerFilter: "todos",
    hoveredBlockId: null,
    editingEntryId: null,
    editingLostId: null,
    filter: "todos",
    search: ""
  };

  var dom = {
    boardGrid: document.getElementById("board-grid"),
    emptyFilterState: document.getElementById("empty-filter-state"),
    btnClearFilters: document.getElementById("btn-clear-filters"),
    searchInput: document.getElementById("search-input"),
    filterButtons: Array.prototype.slice.call(document.querySelectorAll(".filter-btn")),
    countTodos: document.getElementById("count-todos"),
    countPendiente: document.getElementById("count-pendiente"),
    countEnTrabajo: document.getElementById("count-en_trabajo"),
    countRealizado: document.getElementById("count-realizado"),
    summaryTotalEntries: document.getElementById("summary-total-entries"),
    summaryEntriesPendiente: document.getElementById("summary-entries-pendiente"),
    summaryEntriesEnTrabajo: document.getElementById("summary-entries-en_trabajo"),
    summaryEntriesRealizado: document.getElementById("summary-entries-realizado"),
    summaryBlocksEmpty: document.getElementById("summary-blocks-empty"),
    btnExport: document.getElementById("btn-export"),
    inputImport: document.getElementById("input-import"),
    drawerBackdrop: document.getElementById("drawer-backdrop"),
    drawer: document.getElementById("block-drawer"),
    drawerBlockBadge: document.getElementById("drawer-block-badge"),
    drawerTitle: document.getElementById("drawer-title"),
    drawerStatusSummary: document.getElementById("drawer-status-summary"),
    btnCloseDrawer: document.getElementById("btn-close-drawer"),
    entryForm: document.getElementById("entry-form"),
    entryEditId: document.getElementById("entry-edit-id"),
    formHeading: document.getElementById("form-heading"),
    btnCancelEdit: document.getElementById("btn-cancel-edit"),
    entryTitle: document.getElementById("entry-title"),
    entryTitleError: document.getElementById("entry-title-error"),
    entryDescription: document.getElementById("entry-description"),
    entryStatus: document.getElementById("entry-status"),
    btnSubmitEntry: document.getElementById("btn-submit-entry"),
    lostForm: document.getElementById("lost-form"),
    lostEditId: document.getElementById("lost-edit-id"),
    lostFormHeading: document.getElementById("lost-form-heading"),
    btnCancelLostEdit: document.getElementById("btn-cancel-lost-edit"),
    lostItemName: document.getElementById("lost-item-name"),
    lostItemError: document.getElementById("lost-item-error"),
    lostDate: document.getElementById("lost-date"),
    lostDateError: document.getElementById("lost-date-error"),
    lostRoom: document.getElementById("lost-room"),
    lostRoomError: document.getElementById("lost-room-error"),
    roomsDatalist: document.getElementById("rooms-datalist"),
    lostShift: document.getElementById("lost-shift"),
    lostFinder: document.getElementById("lost-finder"),
    lostFinderError: document.getElementById("lost-finder-error"),
    lostStatus: document.getElementById("lost-status"),
    btnSubmitLost: document.getElementById("btn-submit-lost"),
    entriesSectionTitle: document.getElementById("entries-section-title"),
    drawerEntriesCount: document.getElementById("drawer-entries-count"),
    drawerFilterGroupRooms: document.getElementById("drawer-filter-group-rooms"),
    drawerFilterGroupLost: document.getElementById("drawer-filter-group-lost"),
    drawerFilterButtons: Array.prototype.slice.call(document.querySelectorAll(".drawer-filter-btn")),
    drawerCountTodos: document.getElementById("drawer-count-todos"),
    drawerCountPendiente: document.getElementById("drawer-count-pendiente"),
    drawerCountEnTrabajo: document.getElementById("drawer-count-en_trabajo"),
    drawerCountRealizado: document.getElementById("drawer-count-realizado"),
    lostCountTodos: document.getElementById("lost-count-todos"),
    lostCountGuardado: document.getElementById("lost-count-guardado"),
    lostCountRetirado: document.getElementById("lost-count-retirado"),
    lostCountPerdido: document.getElementById("lost-count-perdido"),
    lostCountDesechado: document.getElementById("lost-count-desechado"),
    btnCopyList: document.getElementById("btn-copy-list"),
    btnDownloadList: document.getElementById("btn-download-list"),
    entriesList: document.getElementById("entries-list"),
    entriesEmpty: document.getElementById("entries-empty"),
    hoverPopover: document.getElementById("hover-popover"),
    toastContainer: document.getElementById("toast-container")
  };

  function createEmptyBlocks() {
    var blocks = {};
    for (var i = 1; i <= TOTAL_BLOCKS; i++) {
      blocks[String(i)] = [];
    }
    return blocks;
  }

  function populateRoomsDatalist() {
    if (!dom.roomsDatalist) {
      return;
    }
    var fragment = document.createDocumentFragment();
    for (var i = 1; i <= TOTAL_BLOCKS; i++) {
      var opt = document.createElement("option");
      opt.value = "#" + i;
      fragment.appendChild(opt);
    }
    dom.roomsDatalist.innerHTML = "";
    dom.roomsDatalist.appendChild(fragment);
  }

  function getTodayDateString() {
    var now = new Date();
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1).padStart(2, "0");
    var d = String(now.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function formatShortDate(yyyyMmDd) {
    if (!yyyyMmDd || typeof yyyyMmDd !== "string") {
      return "";
    }
    var parts = yyyyMmDd.split("-");
    if (parts.length !== 3) {
      return yyyyMmDd;
    }
    return parts[2] + "/" + parts[1] + "/" + parts[0];
  }

  function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "reg_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9);
  }

  function sanitizeEntry(raw) {
    if (!raw || typeof raw !== "object") {
      return null;
    }
    var title = typeof raw.title === "string" ? raw.title.trim() : "";
    if (!title) {
      return null;
    }
    var description = typeof raw.description === "string" ? raw.description.trim() : "";
    var status = VALID_STATUSES.indexOf(raw.status) !== -1 ? raw.status : "pendiente";
    var createdAt = isValidDateString(raw.createdAt) ? raw.createdAt : new Date().toISOString();
    var updatedAt = isValidDateString(raw.updatedAt) ? raw.updatedAt : createdAt;

    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : generateId(),
      title: title.slice(0, 100),
      description: description.slice(0, 240),
      status: status,
      createdAt: createdAt,
      updatedAt: updatedAt
    };
  }

  function isValidDateString(value) {
    if (typeof value !== "string" || !value) {
      return false;
    }
    return !isNaN(Date.parse(value));
  }

  function normalizeBlocksPayload(payload) {
    var source = payload && typeof payload === "object" && payload.blocks && typeof payload.blocks === "object"
      ? payload.blocks
      : payload;

    if (!source || typeof source !== "object") {
      return null;
    }

    var normalized = createEmptyBlocks();
    var hasKnownKey = false;

    for (var i = 1; i <= TOTAL_BLOCKS; i++) {
      var key = String(i);
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        hasKnownKey = true;
        if (Array.isArray(source[key])) {
          normalized[key] = source[key]
            .map(sanitizeEntry)
            .filter(Boolean);
        }
      }
    }

    return hasKnownKey ? normalized : null;
  }

  function sanitizeLostItem(raw) {
    if (!raw || typeof raw !== "object") {
      return null;
    }
    var itemName = typeof raw.itemName === "string" ? raw.itemName.trim() : "";
    if (!itemName) {
      return null;
    }
    var date = typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)
      ? raw.date
      : getTodayDateString();
    var room = typeof raw.room === "string" ? raw.room.trim() : "";
    var shift = LOST_SHIFTS.indexOf(raw.shift) !== -1 ? raw.shift : "Mañana";
    var finder = typeof raw.finder === "string" ? raw.finder.trim() : "";
    var status = LOST_STATUSES.indexOf(raw.status) !== -1 ? raw.status : "guardado";
    var createdAt = isValidDateString(raw.createdAt) ? raw.createdAt : new Date().toISOString();
    var updatedAt = isValidDateString(raw.updatedAt) ? raw.updatedAt : createdAt;

    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : generateId(),
      itemName: itemName.slice(0, 120),
      date: date,
      room: room.slice(0, 40),
      shift: shift,
      finder: finder.slice(0, 80),
      status: status,
      createdAt: createdAt,
      updatedAt: updatedAt
    };
  }

  function normalizeLostItemsPayload(payload) {
    if (!payload || typeof payload !== "object" || !Array.isArray(payload.lostItems)) {
      return [];
    }
    return payload.lostItems.map(sanitizeLostItem).filter(Boolean);
  }

  function loadFromStorage() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      var parsed = JSON.parse(raw);
      var normalized = normalizeBlocksPayload(parsed);
      if (normalized) {
        state.blocks = normalized;
      }
      state.lostItems = normalizeLostItemsPayload(parsed);
    } catch (err) {
      console.error("Error al leer localStorage:", err);
      showToast("No se pudieron cargar los datos guardados.", true);
    }
  }

  function saveToStorage() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        updatedAt: new Date().toISOString(),
        blocks: state.blocks,
        lostItems: state.lostItems
      }));
    } catch (err) {
      console.error("Error al guardar en localStorage:", err);
      showToast("No se pudo guardar en el navegador.", true);
    }
  }

  function getBlockStatus(entries) {
    if (!entries || entries.length === 0) {
      return "neutral";
    }
    var hasInProgress = false;
    var hasPending = false;

    for (var i = 0; i < entries.length; i++) {
      if (entries[i].status === "en_trabajo") {
        hasInProgress = true;
      } else if (entries[i].status === "pendiente") {
        hasPending = true;
      }
    }

    if (hasInProgress) {
      return "en_trabajo";
    }
    if (hasPending) {
      return "pendiente";
    }
    return "realizado";
  }

  function countEntryStatuses(entries) {
    var counts = { pendiente: 0, en_trabajo: 0, realizado: 0 };
    for (var i = 0; i < entries.length; i++) {
      var st = entries[i].status;
      if (Object.prototype.hasOwnProperty.call(counts, st)) {
        counts[st] += 1;
      }
    }
    return counts;
  }

  function formatDateTime(isoString) {
    try {
      var date = new Date(isoString);
      return new Intl.DateTimeFormat("es-ES", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }).format(date);
    } catch (e) {
      return isoString;
    }
  }

  function getLostBlockStatus(items) {
    if (!items || items.length === 0) {
      return "neutral";
    }
    var counts = countLostStatuses(items);
    if (counts.perdido > 0) {
      return "perdido";
    }
    if (counts.guardado > 0) {
      return "guardado";
    }
    if (counts.retirado > 0) {
      return "retirado";
    }
    return "desechado";
  }

  function countLostStatuses(items) {
    var counts = { guardado: 0, retirado: 0, perdido: 0, desechado: 0 };
    for (var i = 0; i < items.length; i++) {
      var st = items[i].status;
      if (Object.prototype.hasOwnProperty.call(counts, st)) {
        counts[st] += 1;
      }
    }
    return counts;
  }

  function matchesLostSearch(items, rawQuery) {
    var query = rawQuery.trim().toLowerCase();
    if (!query) {
      return true;
    }
    if ("objetos perdidos".indexOf(query) !== -1 || "perdidos".indexOf(query) !== -1) {
      return true;
    }
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var statusLabel = STATUS_META[it.status] ? STATUS_META[it.status].label.toLowerCase() : "";
      if (
        it.itemName.toLowerCase().indexOf(query) !== -1 ||
        it.room.toLowerCase().indexOf(query) !== -1 ||
        it.finder.toLowerCase().indexOf(query) !== -1 ||
        it.shift.toLowerCase().indexOf(query) !== -1 ||
        it.date.indexOf(query) !== -1 ||
        statusLabel.indexOf(query) !== -1
      ) {
        return true;
      }
    }
    return false;
  }

  function matchesSearch(blockId, entries, rawQuery) {
    var query = rawQuery.trim().toLowerCase();
    if (!query) {
      return true;
    }

    if (query.charAt(0) === "#") {
      var targetNum = query.slice(1).trim();
      if (!targetNum) {
        return true;
      }
      if (String(blockId) === targetNum) {
        return true;
      }
    } else {
      var label = ("cuadro #" + blockId).toLowerCase();
      if (label.indexOf(query) !== -1 || String(blockId) === query) {
        return true;
      }
    }

    for (var i = 0; i < entries.length; i++) {
      var title = entries[i].title.toLowerCase();
      var desc = entries[i].description.toLowerCase();
      if (title.indexOf(query) !== -1 || desc.indexOf(query) !== -1) {
        return true;
      }
    }

    return false;
  }

  function renderBoard() {
    var blockCountsByStatus = {
      pendiente: 0,
      en_trabajo: 0,
      realizado: 0,
      neutral: 0
    };
    var entryCounts = {
      total: 0,
      pendiente: 0,
      en_trabajo: 0,
      realizado: 0
    };

    var fragment = document.createDocumentFragment();
    var visibleCount = 0;

    for (var i = 1; i <= TOTAL_BLOCKS; i++) {
      var key = String(i);
      var entries = state.blocks[key];
      var blockStatus = getBlockStatus(entries);
      var perBlock = countEntryStatuses(entries);

      blockCountsByStatus[blockStatus] += 1;
      entryCounts.total += entries.length;
      entryCounts.pendiente += perBlock.pendiente;
      entryCounts.en_trabajo += perBlock.en_trabajo;
      entryCounts.realizado += perBlock.realizado;

      var passesFilter = state.filter === "todos" || blockStatus === state.filter;
      var passesSearch = matchesSearch(i, entries, state.search);

      if (!passesFilter || !passesSearch) {
        continue;
      }

      visibleCount += 1;
      fragment.appendChild(createBlockCard(i, entries, blockStatus, perBlock));
    }

    if (state.filter === "todos" && matchesLostSearch(state.lostItems, state.search)) {
      var lostStatus = getLostBlockStatus(state.lostItems);
      var lostCounts = countLostStatuses(state.lostItems);
      visibleCount += 1;
      fragment.appendChild(createLostBlockCard(state.lostItems, lostStatus, lostCounts));
    }

    dom.boardGrid.innerHTML = "";
    dom.boardGrid.appendChild(fragment);

    dom.emptyFilterState.hidden = visibleCount > 0;

    dom.countTodos.textContent = String(TOTAL_BLOCKS);
    dom.countPendiente.textContent = String(blockCountsByStatus.pendiente);
    dom.countEnTrabajo.textContent = String(blockCountsByStatus.en_trabajo);
    dom.countRealizado.textContent = String(blockCountsByStatus.realizado);

    dom.summaryTotalEntries.textContent = String(entryCounts.total);
    dom.summaryEntriesPendiente.textContent = String(entryCounts.pendiente);
    dom.summaryEntriesEnTrabajo.textContent = String(entryCounts.en_trabajo);
    dom.summaryEntriesRealizado.textContent = String(entryCounts.realizado);
    dom.summaryBlocksEmpty.textContent = String(blockCountsByStatus.neutral);
  }

  function createBlockCard(blockNumber, entries, blockStatus, perBlock) {
    var card = document.createElement("button");
    card.type = "button";
    card.className = "block-card status-" + blockStatus + (state.activeBlockId === String(blockNumber) ? " is-selected" : "");
    card.dataset.blockId = String(blockNumber);
    card.setAttribute("aria-label", "Cuadro #" + blockNumber + ", " + entries.length + " registros, estado " + STATUS_META[blockStatus].label);

    var top = document.createElement("div");
    top.className = "card-top";

    var numEl = document.createElement("span");
    numEl.className = "card-number";
    numEl.textContent = "#" + blockNumber;

    var pill = document.createElement("span");
    pill.className = "status-pill status-pill-" + blockStatus;
    if (blockStatus !== "neutral") {
      var dot = document.createElement("span");
      dot.className = "dot dot-" + blockStatus;
      pill.appendChild(dot);
    }
    pill.appendChild(document.createTextNode(STATUS_META[blockStatus].label));

    top.appendChild(numEl);
    top.appendChild(pill);

    var preview = document.createElement("div");
    preview.className = "card-preview" + (entries.length === 0 ? " is-empty" : "");
    if (entries.length === 0) {
      preview.textContent = "Sin registros. Clic para agregar.";
    } else {
      preview.textContent = entries[0].title;
    }

    var footer = document.createElement("div");
    footer.className = "card-footer";

    var countEl = document.createElement("span");
    countEl.className = "card-count";
    countEl.textContent = entries.length + (entries.length === 1 ? " registro" : " registros");
    footer.appendChild(countEl);

    if (entries.length > 0) {
      var breakdown = document.createElement("div");
      breakdown.className = "card-breakdown";
      VALID_STATUSES.forEach(function (st) {
        if (perBlock[st] > 0) {
          var mini = document.createElement("span");
          mini.className = "mini-badge";
          var miniDot = document.createElement("span");
          miniDot.className = "dot dot-" + st;
          mini.appendChild(miniDot);
          mini.appendChild(document.createTextNode(String(perBlock[st])));
          breakdown.appendChild(mini);
        }
      });
      footer.appendChild(breakdown);
    }

    card.appendChild(top);
    card.appendChild(preview);
    card.appendChild(footer);

    return card;
  }

  function createLostBlockCard(items, lostStatus, perStatus) {
    var card = document.createElement("button");
    card.type = "button";
    card.className = "block-card block-card-special status-" + lostStatus + (state.activeBlockId === LOST_BLOCK_ID ? " is-selected" : "");
    card.dataset.blockId = LOST_BLOCK_ID;
    card.setAttribute("aria-label", "Objetos perdidos, " + items.length + " objetos, estado " + STATUS_META[lostStatus].label);

    var top = document.createElement("div");
    top.className = "card-top";

    var titleWrap = document.createElement("span");
    titleWrap.className = "card-number";

    var iconBadge = document.createElement("span");
    iconBadge.className = "special-badge-icon";
    iconBadge.setAttribute("aria-hidden", "true");
    iconBadge.textContent = "OP";

    titleWrap.appendChild(iconBadge);
    titleWrap.appendChild(document.createTextNode("Objetos perdidos"));

    var pill = document.createElement("span");
    pill.className = "status-pill status-pill-" + lostStatus;
    if (lostStatus !== "neutral") {
      var dot = document.createElement("span");
      dot.className = "dot dot-" + lostStatus;
      pill.appendChild(dot);
    }
    pill.appendChild(document.createTextNode(STATUS_META[lostStatus].label));

    top.appendChild(titleWrap);
    top.appendChild(pill);

    var preview = document.createElement("div");
    preview.className = "card-preview" + (items.length === 0 ? " is-empty" : "");
    if (items.length === 0) {
      preview.textContent = "Sin objetos registrados. Clic para agregar.";
    } else {
      preview.textContent = items[0].itemName + (items[0].room ? " — " + items[0].room : "");
    }

    var footer = document.createElement("div");
    footer.className = "card-footer";

    var countEl = document.createElement("span");
    countEl.className = "card-count";
    countEl.textContent = items.length + (items.length === 1 ? " objeto" : " objetos");
    footer.appendChild(countEl);

    if (items.length > 0) {
      var breakdown = document.createElement("div");
      breakdown.className = "card-breakdown";
      LOST_STATUSES.forEach(function (st) {
        if (perStatus[st] > 0) {
          var mini = document.createElement("span");
          mini.className = "mini-badge";
          var miniDot = document.createElement("span");
          miniDot.className = "dot dot-" + st;
          mini.appendChild(miniDot);
          mini.appendChild(document.createTextNode(String(perStatus[st])));
          breakdown.appendChild(mini);
        }
      });
      footer.appendChild(breakdown);
    }

    card.appendChild(top);
    card.appendChild(preview);
    card.appendChild(footer);

    return card;
  }

  function isLostBlockActive() {
    return state.activeBlockId === LOST_BLOCK_ID;
  }

  function openDrawer(blockId) {
    hideHoverPopover();
    state.activeBlockId = String(blockId);
    state.drawerFilter = "todos";
    var isLost = isLostBlockActive();

    dom.entryForm.hidden = isLost;
    dom.lostForm.hidden = !isLost;
    dom.drawerFilterGroupRooms.hidden = isLost;
    dom.drawerFilterGroupLost.hidden = !isLost;

    resetForm();
    resetLostForm();
    renderDrawer();
    renderBoard();

    dom.drawerBackdrop.hidden = false;
    dom.drawer.hidden = false;
    if (isLost) {
      dom.lostItemName.focus();
    } else {
      dom.entryTitle.focus();
    }
  }

  function closeDrawer() {
    state.activeBlockId = null;
    state.drawerFilter = "todos";
    resetForm();
    resetLostForm();
    dom.drawer.hidden = true;
    dom.drawerBackdrop.hidden = true;
    renderBoard();
  }

  function getFilteredDrawerEntries() {
    if (!state.activeBlockId) {
      return [];
    }
    var source = isLostBlockActive()
      ? state.lostItems
      : (state.blocks[state.activeBlockId] || []);

    if (state.drawerFilter === "todos") {
      return source.slice();
    }
    return source.filter(function (item) {
      return item.status === state.drawerFilter;
    });
  }

  function renderDrawer() {
    if (!state.activeBlockId) {
      return;
    }

    var isLost = isLostBlockActive();
    var filteredEntries = getFilteredDrawerEntries();

    dom.drawerFilterButtons.forEach(function (btn) {
      btn.classList.toggle("is-active", btn.dataset.drawerFilter === state.drawerFilter);
    });

    dom.drawerEntriesCount.textContent = String(filteredEntries.length);
    dom.btnCopyList.disabled = filteredEntries.length === 0;
    dom.btnDownloadList.disabled = filteredEntries.length === 0;
    dom.entriesList.innerHTML = "";
    dom.entriesEmpty.hidden = filteredEntries.length > 0;

    if (isLost) {
      var lostItems = state.lostItems;
      var lostStatus = getLostBlockStatus(lostItems);
      var lostCounts = countLostStatuses(lostItems);

      dom.drawerBlockBadge.textContent = "OP";
      dom.drawerTitle.textContent = "Objetos perdidos";
      dom.drawerStatusSummary.textContent = lostItems.length === 0
        ? "Sin objetos registrados"
        : lostItems.length + (lostItems.length === 1 ? " objeto" : " objetos") + " · Estado: " + STATUS_META[lostStatus].label;
      dom.entriesSectionTitle.textContent = "Objetos registrados";

      dom.lostCountTodos.textContent = String(lostItems.length);
      dom.lostCountGuardado.textContent = String(lostCounts.guardado);
      dom.lostCountRetirado.textContent = String(lostCounts.retirado);
      dom.lostCountPerdido.textContent = String(lostCounts.perdido);
      dom.lostCountDesechado.textContent = String(lostCounts.desechado);

      if (filteredEntries.length === 0) {
        dom.entriesEmpty.textContent = lostItems.length === 0
          ? "Aún no hay objetos perdidos registrados. Agrega el primero arriba."
          : "No hay objetos en estado \"" + STATUS_META[state.drawerFilter].label + "\".";
      }

      var lostFragment = document.createDocumentFragment();
      filteredEntries.forEach(function (item) {
        lostFragment.appendChild(createLostItemElement(item));
      });
      dom.entriesList.appendChild(lostFragment);
      return;
    }

    var entries = state.blocks[state.activeBlockId];
    var blockStatus = getBlockStatus(entries);
    var perBlock = countEntryStatuses(entries);

    dom.drawerBlockBadge.textContent = "#" + state.activeBlockId;
    dom.drawerTitle.textContent = "Cuadro #" + state.activeBlockId;
    dom.drawerStatusSummary.textContent = entries.length === 0
      ? "Sin registros"
      : entries.length + (entries.length === 1 ? " registro" : " registros") + " · Estado: " + STATUS_META[blockStatus].label;
    dom.entriesSectionTitle.textContent = "Registros del cuadro";

    dom.drawerCountTodos.textContent = String(entries.length);
    dom.drawerCountPendiente.textContent = String(perBlock.pendiente);
    dom.drawerCountEnTrabajo.textContent = String(perBlock.en_trabajo);
    dom.drawerCountRealizado.textContent = String(perBlock.realizado);

    if (filteredEntries.length === 0) {
      dom.entriesEmpty.textContent = entries.length === 0
        ? "Este cuadro aún no tiene registros. Agrega el primero usando el formulario de arriba."
        : "No hay registros en estado \"" + STATUS_META[state.drawerFilter].label + "\" en este cuadro.";
    }

    var fragment = document.createDocumentFragment();
    filteredEntries.forEach(function (entry) {
      fragment.appendChild(createEntryElement(entry));
    });
    dom.entriesList.appendChild(fragment);
  }

  function createLostItemElement(item) {
    var li = document.createElement("li");
    li.className = "entry-item status-" + item.status;
    li.dataset.entryId = item.id;

    var top = document.createElement("div");
    top.className = "entry-item-top";

    var title = document.createElement("h4");
    title.className = "entry-title";
    title.textContent = item.itemName;
    top.appendChild(title);
    li.appendChild(top);

    var metaGrid = document.createElement("div");
    metaGrid.className = "lost-meta-grid";

    var fields = [
      { label: "Fecha", value: formatShortDate(item.date) },
      { label: "Habitación", value: item.room || "—" },
      { label: "Turno", value: item.shift || "—" },
      { label: "Encontró", value: item.finder || "—" }
    ];

    fields.forEach(function (field) {
      var cell = document.createElement("div");
      cell.className = "lost-meta-field";

      var lbl = document.createElement("span");
      lbl.className = "lost-meta-label";
      lbl.textContent = field.label;

      var val = document.createElement("span");
      val.className = "lost-meta-value";
      val.textContent = field.value;

      cell.appendChild(lbl);
      cell.appendChild(val);
      metaGrid.appendChild(cell);
    });

    li.appendChild(metaGrid);

    var meta = document.createElement("div");
    meta.className = "entry-meta";

    var dateEl = document.createElement("span");
    dateEl.className = "entry-date";
    var wasEdited = item.updatedAt && item.updatedAt !== item.createdAt;
    dateEl.textContent = (wasEdited ? "Editado: " : "Registrado: ") + formatDateTime(wasEdited ? item.updatedAt : item.createdAt);

    var controls = document.createElement("div");
    controls.className = "entry-controls";

    var select = document.createElement("select");
    select.className = "entry-status-select status-" + item.status;
    select.setAttribute("aria-label", "Estado de " + item.itemName);
    select.dataset.action = "status";
    select.dataset.entryId = item.id;

    LOST_STATUSES.forEach(function (st) {
      var option = document.createElement("option");
      option.value = st;
      option.textContent = STATUS_META[st].label;
      if (st === item.status) {
        option.selected = true;
      }
      select.appendChild(option);
    });

    var btnEdit = document.createElement("button");
    btnEdit.type = "button";
    btnEdit.className = "btn-small";
    btnEdit.textContent = "Editar";
    btnEdit.dataset.action = "edit";
    btnEdit.dataset.entryId = item.id;

    var btnDelete = document.createElement("button");
    btnDelete.type = "button";
    btnDelete.className = "btn-small btn-small-danger";
    btnDelete.textContent = "Eliminar";
    btnDelete.dataset.action = "delete";
    btnDelete.dataset.entryId = item.id;

    controls.appendChild(select);
    controls.appendChild(btnEdit);
    controls.appendChild(btnDelete);

    meta.appendChild(dateEl);
    meta.appendChild(controls);
    li.appendChild(meta);

    return li;
  }

  function createEntryElement(entry) {
    var li = document.createElement("li");
    li.className = "entry-item status-" + entry.status;
    li.dataset.entryId = entry.id;

    var top = document.createElement("div");
    top.className = "entry-item-top";

    var title = document.createElement("h4");
    title.className = "entry-title";
    title.textContent = entry.title;
    top.appendChild(title);
    li.appendChild(top);

    if (entry.description) {
      var desc = document.createElement("p");
      desc.className = "entry-desc";
      desc.textContent = entry.description;
      li.appendChild(desc);
    }

    var meta = document.createElement("div");
    meta.className = "entry-meta";

    var dateEl = document.createElement("span");
    dateEl.className = "entry-date";
    var wasEdited = entry.updatedAt && entry.updatedAt !== entry.createdAt;
    dateEl.textContent = (wasEdited ? "Editado: " : "Creado: ") + formatDateTime(wasEdited ? entry.updatedAt : entry.createdAt);

    var controls = document.createElement("div");
    controls.className = "entry-controls";

    var select = document.createElement("select");
    select.className = "entry-status-select status-" + entry.status;
    select.setAttribute("aria-label", "Estado de " + entry.title);
    select.dataset.action = "status";
    select.dataset.entryId = entry.id;

    VALID_STATUSES.forEach(function (st) {
      var option = document.createElement("option");
      option.value = st;
      option.textContent = STATUS_META[st].label;
      if (st === entry.status) {
        option.selected = true;
      }
      select.appendChild(option);
    });

    var btnEdit = document.createElement("button");
    btnEdit.type = "button";
    btnEdit.className = "btn-small";
    btnEdit.textContent = "Editar";
    btnEdit.dataset.action = "edit";
    btnEdit.dataset.entryId = entry.id;

    var btnDelete = document.createElement("button");
    btnDelete.type = "button";
    btnDelete.className = "btn-small btn-small-danger";
    btnDelete.textContent = "Eliminar";
    btnDelete.dataset.action = "delete";
    btnDelete.dataset.entryId = entry.id;

    controls.appendChild(select);
    controls.appendChild(btnEdit);
    controls.appendChild(btnDelete);

    meta.appendChild(dateEl);
    meta.appendChild(controls);
    li.appendChild(meta);

    return li;
  }

  function resetForm() {
    state.editingEntryId = null;
    dom.entryEditId.value = "";
    dom.entryForm.reset();
    dom.entryStatus.value = "pendiente";
    dom.entryTitleError.hidden = true;
    dom.formHeading.textContent = "Nuevo registro";
    dom.btnSubmitEntry.textContent = "Agregar registro";
    dom.btnCancelEdit.hidden = true;
  }

  function resetLostForm() {
    state.editingLostId = null;
    dom.lostEditId.value = "";
    dom.lostForm.reset();
    dom.lostDate.value = getTodayDateString();
    dom.lostShift.value = "Mañana";
    dom.lostStatus.value = "guardado";
    dom.lostItemError.hidden = true;
    dom.lostDateError.hidden = true;
    dom.lostRoomError.hidden = true;
    dom.lostFinderError.hidden = true;
    dom.lostFormHeading.textContent = "Nuevo objeto perdido";
    dom.btnSubmitLost.textContent = "Registrar objeto";
    dom.btnCancelLostEdit.hidden = true;
  }

  function startEditEntry(entryId) {
    if (!state.activeBlockId) {
      return;
    }
    if (isLostBlockActive()) {
      startEditLostItem(entryId);
      return;
    }
    var entries = state.blocks[state.activeBlockId];
    var target = null;
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].id === entryId) {
        target = entries[i];
        break;
      }
    }
    if (!target) {
      return;
    }

    state.editingEntryId = target.id;
    dom.entryEditId.value = target.id;
    dom.entryTitle.value = target.title;
    dom.entryDescription.value = target.description;
    dom.entryStatus.value = target.status;
    dom.entryTitleError.hidden = true;
    dom.formHeading.textContent = "Editar registro";
    dom.btnSubmitEntry.textContent = "Guardar cambios";
    dom.btnCancelEdit.hidden = false;
    dom.entryTitle.focus();
  }

  function startEditLostItem(itemId) {
    var target = null;
    for (var i = 0; i < state.lostItems.length; i++) {
      if (state.lostItems[i].id === itemId) {
        target = state.lostItems[i];
        break;
      }
    }
    if (!target) {
      return;
    }

    state.editingLostId = target.id;
    dom.lostEditId.value = target.id;
    dom.lostItemName.value = target.itemName;
    dom.lostDate.value = target.date;
    dom.lostRoom.value = target.room;
    dom.lostShift.value = target.shift;
    dom.lostFinder.value = target.finder;
    dom.lostStatus.value = target.status;
    dom.lostItemError.hidden = true;
    dom.lostDateError.hidden = true;
    dom.lostRoomError.hidden = true;
    dom.lostFinderError.hidden = true;
    dom.lostFormHeading.textContent = "Editar objeto perdido";
    dom.btnSubmitLost.textContent = "Guardar cambios";
    dom.btnCancelLostEdit.hidden = false;
    dom.lostItemName.focus();
  }

  function handleLostFormSubmit(event) {
    event.preventDefault();
    if (!isLostBlockActive()) {
      return;
    }

    var itemName = dom.lostItemName.value.trim();
    var date = dom.lostDate.value.trim();
    var room = dom.lostRoom.value.trim();
    var finder = dom.lostFinder.value.trim();

    dom.lostItemError.hidden = Boolean(itemName);
    dom.lostDateError.hidden = Boolean(date);
    dom.lostRoomError.hidden = Boolean(room);
    dom.lostFinderError.hidden = Boolean(finder);

    if (!itemName) {
      dom.lostItemName.focus();
      return;
    }
    if (!date) {
      dom.lostDate.focus();
      return;
    }
    if (!room) {
      dom.lostRoom.focus();
      return;
    }
    if (!finder) {
      dom.lostFinder.focus();
      return;
    }

    var shift = LOST_SHIFTS.indexOf(dom.lostShift.value) !== -1 ? dom.lostShift.value : "Mañana";
    var status = LOST_STATUSES.indexOf(dom.lostStatus.value) !== -1 ? dom.lostStatus.value : "guardado";
    var now = new Date().toISOString();

    if (state.editingLostId) {
      for (var i = 0; i < state.lostItems.length; i++) {
        if (state.lostItems[i].id === state.editingLostId) {
          state.lostItems[i].itemName = itemName;
          state.lostItems[i].date = date;
          state.lostItems[i].room = room;
          state.lostItems[i].shift = shift;
          state.lostItems[i].finder = finder;
          state.lostItems[i].status = status;
          state.lostItems[i].updatedAt = now;
          break;
        }
      }
      showToast("Objeto actualizado en Objetos perdidos.");
    } else {
      state.lostItems.unshift({
        id: generateId(),
        itemName: itemName,
        date: date,
        room: room,
        shift: shift,
        finder: finder,
        status: status,
        createdAt: now,
        updatedAt: now
      });
      if (state.drawerFilter !== "todos" && state.drawerFilter !== status) {
        state.drawerFilter = "todos";
      }
      showToast("Objeto registrado en Objetos perdidos.");
    }

    saveToStorage();
    resetLostForm();
    renderDrawer();
    renderBoard();
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    if (!state.activeBlockId) {
      return;
    }

    var title = dom.entryTitle.value.trim();
    if (!title) {
      dom.entryTitleError.hidden = false;
      dom.entryTitle.focus();
      return;
    }
    dom.entryTitleError.hidden = true;

    var description = dom.entryDescription.value.trim();
    var status = VALID_STATUSES.indexOf(dom.entryStatus.value) !== -1
      ? dom.entryStatus.value
      : "pendiente";
    var now = new Date().toISOString();
    var entries = state.blocks[state.activeBlockId];

    if (state.editingEntryId) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].id === state.editingEntryId) {
          entries[i].title = title;
          entries[i].description = description;
          entries[i].status = status;
          entries[i].updatedAt = now;
          break;
        }
      }
      showToast("Registro actualizado en Cuadro #" + state.activeBlockId + ".");
    } else {
      entries.unshift({
        id: generateId(),
        title: title,
        description: description,
        status: status,
        createdAt: now,
        updatedAt: now
      });
      if (state.drawerFilter !== "todos" && state.drawerFilter !== status) {
        state.drawerFilter = "todos";
      }
      showToast("Registro agregado al Cuadro #" + state.activeBlockId + ".");
    }

    saveToStorage();
    resetForm();
    renderDrawer();
    renderBoard();
  }

  function updateEntryStatus(entryId, newStatus) {
    if (!state.activeBlockId) {
      return;
    }
    if (isLostBlockActive()) {
      if (LOST_STATUSES.indexOf(newStatus) === -1) {
        return;
      }
      for (var j = 0; j < state.lostItems.length; j++) {
        if (state.lostItems[j].id === entryId) {
          state.lostItems[j].status = newStatus;
          state.lostItems[j].updatedAt = new Date().toISOString();
          break;
        }
      }
      saveToStorage();
      renderDrawer();
      renderBoard();
      return;
    }
    if (VALID_STATUSES.indexOf(newStatus) === -1) {
      return;
    }
    var entries = state.blocks[state.activeBlockId];
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].id === entryId) {
        entries[i].status = newStatus;
        entries[i].updatedAt = new Date().toISOString();
        break;
      }
    }
    saveToStorage();
    renderDrawer();
    renderBoard();
  }

  function deleteEntry(entryId) {
    if (!state.activeBlockId) {
      return;
    }
    var blockId = state.activeBlockId;
    if (isLostBlockActive()) {
      var removedLostIdx = -1;
      var removedLost = null;
      for (var j = 0; j < state.lostItems.length; j++) {
        if (state.lostItems[j].id === entryId) {
          removedLostIdx = j;
          removedLost = state.lostItems[j];
          break;
        }
      }
      if (!removedLost) {
        return;
      }
      state.lostItems.splice(removedLostIdx, 1);
      if (state.editingLostId === entryId) {
        resetLostForm();
      }
      saveToStorage();
      renderDrawer();
      renderBoard();

      showToast("Objeto eliminado.", false, function () {
        var idx = Math.min(removedLostIdx, state.lostItems.length);
        state.lostItems.splice(idx, 0, removedLost);
        saveToStorage();
        if (state.activeBlockId === LOST_BLOCK_ID) {
          renderDrawer();
        }
        renderBoard();
      });
      return;
    }
    var entries = state.blocks[blockId];
    var removedIndex = -1;
    var removedEntry = null;

    for (var i = 0; i < entries.length; i++) {
      if (entries[i].id === entryId) {
        removedIndex = i;
        removedEntry = entries[i];
        break;
      }
    }

    if (!removedEntry) {
      return;
    }

    entries.splice(removedIndex, 1);
    if (state.editingEntryId === entryId) {
      resetForm();
    }

    saveToStorage();
    renderDrawer();
    renderBoard();

    showToast("Registro eliminado.", false, function () {
      var currentEntries = state.blocks[blockId];
      var insertAt = Math.min(removedIndex, currentEntries.length);
      currentEntries.splice(insertAt, 0, removedEntry);
      saveToStorage();
      if (state.activeBlockId === blockId) {
        renderDrawer();
      }
      renderBoard();
    });
  }

  function buildDrawerListText(blockId, filterKey, entries) {
    var filterLabel = DRAWER_FILTER_LABELS[filterKey] || "Todos";
    var isLost = blockId === LOST_BLOCK_ID;
    var heading = isLost ? "Objetos perdidos" : ("Cuadro #" + blockId);
    var lines = [
      heading + " — Listado: " + filterLabel + " (" + entries.length + ")",
      "Generado: " + formatDateTime(new Date().toISOString()),
      "----------------------------------------"
    ];

    entries.forEach(function (entry, index) {
      var statusLabel = STATUS_META[entry.status] ? STATUS_META[entry.status].label : entry.status;
      if (isLost) {
        lines.push((index + 1) + ". [" + statusLabel + "] " + entry.itemName);
        lines.push("   Fecha: " + formatShortDate(entry.date) + " | Habitación: " + (entry.room || "—") + " | Turno: " + (entry.shift || "—"));
        lines.push("   Encontró: " + (entry.finder || "—"));
      } else {
        var entryDate = entry.updatedAt && entry.updatedAt !== entry.createdAt
          ? "Editado " + formatDateTime(entry.updatedAt)
          : "Creado " + formatDateTime(entry.createdAt);
        lines.push((index + 1) + ". [" + statusLabel + "] " + entry.title);
        if (entry.description) {
          lines.push("   Descripción: " + entry.description);
        }
        lines.push("   Fecha: " + entryDate);
      }
    });

    return lines.join("\n");
  }

  function getActiveBlockDisplayName() {
    return isLostBlockActive() ? "Objetos perdidos" : ("Cuadro #" + state.activeBlockId);
  }

  function copyDrawerList() {
    if (!state.activeBlockId) {
      return;
    }
    var filtered = getFilteredDrawerEntries();
    if (filtered.length === 0) {
      showToast("No hay registros en este listado para copiar.", true);
      return;
    }
    var text = buildDrawerListText(state.activeBlockId, state.drawerFilter, filtered);
    var label = DRAWER_FILTER_LABELS[state.drawerFilter] || "Todos";
    var blockName = getActiveBlockDisplayName();

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(function () {
        showToast("Listado (" + label + ") de " + blockName + " copiado.");
      }).catch(function () {
        fallbackCopyText(text, label, blockName);
      });
    } else {
      fallbackCopyText(text, label, blockName);
    }
  }

  function fallbackCopyText(text, label, blockName) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      if (ok) {
        showToast("Listado (" + label + ") de " + blockName + " copiado.");
      } else {
        showToast("No se pudo copiar al portapapeles.", true);
      }
    } catch (err) {
      showToast("No se pudo copiar al portapapeles.", true);
    }
  }

  function downloadDrawerList() {
    if (!state.activeBlockId) {
      return;
    }
    var filtered = getFilteredDrawerEntries();
    if (filtered.length === 0) {
      showToast("No hay registros en este listado para descargar.", true);
      return;
    }
    var text = buildDrawerListText(state.activeBlockId, state.drawerFilter, filtered);
    var label = DRAWER_FILTER_LABELS[state.drawerFilter] || "Todos";
    var slug = state.drawerFilter.replace("_", "-");
    var prefix = isLostBlockActive() ? "objetos-perdidos" : ("cuadro-" + state.activeBlockId);
    var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);

    var link = document.createElement("a");
    link.href = url;
    link.download = prefix + "-" + slug + ".txt";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);

    showToast("Listado (" + label + ") descargado.");
  }

  function exportJson() {
    var payload = {
      app: "Tablero de Gestión 24 Cuadros",
      version: 1,
      exportedAt: new Date().toISOString(),
      blocks: state.blocks,
      lostItems: state.lostItems
    };
    var jsonText = JSON.stringify(payload, null, 2);
    var blob = new Blob([jsonText], { type: "application/json" });
    var url = URL.createObjectURL(blob);

    var dateStamp = new Date().toISOString().slice(0, 10);
    var link = document.createElement("a");
    link.href = url;
    link.download = "tablero-gestion-24-" + dateStamp + ".json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);

    showToast("Respaldo JSON exportado.");
  }

  function handleImportFile(event) {
    var file = event.target.files && event.target.files[0];
    if (!file) {
      return;
    }

    var reader = new FileReader();
    reader.onload = function (loadEvent) {
      try {
        var parsed = JSON.parse(String(loadEvent.target.result || ""));
        var normalized = normalizeBlocksPayload(parsed);
        if (!normalized) {
          showToast("El archivo JSON no tiene un formato válido de tablero.", true);
          return;
        }
        state.blocks = normalized;
        state.lostItems = normalizeLostItemsPayload(parsed);
        saveToStorage();
        resetForm();
        resetLostForm();
        if (state.activeBlockId) {
          renderDrawer();
        }
        renderBoard();
        showToast("Datos importados correctamente.");
      } catch (err) {
        console.error("Error al importar JSON:", err);
        showToast("No se pudo leer el archivo JSON seleccionado.", true);
      } finally {
        dom.inputImport.value = "";
      }
    };
    reader.onerror = function () {
      dom.inputImport.value = "";
      showToast("Error al leer el archivo.", true);
    };
    reader.readAsText(file, "UTF-8");
  }

  function showHoverPopover(card) {
    if (!card || !card.dataset.blockId || state.activeBlockId) {
      hideHoverPopover();
      return;
    }

    var blockId = card.dataset.blockId;
    var isLost = blockId === LOST_BLOCK_ID;
    var entries = isLost ? state.lostItems : (state.blocks[blockId] || []);
    var targetStatus = isLost ? "perdido" : "pendiente";
    var pendingEntries = entries.filter(function (entry) {
      return entry.status === targetStatus;
    });

    if (pendingEntries.length === 0) {
      hideHoverPopover();
      return;
    }

    state.hoveredBlockId = blockId;
    dom.hoverPopover.innerHTML = "";

    var header = document.createElement("div");
    header.className = "hover-popover-header";

    var titleSpan = document.createElement("span");
    titleSpan.textContent = isLost ? "Objetos perdidos" : ("Cuadro #" + blockId);

    var countSpan = document.createElement("span");
    countSpan.textContent = isLost
      ? pendingEntries.length + (pendingEntries.length === 1 ? " perdido" : " perdidos")
      : pendingEntries.length + (pendingEntries.length === 1 ? " pendiente" : " pendientes");

    header.appendChild(titleSpan);
    header.appendChild(countSpan);
    dom.hoverPopover.appendChild(header);

    var list = document.createElement("ul");
    list.className = "hover-popover-list";

    var maxVisible = 6;
    var itemsToShow = pendingEntries.slice(0, maxVisible);

    itemsToShow.forEach(function (entry) {
      var li = document.createElement("li");
      li.className = "hover-popover-item";

      var dot = document.createElement("span");
      dot.className = "dot dot-" + targetStatus;

      var content = document.createElement("div");

      var itemTitle = document.createElement("div");
      itemTitle.className = "hover-popover-item-title";
      itemTitle.textContent = isLost ? entry.itemName : entry.title;
      content.appendChild(itemTitle);

      var subText = isLost
        ? [formatShortDate(entry.date), entry.room, entry.shift, entry.finder].filter(Boolean).join(" · ")
        : entry.description;

      if (subText) {
        var itemDesc = document.createElement("div");
        itemDesc.className = "hover-popover-item-desc";
        itemDesc.textContent = subText;
        content.appendChild(itemDesc);
      }

      li.appendChild(dot);
      li.appendChild(content);
      list.appendChild(li);
    });

    dom.hoverPopover.appendChild(list);

    if (pendingEntries.length > maxVisible) {
      var more = document.createElement("div");
      more.className = "hover-popover-more";
      var remaining = pendingEntries.length - maxVisible;
      var singularWord = isLost ? " perdido más" : " pendiente más";
      var pluralWord = isLost ? " perdidos más" : " pendientes más";
      more.textContent = "+ " + remaining + (remaining === 1 ? singularWord : pluralWord);
      dom.hoverPopover.appendChild(more);
    }

    dom.hoverPopover.style.visibility = "hidden";
    dom.hoverPopover.hidden = false;

    var cardRect = card.getBoundingClientRect();
    var popRect = dom.hoverPopover.getBoundingClientRect();
    var margin = 12;
    var gap = 8;

    var left = cardRect.left + (cardRect.width - popRect.width) / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - popRect.width - margin));

    var top = cardRect.bottom + gap;
    if (top + popRect.height > window.innerHeight - margin && cardRect.top - popRect.height - gap >= margin) {
      top = cardRect.top - popRect.height - gap;
    } else if (top + popRect.height > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - popRect.height - margin);
    }

    dom.hoverPopover.style.left = Math.round(left) + "px";
    dom.hoverPopover.style.top = Math.round(top) + "px";
    dom.hoverPopover.style.visibility = "visible";
  }

  function hideHoverPopover() {
    state.hoveredBlockId = null;
    if (!dom.hoverPopover.hidden) {
      dom.hoverPopover.hidden = true;
    }
  }

  function showToast(message, isError, onUndo) {
    var toast = document.createElement("div");
    toast.className = "toast" + (isError ? " is-error" : "");

    var msgSpan = document.createElement("span");
    msgSpan.textContent = message;
    toast.appendChild(msgSpan);

    var timerId;

    if (typeof onUndo === "function") {
      var undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "toast-undo";
      undoBtn.textContent = "Deshacer";
      undoBtn.addEventListener("click", function () {
        clearTimeout(timerId);
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
        onUndo();
      });
      toast.appendChild(undoBtn);
    }

    dom.toastContainer.appendChild(toast);

    timerId = setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, onUndo ? 5000 : 3000);
  }

  function bindEvents() {
    dom.boardGrid.addEventListener("click", function (event) {
      var card = event.target.closest(".block-card");
      if (card && card.dataset.blockId) {
        openDrawer(card.dataset.blockId);
      }
    });

    dom.boardGrid.addEventListener("mouseover", function (event) {
      var card = event.target.closest(".block-card");
      if (!card) {
        hideHoverPopover();
        return;
      }
      if (state.hoveredBlockId !== card.dataset.blockId || dom.hoverPopover.hidden) {
        showHoverPopover(card);
      }
    });

    dom.boardGrid.addEventListener("mouseleave", hideHoverPopover);

    dom.boardGrid.addEventListener("focusin", function (event) {
      var card = event.target.closest(".block-card");
      if (card) {
        showHoverPopover(card);
      }
    });

    dom.boardGrid.addEventListener("focusout", function (event) {
      if (!event.relatedTarget || !dom.boardGrid.contains(event.relatedTarget)) {
        hideHoverPopover();
      }
    });

    window.addEventListener("scroll", hideHoverPopover, { passive: true });
    window.addEventListener("resize", hideHoverPopover);

    dom.btnCloseDrawer.addEventListener("click", closeDrawer);
    dom.drawerBackdrop.addEventListener("click", closeDrawer);

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && state.activeBlockId) {
        closeDrawer();
      }
    });

    dom.entryForm.addEventListener("submit", handleFormSubmit);
    dom.btnCancelEdit.addEventListener("click", resetForm);
    dom.entryTitle.addEventListener("input", function () {
      if (dom.entryTitle.value.trim()) {
        dom.entryTitleError.hidden = true;
      }
    });

    dom.lostForm.addEventListener("submit", handleLostFormSubmit);
    dom.btnCancelLostEdit.addEventListener("click", resetLostForm);
    dom.lostItemName.addEventListener("input", function () {
      if (dom.lostItemName.value.trim()) {
        dom.lostItemError.hidden = true;
      }
    });
    dom.lostDate.addEventListener("input", function () {
      if (dom.lostDate.value.trim()) {
        dom.lostDateError.hidden = true;
      }
    });
    dom.lostRoom.addEventListener("input", function () {
      if (dom.lostRoom.value.trim()) {
        dom.lostRoomError.hidden = true;
      }
    });
    dom.lostFinder.addEventListener("input", function () {
      if (dom.lostFinder.value.trim()) {
        dom.lostFinderError.hidden = true;
      }
    });

    dom.entriesList.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-action]");
      if (!button) {
        return;
      }
      var action = button.dataset.action;
      var entryId = button.dataset.entryId;
      if (action === "edit") {
        startEditEntry(entryId);
      } else if (action === "delete") {
        deleteEntry(entryId);
      }
    });

    dom.entriesList.addEventListener("change", function (event) {
      var select = event.target.closest("select[data-action='status']");
      if (!select) {
        return;
      }
      updateEntryStatus(select.dataset.entryId, select.value);
    });

    dom.searchInput.addEventListener("input", function () {
      state.search = dom.searchInput.value;
      renderBoard();
    });

    dom.filterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.filter = btn.dataset.filter;
        dom.filterButtons.forEach(function (other) {
          other.classList.toggle("is-active", other === btn);
        });
        renderBoard();
      });
    });

    dom.btnClearFilters.addEventListener("click", function () {
      state.search = "";
      state.filter = "todos";
      dom.searchInput.value = "";
      dom.filterButtons.forEach(function (btn) {
        btn.classList.toggle("is-active", btn.dataset.filter === "todos");
      });
      renderBoard();
    });

    dom.drawerFilterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.drawerFilter = btn.dataset.drawerFilter;
        renderDrawer();
      });
    });

    dom.btnCopyList.addEventListener("click", copyDrawerList);
    dom.btnDownloadList.addEventListener("click", downloadDrawerList);

    dom.btnExport.addEventListener("click", exportJson);
    dom.inputImport.addEventListener("change", handleImportFile);
  }

  function init() {
    populateRoomsDatalist();
    loadFromStorage();
    bindEvents();
    renderBoard();
  }

  init();
})();
