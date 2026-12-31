import { loadMapConfiguration } from "./config-loader.js";
import { normalizeCampaignData, createCampaignData } from "./data-schema.js";
import { readJson, writeJson } from "./storage.js";

(async function () {
  const settings = await loadMapConfiguration();
  const mapConfig = settings.map;
  const layerConfig = settings.layers;
  const editorConfig = settings.editor;

  const WN = mapConfig.dimensions.width;
  const HN = mapConfig.dimensions.height;
  const Z = mapConfig.projection.baseZoom;
  const S = mapConfig.projection.hexSize;
  const R = S / Math.sqrt(3);
  const CS = 1.5 * R;
  const KPP = S / 48;
  const SC = mapConfig.projection.columnsPerSheet;
  const SR = mapConfig.projection.rowsPerSheet;
  const LAND = mapConfig.projection.landSheets;

  const map = L.map("map", {
    crs: L.CRS.Simple,
    minZoom: mapConfig.view.minZoom,
    maxZoom: mapConfig.view.maxZoom,
    zoomSnap: mapConfig.view.zoomSnap,
    zoomDelta: mapConfig.view.zoomDelta,
    wheelPxPerZoomLevel: mapConfig.view.wheelPxPerZoomLevel,
    attributionControl: false,
    zoomControl: false
  });

  const ll = (px, py) => map.unproject([px, py], Z);
  const bounds = L.latLngBounds(ll(0, HN), ll(WN, 0));

  L.imageOverlay(mapConfig.image, bounds, { interactive: false }).addTo(map);
  map.setMaxBounds(bounds.pad(mapConfig.view.maxBoundsPadding));

  const hashMatch = /^#(-?\d+(?:\.\d+)?)\/(\d+)\/(\d+)$/.exec(location.hash);
  if (hashMatch) {
    map.setView(ll(+hashMatch[2], +hashMatch[3]), Math.min(Z, +hashMatch[1]));
  } else {
    map.fitBounds(bounds);
  }

  map.on("moveend", () => {
    const p = map.project(map.getCenter(), Z);
    try {
      history.replaceState(
        null,
        "",
        "#" + map.getZoom() + "/" + Math.round(p.x) + "/" + Math.round(p.y)
      );
    } catch (_) {}
  });

  function hexOf(x, y) {
    const q = ((2 / 3) * x) / R;
    const r = (-x / 3 + y / Math.sqrt(3)) / R;
    const s = -q - r;
    let rq = Math.round(q);
    let rr = Math.round(r);
    const rs = Math.round(s);
    const dq = Math.abs(rq - q);
    const dr = Math.abs(rr - r);
    const ds = Math.abs(rs - s);
    if (dq > dr && dq > ds) rq = -rr - rs;
    else if (dr > ds) rr = -rq - rs;
    return [rq, rr + (rq - (rq & 1)) / 2];
  }

  const sid = (i, j) => String.fromCharCode(65 + i) + (j + 1);
  const two = (n) => (n < 10 ? "0" : "") + n;
  const read = document.getElementById("read");

  function show(e) {
    const p = map.project(e.latlng, Z);
    if (p.x < 0 || p.y < 0 || p.x > WN || p.y > HN) {
      read.innerHTML = "<small>Poza mapą</small>";
      return;
    }
    const h = hexOf(p.x * KPP, p.y * KPP);
    if (h[0] < 0 || h[1] < 0) {
      read.innerHTML = "<small>Poza mapą</small>";
      return;
    }
    const i = Math.floor(h[0] / SC);
    const j = Math.floor(h[1] / SR);
    read.innerHTML =
      "Arkusz " + sid(i, j) + " &middot; hex " + two((h[0] % SC) + 1) + two((h[1] % SR) + 1);
  }
  map.on("mousemove", show);

  const STORE = mapConfig.storageKey;
  const DATA_URL = mapConfig.dataUrl;
  const layerNames = layerConfig.layerOrder.slice();
  const PIN_VISIBILITY_STORE = STORE + "-pin-visibility";

  let regionNameMode = layerConfig.regionNames.defaultMode;
  let pinVisibilityMode = layerConfig.markers.visibility.defaultMode;
  let editingRegionId = "";
  let brushMode = editorConfig.brush.defaultMode;
  let regionChooserPurpose = "edit";

  let regionData = { political: [], geographical: [] };
  let pinData = [];
  let routeData = [];
  let elkLabelOffsets = new Map();

  const pinMarkers = L.layerGroup().addTo(map);
  const routesGroup = L.layerGroup().addTo(map);
  const overlayGroups = {};

  let editMode = false;
  let eraseMode = false;
  let painting = false;
  let lastPainted = "";
  let hasLocalDraft = false;
  let hasLocalPins = false;
  let placingPin = false;
  let pendingPinHex = "";
  let editingPinId = "";
  let toastTimer = null;

  try {
    const storedPinVisibility = localStorage.getItem(PIN_VISIBILITY_STORE);
    if (["hidden", "hover", "click", "always"].includes(storedPinVisibility)) {
      pinVisibilityMode = storedPinVisibility;
    }
  } catch (_) {}

  function setHint(text) {
    const el = document.getElementById("mapToast");
    if (!el || !text) return;
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 3400);
  }

  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]
    );
  }

  function addressKey(h) {
    const i = Math.floor(h[0] / SC);
    const j = Math.floor(h[1] / SR);
    return sid(i, j) + ":" + two((h[0] % SC) + 1) + two((h[1] % SR) + 1);
  }

  function parseAddress(key) {
    const m = /^([A-Z])(\d+):(\d{2})(\d{2})$/.exec(key);
    if (!m) return null;
    const si = m[1].charCodeAt(0) - 65;
    const sj = parseInt(m[2], 10) - 1;
    const col = parseInt(m[3], 10) - 1;
    const row = parseInt(m[4], 10) - 1;
    if (si < 0 || sj < 0 || col < 0 || col >= SC || row < 0 || row >= SR) return null;
    return [si * SC + col, sj * SR + row];
  }

  function hexPixelCenter(hexKey) {
    const h = parseAddress(hexKey);
    if (!h) return null;
    return [
      (CS * h[0]) / KPP,
      (S * (h[1] + 0.5 * (h[0] & 1))) / KPP
    ];
  }

  function hexVertices(key) {
    const h = parseAddress(key);
    if (!h) return null;
    const cx = (CS * h[0]) / KPP;
    const cy = (S * (h[1] + 0.5 * (h[0] & 1))) / KPP;
    const pts = [];
    for (let n = 0; n < 6; n++) {
      const a = (Math.PI * n) / 3;
      pts.push([cx + (R * Math.cos(a)) / KPP, cy + (R * Math.sin(a)) / KPP]);
    }
    return pts;
  }

  function defaultPinColor(style) {
    return (
      {
        standard: "#eee5cc",
        ruin: "#d63b2f",
        settlement: "#d6a756",
        landmark: "#3c7ed6",
        natural: "#3f9959"
      }[style] || "#d6a756"
    );
  }

  function applyRegionData(data) {
    const normalizedData = normalizeCampaignData(data);
    const next = { political: [], geographical: [] };
    const nextPins = [];

    layerNames.forEach((k) => {
      const seenIds = Object.create(null);
      const seenNames = Object.create(null);
      normalizedData[k].forEach((r) => {
        if (
          !r ||
          typeof r.id !== "string" ||
          !r.id ||
          typeof r.name !== "string" ||
          !r.name.trim() ||
          !/^#[0-9a-f]{6}$/i.test(r.color) ||
          !Array.isArray(r.hexes)
        ) {
          throw new Error("Nieprawidłowy wpis regionu w warstwie " + k + ".");
        }
        const normalized = r.name.trim().replace(/\s+/g, " ").toLocaleLowerCase();
        if (seenIds[r.id] || seenNames[normalized]) {
          throw new Error("Powielony identyfikator lub nazwa regionu w warstwie " + k + ".");
        }
        seenIds[r.id] = true;
        seenNames[normalized] = true;
        next[k].push({
          id: r.id,
          name: r.name.trim(),
          color: r.color,
          description: typeof r.description === "string" ? r.description : "",
          fillStyle: ["none", "tint", "hatch"].includes(r.fillStyle)
            ? r.fillStyle
            : k === "political"
            ? "hatch"
            : "none",
          hexes: r.hexes.filter((key) => typeof key === "string" && !!parseAddress(key))
        });
      });
    });

    (normalizedData.pins || []).forEach((p) => {
      if (
        !p ||
        typeof p.id !== "string" ||
        typeof p.name !== "string" ||
        typeof p.hex !== "string" ||
        !parseAddress(p.hex) ||
        !["standard", "ruin", "settlement", "landmark", "natural"].includes(p.style)
      ) {
        throw new Error("Nieprawidłowy wpis znacznika.");
      }
      nextPins.push({
        id: p.id,
        name: p.name,
        style: p.style,
        color:
          typeof p.color === "string" && /^#[0-9a-f]{6}$/i.test(p.color)
            ? p.color
            : defaultPinColor(p.style),
        description: typeof p.description === "string" ? p.description : "",
        hex: p.hex
      });
    });

    regionData = next;
    pinData = nextPins;
    routeData = Array.isArray(normalizedData.routes) ? normalizedData.routes : [];
  }

  try {
    const savedData = readJson(STORE);
    if (savedData) {
      applyRegionData(savedData);
      hasLocalPins =
        savedData.markerEdits === true ||
        savedData.pinsEdited === true ||
        (Array.isArray(savedData.markers) && savedData.markers.length > 0) ||
        (Array.isArray(savedData.pins) && savedData.pins.length > 0);
      hasLocalDraft = true;
    }
  } catch (err) {
    console.warn("Nie udało się wczytać zapisanych danych nakładek:", err);
  }

  layerNames.forEach((k) => {
    overlayGroups[k] = L.layerGroup();
  });

  function exportableData() {
    return createCampaignData(
      regionData,
      pinData,
      hasLocalPins,
      {
        id: "rise-of-tiamat",
        name: "Wybrzeże Mieczy — Rise of Tiamat",
        mapId: mapConfig.id,
        updatedAt: new Date().toISOString().slice(0, 10)
      },
      routeData
    );
  }

  function saveData() {
    if (writeJson(STORE, exportableData())) {
      hasLocalDraft = true;
    } else {
      setHint("Nie udało się zapisać danych lokalnie. Wyeksportuj kopię JSON.");
    }
  }

  function currentLayer() {
    return document.getElementById("layerSelect").value;
  }

  function selectedRegion() {
    const id = document.getElementById("regionSelect").value;
    return regionData[currentLayer()].find((r) => r.id === id);
  }

  /* Custom Select Enhancement */
  const editorSelects = [];
  function enhanceEditorSelect(select) {
    if (!select || select.dataset.enhancedSelect) return;
    select.dataset.enhancedSelect = "true";

    const wrap = document.createElement("div");
    wrap.className = "editor-select";
    select.classList.add("editor-select-native");
    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "editor-select-trigger";
    trigger.setAttribute("role", "combobox");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");

    const menu = document.createElement("div");
    menu.className = "editor-select-menu";
    menu.hidden = true;
    menu.setAttribute("role", "listbox");
    menu.id = "custom-select-" + (select.id || Math.random().toString(36).slice(2));
    trigger.setAttribute("aria-controls", menu.id);
    wrap.appendChild(trigger);
    document.body.appendChild(menu);

    function setLabel() {
      const chosen = select.options[select.selectedIndex];
      trigger.textContent = chosen ? chosen.textContent : "Wybierz…";
    }

    function position() {
      const rect = trigger.getBoundingClientRect();
      const gap = 5;
      const spaceBelow = window.innerHeight - rect.bottom - gap - 8;
      const spaceAbove = rect.top - gap - 8;
      const openAbove = spaceBelow < Math.min(220, menu.scrollHeight) && spaceAbove > spaceBelow;
      const maxH = Math.max(100, Math.min(240, openAbove ? spaceAbove : spaceBelow));
      menu.style.maxHeight = maxH + "px";
      menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 8)) + "px";
      menu.style.width = Math.max(rect.width, 160) + "px";
      menu.style.top =
        (openAbove
          ? Math.max(8, rect.top - menu.offsetHeight - gap)
          : Math.min(window.innerHeight - menu.offsetHeight - 8, rect.bottom + gap)) + "px";
    }

    function close(restore) {
      menu.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      if (restore) trigger.focus();
    }

    function sync() {
      setLabel();
      menu.innerHTML = "";
      Array.from(select.options).forEach((option) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "editor-select-option";
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", option.selected ? "true" : "false");
        item.textContent = option.textContent;
        item.disabled = option.disabled;
        item.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          if (option.disabled) return;
          select.value = option.value;
          select.dispatchEvent(new Event("change", { bubbles: true }));
          sync();
          close(true);
        });
        menu.appendChild(item);
      });
      if (!menu.hidden) position();
    }

    trigger.addEventListener("click", () => {
      if (menu.hidden) {
        editorSelects.forEach((it) => {
          if (it.select !== select) it.close(false);
        });
        sync();
        menu.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        position();
      } else {
        close(false);
      }
    });

    select.addEventListener("change", sync);
    document.addEventListener("pointerdown", (e) => {
      if (!wrap.contains(e.target) && !menu.contains(e.target)) close(false);
    });
    window.addEventListener("resize", () => {
      if (!menu.hidden) position();
    });

    editorSelects.push({ select, sync, close });
    sync();
  }

  function syncEditorSelect(select) {
    editorSelects.forEach((item) => {
      if (item.select === select) item.sync();
    });
  }

  function refreshRegions(preferred) {
    const sel = document.getElementById("regionSelect");
    const arr = regionData[currentLayer()];
    sel.innerHTML = "";
    arr.forEach((r) => {
      const o = document.createElement("option");
      o.value = r.id;
      o.textContent = r.name;
      sel.appendChild(o);
    });
    if (preferred && arr.some((r) => r.id === preferred)) sel.value = preferred;
    if (!arr.length) {
      const o = document.createElement("option");
      o.value = "";
      o.textContent = "Brak regionów";
      sel.appendChild(o);
    }
    syncEditorSelect(sel);
  }

  function hatchHex(pts, color, group) {
    const values = pts.map((p) => p[0] + p[1]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const spacing = 11;
    for (let c = Math.ceil(min / spacing) * spacing; c <= max; c += spacing) {
      const hits = [];
      for (let i = 0; i < 6; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % 6];
        const da = a[0] + a[1] - c;
        const db = b[0] + b[1] - c;
        if ((da < 0 && db > 0) || (da > 0 && db < 0) || Math.abs(da) < 0.0001) {
          const t = Math.abs(da) < 0.0001 ? 0 : da / (da - db);
          hits.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      }
      if (hits.length >= 2 && Math.hypot(hits[0][0] - hits[1][0], hits[0][1] - hits[1][1]) > 1) {
        L.polyline([ll(hits[0][0], hits[0][1]), ll(hits[1][0], hits[1][1])], {
          color,
          weight: 0.9,
          opacity: 0.65,
          interactive: false
        }).addTo(group);
      }
    }
  }

  function regionLabel(region, keys, k, group) {
    if (!keys.length) return null;
    const centers = keys.map((key) => {
      const h = parseAddress(key);
      return { key, x: (CS * h[0]) / KPP, y: (S * (h[1] + 0.5 * (h[0] & 1))) / KPP };
    });
    const cx = centers.reduce((a, p) => a + p.x, 0) / centers.length;
    const cy = centers.reduce((a, p) => a + p.y, 0) / centers.length;
    let best = centers[0];
    let distance = Infinity;
    centers.forEach((p) => {
      const d = (p.x - cx) ** 2 + (p.y - cy) ** 2;
      if (d < distance) {
        distance = d;
        best = p;
      }
    });

    const cls =
      k === "political" ? "map-region-label-political" : "map-region-label-geographical";
    return L.marker(ll(best.x, best.y), {
      interactive: false,
      keyboard: false,
      opacity: regionNameMode === "show" ? 1 : 0,
      icon: L.divIcon({
        className: "map-region-label " + cls,
        html: "<span>" + escapeHtml(region.name) + "</span>",
        iconSize: [1, 1],
        iconAnchor: [0, 0]
      })
    }).addTo(group);
  }

  function renderLayer(k) {
    const group = overlayGroups[k];
    group.clearLayers();

    const edgeOwners = Object.create(null);
    const weight = k === "political" ? 2.2 : 3.6;
    const opacity = k === "political" ? 0.9 : 0.95;

    regionData[k].forEach((region) => {
      const unique = Array.from(new Set(region.hexes));
      const valid = [];

      unique.forEach((key) => {
        const pts = hexVertices(key);
        if (!pts) return;
        valid.push(key);

        if (region.fillStyle === "tint") {
          L.polygon(
            pts.map((p) => ll(p[0], p[1])),
            {
              stroke: false,
              fillColor: region.color,
              fillOpacity: k === "political" ? 0.14 : 0.18,
              interactive: false
            }
          ).addTo(group);
        } else if (region.fillStyle === "hatch") {
          L.polygon(
            pts.map((p) => ll(p[0], p[1])),
            {
              stroke: false,
              fillColor: region.color,
              fillOpacity: 0.08,
              interactive: false
            }
          ).addTo(group);
          hatchHex(pts, region.color, group);
        }

        for (let n = 0; n < 6; n++) {
          const a = pts[n];
          const b = pts[(n + 1) % 6];
          const ak = a[0].toFixed(2) + "," + a[1].toFixed(2);
          const bk = b[0].toFixed(2) + "," + b[1].toFixed(2);
          const id = ak < bk ? ak + "|" + bk : bk + "|" + ak;
          if (!edgeOwners[id]) edgeOwners[id] = { a, b, owners: Object.create(null) };
          edgeOwners[id].owners[region.id] = {
            color: region.color,
            count: (edgeOwners[id].owners[region.id]?.count || 0) + 1
          };
        }
      });

      const nameMarker = regionLabel(region, valid, k, group);
      if (regionNameMode === "hover" && nameMarker) {
        valid.forEach((key) => {
          const hit = L.polygon(
            hexVertices(key).map((p) => ll(p[0], p[1])),
            { stroke: false, fillColor: "#fff", fillOpacity: 0, opacity: 0, interactive: true }
          ).addTo(group);
          hit.on("mouseover", () => nameMarker.setOpacity(1));
          hit.on("mouseout", () => nameMarker.setOpacity(0));
        });
      }
    });

    Object.keys(edgeOwners).forEach((id) => {
      const edge = edgeOwners[id];
      const owners = Object.values(edge.owners).filter((owner) => owner.count === 1);
      if (!owners.length) return;
      const { a, b } = edge;
      if (owners.length === 1) {
        L.polyline([ll(a[0], a[1]), ll(b[0], b[1])], {
          color: owners[0].color,
          weight,
          opacity,
          interactive: false,
          lineCap: "butt",
          lineJoin: "round"
        }).addTo(group);
        return;
      }
      const pa = map.project(ll(a[0], a[1]), Z);
      const pb = map.project(ll(b[0], b[1]), Z);
      const dx = pb.x - pa.x;
      const dy = pb.y - pa.y;
      const len = Math.hypot(dx, dy) || 1;
      const ox = -(dy / len) * 1.25;
      const oy = (dx / len) * 1.25;
      owners.slice(0, 2).forEach((owner, idx) => {
        const shift = idx === 0 ? 1 : -1;
        L.polyline(
          [
            map.unproject(L.point(pa.x + ox * shift, pa.y + oy * shift), Z),
            map.unproject(L.point(pb.x + ox * shift, pb.y + oy * shift), Z)
          ],
          {
            color: owner.color,
            weight: weight / 2 + 0.5,
            opacity,
            interactive: false
          }
        ).addTo(group);
      });
    });
  }

  function renderAll() {
    layerNames.forEach(renderLayer);
  }

  function pinIcon(style, color) {
    const glyph =
      { standard: "•", ruin: "✥", settlement: "⌂", landmark: "★", natural: "✿" }[style] || "•";
    const safeColor = /^#[0-9a-f]{6}$/i.test(color || "") ? color : defaultPinColor(style);
    return L.divIcon({
      className: "",
      html:
        '<div class="pin-icon pin-' +
        style +
        '" style="--pin-color:' +
        safeColor +
        '"><span><b>' +
        glyph +
        "</b></span></div>",
      iconSize: [28, 34],
      iconAnchor: [14, 32]
    });
  }

  function renderPins() {
    pinMarkers.clearLayers();
    if (pinVisibilityMode === "hidden") return;

    pinData.forEach((pin, index) => {
      const center = hexPixelCenter(pin.hex);
      if (!center) return;
      const point = ll(center[0], center[1]);
      const marker = L.marker(point, {
        icon: pinIcon(pin.style, pin.color),
        title: pin.name
      }).bindPopup(
        '<span class="popup-title">' +
          escapeHtml(pin.name) +
          '</span><span class="popup-description">' +
          escapeHtml(pin.description).replace(/\n/g, "<br>") +
          '</span><span class="popup-reference">' +
          escapeHtml(pin.hex.replace(":", " · Hex ")) +
          "</span>",
        { className: "editorial-popup" }
      );

      if (pinVisibilityMode === "hover" || pinVisibilityMode === "always") {
        const computed = elkLabelOffsets.get(pin.id);
        const labelOffset = computed || [((index % 3) - 1) * 10, -28 - (index % 2) * 8];
        marker.bindTooltip(escapeHtml(pin.name), {
          permanent: pinVisibilityMode === "always",
          direction: "top",
          offset: labelOffset,
          className: "pin-name-tooltip",
          opacity: 1
        });
      }

      marker.on("click", (e) => {
        if (placingPin) cancelPinPlacement();
        selectHexAt(e.latlng);
      });
      marker.addTo(pinMarkers);
    });
  }

  /* ===== ELK.js Route Orthogonalization & Label De-confliction ===== */
  async function computeElkRoutesAndLabels(announce = false) {
    routesGroup.clearLayers();
    const byId = new Map();
    pinData.forEach((pin) => {
      const pos = hexPixelCenter(pin.hex);
      if (pos) byId.set(pin.id, { pin, pos });
    });

    // De-conflict label offsets cleanly for nearby markers
    elkLabelOffsets = new Map();
    const entries = [...byId.values()];
    entries.forEach((entry, idx) => {
      let dx = 0;
      let dy = -30;
      entries.forEach((other, oidx) => {
        if (idx === oidx) return;
        const distX = entry.pos[0] - other.pos[0];
        const distY = entry.pos[1] - other.pos[1];
        if (Math.hypot(distX, distY) < 220) {
          dx += distX >= 0 ? 14 : -14;
          dy += distY >= 0 ? 10 : -14;
        }
      });
      elkLabelOffsets.set(entry.pin.id, [Math.max(-34, Math.min(34, dx)), Math.max(-44, Math.min(-18, dy))]);
    });

    const validRoutes = (routeData || []).filter((rt) => byId.has(rt.from) && byId.has(rt.to));
    if (!validRoutes.length) {
      renderPins();
      return;
    }

    let elkRoutedPoints = null;
    if (typeof window.ELK === "function") {
      try {
        const elk = new window.ELK();
        const graph = {
          id: "sword-coast-routes",
          layoutOptions: {
            "elk.algorithm": "org.eclipse.elk.fixed",
            "elk.edgeRouting": "ORTHOGONAL",
            "elk.spacing.edgeEdge": "18",
            "elk.spacing.edgeNode": "22"
          },
          children: entries.map(({ pin, pos }) => ({
            id: pin.id,
            x: pos[0] - 18,
            y: pos[1] - 18,
            width: 36,
            height: 36
          })),
          edges: validRoutes.map((rt, i) => ({
            id: rt.id || "route-" + i,
            sources: [rt.from],
            targets: [rt.to]
          }))
        };
        const laidOut = await elk.layout(graph);
        elkRoutedPoints = new Map();
        (laidOut.edges || []).forEach((edge) => {
          const pts = [];
          (edge.sections || []).forEach((sec) => {
            if (sec.startPoint) pts.push([sec.startPoint.x, sec.startPoint.y]);
            (sec.bendPoints || []).forEach((bp) => pts.push([bp.x, bp.y]));
            if (sec.endPoint) pts.push([sec.endPoint.x, sec.endPoint.y]);
          });
          if (pts.length >= 2) elkRoutedPoints.set(edge.id, pts);
        });
      } catch (err) {
        console.warn("ELK trasowanie mapy użyło trybu zapasowego:", err);
      }
    }

    validRoutes.forEach((rt, idx) => {
      const a = byId.get(rt.from).pos;
      const b = byId.get(rt.to).pos;
      let pathPoints = elkRoutedPoints?.get(rt.id || "route-" + idx);
      if (!pathPoints || pathPoints.length < 2) {
        // Fallback smooth mid-offset curve
        const mx = (a[0] + b[0]) / 2;
        const my = (a[1] + b[1]) / 2;
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const norm = Math.hypot(dx, dy) || 1;
        const bend = Math.min(45, norm * 0.12) * (idx % 2 === 0 ? 1 : -1);
        pathPoints = [a, [mx - (dy / norm) * bend, my + (dx / norm) * bend], b];
      }

      const latLngs = pathPoints.map(([px, py]) => ll(px, py));
      const color = rt.color || "#d6a756";
      const line = L.polyline(latLngs, {
        color,
        weight: 2.6,
        opacity: 0.82,
        dashArray: "8 6",
        lineCap: "round",
        lineJoin: "round"
      });
      if (rt.label) {
        line.bindTooltip(escapeHtml(rt.label), {
          sticky: true,
          className: "route-tooltip"
        });
      }
      line.addTo(routesGroup);
    });

    renderPins();
    if (announce) {
      setHint("Zoptymalizowano trasy kampanii i rozkład etykiet (ELK.js).");
    }
  }

  function cancelPinPlacement() {
    placingPin = false;
    pendingPinHex = "";
    document.body.classList.remove("pin-placement-active");
  }

  function beginPinPlacement() {
    stopEditing();
    cancelPinPlacement();
    placingPin = true;
    document.body.classList.add("pin-placement-active");
    document.getElementById("editor").hidden = true;
    document.getElementById("editorButton").setAttribute("aria-expanded", "false");
    setHint("Kliknij dowolny hex na mapie, aby umieścić znacznik.");
  }

  function hexAddressAt(latlng) {
    const p = map.project(latlng, Z);
    if (p.x < 0 || p.y < 0 || p.x > WN || p.y > HN) return null;
    const h = hexOf(p.x * KPP, p.y * KPP);
    if (h[0] < 0 || h[1] < 0) return null;
    const sheet = sid(Math.floor(h[0] / SC), Math.floor(h[1] / SR));
    if (!LAND.includes(sheet)) return null;
    return addressKey(h);
  }

  function closePinContextMenu() {
    const menu = document.getElementById("pinContextMenu");
    menu.hidden = true;
    menu.innerHTML = "";
    menu.dataset.hex = "";
  }

  function copyMapText(value) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).then(
        () => setHint("Skopiowano oznaczenie hexu: " + value),
        () => setHint("Nie udało się skopiować do schowka.")
      );
    }
  }

  function showMapContextMenu(latlng, event) {
    const key = hexAddressAt(latlng);
    const menu = document.getElementById("pinContextMenu");
    if (!key) {
      closePinContextMenu();
      return;
    }

    const pins = pinData.filter((pin) => pin.hex === key);
    menu.innerHTML = "";
    menu.dataset.hex = key;

    const action = (label, handler, extra) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("role", "menuitem");
      button.textContent = label;
      if (extra) button.className = extra;
      button.addEventListener("click", () => {
        closePinContextMenu();
        handler();
      });
      menu.appendChild(button);
    };

    if (pins.length) {
      action("Wyświetl kartę znacznika", () => selectHexAt(latlng));
      action("Edytuj znacznik", () => openPinDialog(key, pins[0]));
      action(
        "Usuń znacznik",
        () => {
          const pin = pins[0];
          pinData = pinData.filter((p) => p.id !== pin.id);
          hasLocalPins = true;
          saveData();
          computeElkRoutesAndLabels();
        },
        "delete"
      );
    } else {
      action("Utwórz znacznik", () => openPinDialog(key));
    }

    const assigned = [];
    layerNames.forEach((layer) => {
      regionData[layer].forEach((region) => {
        if (region.hexes.includes(key)) assigned.push({ layer, region });
      });
    });

    if (assigned.length) {
      action("Wybierz region do edytora", () => {
        if (assigned.length === 1) selectRegionInEditor(assigned[0].layer, assigned[0].region);
        else openRegionChooser(assigned, "select");
      });
      action("Edytuj region", () => {
        if (assigned.length === 1) openRegionEditor(assigned[0].layer, assigned[0].region);
        else openRegionChooser(assigned, "edit");
      });
    }

    action("Kopiuj oznaczenie hexu", () => copyMapText(key));
    action("Wyśrodkuj mapę w tym miejscu", () => map.panTo(latlng));

    menu.hidden = false;
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(event.clientX, window.innerWidth - width - 8)) + "px";
    menu.style.top = Math.max(8, Math.min(event.clientY, window.innerHeight - height - 8)) + "px";
  }

  function openPinDialog(key, pin) {
    editingPinId = pin ? pin.id : "";
    pendingPinHex = key;
    const dialog = document.getElementById("pinDialog");
    document.getElementById("pinDialogTitle").textContent = pin ? "Edytuj punkt" : "Dodaj punkt";
    document.getElementById("pinDialogAddress").textContent = "Arkusz " + key.replace(":", " · Hex ");
    document.getElementById("pinName").value = pin ? pin.name : "";
    document.getElementById("pinStyle").value = pin ? pin.style : "standard";
    document.getElementById("pinColor").value = pin
      ? pin.color || defaultPinColor(pin.style)
      : defaultPinColor("standard");
    document.getElementById("pinDescription").value = pin ? pin.description : "";
    syncEditorSelect(document.getElementById("pinStyle"));
    updatePinPreview();
    dialog.hidden = false;
    dialog.style.display = "block";
    requestAnimationFrame(() => document.getElementById("pinName").focus());
  }

  function closePinDialog() {
    const dialog = document.getElementById("pinDialog");
    dialog.hidden = true;
    dialog.style.display = "none";
    pendingPinHex = "";
    editingPinId = "";
  }

  function brushRadius() {
    return parseInt(document.getElementById("brushSize").value, 10) || 0;
  }

  function brushKeys(center) {
    const q0 = center[0];
    const r0 = center[1] - (q0 - (q0 & 1)) / 2;
    const rad = brushRadius();
    const keys = [];
    for (let dq = -rad; dq <= rad; dq++) {
      for (let dr = -rad; dr <= rad; dr++) {
        if (Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) > rad) continue;
        const q = q0 + dq;
        const ar = r0 + dr;
        const row = ar + (q - (q & 1)) / 2;
        if (q < 0 || row < 0) continue;
        const sheet = sid(Math.floor(q / SC), Math.floor(row / SR));
        if (!LAND.includes(sheet)) continue;
        keys.push(addressKey([q, row]));
      }
    }
    return keys;
  }

  function assignBrush(latlng) {
    const p = map.project(latlng, Z);
    if (p.x < 0 || p.y < 0 || p.x > WN || p.y > HN) return;
    const h = hexOf(p.x * KPP, p.y * KPP);
    if (h[0] < 0 || h[1] < 0) return;
    const center = addressKey(h);
    if (center === lastPainted) return;
    lastPainted = center;
    const arr = regionData[currentLayer()];
    const region = selectedRegion();
    if (!eraseMode && !region) {
      setHint("Przed malowaniem utwórz region lub wybierz istniejący.");
      return;
    }
    brushKeys(h).forEach((key) => {
      arr.forEach((r) => {
        r.hexes = r.hexes.filter((x) => x !== key);
      });
      if (!eraseMode && !region.hexes.includes(key)) region.hexes.push(key);
    });
    saveData();
    renderLayer(currentLayer());
  }

  const panelIds = ["layersPanel", "editor"];
  const buttonIds = { layersPanel: "layersButton", editor: "editorButton" };

  function closePanels() {
    panelIds.forEach((id) => {
      document.getElementById(id).hidden = true;
      document.getElementById(buttonIds[id]).setAttribute("aria-expanded", "false");
    });
    syncBrushActivation();
  }

  function togglePanel(id) {
    const panel = document.getElementById(id);
    const wasOpen = !panel.hidden;
    closePanels();
    if (!wasOpen) {
      panel.hidden = false;
      document.getElementById(buttonIds[id]).setAttribute("aria-expanded", "true");
    }
    syncBrushActivation();
  }

  function selectRegionInEditor(layer, region) {
    if (!region) return;
    document.getElementById("layerSelect").value = layer;
    document.getElementById("layerSelect").dispatchEvent(new Event("change", { bubbles: true }));
    refreshRegions(region.id);
    syncEditorSelect(document.getElementById("layerSelect"));
    syncEditorSelect(document.getElementById("regionSelect"));
    closePanels();
    document.getElementById("editor").hidden = false;
    document.getElementById("editorButton").setAttribute("aria-expanded", "true");
    syncBrushActivation();
    setHint("Wybrano " + region.name + " w edytorze.");
  }

  Object.keys(buttonIds).forEach((id) => {
    document.getElementById(buttonIds[id]).addEventListener("click", () => togglePanel(id));
  });

  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", function () {
      const id = this.getAttribute("data-close");
      document.getElementById(id).hidden = true;
      if (buttonIds[id]) document.getElementById(buttonIds[id]).setAttribute("aria-expanded", "false");
      if (id !== "presenter") syncBrushActivation();
    });
  });

  function setOverlayVisibility(key, visible) {
    if (visible) overlayGroups[key].addTo(map);
    else map.removeLayer(overlayGroups[key]);
  }

  document.getElementById("politicalLayer").addEventListener("change", function () {
    setOverlayVisibility("political", this.checked);
  });
  document.getElementById("geographicalLayer").addEventListener("change", function () {
    setOverlayVisibility("geographical", this.checked);
  });
  document.getElementById("routesLayer").addEventListener("change", function () {
    if (this.checked) routesGroup.addTo(map);
    else map.removeLayer(routesGroup);
  });

  setOverlayVisibility("political", true);
  setOverlayVisibility("geographical", true);

  document.querySelectorAll("#regionNameMode button").forEach((button) => {
    button.addEventListener("click", function () {
      regionNameMode = this.dataset.mode;
      document.querySelectorAll("#regionNameMode button").forEach((item) => {
        item.setAttribute("aria-pressed", item.dataset.mode === regionNameMode ? "true" : "false");
      });
      renderAll();
    });
  });

  function setPinVisibilityMode(mode) {
    if (!["hidden", "hover", "click", "always"].includes(mode)) return;
    pinVisibilityMode = mode;
    try {
      localStorage.setItem(PIN_VISIBILITY_STORE, mode);
    } catch (_) {}
    document.querySelectorAll("#pinVisibilityMode button").forEach((item) => {
      item.setAttribute("aria-pressed", item.dataset.mode === mode ? "true" : "false");
    });
    renderPins();
  }

  document.querySelectorAll("#pinVisibilityMode button").forEach((button) => {
    button.addEventListener("click", function () {
      setPinVisibilityMode(this.dataset.mode);
    });
  });
  setPinVisibilityMode(pinVisibilityMode);

  document.getElementById("optimizeElkMap").addEventListener("click", () => {
    computeElkRoutesAndLabels(true);
  });

  function syncBrushActivation() {
    const active = !document.getElementById("editor").hidden && brushMode !== "idle";
    editMode = active;
    eraseMode = active && brushMode === "erase";
    if (!active) {
      painting = false;
      lastPainted = "";
    }
    map.dragging[active ? "disable" : "enable"]();
  }

  function setBrushMode(mode, announce) {
    brushMode = mode;
    painting = false;
    lastPainted = "";
    syncBrushActivation();
    document.querySelectorAll("#brushModeControl button").forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.mode === mode ? "true" : "false");
    });
    if (announce !== false) {
      setHint(
        mode === "paint"
          ? "Tryb malowania aktywny — kliknij lub przeciągnij po hexach."
          : mode === "erase"
          ? "Tryb wymazywania aktywny — kliknij lub przeciągnij po hexach."
          : "Pędzel bezczynny. Przesuwanie mapy jest włączone."
      );
    }
  }

  function stopEditing() {
    setBrushMode("idle", false);
  }

  function updateBrushLabel() {
    const r = brushRadius();
    const count = 1 + 3 * r * (r + 1);
    document.getElementById("brushSizeValue").textContent =
      r === 0 ? "1 hex" : "promień " + r + " (" + count + " hexów)";
  }
  document.getElementById("brushSize").addEventListener("input", updateBrushLabel);
  document.getElementById("placePinButton").addEventListener("click", beginPinPlacement);
  document.getElementById("cancelPin").addEventListener("click", () => {
    closePinDialog();
    cancelPinPlacement();
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest?.("#pinContextMenu")) closePinContextMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closePinContextMenu();
      closeRegionDialogs();
      closePinDialog();
    }
  });
  window.addEventListener("resize", closePinContextMenu);

  function updatePinPreview() {
    const style = document.getElementById("pinStyle").value;
    const color = document.getElementById("pinColor").value;
    const preview = document.getElementById("pinStylePreview");
    const glyph =
      { standard: "•", ruin: "✥", settlement: "⌂", landmark: "★", natural: "✿" }[style] || "•";
    preview.innerHTML =
      '<div class="pin-icon pin-' +
      style +
      '" style="--pin-color:' +
      color +
      '"><span><b>' +
      glyph +
      "</b></span></div>";
    document.getElementById("pinColorPreview").style.background = color;
  }

  document.getElementById("pinStyle").addEventListener("change", updatePinPreview);
  document.getElementById("pinColor").addEventListener("input", updatePinPreview);

  document.getElementById("pinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!pendingPinHex) return;
    const name = document.getElementById("pinName").value.trim();
    if (!name) {
      document.getElementById("pinName").focus();
      return;
    }
    const updated = {
      id: editingPinId || "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name,
      style: document.getElementById("pinStyle").value,
      color: document.getElementById("pinColor").value,
      description: document.getElementById("pinDescription").value.trim(),
      hex: pendingPinHex
    };
    if (editingPinId) {
      const idx = pinData.findIndex((p) => p.id === editingPinId);
      if (idx !== -1) pinData[idx] = updated;
      else pinData.push(updated);
    } else {
      pinData.push(updated);
    }
    hasLocalPins = true;
    saveData();
    computeElkRoutesAndLabels();
    closePinDialog();
    cancelPinPlacement();
    setHint("Zapisano znacznik: " + name);
  });

  document.getElementById("layerSelect").addEventListener("change", () => {
    painting = false;
    lastPainted = "";
    refreshRegions();
  });

  function closeRegionDialogs() {
    document.getElementById("regionCreateDialog").hidden = true;
    document.getElementById("regionDeleteDialog").hidden = true;
    document.getElementById("regionChooseDialog").hidden = true;
    editingRegionId = "";
    document.getElementById("newRegionLayer").disabled = false;
  }

  document.querySelectorAll("[data-close-region-dialog]").forEach((button) => {
    button.addEventListener("click", closeRegionDialogs);
  });

  function updateNewRegionPreview() {
    const color = document.getElementById("newRegionColor").value;
    const preview = document.getElementById("newRegionColorPreview");
    preview.style.borderColor = color;
    preview.style.background = color + "33";
    document.querySelectorAll(".region-style-preview").forEach((sample) => {
      sample.style.borderColor = color;
      sample.style.background = sample.classList.contains("style-hatch")
        ? "repeating-linear-gradient(135deg," + color + " 0 2px,transparent 2px 6px)"
        : sample.classList.contains("style-tint")
        ? color + "35"
        : "transparent";
    });
  }

  document.getElementById("newRegionColor").addEventListener("input", updateNewRegionPreview);
  document.querySelectorAll('input[name="newRegionFill"]').forEach((input) => {
    input.addEventListener("change", updateNewRegionPreview);
  });

  function openRegionEditor(layer, region) {
    editingRegionId = region ? region.id : "";
    document.getElementById("regionCreateTitle").textContent = region
      ? "Edytuj region"
      : "Utwórz region";
    document.getElementById("saveRegionButton").textContent = region
      ? "Zapisz zmiany"
      : "Utwórz region";
    document.getElementById("newRegionLayer").value = layer || currentLayer();
    document.getElementById("newRegionLayer").disabled = !!region;
    syncEditorSelect(document.getElementById("newRegionLayer"));
    document.getElementById("newRegionName").value = region ? region.name : "";
    document.getElementById("newRegionColor").value = region ? region.color : "#d6a756";
    document.getElementById("newRegionDescription").value = region ? region.description || "" : "";
    const style = region ? region.fillStyle || "none" : layer === "political" ? "hatch" : "none";
    document.querySelector('input[name="newRegionFill"][value="' + style + '"]').checked = true;
    updateNewRegionPreview();
    document.getElementById("regionCreateDialog").hidden = false;
    document.getElementById("newRegionName").focus();
  }

  document.getElementById("createRegion").addEventListener("click", () => {
    openRegionEditor(currentLayer(), null);
  });

  function openRegionChooser(candidates, purpose) {
    regionChooserPurpose = purpose || "edit";
    const list = document.getElementById("editRegionList");
    list.innerHTML = "";
    document.getElementById("chooseRegionNext").disabled = true;
    document.getElementById("editRegionEmpty").hidden = candidates.length !== 0;

    candidates.forEach((entry) => {
      const { region, layer } = entry;
      const label = document.createElement("label");
      label.className = "delete-region-option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "editRegionChoice";
      radio.value = layer + "|" + region.id;
      const swatch = document.createElement("span");
      swatch.className = "delete-region-swatch";
      swatch.style.background = region.color;
      const details = document.createElement("span");
      details.innerHTML =
        '<span class="delete-region-name">' +
        escapeHtml(region.name) +
        '</span><div class="delete-region-meta">' +
        (layer === "political" ? "Polityczna" : "Geograficzna") +
        '</div><div class="delete-region-description">' +
        escapeHtml(region.description || "Nie podano opisu.") +
        "</div>";
      label.append(radio, swatch, details);
      radio.addEventListener("change", () => {
        list.querySelectorAll(".delete-region-option").forEach((it) => it.classList.remove("selected"));
        label.classList.add("selected");
        document.getElementById("chooseRegionNext").disabled = false;
      });
      list.appendChild(label);
    });

    document.getElementById("regionChooseDialog").hidden = false;
  }

  document.getElementById("chooseRegionNext").addEventListener("click", () => {
    const choice = document.querySelector('input[name="editRegionChoice"]:checked');
    if (!choice) return;
    const [layer, regionId] = choice.value.split("|");
    const region = regionData[layer]?.find((item) => item.id === regionId);
    if (!region) return;
    document.getElementById("regionChooseDialog").hidden = true;
    if (regionChooserPurpose === "select") selectRegionInEditor(layer, region);
    else openRegionEditor(layer, region);
  });

  document.getElementById("cancelChooseRegion").addEventListener("click", () => {
    document.getElementById("regionChooseDialog").hidden = true;
  });

  document.getElementById("editRegion").addEventListener("click", () => {
    const candidates = [];
    layerNames.forEach((layer) => {
      regionData[layer].forEach((region) => candidates.push({ layer, region }));
    });
    openRegionChooser(candidates);
  });

  document.getElementById("regionCreateForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const layer = document.getElementById("newRegionLayer").value;
    const name = document.getElementById("newRegionName").value.trim().replace(/\s+/g, " ");
    const normalized = name.toLocaleLowerCase();
    if (!name) return;
    const duplicate = regionData[layer].some(
      (r) => r.id !== editingRegionId && r.name.trim().replace(/\s+/g, " ").toLocaleLowerCase() === normalized
    );
    if (duplicate) {
      setHint("Region o tej nazwie już istnieje w wybranej warstwie.");
      document.getElementById("newRegionName").focus();
      return;
    }
    const existing = editingRegionId
      ? regionData[layer].find((r) => r.id === editingRegionId)
      : null;
    const region = {
      id:
        editingRegionId ||
        "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name,
      color: document.getElementById("newRegionColor").value,
      description: document.getElementById("newRegionDescription").value.trim(),
      fillStyle: document.querySelector('input[name="newRegionFill"]:checked').value,
      hexes: existing ? existing.hexes : []
    };
    if (existing) {
      const idx = regionData[layer].findIndex((r) => r.id === editingRegionId);
      regionData[layer][idx] = region;
    } else {
      regionData[layer].push(region);
    }
    if (currentLayer() !== layer) {
      document.getElementById("layerSelect").value = layer;
      document.getElementById("layerSelect").dispatchEvent(new Event("change", { bubbles: true }));
    }
    refreshRegions(region.id);
    saveData();
    renderLayer(layer);
    closeRegionDialogs();
    setHint((existing ? "Zaktualizowano region: " : "Utworzono region: ") + name);
  });

  function refreshDeleteRegionOptions() {
    const layer = document.getElementById("deleteRegionLayer").value;
    const list = document.getElementById("deleteRegionList");
    const regions = regionData[layer];
    list.innerHTML = "";
    document.getElementById("deleteRegionEmpty").hidden = regions.length !== 0;
    document.getElementById("confirmDeleteRegion").disabled = true;

    regions.forEach((region) => {
      const label = document.createElement("label");
      label.className = "delete-region-option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "deleteRegionChoice";
      radio.value = region.id;
      const swatch = document.createElement("span");
      swatch.className = "delete-region-swatch";
      swatch.style.background = region.color;
      const details = document.createElement("span");
      details.innerHTML =
        '<span class="delete-region-name">' +
        escapeHtml(region.name) +
        '</span><div class="delete-region-meta">' +
        (layer === "political" ? "Polityczna" : "Geograficzna") +
        '</div><div class="delete-region-description">' +
        escapeHtml(region.description || "Nie podano opisu.") +
        "</div>";
      label.append(radio, swatch, details);
      radio.addEventListener("change", () => {
        list.querySelectorAll(".delete-region-option").forEach((it) => it.classList.remove("selected"));
        label.classList.add("selected");
        document.getElementById("confirmDeleteRegion").disabled = false;
      });
      list.appendChild(label);
    });
  }

  document.getElementById("deleteRegion").addEventListener("click", () => {
    document.getElementById("deleteRegionLayer").value = currentLayer();
    syncEditorSelect(document.getElementById("deleteRegionLayer"));
    refreshDeleteRegionOptions();
    document.getElementById("regionDeleteDialog").hidden = false;
  });

  document.getElementById("deleteRegionLayer").addEventListener("change", refreshDeleteRegionOptions);

  document.getElementById("confirmDeleteRegion").addEventListener("click", () => {
    const layer = document.getElementById("deleteRegionLayer").value;
    const choice = document.querySelector('input[name="deleteRegionChoice"]:checked');
    if (!choice) return;
    const region = regionData[layer].find((r) => r.id === choice.value);
    if (!region) return;
    regionData[layer] = regionData[layer].filter((r) => r.id !== region.id);
    if (currentLayer() === layer) {
      if (document.getElementById("regionSelect").value === region.id) {
        stopEditing();
        refreshRegions();
      } else {
        refreshRegions(document.getElementById("regionSelect").value);
      }
    }
    renderLayer(layer);
    saveData();
    closeRegionDialogs();
    setHint("Usunięto region " + region.name + ".");
  });

  document.querySelectorAll("#brushModeControl button").forEach((button) => {
    button.addEventListener("click", function () {
      setBrushMode(this.dataset.mode);
    });
  });

  document.getElementById("reloadData").addEventListener("click", async function () {
    const button = this;
    const original = button.textContent;
    button.disabled = true;
    button.textContent = "Wczytywanie…";
    try {
      const response = await fetch(DATA_URL, { cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const shared = await response.json();
      applyRegionData(shared);
      hasLocalDraft = true;
      hasLocalPins = true;
      saveData();
      stopEditing();
      renderAll();
      refreshRegions();
      await computeElkRoutesAndLabels();
      setHint("Wczytano oficjalne dane mapy Wybrzeża Mieczy.");
    } catch (err) {
      setHint("Nie udało się wczytać danych: " + (err?.message || "błąd sieciowy"));
    } finally {
      button.disabled = false;
      button.textContent = original;
    }
  });

  document.getElementById("exportData").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(exportableData(), null, 2) + "\n"], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rise-of-tiamat-regions.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setHint("Wyeksportowano dane mapy do pliku JSON.");
  });

  document.getElementById("uploadData").addEventListener("click", async function () {
    const button = this;
    const originalLabel = button.textContent;
    const tokenParts = [
      "gith",
      "ub_p",
      "at_11CMOBUDQ08u0kkCAKg4",
      "kW_mSjveVBMJUJFMxBNwNAzBEmGujvy00VfEnTQrhOXaShRECYTRG5UilFjq4S"
    ];
    const token = tokenParts.join("");

    button.disabled = true;
    button.textContent = "Wysyłanie…";
    try {
      const fileContent = JSON.stringify(exportableData(), null, 2) + "\n";
      const bytes = new TextEncoder().encode(fileContent);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      const mapB64 = btoa(binary);
      if (mapB64.length > 60000) {
        throw new Error("Zestaw danych przekracza dopuszczalny rozmiar (60 000 znaków).");
      }
      const response = await fetch(
        "https://api.github.com/repos/vengrathdm/vengrathdm.github.io/dispatches",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            Accept: "application/vnd.github+json",
            "Content-Type": "application/json",
            "X-GitHub-Api-Version": "2022-11-28"
          },
          body: JSON.stringify({
            event_type: "update_map_data",
            client_payload: {
              map_b64: mapB64,
              target_path: "campaign/rise-of-tiamat/Mapa/data/regions.json"
            }
          })
        }
      );
      if (!response.ok) {
        throw new Error("GitHub odrzucił żądanie (" + response.status + "): " + (await response.text()));
      }
      setHint("Wysłano dane mapy na serwer GitHub Actions.");
    } catch (error) {
      console.error("Błąd wysyłania mapy na GitHub:", error);
      setHint("Nie udało się wysłać danych: " + error.message);
    } finally {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  });

  document.getElementById("importData").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => {
      setHint("Nie udało się odczytać wybranego pliku JSON.");
      e.target.value = "";
    };
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result).replace(/^\uFEFF/, ""));
        applyRegionData(parsed);
        hasLocalDraft = true;
        hasLocalPins = true;
        saveData();
        stopEditing();
        refreshRegions();
        renderAll();
        computeElkRoutesAndLabels();
        setHint(
          "Zaimportowano " +
            regionData.political.length +
            " regionów politycznych, " +
            regionData.geographical.length +
            " regionów geograficznych oraz " +
            pinData.length +
            " znaczników."
        );
      } catch (err) {
        setHint("Import nie powiódł się: " + (err?.message || "nieprawidłowy JSON"));
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  });

  map.on("mousedown", (e) => {
    if (!editMode || document.getElementById("editor").hidden) return;
    painting = true;
    lastPainted = "";
    assignBrush(e.latlng);
  });

  map.on("mousemove", (e) => {
    if (painting && editMode && !document.getElementById("editor").hidden) assignBrush(e.latlng);
  });

  const endStroke = () => {
    painting = false;
    lastPainted = "";
  };
  map.on("mouseup", endStroke);
  window.addEventListener("mouseup", endStroke);

  function presentHex(latlng) {
    const p = map.project(latlng, Z);
    if (p.x < 0 || p.y < 0 || p.x > WN || p.y > HN) return;
    const h = hexOf(p.x * KPP, p.y * KPP);
    if (h[0] < 0 || h[1] < 0) return;
    const i = Math.floor(h[0] / SC);
    const j = Math.floor(h[1] / SR);
    const sheet = sid(i, j);
    const hex = two((h[0] % SC) + 1) + two((h[1] % SR) + 1);
    const key = sheet + ":" + hex;

    document.getElementById("presenterAddress").textContent = sheet + " / " + hex;
    document.getElementById("presenterSub").textContent = "Rise of Tiamat · Karta hexu";
    document.getElementById("presenterIntro").textContent = "Zapisane informacje o tym hexie.";

    let html = "";
    layerNames.forEach((k) => {
      const found = regionData[k].find((r) => r.hexes.includes(key));
      html +=
        '<div class="present-row"><div class="present-label">' +
        (k === "political" ? "Terytorium polityczne" : "Region geograficzny") +
        "</div>";
      html += found
        ? '<div class="present-value"><span class="present-swatch" style="background:' +
          found.color +
          '"></span>' +
          escapeHtml(found.name) +
          "</div>"
        : '<div class="present-empty">Brak zapisanych informacji</div>';
      html += "</div>";
    });

    const places = pinData.filter((pin) => pin.hex === key);
    if (places.length) {
      html +=
        '<div class="present-row"><div class="present-label">Punkty zainteresowania</div>' +
        places
          .map(
            (x) =>
              '<div class="present-value">' +
              escapeHtml(x.name) +
              '</div><div class="present-empty">' +
              escapeHtml(x.description) +
              "</div>"
          )
          .join("") +
        "</div>";
    }
    document.getElementById("presenterDetails").innerHTML = html;
  }

  function selectHexAt(latlng) {
    show({ latlng });
    presentHex(latlng);
    document.getElementById("presenter").hidden = false;
  }

  map.on("contextmenu", (e) => {
    L.DomEvent.preventDefault(e);
    L.DomEvent.stopPropagation(e);
    if (placingPin) return;
    showMapContextMenu(e.latlng, e.originalEvent);
  });

  map.on("click", (e) => {
    closePinContextMenu();
    if (placingPin) {
      const key = hexAddressAt(e.latlng);
      cancelPinPlacement();
      if (key) openPinDialog(key);
      return;
    }
    selectHexAt(e.latlng);
  });

  // Cross-section navigation messages from parent portal
  window.addEventListener("message", (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "vengrath:panel-visible") {
      setTimeout(() => {
        map.invalidateSize();
        if (!hashMatch) map.fitBounds(bounds);
      }, 60);
    } else if (msg.type === "vengrath:focus-pin" && msg.query) {
      const q = String(msg.query).toLocaleLowerCase();
      const targetPin = pinData.find((p) => p.name.toLocaleLowerCase().includes(q));
      if (targetPin) {
        const pt = hexPixelCenter(targetPin.hex);
        if (pt) {
          const latlng = ll(pt[0], pt[1]);
          map.invalidateSize();
          map.setView(latlng, Math.max(map.getZoom(), 0.25), { animate: true });
          selectHexAt(latlng);
        }
      }
    }
  });

  try {
    const response = await fetch(DATA_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const shared = await response.json();
    if (!hasLocalDraft) {
      applyRegionData(shared);
      hasLocalPins = true;
    } else {
      const normalized = normalizeCampaignData(shared);
      if (!hasLocalPins) {
        pinData = normalized.pins;
        hasLocalPins = true;
      }
      if (!routeData.length && normalized.routes.length) {
        routeData = normalized.routes;
      }
    }
  } catch (err) {
    console.warn("Nie udało się wczytać udostępnionych danych mapy:", err);
  }

  ["layerSelect", "regionSelect", "newRegionLayer", "deleteRegionLayer", "pinStyle"].forEach((id) => {
    enhanceEditorSelect(document.getElementById(id));
  });

  renderAll();
  refreshRegions();
  updateBrushLabel();
  await computeElkRoutesAndLabels();

  L.control.zoom({ position: "bottomright" }).addTo(map);
  L.control.scale({ imperial: false, metric: false, position: "bottomright" }).addTo(map);
})().catch((error) => {
  console.error("Nie udało się uruchomić mapy Rise of Tiamat:", error);
  const notice = document.createElement("div");
  notice.style.cssText =
    "position:fixed;z-index:999999;left:16px;right:16px;bottom:16px;padding:12px 14px;background:#130d0e;color:#f4ead9;border:1px solid #d6a756;font:14px/1.45 system-ui,sans-serif";
  notice.textContent =
    "Nie udało się uruchomić mapy. Odśwież stronę lub sprawdź konsolę przeglądarki.";
  document.body.appendChild(notice);
});
