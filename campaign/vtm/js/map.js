// #mapa — Lazy-initialized Leaflet CRS.Simple Tactical Chicago GIS Map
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

    const imageUrl = "./res/graphics/chicago-map.svg";
    const bounds = [
      [0, 0],
      [data.bounds.height, data.bounds.width],
    ];

    const map = L.map("chicagoMap", {
      crs: L.CRS.Simple,
      minZoom: -1.5,
      maxZoom: 1.5,
      zoomSnap: 0.1,
      zoomDelta: 0.35,
      attributionControl: false,
      maxBounds: [
        [-140, -180],
        [data.bounds.height + 140, data.bounds.width + 180],
      ],
      maxBoundsViscosity: 0.85,
    });
    mapInstance = map;

    L.imageOverlay(imageUrl, bounds).addTo(map);

    const regions = L.layerGroup();
    const trail = L.layerGroup();
    const locations = L.layerGroup();

    (data.regions || []).forEach((region) => {
      L.polygon(region.coords, {
        color: region.color,
        weight: 1.6,
        opacity: 0.8,
        fillColor: region.color,
        fillOpacity: 0.14,
        dashArray: "6 5",
      })
        .bindTooltip(region.name, { sticky: true, className: "map-tooltip", direction: "top" })
        .on("click", () =>
          updateInspector(
            { name: region.name, category: "Domena / Strefa Wpływów", description: region.description, sessions: [] },
            onJumpSession
          )
        )
        .addTo(regions);
    });

    if (Array.isArray(data.trail) && data.trail.length > 1) {
      L.polyline(data.trail, {
        color: "#ff2e4c",
        weight: 2.4,
        opacity: 0.88,
        dashArray: "8 6",
      }).addTo(trail);
    }

    let selectedPin = null;
    (data.locations || []).forEach((loc, idx) => {
      const icon = L.divIcon({
        className: `map-pin map-pin--${loc.tone || "crimson"}`,
        html: '<span class="map-pin__core"></span>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });
      const pin = L.marker(loc.coords, { icon, title: loc.name }).bindTooltip(loc.name, {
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
    document.querySelectorAll(".layer-btn[data-layer]").forEach((btn) => {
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
    console.error("Nie udało się uruchomić mapy Chicago:", err);
  });

  return initPromise;
}
