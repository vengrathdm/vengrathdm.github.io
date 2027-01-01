// #mapa — Lazy-initialized Leaflet CRS.Simple Interactive Cartographer Table
let mapInstance = null;
let initPromise = null;

function updateInspector(loc, onJumpSession) {
  document.getElementById("mapLocTitle").textContent = loc.name;
  document.getElementById("mapLocCategory").textContent = loc.category;
  document.getElementById("mapLocDesc").textContent = loc.description;

  const wrap = document.getElementById("mapLocSessions");
  wrap.replaceChildren();

  (loc.sessions || []).forEach((num) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "map-session-chip";
    btn.textContent = `Sesja ${num} →`;
    btn.addEventListener("click", () => onJumpSession(num));
    wrap.append(btn);
  });
}

export function initMap(onJumpSession) {
  if (mapInstance) {
    requestAnimationFrame(() => mapInstance.invalidateSize());
    return Promise.resolve();
  }
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (!window.L) throw new Error("Leaflet nie został załadowany.");
    const response = await fetch("./data/map-data.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    const imageUrl = "./res/graphics/dementlieu-map.jpg";
    const imageSize = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve([img.naturalHeight || data.bounds.height, img.naturalWidth || data.bounds.width]);
      img.onerror = () => resolve([data.bounds.height, data.bounds.width]);
      img.src = imageUrl;
    });

    const bounds = [
      [0, 0],
      imageSize,
    ];

    const map = L.map("dementlieuMap", {
      crs: L.CRS.Simple,
      minZoom: -1.5,
      maxZoom: 1.5,
      zoomSnap: 0.1,
      zoomDelta: 0.35,
      attributionControl: false,
      maxBounds: [
        [-140, -180],
        [imageSize[0] + 140, imageSize[1] + 180],
      ],
      maxBoundsViscosity: 0.85,
    });
    mapInstance = map;

    L.imageOverlay(imageUrl, bounds).addTo(map);

    const regions = L.layerGroup();
    const trail = L.layerGroup();
    const locations = L.layerGroup();

    const scaleY = imageSize[0] / data.bounds.height;
    const scaleX = imageSize[1] / data.bounds.width;
    const scalePt = ([y, x]) => [y * scaleY, x * scaleX];

    (data.regions || []).forEach((region) => {
      L.polygon(region.coords.map(scalePt), {
        color: region.color,
        weight: 1.6,
        opacity: 0.78,
        fillColor: region.color,
        fillOpacity: 0.15,
        dashArray: "6 5",
      })
        .bindTooltip(region.name, { sticky: true, className: "map-tooltip", direction: "top" })
        .on("click", () =>
          updateInspector(
            { name: region.name, category: "Region Wybrzeża i Enklawy", description: region.description, sessions: [] },
            onJumpSession
          )
        )
        .addTo(regions);
    });

    if (Array.isArray(data.trail) && data.trail.length > 1) {
      L.polyline(data.trail.map(scalePt), {
        color: "#f3cf7c",
        weight: 2.6,
        opacity: 0.88,
        dashArray: "8 8",
      }).addTo(trail);
    }

    let selectedPin = null;
    (data.locations || []).forEach((loc, idx) => {
      const icon = L.divIcon({
        className: `map-pin map-pin--${loc.tone || "gold"}`,
        html: '<span class="map-pin__core"></span>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      const pin = L.marker(scalePt(loc.coords), { icon, title: loc.name }).bindTooltip(loc.name, {
        direction: "top",
        offset: [0, -10],
        className: "map-tooltip",
      });
      pin
        .on("click", () => {
          if (selectedPin) selectedPin.classList.remove("is-selected");
          const el = pin.getElement();
          if (el) {
            el.classList.add("is-selected");
            selectedPin = el;
          }
          updateInspector(loc, onJumpSession);
        })
        .addTo(locations);

      if (idx === 0) updateInspector(loc, onJumpSession);
    });

    regions.addTo(map);
    trail.addTo(map);
    locations.addTo(map);

    const groups = { regions, trail, locations };
    document.querySelectorAll(".brass-plaque[data-layer]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const group = groups[btn.dataset.layer];
        if (!group) return;
        if (map.hasLayer(group)) {
          map.removeLayer(group);
          btn.classList.remove("is-active");
          btn.setAttribute("aria-pressed", "false");
        } else {
          group.addTo(map);
          btn.classList.add("is-active");
          btn.setAttribute("aria-pressed", "true");
        }
      });
    });

    document.getElementById("mapResetView").addEventListener("click", () => {
      map.fitBounds(bounds, { padding: [6, 6] });
    });

    map.fitBounds(bounds, { padding: [6, 6] });
    requestAnimationFrame(() => map.invalidateSize());
  })().catch((err) => {
    if (mapInstance) {
      mapInstance.remove();
      mapInstance = null;
    }
    initPromise = null;
    console.error("Nie udało się uruchomić mapy:", err);
  });

  return initPromise;
}
