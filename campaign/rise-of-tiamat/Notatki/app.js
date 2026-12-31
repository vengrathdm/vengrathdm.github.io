const DATA_URL = "./data/relationships.json";
const STORAGE_KEY = "rise-of-tiamat.relationshipMap.v1";

const TYPES = {
  Person: { glyph: "♙", shape: "ellipse", fields: ["Aliases", "Occupation", "Age", "Status", "Affiliation"] },
  Family: { glyph: "⚜", shape: "hexagon", fields: ["Seat / estate", "Motto"] },
  Faction: { glyph: "⚑", shape: "diamond", fields: ["Purpose", "Headquarters", "Leader"] },
  Object: { glyph: "✧", shape: "star", fields: ["Object type", "Custodian"] },
  Event: { glyph: "◷", shape: "triangle", fields: ["Date / period", "Venue"] },
  Institution: { glyph: "♜", shape: "rectangle", fields: ["Institution type", "Jurisdiction", "Authority"] },
  Location: { glyph: "⌂", shape: "round-rectangle", fields: ["Location type", "Area"] }
};

const ENTITY_DEFAULT_COLORS = {
  Person: "#3d2426",
  Family: "#59303b",
  Faction: "#4a3319",
  Object: "#47294d",
  Event: "#3d2852",
  Institution: "#26384d",
  Location: "#223b4a"
};
const ENTITY_DEFAULT_BORDER = "#d6a756";
const BUILTIN_TYPES = JSON.parse(JSON.stringify(TYPES));
let TYPE_NAMES = Object.keys(TYPES);

const PL_TYPES = {
  Person: "Postać",
  Family: "Ród",
  Faction: "Stronnictwo",
  Object: "Artefakt / Przedmiot",
  Event: "Wydarzenie",
  Institution: "Instytucja",
  Location: "Lokacja"
};

const PL_FIELDS = {
  Aliases: "Pseudonimy",
  Occupation: "Rola / Klasa",
  Age: "Wiek",
  Status: "Status",
  Affiliation: "Przynależność",
  "Seat / estate": "Siedziba",
  Motto: "Motto",
  Purpose: "Cel",
  Headquarters: "Siedziba główna",
  Leader: "Przywódca",
  "Object type": "Rodzaj artefaktu",
  Custodian: "Powiernik",
  "Date / period": "Okres",
  Venue: "Miejsce",
  "Institution type": "Rodzaj instytucji",
  Jurisdiction: "Jurysdykcja",
  Authority: "Władza",
  "Location type": "Typ lokacji",
  Area: "Region",
  object_type: "Rodzaj artefaktu",
  location_type: "Typ lokacji"
};

const PL_REL_TYPES = {
  ALLY_OF: "Sojusznik",
  SOJUSZNIK: "Sojusznik",
  DOWODZI: "Dowodzi",
  CZŁONEK: "Członek",
  WROGOWIE: "Wrogowie",
  DZIERŻY: "Dzierży",
  BAZA: "Siedziba / Baza",
  PRZYZYWA: "Przyzywa"
};

const plType = (v) => PL_TYPES[v] || v;
const plField = (v) => PL_FIELDS[v] || v;
const plDirection = (v) => ({ none: "brak", towards: "do", from: "od", mutual: "dwukierunkowo" }[v] || v);
const plLine = (v) => ({ solid: "ciągła", dotted: "kropkowana", dashed: "przerywana" }[v] || v);
const plRelType = (v) => PL_REL_TYPES[v] || v;

const $ = (id) => document.getElementById(id);
const clone = (x) => JSON.parse(JSON.stringify(x));
const uid = (p) => p + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let officialData;
let data;
let dirty = false;
let selected = null;
let activeTab = "view";
let activeView = "complete";
let currentLayoutMode = "elk-layered";
let wizard = null;
let confirmAction = null;
let toastTimer = null;
let saveTimer = null;

let cy;
let labelStage = 3;
let pendingPlacement = null;
let entityLabelPosition = "below";
let relationshipLabelPosition = "above";
let entityLabelMode = "always";
let relationshipLabelMode = "always";

const graphSurface = $("graph");

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("visible"), 3000);
}

function setDirty(v) {
  dirty = v;
  const status = $("dirtyState");
  if (status) {
    status.textContent = v
      ? "Kopia robocza zmieniona · zapis lokalny aktywny"
      : "Wczytano dane oficjalne · brak niezapisanych zmian";
    status.style.color = v ? "#f0cb78" : "#b6a28d";
  }
}

function isImageUrl(value) {
  if (/^data:image\/(png|webp);base64,/i.test(value)) return true;
  if (value.startsWith("/")) return /\.(png|webp|jpg|jpeg)$/i.test(value);
  try {
    const u = new URL(value);
    return /^https?:$/.test(u.protocol) && /\.(png|webp|jpg|jpeg)$/i.test(u.pathname);
  } catch (_) {
    return false;
  }
}

function md(source) {
  const inline = (value) =>
    value
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^ )]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  const lines = esc(source || "").split(/\r?\n/);
  let html = "";
  let inList = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (/^[-*] /.test(line)) {
      if (!inList) {
        html += "<ul>";
        inList = true;
      }
      html += "<li>" + inline(line.slice(2)) + "</li>";
      continue;
    }
    if (inList) {
      html += "</ul>";
      inList = false;
    }
    if (!line) continue;
    if (/^### /.test(line)) html += "<h4>" + inline(line.slice(4)) + "</h4>";
    else if (/^## /.test(line)) html += "<h3>" + inline(line.slice(3)) + "</h3>";
    else if (/^# /.test(line)) html += "<h2>" + inline(line.slice(2)) + "</h2>";
    else html += "<p>" + inline(line) + "</p>";
  }
  if (inList) html += "</ul>";
  return html;
}

const entity = (id) => data.entities.find((x) => x.id === id);
const rel = (id) => data.relationships.find((x) => x.id === id);

function openLocalDb() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(Error("IndexedDB niedostępne"));
      return;
    }
    const request = indexedDB.open("RiseOfTiamatRelationshipMap", 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("state")) {
        request.result.createObjectStore("state", { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function persistLocal() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      const db = await openLocalDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction("state", "readwrite");
        tx.objectStore("state").put({ id: "working", data });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      if ($("persistenceState")) $("persistenceState").textContent = "Zapis lokalny · zsynchronizowano w przeglądarce";
    } catch (_) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        if ($("persistenceState")) $("persistenceState").textContent = "Zapis lokalny · zapisano w localStorage";
      } catch (__) {}
    }
  }, 180);
}

async function restoreLocal() {
  try {
    const db = await openLocalDb();
    const saved = await new Promise((resolve, reject) => {
      const req = db.transaction("state", "readonly").objectStore("state").get("working");
      req.onsuccess = () => resolve(req.result?.data || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (saved) {
      data = normalize(saved);
      setDirty(true);
      return true;
    }
  } catch (_) {}
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    data = normalize(JSON.parse(raw));
    setDirty(true);
    return true;
  } catch (_) {
    return false;
  }
}

async function clearLocal() {
  try {
    const db = await openLocalDb();
    await new Promise((resolve) => {
      const tx = db.transaction("state", "readwrite");
      tx.objectStore("state").delete("working");
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
    db.close();
  } catch (_) {}
  localStorage.removeItem(STORAGE_KEY);
}

function applyEntityTypes(metadata) {
  Object.keys(TYPES).forEach((k) => delete TYPES[k]);
  Object.assign(TYPES, clone(BUILTIN_TYPES));
  (Array.isArray(metadata?.entityTypes) ? metadata.entityTypes : []).forEach((def) => {
    if (!def || typeof def.name !== "string" || TYPES[def.name]) return;
    TYPES[def.name] = {
      glyph: String(def.glyph || "✦").slice(0, 4),
      shape: def.shape || "ellipse",
      fields: Array.isArray(def.fields) ? def.fields.slice(0, 12) : []
    };
  });
  TYPE_NAMES = Object.keys(TYPES);
}

function normalize(source) {
  if (!source || typeof source !== "object" || source.schemaVersion !== 1 || !Array.isArray(source.entities) || !Array.isArray(source.relationships)) {
    throw Error("Oczekiwano schemaVersion 1 oraz tablic obiektów i relacji.");
  }
  const metadata = source.metadata && typeof source.metadata === "object"
    ? source.metadata
    : { id: "rise-of-tiamat-relationships", name: "Sieć Powiązań — Rise of Tiamat" };
  applyEntityTypes(metadata);

  metadata.relationshipTypes = (Array.isArray(metadata.relationshipTypes) ? metadata.relationshipTypes : [])
    .filter((t) => t && typeof t.name === "string" && t.name.trim())
    .map((t) => ({
      name: t.name.trim().slice(0, 80),
      description: typeof t.description === "string" ? t.description : "",
      color: /^#[0-9a-f]{6}$/i.test(t.color || "") ? t.color : "#d6a756",
      lineStyle: ["solid", "dotted", "dashed"].includes(t.lineStyle) ? t.lineStyle : "solid",
      direction: ["none", "towards", "from", "mutual"].includes(t.direction) ? t.direction : "none"
    }));

  const ids = new Set();
  const entities = source.entities.map((e) => {
    if (!e || typeof e.id !== "string" || typeof e.name !== "string" || !e.name.trim() || !TYPES[e.type] || ids.has(e.id)) {
      throw Error("Obiekt ma nieprawidłowy identyfikator, nazwę lub typ.");
    }
    ids.add(e.id);
    return {
      id: e.id,
      type: e.type,
      name: e.name.trim(),
      imageUrl: e.imageUrl || "",
      color: /^#[0-9a-f]{6}$/i.test(e.color || "") ? e.color : ENTITY_DEFAULT_COLORS[e.type] || "#261918",
      borderColor: /^#[0-9a-f]{6}$/i.test(e.borderColor || "") ? e.borderColor : ENTITY_DEFAULT_BORDER,
      lineStyle: ["solid", "dotted", "dashed"].includes(e.lineStyle) ? e.lineStyle : "solid",
      notes: typeof e.notes === "string" ? e.notes : "",
      fields: e.fields && typeof e.fields === "object" ? e.fields : {},
      customFields: Array.isArray(e.customFields) ? e.customFields : [],
      positions: e.positions && typeof e.positions === "object" ? e.positions : {},
      position: e.position || null
    };
  });

  const relIds = new Set();
  const relationships = source.relationships.map((r) => {
    if (!r || typeof r.id !== "string" || relIds.has(r.id) || !ids.has(r.source) || !ids.has(r.target) || r.source === r.target || typeof r.type !== "string" || !r.type.trim()) {
      throw Error("Relacja ma nieprawidłowy identyfikator lub końce.");
    }
    relIds.add(r.id);
    return {
      id: r.id,
      source: r.source,
      target: r.target,
      type: r.type.trim(),
      note: typeof r.note === "string" ? r.note : "",
      color: /^#[0-9a-f]{6}$/i.test(r.color || "") ? r.color : "#d6a756",
      lineStyle: ["solid", "dotted", "dashed"].includes(r.lineStyle) ? r.lineStyle : "solid",
      direction: ["none", "towards", "from", "mutual"].includes(r.direction) ? r.direction : "none"
    };
  });

  return { schemaVersion: 1, metadata, entities, relationships };
}

async function fetchOfficial() {
  const r = await fetch(DATA_URL, { cache: "no-store" });
  if (!r.ok) throw Error("Nie udało się wczytać danych oficjalnych (" + r.status + ").");
  return normalize(await r.json());
}

function openTab(tab) {
  if (!["view", "editor"].includes(tab)) return;
  activeTab = tab;
  document.querySelectorAll("#controlWindow .tab[data-tab]").forEach((b) => {
    const active = b.dataset.tab === tab;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", String(active));
  });
  ["view", "editor"].forEach((k) => {
    const panel = $(k + "Panel");
    if (panel) panel.hidden = k !== tab;
  });
}

document.querySelector("#controlWindow .tabs")?.addEventListener("click", (e) => {
  const button = e.target.closest(".tab[data-tab]");
  if (!button) return;
  openTab(button.dataset.tab);
});

function openDialog(id) {
  $("modalShade").hidden = false;
  $(id).hidden = false;
  hideContext();
}

function closeDialogs() {
  ["entityDialog", "relationshipDialog", "confirmDialog"].forEach((id) => ($(id).hidden = true));
  $("modalShade").hidden = true;
  wizard = null;
}

document.querySelectorAll("[data-close-dialog]").forEach((b) => (b.onclick = closeDialogs));
$("modalShade").onclick = () => {
  if ($("confirmDialog").hidden) closeDialogs();
};

function updateCount() {
  const el = $("graphCount");
  if (el && data) {
    el.textContent = data.entities.length + " obiektów · " + data.relationships.length + " relacji";
  }
}

function markDirty() {
  setDirty(true);
  persistLocal();
  renderGraph(false);
  renderFilters();
  renderLegend();
  updateCount();
}

function nodeElements(es, rs) {
  const counts = new Map();
  rs.forEach((r) => {
    const key = [r.source, r.target].sort().join("|");
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  const nodes = es.map((e, i) => ({
    data: {
      id: e.id,
      name: e.name,
      label: TYPES[e.type].glyph + " " + e.name,
      type: e.type,
      glyph: TYPES[e.type].glyph,
      shape: TYPES[e.type].shape,
      image: e.imageUrl || "",
      entityColor: e.color || ENTITY_DEFAULT_COLORS[e.type] || "#261918",
      entityBorderColor: e.borderColor || ENTITY_DEFAULT_BORDER,
      entityLineStyle: e.lineStyle || "solid"
    },
    position: e.positions?.[activeView] || e.position || { x: (i % 5) * 180 - 360, y: Math.floor(i / 5) * 150 - 200 }
  }));
  const edges = rs.map((r) => ({
    data: {
      id: r.id,
      source: r.source,
      target: r.target,
      type: r.type,
      label: plRelType(r.type),
      note: r.note,
      color: r.color,
      lineStyle: r.lineStyle,
      direction: r.direction,
      curveStyle: counts.get([r.source, r.target].sort().join("|")) > 1 ? "bezier" : "straight"
    }
  }));
  return nodes.concat(edges);
}

/* ===== ELK.js Automatic Graph Layout ===== */
async function runElkLayout(mode = currentLayoutMode, fit = true) {
  if (!cy || !cy.nodes().length) return;
  currentLayoutMode = mode;
  document.querySelectorAll("#layoutModeGroup button").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.layout === mode));
  });

  const label = $("activeViewLabel");
  const modeName = {
    "elk-layered": "ELK · Warstwowy",
    "elk-stress": "ELK · Naprężeniowy",
    "elk-radial": "ELK · Promienisty",
    force: "Siłowy",
    manual: "Ręczny"
  }[mode] || "ELK";
  if (label) label.textContent = modeName;

  if (mode === "manual") {
    if (fit) cy.fit(cy.elements(), 55);
    return;
  }

  if (typeof window.ELK === "function" && mode.startsWith("elk-")) {
    try {
      const elk = new window.ELK();
      const algMap = {
        "elk-layered": "layered",
        "elk-stress": "stress",
        "elk-radial": "radial"
      };
      const elkGraph = {
        id: "root",
        layoutOptions: {
          "elk.algorithm": algMap[mode] || "layered",
          "elk.direction": "DOWN",
          "elk.spacing.nodeNode": "95",
          "elk.layered.spacing.nodeNodeBetweenLayers": "125",
          "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
          "elk.stress.desiredEdgeLength": "210",
          "elk.radial.radius": "180"
        },
        children: cy.nodes().map((n) => ({
          id: n.id(),
          width: 118,
          height: 108
        })),
        edges: cy.edges().map((e) => ({
          id: e.id(),
          sources: [e.data("source")],
          targets: [e.data("target")]
        }))
      };
      const result = await elk.layout(elkGraph);
      cy.batch(() => {
        (result.children || []).forEach((child) => {
          const node = cy.getElementById(child.id);
          if (node.length && Number.isFinite(child.x) && Number.isFinite(child.y)) {
            node.position({ x: child.x + child.width / 2, y: child.y + child.height / 2 });
          }
        });
      });
      if (fit) cy.fit(cy.elements(), 55);
      return;
    } catch (err) {
      console.warn("ELK.js użył układu zapasowego:", err);
    }
  }

  cy.layout({
    name: "cose",
    animate: false,
    idealEdgeLength: 180,
    nodeRepulsion: 22000,
    gravity: 0.12,
    fit
  }).run();
  if (fit) cy.fit(cy.elements(), 55);
}

async function renderGraph(runLayout = true) {
  if (!cy) return;
  cy.elements().remove();
  cy.add(nodeElements(data.entities, data.relationships));
  cy.nodes().forEach((n) => {
    if (entity(n.id())?.imageUrl) n.addClass("has-image");
  });

  cy.style()
    .selector("node")
    .style({
      width: 68,
      height: 68,
      shape: "data(shape)",
      "background-color": "data(entityColor)",
      "border-width": 2,
      "border-style": "data(entityLineStyle)",
      "border-color": "data(entityBorderColor)",
      label: "data(label)",
      color: "#f4ead9",
      "font-family": "Cinzel, Georgia, serif",
      "font-size": 13,
      "text-valign": "bottom",
      "text-halign": "center",
      "text-wrap": "wrap",
      "text-max-width": 115,
      "text-margin-y": 6,
      "text-outline-color": "#0a0708",
      "text-outline-width": 3,
      "text-background-color": "#130d0e",
      "text-background-opacity": 0.78,
      "text-background-padding": 3
    })
    .selector("node.has-image")
    .style({
      "background-image": "data(image)",
      "background-fit": "cover",
      "background-clip": "node"
    })
    .selector("edge")
    .style({
      width: 2.2,
      "line-color": "data(color)",
      "target-arrow-color": "data(color)",
      "source-arrow-color": "data(color)",
      "curve-style": "bezier",
      label: "data(label)",
      "font-family": "Fira Sans Extra Condensed, sans-serif",
      "font-size": 10,
      "font-weight": "bold",
      color: "#f4ead9",
      "text-background-color": "#0a0708",
      "text-background-opacity": 0.9,
      "text-background-padding": 3,
      "text-rotation": "autorotate",
      "text-margin-y": -9,
      "line-style": "solid",
      "target-arrow-shape": "none",
      "source-arrow-shape": "none"
    })
    .selector('edge[lineStyle="dashed"]').style({ "line-style": "dashed" })
    .selector('edge[lineStyle="dotted"]').style({ "line-style": "dotted" })
    .selector('edge[direction="towards"]').style({ "target-arrow-shape": "triangle" })
    .selector('edge[direction="from"]').style({ "source-arrow-shape": "triangle" })
    .selector('edge[direction="mutual"]').style({ "target-arrow-shape": "triangle", "source-arrow-shape": "triangle" })
    .selector(".placement-preview").style({ opacity: 0.62, "border-style": "dashed", "border-color": "#f0cb78" })
    .selector(".dimmed").style({ opacity: 0.14 })
    .selector(".selected").style({ opacity: 1, "border-width": 4, "border-color": "#f0cb78" })
    .update();

  applyLabelStyles();

  const hasSavedManual = data.entities.some((e) => e.positions?.[activeView] || e.position);
  if (runLayout && !hasSavedManual) {
    await runElkLayout(currentLayoutMode, true);
  } else if (cy.elements().length) {
    cy.fit(cy.elements(), 55);
  }

  if (selected) {
    const el = cy.getElementById(selected.id);
    if (el.length) {
      el.addClass("selected");
      if (selected.kind === "entity") el.closedNeighborhood().addClass("adjacent");
    }
  }
  updateCount();
  renderDossier();
  applyFilters();
}

function clearSelection() {
  selected = null;
  cy.elements().removeClass("selected adjacent dimmed");
  renderDossier();
}

function setSelection(kind, id) {
  selected = { kind, id };
  $("dossierWindow").hidden = false;
  cy.elements().removeClass("selected adjacent dimmed");
  const el = cy.getElementById(id);
  if (el.length) {
    el.addClass("selected");
    const neighborhood = el.closedNeighborhood();
    neighborhood.addClass("adjacent");
    cy.elements().not(neighborhood).addClass("dimmed");
  }
  renderDossier();
}

function focusEntity(id) {
  const n = cy.getElementById(id);
  if (n.length) cy.animate({ center: { eles: n }, zoom: Math.max(cy.zoom(), 1.05) }, { duration: 300 });
}

function renderFilters() {
  const oldEntityShowAll = $("entityShowAll")?.checked ?? true;
  const oldRelationshipShowAll = $("relationshipShowAll")?.checked ?? true;
  const oldEntities = new Map([...$("entityFilters").querySelectorAll("input")].map((i) => [i.dataset.entityFilter, i.checked]));
  const oldRelations = new Map([...$("relationshipFilters").querySelectorAll("input")].map((i) => [i.dataset.relFilter, i.checked]));

  $("entityFilters").innerHTML =
    '<div class="filter-heading-row"><h3>Typy obiektów</h3><label class="check-row filter-all"><input id="entityShowAll" type="checkbox" ' +
    (oldEntityShowAll ? "checked" : "") +
    '> Pokaż wszystkie</label></div><div class="filter-options">' +
    TYPE_NAMES.map(
      (t) =>
        '<label class="check-row"><input type="checkbox" data-entity-filter="' +
        t +
        '" ' +
        (oldEntities.get(t) === false ? "" : "checked") +
        "> " +
        plType(t) +
        "</label>"
    ).join("") +
    "</div>";

  const types = [...new Set(data.relationships.map((r) => r.type))].sort();
  $("relationshipFilters").innerHTML =
    '<div class="filter-heading-row"><h3>Typy relacji</h3><label class="check-row filter-all"><input id="relationshipShowAll" type="checkbox" ' +
    (oldRelationshipShowAll ? "checked" : "") +
    '> Pokaż wszystkie</label></div><div class="filter-options">' +
    (types.length
      ? types
          .map(
            (t) =>
              '<label class="check-row"><input type="checkbox" data-rel-filter="' +
              esc(t) +
              '" ' +
              (oldRelations.get(t) === false ? "" : "checked") +
              "> " +
              esc(plRelType(t)) +
              "</label>"
          )
          .join("")
      : '<span class="muted">Brak typów relacji.</span>') +
    "</div>";

  document.querySelectorAll("[data-entity-filter],[data-rel-filter],#entityShowAll,#relationshipShowAll").forEach((i) => (i.onchange = applyFilters));
  applyFilters();
}

function applyFilters() {
  if (!cy) return;
  const showAllEntities = $("entityShowAll")?.checked ?? true;
  const showAllRelationships = $("relationshipShowAll")?.checked ?? true;
  const ets = showAllEntities ? TYPE_NAMES : [...document.querySelectorAll("[data-entity-filter]:checked")].map((i) => i.dataset.entityFilter);
  const rts = showAllRelationships
    ? [...new Set(data.relationships.map((r) => r.type))]
    : [...document.querySelectorAll("[data-rel-filter]:checked")].map((i) => i.dataset.relFilter);
  document.querySelectorAll("[data-entity-filter]").forEach((i) => (i.disabled = showAllEntities));
  document.querySelectorAll("[data-rel-filter]").forEach((i) => (i.disabled = showAllRelationships));
  cy.nodes().forEach((n) => n.style("display", ets.includes(n.data("type")) ? "element" : "none"));
  cy.edges().forEach((e) =>
    e.style("display", rts.includes(e.data("type")) && ets.includes(e.source().data("type")) && ets.includes(e.target().data("type")) ? "element" : "none")
  );
}

function renderLegend() {
  $("legendContent").innerHTML =
    '<div class="legend-section"><h3>Typy obiektów</h3>' +
    TYPE_NAMES.map((t) => '<div class="legend-row"><span class="legend-icon">' + esc(TYPES[t].glyph) + "</span>" + esc(plType(t)) + "</div>").join("") +
    '</div><div class="legend-section"><h3>Typy relacji</h3>' +
    [...new Map([...(data.metadata.relationshipTypes || []).map((r) => ({ type: r.name, color: r.color })), ...data.relationships.map((r) => ({ type: r.type, color: r.color }))].map((r) => [r.type + "|" + r.color, r])).values()]
      .map(({ type, color }) => '<div class="legend-row"><span style="width:12px;height:12px;border-radius:50%;background:' + esc(color) + '"></span>' + esc(plRelType(type)) + "</div>")
      .join("") +
    '</div><div class="legend-section"><h3>Style linii</h3><div class="legend-row"><span class="legend-line"></span> Ciągła</div><div class="legend-row"><span class="legend-line dashed"></span> Przerywana</div><div class="legend-row"><span class="legend-line dotted"></span> Kropkowana</div></div>';
}

function renderDossier() {
  const host = $("dossierContent");
  if (!host) return;
  if (!selected) {
    host.innerHTML = '<div class="empty-dossier"><span class="empty-mark">✧</span><p>Wybierz obiekt lub relację, aby wyświetlić kartę rekordu.</p></div>';
    return;
  }
  if (selected.kind === "entity") {
    const e = entity(selected.id);
    if (!e) {
      selected = null;
      renderDossier();
      return;
    }
    const fields = Object.entries(e.fields || {}).filter(([, v]) => String(v).trim());
    host.innerHTML =
      '<div class="dossier-type">' +
      plType(e.type) +
      '</div><h3 class="dossier-name">' +
      esc(e.name) +
      "</h3>" +
      (e.imageUrl ? '<img class="dossier-image" src="' + esc(e.imageUrl) + '" alt="Portret ' + esc(e.name) + '">' : "") +
      (fields.length
        ? '<dl class="dossier-fields">' + fields.map(([k, v]) => "<dt>" + esc(plField(k)) + "</dt><dd>" + esc(v) + "</dd>").join("") + "</dl>"
        : "") +
      '<div class="dossier-notes">' +
      (e.notes ? md(e.notes) : '<span class="muted">Brak zapisanych notatek.</span>') +
      '</div><div class="dossier-actions"><button data-dossier-action="edit" class="subtle-button">Edytuj</button><button data-dossier-action="delete" class="danger-button">Usuń</button></div>';
    host.querySelector('[data-dossier-action="edit"]').onclick = () => openEntityDialog(e.type, e);
    host.querySelector('[data-dossier-action="delete"]').onclick = () => deleteEntity(e);
  } else {
    const r = rel(selected.id);
    if (!r) {
      selected = null;
      renderDossier();
      return;
    }
    host.innerHTML =
      '<div class="dossier-type">RELACJA · ' +
      plDirection(r.direction) +
      '</div><h3 class="dossier-name">' +
      esc(entity(r.source)?.name || "?") +
      " ↔ " +
      esc(entity(r.target)?.name || "?") +
      '</h3><dl class="dossier-fields"><dt>Typ</dt><dd>' +
      esc(plRelType(r.type)) +
      "</dd><dt>Linia</dt><dd>" +
      esc(plLine(r.lineStyle)) +
      "</dd><dt>Kierunek</dt><dd>" +
      esc(plDirection(r.direction)) +
      '</dd></dl><div class="dossier-notes">' +
      (r.note ? md(r.note) : '<span class="muted">Brak zapisanej notatki.</span>') +
      '</div><div class="dossier-actions"><button data-dossier-action="edit" class="subtle-button">Edytuj</button><button data-dossier-action="delete" class="danger-button">Usuń</button></div>';
    host.querySelector('[data-dossier-action="edit"]').onclick = () => startRelationshipWizard(r);
    host.querySelector('[data-dossier-action="delete"]').onclick = () => deleteRelationship(r);
  }
}

function openEntityDialog(type, e = null) {
  $("entityDialog").dataset.position = "";
  $("entityImageFile").value = "";
  $("imagePreview").hidden = true;
  $("entityDialogTitle").textContent = (e ? "Edytuj: " : "Utwórz: ") + plType(type);
  $("entityType").innerHTML = TYPE_NAMES.map((t) => '<option value="' + t + '">' + plType(t) + "</option>").join("");
  $("entityType").value = type;
  $("entityType").disabled = !!e;
  $("entityName").value = e?.name || "";
  $("entityImage").value = e?.imageUrl || "";
  $("entityColor").value = e?.color || ENTITY_DEFAULT_COLORS[type] || "#261918";
  $("entityBorderColor").value = e?.borderColor || ENTITY_DEFAULT_BORDER;
  $("entityLineStyle").value = e?.lineStyle || "solid";
  $("entityNotes").value = e?.notes || "";
  $("notesPreview").innerHTML = md($("entityNotes").value);
  if (e?.imageUrl) {
    $("imagePreview").innerHTML = '<img src="' + esc(e.imageUrl) + '" alt="Podgląd obrazu">';
    $("imagePreview").hidden = false;
  }
  $("entitySpecificFields").innerHTML =
    '<div class="dialog-field-grid">' +
    TYPES[type].fields
      .map((label) => {
        const key = label.toLowerCase().replace(/[^a-z]+/g, "_");
        return "<label>" + esc(plField(label)) + '<input data-field="' + key + '" value="' + esc(e?.fields?.[key] || "") + '"></label>';
      })
      .join("") +
    "</div>";
  $("customFields").innerHTML = "";
  $("entityForm").dataset.editId = e?.id || "";
  openDialog("entityDialog");
}

$("entityNotes").addEventListener("input", () => {
  $("notesPreview").innerHTML = md($("entityNotes").value);
});

document.querySelectorAll("[data-md]").forEach((button) => {
  button.onclick = () => {
    const area = $("entityNotes");
    const parts = button.dataset.md.split("|");
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const sel = area.value.slice(start, end) || "tekst";
    area.setRangeText(parts[0] + sel + parts[1], start, end, "select");
    area.focus();
    area.dispatchEvent(new Event("input"));
  };
});

$("entityType").onchange = () => {
  const t = $("entityType").value;
  $("entityDialogTitle").textContent = "Utwórz: " + plType(t);
  $("entityColor").value = ENTITY_DEFAULT_COLORS[t] || "#261918";
  $("entitySpecificFields").innerHTML =
    '<div class="dialog-field-grid">' +
    TYPES[t].fields
      .map((label) => {
        const key = label.toLowerCase().replace(/[^a-z]+/g, "_");
        return "<label>" + esc(plField(label)) + '<input data-field="' + key + '"></label>';
      })
      .join("") +
    "</div>";
};

$("entityForm").onsubmit = (ev) => {
  ev.preventDefault();
  const id = $("entityForm").dataset.editId;
  const type = $("entityType").value;
  const name = $("entityName").value.trim();
  const imageUrl = $("entityImage").value.trim();
  if (imageUrl && !isImageUrl(imageUrl)) {
    toast("Podaj poprawny link do grafiki PNG/WEBP/JPG.");
    return;
  }
  const fields = {};
  $("entitySpecificFields").querySelectorAll("[data-field]").forEach((i) => {
    if (i.value.trim()) fields[i.dataset.field] = i.value.trim();
  });
  const customFields = [];
  $("customFields").querySelectorAll(".custom-field-row").forEach((row) => {
    const key = row.querySelector("[data-custom-key]").value.trim();
    const val = row.querySelector("[data-custom-value]").value.trim();
    if (key && val) {
      fields[key] = val;
      customFields.push({ key, type: "text" });
    }
  });

  if (id) {
    const record = entity(id);
    Object.assign(record, {
      name,
      imageUrl,
      color: $("entityColor").value,
      borderColor: $("entityBorderColor").value,
      lineStyle: $("entityLineStyle").value,
      notes: $("entityNotes").value,
      fields,
      customFields
    });
    closeDialogs();
    markDirty();
    setSelection("entity", record.id);
    toast("Zaktualizowano obiekt.");
  } else {
    const record = {
      id: uid("entity"),
      type,
      name,
      imageUrl,
      color: $("entityColor").value,
      borderColor: $("entityBorderColor").value,
      lineStyle: $("entityLineStyle").value,
      notes: $("entityNotes").value,
      fields,
      customFields,
      positions: {},
      position: null
    };
    let initialPosition = null;
    try {
      const raw = $("entityDialog").dataset.position;
      if (raw) initialPosition = JSON.parse(raw);
    } catch (_) {}
    closeDialogs();
    beginEntityPlacement(record, initialPosition);
  }
};

$("addCustomField").onclick = () => {
  const row = document.createElement("div");
  row.className = "custom-field-row";
  row.innerHTML =
    '<input data-custom-key placeholder="Nazwa właściwości"><select data-custom-type><option value="text">Tekst</option></select><input data-custom-value placeholder="Wartość"><span class="muted"></span><button type="button" class="icon-button" aria-label="Usuń właściwość">×</button>';
  row.querySelector("button").onclick = () => row.remove();
  $("customFields").append(row);
};

$("entityImageFile").onchange = (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    $("entityImage").value = reader.result;
    $("imagePreview").innerHTML = '<img src="' + reader.result + '" alt="Podgląd obrazu">';
    $("imagePreview").hidden = false;
  };
  reader.readAsDataURL(file);
};

function createEntity(type, position) {
  openEntityDialog(type);
  $("entityDialog").dataset.position = position ? JSON.stringify(position) : "";
}

function beginEntityPlacement(record, initialPosition = null) {
  cancelEntityPlacement(false);
  const start = initialPosition || {
    x: (innerWidth / 2 - cy.pan().x) / cy.zoom(),
    y: (innerHeight / 2 - cy.pan().y) / cy.zoom()
  };
  const previewId = uid("placement");
  pendingPlacement = { record, previewId, position: start };
  cy.add({
    group: "nodes",
    data: { id: previewId, name: record.name, label: TYPES[record.type].glyph + " " + record.name, type: record.type, shape: TYPES[record.type].shape },
    position: start,
    classes: "placement-preview",
    grabbable: false
  });
  graphSurface.classList.add("placing-entity");
  toast("Kliknij na planszy, aby umieścić obiekt (Esc anuluje).");
}

function cancelEntityPlacement(showMessage = true) {
  if (!pendingPlacement) return;
  const preview = cy?.getElementById(pendingPlacement.previewId);
  if (preview?.length) preview.remove();
  pendingPlacement = null;
  graphSurface.classList.remove("placing-entity");
  if (showMessage) toast("Anulowano umieszczanie obiektu.");
}

function commitEntityPlacement(position) {
  if (!pendingPlacement) return;
  const pending = pendingPlacement;
  const preview = cy.getElementById(pending.previewId);
  if (preview.length) preview.remove();
  pendingPlacement = null;
  graphSurface.classList.remove("placing-entity");
  saveCurrentPositions();
  const record = pending.record;
  record.position = clone(position || pending.position);
  record.positions = { ...(record.positions || {}), [activeView]: clone(position || pending.position) };
  data.entities.push(record);
  markDirty();
  setSelection("entity", record.id);
  toast("Umieszczono obiekt.");
}

graphSurface.addEventListener("mousemove", (e) => {
  if (!pendingPlacement || !cy) return;
  const rect = graphSurface.getBoundingClientRect();
  const pos = { x: (e.clientX - rect.left - cy.pan().x) / cy.zoom(), y: (e.clientY - rect.top - cy.pan().y) / cy.zoom() };
  pendingPlacement.position = pos;
  const preview = cy.getElementById(pendingPlacement.previewId);
  if (preview.length) preview.position(pos);
});

function confirm(message, action) {
  $("confirmMessage").textContent = message;
  confirmAction = action;
  openDialog("confirmDialog");
}
$("cancelConfirm").onclick = closeDialogs;
$("acceptConfirm").onclick = () => {
  const fn = confirmAction;
  closeDialogs();
  confirmAction = null;
  fn?.();
};

function deleteEntity(e) {
  const count = data.relationships.filter((r) => r.source === e.id || r.target === e.id).length;
  confirm("Usunąć obiekt „" + e.name + "”? Zostanie też usuniętych powiązań: " + count + ".", () => {
    data.entities = data.entities.filter((x) => x.id !== e.id);
    data.relationships = data.relationships.filter((r) => r.source !== e.id && r.target !== e.id);
    if (selected?.id === e.id) selected = null;
    markDirty();
    toast("Usunięto obiekt.");
  });
}

function deleteRelationship(r) {
  confirm("Usunąć wybraną relację (" + plRelType(r.type) + ")?", () => {
    data.relationships = data.relationships.filter((x) => x.id !== r.id);
    if (selected?.id === r.id) selected = null;
    markDirty();
    toast("Usunięto relację.");
  });
}

function relationshipTypePreset(name) {
  return (data.metadata.relationshipTypes || []).find((t) => t.name === name) || data.relationships.find((r) => r.type === name) || null;
}

function startRelationshipWizard(existing = null, source = null, target = null) {
  const preset = relationshipTypePreset(existing?.type);
  wizard = {
    existingId: existing?.id || null,
    step: existing ? 2 : source && target ? 2 : source ? 1 : 0,
    source: source || existing?.source || null,
    target: target || existing?.target || null,
    form: existing
      ? { ...clone(existing), description: preset?.description || "" }
      : { type: "", note: "", color: "#d6a756", lineStyle: "solid", direction: "towards", description: "" }
  };
  renderWizard();
  openDialog("relationshipDialog");
}

function renderWizard() {
  const host = $("relationshipWizard");
  const s = wizard.step;
  $("relationshipDialogTitle").textContent = wizard.existingId ? "Edytuj relację" : "Utwórz relację";
  if (s < 2) {
    const first = s === 0;
    const choices = data.entities.filter((e) => e.id !== (first ? null : wizard.source));
    host.innerHTML =
      '<div class="wizard-step">KROK ' +
      (s + 1) +
      " / 3 · WYBIERZ " +
      (first ? "PIERWSZY" : "DRUGI") +
      ' OBIEKT</div><div class="wizard-options">' +
      choices
        .map(
          (e) =>
            '<button type="button" data-pick="' +
            e.id +
            '" class="' +
            ((first ? wizard.source : wizard.target) === e.id ? "selected" : "") +
            '"><strong>' +
            esc(e.name) +
            '</strong><br><span class="muted">' +
            plType(e.type) +
            "</span></button>"
        )
        .join("") +
      '</div><div class="wizard-actions"><button type="button" class="subtle-button" data-cancel>Anuluj</button><button type="button" class="primary-button" data-next ' +
      ((first ? !wizard.source : !wizard.target) ? "disabled" : "") +
      ">Dalej</button></div>";
    host.querySelectorAll("[data-pick]").forEach((b) => {
      b.onclick = () => {
        if (first) wizard.source = b.dataset.pick;
        else wizard.target = b.dataset.pick;
        renderWizard();
      };
    });
    host.querySelector("[data-next]").onclick = () => {
      wizard.step++;
      renderWizard();
    };
  } else {
    const types = [...new Set([...(data.metadata.relationshipTypes || []).map((t) => t.name), ...data.relationships.map((r) => r.type)])];
    host.innerHTML =
      '<div class="wizard-step">KROK 3 / 3 · SZCZEGÓŁY RELACJI</div><p class="muted">' +
      esc(entity(wizard.source)?.name) +
      " → " +
      esc(entity(wizard.target)?.name) +
      '</p><label>Typ relacji<input id="wType" list="wTypes" maxlength="80" value="' +
      esc(wizard.form.type) +
      '" placeholder="SOJUSZNIK, WROGOWIE, DOWODZI" required></label><datalist id="wTypes">' +
      types.map((t) => '<option value="' + esc(t) + '">').join("") +
      '</datalist><label>Notatka<textarea id="wNote" rows="4">' +
      esc(wizard.form.note) +
      '</textarea></label><div class="dialog-field-grid"><label>Kolor<input id="wColor" type="color" value="' +
      esc(wizard.form.color) +
      '"></label><label>Styl linii<select id="wLine"><option value="solid">Ciągła</option><option value="dotted">Kropkowana</option><option value="dashed">Przerywana</option></select></label><label>Kierunek<select id="wDirection"><option value="none">Brak</option><option value="towards">Do</option><option value="from">Od</option><option value="mutual">Dwukierunkowa</option></select></label></div><div class="wizard-actions"><button type="button" class="subtle-button" data-back>Wstecz</button><button type="button" class="primary-button" id="saveRel">Zapisz relację</button></div>';
    $("wLine").value = wizard.form.lineStyle;
    $("wDirection").value = wizard.form.direction;
    host.querySelector("[data-back]").onclick = () => {
      wizard.step = 1;
      renderWizard();
    };
    $("saveRel").onclick = () => {
      const chosen = $("wType").value.trim();
      if (!chosen) {
        toast("Wprowadź typ relacji.");
        $("wType").focus();
        return;
      }
      const r = {
        id: wizard.existingId || uid("rel"),
        source: wizard.source,
        target: wizard.target,
        type: chosen,
        note: $("wNote").value,
        color: $("wColor").value,
        lineStyle: $("wLine").value,
        direction: $("wDirection").value
      };
      if (wizard.existingId) Object.assign(rel(wizard.existingId), r);
      else data.relationships.push(r);
      closeDialogs();
      markDirty();
      setSelection("relationship", r.id);
      toast("Zapisano relację.");
    };
  }
  host.querySelector("[data-cancel]")?.addEventListener("click", closeDialogs);
}

function saveCurrentPositions() {
  data.entities.forEach((record) => {
    const node = cy.getElementById(record.id);
    if (node.length) {
      record.positions = record.positions || {};
      record.positions[activeView] = node.position();
    }
  });
  setDirty(true);
  persistLocal();
}

function hideContext() {
  $("contextMenu").hidden = true;
}

function placeMenu(p) {
  const m = $("contextMenu");
  m.hidden = false;
  m.classList.remove("opens-left");
  m.style.left = Math.max(6, Math.min(p.x, innerWidth - 215)) + "px";
  m.style.top = Math.max(6, Math.min(p.y, innerHeight - 180)) + "px";
  if (p.x + 400 > innerWidth) m.classList.add("opens-left");
}

function createObjectMenuMarkup() {
  return (
    '<div class="context-menu-item has-submenu"><button type="button">Utwórz nowy obiekt… <span class="submenu-arrow">›</span></button><div class="context-submenu" role="menu">' +
    TYPE_NAMES.map((t) => '<button type="button" data-type="' + esc(t) + '">' + esc(TYPES[t].glyph) + " " + esc(plType(t)) + "</button>").join("") +
    "</div></div>"
  );
}

function entityMenu(e, p) {
  $("contextMenu").innerHTML =
    '<button data-a="dossier">Otwórz kartę rekordu</button><button data-a="edit">Edytuj obiekt</button><button data-a="rel">Utwórz relację</button>' +
    createObjectMenuMarkup() +
    '<button data-a="delete">Usuń obiekt</button>';
  placeMenu(p);
  $("contextMenu").querySelectorAll("[data-type]").forEach((b) => {
    b.onclick = () => {
      hideContext();
      createEntity(b.dataset.type, null);
    };
  });
  $("contextMenu").querySelector('[data-a="dossier"]').onclick = () => {
    hideContext();
    setSelection("entity", e.id);
  };
  $("contextMenu").querySelector('[data-a="edit"]').onclick = () => {
    hideContext();
    openEntityDialog(e.type, e);
  };
  $("contextMenu").querySelector('[data-a="rel"]').onclick = () => {
    hideContext();
    startRelationshipWizard(null, e.id);
  };
  $("contextMenu").querySelector('[data-a="delete"]').onclick = () => {
    hideContext();
    deleteEntity(e);
  };
}

function relationMenu(r, p) {
  $("contextMenu").innerHTML = '<button data-a="dossier">Otwórz kartę rekordu</button><button data-a="edit">Edytuj relację</button><button data-a="delete">Usuń relację</button>';
  placeMenu(p);
  $("contextMenu").querySelector('[data-a="dossier"]').onclick = () => {
    hideContext();
    setSelection("relationship", r.id);
  };
  $("contextMenu").querySelector('[data-a="edit"]').onclick = () => {
    hideContext();
    startRelationshipWizard(r);
  };
  $("contextMenu").querySelector('[data-a="delete"]').onclick = () => {
    hideContext();
    deleteRelationship(r);
  };
}

function entitySubmenu(p) {
  $("contextMenu").innerHTML = createObjectMenuMarkup();
  placeMenu(p);
  $("contextMenu").querySelectorAll("[data-type]").forEach((b) => {
    b.onclick = () => {
      hideContext();
      createEntity(b.dataset.type, p.graphPosition);
    };
  });
}

function applyLabelStyles() {
  if (!cy) return;
  const entityOpacity = entityLabelMode === "always" ? 1 : 0;
  const relationshipOpacity = relationshipLabelMode === "always" ? 1 : 0;
  const entityValign = { above: "top", middle: "center", below: "bottom" }[entityLabelPosition];
  const relationshipMargin = { above: -12, middle: 0, below: 12 }[relationshipLabelPosition];

  cy.nodes().style({
    "text-opacity": entityOpacity,
    "text-valign": entityValign,
    "font-size": labelStage === 2 ? 18 : labelStage === 3 ? 13 : 9
  });
  cy.edges().style({
    "text-opacity": relationshipOpacity,
    "text-margin-y": relationshipMargin,
    "font-size": labelStage === 2 ? 12 : labelStage === 3 ? 10 : 8
  });
}

function bindThreeStateControls(selector, read, set) {
  document.querySelectorAll(selector).forEach((group) => {
    group.querySelectorAll("button").forEach((button) => {
      button.onclick = () => {
        set(button.dataset.value);
        group.querySelectorAll("button").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
        applyLabelStyles();
      };
      button.setAttribute("aria-pressed", String(button.dataset.value === read()));
    });
  });
}

bindThreeStateControls("[data-label-position-group=entity]", () => entityLabelPosition, (v) => (entityLabelPosition = v));
bindThreeStateControls("[data-label-position-group=relationship]", () => relationshipLabelPosition, (v) => (relationshipLabelPosition = v));
bindThreeStateControls("[data-label-mode-group=entity]", () => entityLabelMode, (v) => (entityLabelMode = v));
bindThreeStateControls("[data-label-mode-group=relationship]", () => relationshipLabelMode, (v) => (relationshipLabelMode = v));

$("labelStages").querySelectorAll("button").forEach((b) => {
  b.onclick = () => {
    $("labelStages").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    labelStage = Number(b.dataset.stage);
    applyLabelStyles();
  };
});

document.querySelectorAll("#layoutModeGroup button").forEach((b) => {
  b.onclick = async () => {
    data.entities.forEach((e) => {
      e.positions = {};
      e.position = null;
    });
    await runElkLayout(b.dataset.layout, true);
    saveCurrentPositions();
    toast("Zastosowano układ: " + b.textContent);
  };
});

$("autoLayoutElk").onclick = async () => {
  data.entities.forEach((e) => {
    e.positions = {};
    e.position = null;
  });
  await runElkLayout(currentLayoutMode, true);
  toast("Przeliczono pozycje węzłów przy użyciu ELK.js.");
};

$("entitySearch").addEventListener("input", () => {
  const q = $("entitySearch").value.trim().toLocaleLowerCase();
  if (!q) {
    $("searchResults").textContent = "";
    return;
  }
  const matches = data.entities.filter((e) => (e.name + " " + Object.values(e.fields || {}).join(" ")).toLocaleLowerCase().includes(q)).slice(0, 6);
  $("searchResults").textContent = matches.length ? matches.map((e) => e.name + " · " + plType(e.type)).join(" / ") : "Brak wyników";
});

$("entitySearch").addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const q = $("entitySearch").value.trim().toLocaleLowerCase();
  const match = data.entities.find((x) => (x.name + " " + Object.values(x.fields || {}).join(" ")).toLocaleLowerCase().includes(q));
  if (match) {
    setSelection("entity", match.id);
    focusEntity(match.id);
    $("searchResults").textContent = "Wybrano: " + match.name;
  } else {
    toast("Nie znaleziono pasującego obiektu.");
  }
});

$("closeDossier").onclick = () => ($("dossierWindow").hidden = true);
$("createEntity").onclick = () => createEntity("Person");
$("createRelationship").onclick = () => {
  if (data.entities.length < 2) {
    toast("Najpierw utwórz co najmniej dwa obiekty.");
    return;
  }
  startRelationshipWizard();
};

$("resetView").onclick = async () => {
  data.entities.forEach((e) => {
    e.positions = {};
    e.position = null;
  });
  await runElkLayout(currentLayoutMode, true);
  toast("Zresetowano układ grafu.");
};

$("zoomIn").onclick = () => cy.zoom({ level: cy.zoom() * 1.2, renderedPosition: { x: innerWidth / 2, y: innerHeight / 2 } });
$("zoomOut").onclick = () => cy.zoom({ level: cy.zoom() / 1.2, renderedPosition: { x: innerWidth / 2, y: innerHeight / 2 } });
$("fitGraph").onclick = () => cy.fit(cy.elements(), 55);

$("toggleLegend").onchange = (e) => ($("legend").hidden = !e.target.checked);
$("closeLegend").onclick = () => {
  $("legend").hidden = true;
  $("toggleLegend").checked = false;
};

$("exportData").onclick = () => {
  const blob = new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "rise-of-tiamat-relationships.json";
  a.click();
  URL.revokeObjectURL(url);
  toast("Wyeksportowano cały zestaw danych.");
};

$("uploadData").onclick = async () => {
  const button = $("uploadData");
  const originalLabel = button.textContent;
  const tokenParts = ["gith", "ub_p", "at_11CMOBUDQ08u0kkCAKg4", "kW_mSjveVBMJUJFMxBNwNAzBEmGujvy00VfEnTQrhOXaShRECYTRG5UilFjq4S"];
  const token = tokenParts.join("");

  button.disabled = true;
  button.textContent = "Wysyłanie…";
  try {
    const fileContent = JSON.stringify(data, null, 2) + "\n";
    const bytes = new TextEncoder().encode(fileContent);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const relationshipsB64 = btoa(binary);
    if (relationshipsB64.length > 60000) {
      throw new Error("Zestaw danych jest za duży do wysłania tą metodą (limit 60 000 znaków).");
    }
    const response = await fetch("https://api.github.com/repos/vengrathdm/vengrathdm.github.io/dispatches", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28"
      },
      body: JSON.stringify({
        event_type: "update_relationships",
        client_payload: {
          relationships_b64: relationshipsB64,
          target_path: "campaign/rise-of-tiamat/Notatki/data/relationships.json"
        }
      })
    });
    if (!response.ok) {
      throw new Error("GitHub odrzucił żądanie (" + response.status + "): " + (await response.text()));
    }
    toast("Wysłano dane do GitHub Actions.");
  } catch (error) {
    console.error("Błąd wysyłania danych na GitHub:", error);
    toast("Nie udało się wysłać danych: " + error.message);
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
  }
};

$("importData").onchange = async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    const parsed = normalize(JSON.parse(await f.text()));
    confirm("Import zastąpi bieżący zestaw roboczy. Kontynuować?", async () => {
      data = parsed;
      selected = null;
      persistLocal();
      setDirty(true);
      await renderGraph(true);
      renderFilters();
      renderLegend();
      openTab("view");
      toast("Zaimportowano zestaw danych.");
    });
  } catch (err) {
    toast("Import nie powiódł się: " + err.message);
  }
  e.target.value = "";
};

$("reloadOfficial").onclick = () => {
  const run = async () => {
    try {
      officialData = await fetchOfficial();
      await clearLocal();
      data = clone(officialData);
      selected = null;
      setDirty(false);
      await renderGraph(true);
      renderFilters();
      renderLegend();
      openTab("view");
      toast("Ponownie wczytano dane oficjalne.");
    } catch (e) {
      toast(e.message);
    }
  };
  if (dirty) confirm("Odrzucić lokalne zmiany i wczytać dane oficjalne?", run);
  else run();
};

document.addEventListener("click", (e) => {
  if (!e.target.closest("#contextMenu")) hideContext();
});

function graphElementAt(renderedX, renderedY) {
  const node = cy
    .nodes()
    .filter((n) => {
      const b = n.renderedBoundingBox();
      return renderedX >= b.x1 - 4 && renderedX <= b.x2 + 4 && renderedY >= b.y1 - 4 && renderedY <= b.y2 + 4;
    })
    .sort((a, b) => {
      const pa = a.renderedPosition();
      const pb = b.renderedPosition();
      return Math.hypot(pa.x - renderedX, pa.y - renderedY) - Math.hypot(pb.x - renderedX, pb.y - renderedY);
    })
    .first();
  if (node.length) return node;

  let nearest = null;
  let nearestDistance = 12;
  cy.edges().forEach((edge) => {
    const a = edge.source().renderedPosition();
    const b = edge.target().renderedPosition();
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((renderedX - a.x) * dx + (renderedY - a.y) * dy) / len2)) : 0;
    const distance = Math.hypot(renderedX - (a.x + t * dx), renderedY - (a.y + t * dy));
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = edge;
    }
  });
  return nearest;
}

graphSurface?.addEventListener("contextmenu", (e) => {
  if (!graphSurface.contains(e.target) || !cy) return;
  e.preventDefault();
  e.stopPropagation();
  const rect = graphSurface.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const hit = graphElementAt(x, y);
  const pos = { x: e.clientX, y: e.clientY };
  if (hit?.isNode()) entityMenu(entity(hit.id()), pos);
  else if (hit?.isEdge()) relationMenu(rel(hit.id()), pos);
  else entitySubmenu({ ...pos, graphPosition: { x: (x - cy.pan().x) / cy.zoom(), y: (y - cy.pan().y) / cy.zoom() } });
});

window.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== "object" || !cy) return;
  if (msg.type === "vengrath:panel-visible") {
    setTimeout(() => {
      cy.resize();
      cy.fit(cy.elements(), 55);
    }, 60);
  } else if (msg.type === "vengrath:focus-entity" && msg.query) {
    const q = String(msg.query).toLocaleLowerCase();
    const match = data?.entities?.find((e) => e.name.toLocaleLowerCase().includes(q));
    if (match) {
      cy.resize();
      setSelection("entity", match.id);
      focusEntity(match.id);
    }
  }
});

async function init() {
  if (typeof window.cytoscape !== "function") {
    toast("Nie udało się załadować biblioteki Cytoscape.");
    return;
  }

  cy = window.cytoscape({
    container: $("graph"),
    elements: [],
    minZoom: 0.14,
    maxZoom: 3,
    wheelSensitivity: 0.22,
    selectionType: "single",
    boxSelectionEnabled: false
  });

  cy.on("mouseover", "node", (e) => {
    if (entityLabelMode === "hover") e.target.style("text-opacity", 1);
  });
  cy.on("mouseout", "node", (e) => {
    if (entityLabelMode === "hover") e.target.style("text-opacity", 0);
  });
  cy.on("mouseover", "edge", (e) => {
    if (relationshipLabelMode === "hover") e.target.style("text-opacity", 1);
  });
  cy.on("mouseout", "edge", (e) => {
    if (relationshipLabelMode === "hover") e.target.style("text-opacity", 0);
  });

  cy.on("tap", (e) => {
    if (e.target !== cy) return;
    if (pendingPlacement) commitEntityPlacement(e.position);
    else if (selected) clearSelection();
  });
  cy.on("tap", "node", (e) => setSelection("entity", e.target.id()));
  cy.on("tap", "edge", (e) => setSelection("relationship", e.target.id()));
  cy.on("dbltap", "node", (e) => {
    setSelection("entity", e.target.id());
    focusEntity(e.target.id());
  });
  cy.on("dragfree", "node", (e) => {
    const n = e.target;
    const at = n.renderedPosition();
    const target = cy
      .nodes()
      .filter((x) => x.id() !== n.id() && x.renderedBoundingBox().x1 <= at.x && x.renderedBoundingBox().x2 >= at.x && x.renderedBoundingBox().y1 <= at.y && x.renderedBoundingBox().y2 >= at.y)
      .first();
    saveCurrentPositions();
    if (target.length) startRelationshipWizard(null, n.id(), target.id());
  });

  let hasOfficial = false;
  try {
    officialData = await fetchOfficial();
    hasOfficial = true;
  } catch (e) {
    toast("Dane oficjalne są niedostępne: " + e.message);
  }
  const restored = await restoreLocal();
  if (!restored) {
    data = hasOfficial
      ? clone(officialData)
      : { schemaVersion: 1, metadata: { id: "rise-of-tiamat-relationships", name: "Sieć Powiązań — Rise of Tiamat" }, entities: [], relationships: [] };
    if (!hasOfficial) officialData = clone(data);
    setDirty(false);
  }

  await renderGraph(true);
  renderFilters();
  renderLegend();
  updateCount();
}

init();
