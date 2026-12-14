import {
  closeFilterMenus,
  describe,
  getVisibleRecords,
  renderFilters,
  syncFilterControls,
} from "./home/catalog.js";
import { createContextMenu } from "./home/context-menu.js";
import { createPagePrefetcher } from "./home/prefetch.js";
import { createVoronoiWorld } from "./home/voronoi.js";

const $ = (selector) => document.querySelector(selector);
const viewport = $("#viewport");
const board = $("#board");
const filters = $("#filters");
let search;
const searchComponent = VengrathUI.mount("#search-mount", "morphing-search-bar", {
  theme: "vengrath-editorial",
});
await searchComponent.ready;
search = searchComponent.stage.querySelector(".morph-search input");
if (!search) throw new Error("Vengrath UI Morphing Search Bar did not expose its search input.");
search.type = "search";
search.placeholder = "Szukaj…";
search.setAttribute("aria-label", "Szukaj wpisów");
const searchStage = searchComponent.stage;
searchComponent.style.display = "block";
searchComponent.style.flex = "0 0 48px";
searchComponent.style.width = "48px";
searchComponent.style.height = "48px";
searchComponent.style.minHeight = "48px";
searchComponent.style.maxHeight = "48px";
searchStage.style.width = "100%";
searchStage.style.height = "48px";
searchStage.style.minWidth = "0";
searchStage.style.minHeight = "48px";
searchStage.style.maxHeight = "48px";
const compactSearchStyle = document.createElement("style");
compactSearchStyle.textContent = `
  :host { display:block !important; width:var(--search-host-width,48px) !important; height:48px !important; min-height:48px !important; max-height:48px !important; overflow:visible !important; }
  body.vui-embed { display:block !important; width:100% !important; height:48px !important; min-height:48px !important; margin:0 !important; padding:0 !important; overflow:visible !important; }
  #lab-panels, .tab-panel, article, .spec-display { display:block !important; width:100% !important; height:48px !important; min-height:48px !important; max-height:48px !important; margin:0 !important; padding:0 !important; border:0 !important; box-shadow:none !important; background:transparent !important; overflow:visible !important; }
  .spec-name, .spec-try, .spec-use { display:none !important; }
  .s { display:flex !important; align-items:center !important; justify-content:flex-end !important; width:100% !important; height:48px !important; min-height:48px !important; max-height:48px !important; margin:0 !important; padding:0 !important; border:0 !important; border-radius:0 !important; box-shadow:none !important; background:transparent !important; overflow:visible !important; }
  .morph-search { flex:0 0 auto !important; margin:0 0 0 auto !important; }
  .morph-search[data-open=true] { width:min(100%,290px) !important; }
`;
searchComponent.shadowRoot.append(compactSearchStyle);
const morphSearch = searchStage.querySelector(".morph-search");
if (morphSearch) morphSearch.style.marginLeft = "auto";
const searchClose = searchStage.querySelector("button.close");
const searchMount = $("#search-mount");
const resizeSearchMount = () => {
  const width = morphSearch?.dataset.open === "true" ? "13rem" : "48px";
  searchMount.style.width = width;
  searchMount.style.flexBasis = width;
  searchComponent.style.setProperty("--search-host-width", width);
  searchComponent.style.flexBasis = width;
};
const searchObserver = new MutationObserver(resizeSearchMount);
searchObserver.observe(morphSearch, { attributes: true, attributeFilter: ["data-open"] });
resizeSearchMount();
let ignoreSearchClearInput = false;
morphSearch.addEventListener("click", (event) => {
  if (!event.target.closest("button.close")) return;
  ignoreSearchClearInput = true;
  queueMicrotask(() => { ignoreSearchClearInput = false; });
}, true);

const emptyState = $("#empty-state");
const preview = $("#preview");
const contextMenuElement = $("#card-context-menu");
const contextPreview = $("#context-preview-backdrop");
const clearActiveFilters = $("#clear-active-filters");

let records = [];
const activeTags = new Set();
let resizeFrame = 0;
let searchBuildTimer = 0;
let previewEnabled = false;
let worldWidth = 0;
let renderedWorld = null;
let dragging = false;
let lastPointerX = 0;
let lastMoveTime = 0;
let velocity = 0;
let inertiaFrame = 0;
let suppressClick = false;
let pressedCardHref = null;

const prefetchPage = createPagePrefetcher();

function showPreview(record, force = false) {
  if (!previewEnabled && !force) return;
  $("#preview-image").src = record.image || "";
  $("#preview-image").alt = record.title;
  $("#preview-category").textContent =
    (record.tags || []).join(" · ") || "Kolekcja Vengrath";
  $("#preview-title").textContent = record.title;
  $("#preview-description").textContent = describe(record);
  preview.dataset.href = record.url;
  preview.setAttribute("aria-hidden", "false");
  preview.style.opacity = "1";
  preview.style.transform = "translateY(0)";
}

function hidePreview() {
  preview.style.opacity = "0";
  preview.style.transform = "translateY(0)";
  preview.setAttribute("aria-hidden", "true");
}

const { closeContextMenu, openContextMenu } = createContextMenu({
  contextMenu: contextMenuElement,
  contextPreview,
  getRecords: () => records,
  hidePreview,
  openSearch: () => {
    if (morphSearch?.dataset.open !== "true") {
      morphSearch?.querySelector('button:not(.close)')?.click();
    }
  },
});

function visibleRecords() {
  return getVisibleRecords(records, activeTags, search.value);
}

function syncFilters() {
  syncFilterControls({
    filters,
    activeTags,
    search,
    clearButton: clearActiveFilters,
  });
}

function build() {
  window.clearTimeout(searchBuildTimer);
  searchBuildTimer = 0;
  const items = visibleRecords();
  renderedWorld?.disconnectImageObserver();
  renderedWorld = null;
  board.replaceChildren();
  emptyState.hidden = items.length > 0;

  if (!items.length) {
    worldWidth = 0;
    return;
  }

  const viewportHeight = viewport.clientHeight;
  const worldHeight = Math.max(1, viewportHeight);
  const maxRows = innerWidth < 680 ? 4 : 5;
  const rows =
    items.length <= 3
      ? 1
      : items.length <= 8
        ? 2
        : items.length <= 15
          ? 3
          : items.length <= 24
            ? 4
            : maxRows;
  const columns = Math.ceil(items.length / rows);
  const cellHeight = worldHeight / rows;
  const cellWidth = Math.max(cellHeight * 1.6, viewport.clientWidth / columns);
  worldWidth = columns * cellWidth;

  renderedWorld = createVoronoiWorld(items, worldWidth, worldHeight, rows, {
    viewport,
    prefetchPage,
    showPreview,
    hidePreview,
    openContextMenu,
  });
  board.append(renderedWorld.svg);
  board.style.height = `${worldHeight}px`;

  const oldWorld = viewport.scrollLeft;
  viewport.scrollLeft =
    worldWidth + Math.min(oldWorld % Math.max(1, worldWidth), worldWidth * 0.45);
}

function wrapScroll() {
  if (!worldWidth) return;
  let scrollLeft = viewport.scrollLeft;
  while (scrollLeft < worldWidth) scrollLeft += worldWidth;
  while (scrollLeft >= worldWidth * 2) scrollLeft -= worldWidth;
  if (scrollLeft !== viewport.scrollLeft) viewport.scrollLeft = scrollLeft;
}

function stopInertia() {
  if (inertiaFrame) cancelAnimationFrame(inertiaFrame);
  inertiaFrame = 0;
}

function runInertia() {
  stopInertia();
  let lastFrameTime = performance.now();

  const tick = (now) => {
    const elapsed = Math.min(32, now - lastFrameTime);
    lastFrameTime = now;
    if (Math.abs(velocity) < 0.025) {
      velocity = 0;
      inertiaFrame = 0;
      return;
    }

    viewport.scrollLeft -= velocity * elapsed;
    velocity *= Math.pow(0.93, elapsed / 16.67);
    wrapScroll();
    inertiaFrame = requestAnimationFrame(tick);
  };

  inertiaFrame = requestAnimationFrame(tick);
}

filters.addEventListener("click", (event) => {
  const toggle = event.target.closest("button[data-filter-toggle]");
  if (toggle) {
    const group = toggle.closest(".filter-group");
    const menu = group.querySelector(".filter-menu");
    const opening = menu.hidden;
    closeFilterMenus(filters, group);
    menu.hidden = !opening;
    toggle.setAttribute("aria-expanded", String(opening));
    group.classList.toggle("is-open", opening);
    return;
  }

  const button = event.target.closest("button[data-tag]");
  if (!button) return;
  if (button.dataset.tag === "Wszystko") {
    activeTags.clear();
    closeFilterMenus(filters);
  } else if (activeTags.has(button.dataset.tag)) {
    activeTags.delete(button.dataset.tag);
  } else {
    activeTags.add(button.dataset.tag);
  }

  syncFilters();
  hidePreview();
  build();
});

document.addEventListener("pointerdown", (event) => {
  if (!filters.contains(event.target)) closeFilterMenus(filters);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  closeFilterMenus(filters);
  filters.querySelector(".filter-group.is-open [data-filter-toggle]")?.focus();
});

function rebuildSearchResults() {
  window.clearTimeout(searchBuildTimer);
  searchBuildTimer = 0;
  build();
}

search.addEventListener("input", () => {
  if (ignoreSearchClearInput) return;
  syncFilters();
  hidePreview();
  window.clearTimeout(searchBuildTimer);
  searchBuildTimer = window.setTimeout(rebuildSearchResults, 250);
});

search.addEventListener("keydown", (event) => {
  if (event.key === "Enter") rebuildSearchResults();
  if (event.key === "Escape") {
    syncFilters();
    hidePreview();
    rebuildSearchResults();
  }
});

function clearFilters() {
  search.value = "";
  activeTags.clear();
  syncFilters();
  hidePreview();
  build();
}

$("#clear-filters").addEventListener("click", clearFilters);
clearActiveFilters.addEventListener("click", clearFilters);
$("#preview-toggle").addEventListener("click", (event) => {
  previewEnabled = !previewEnabled;
  event.currentTarget.setAttribute("aria-pressed", String(previewEnabled));
  if (!previewEnabled) hidePreview();
});

viewport.addEventListener("scroll", wrapScroll, { passive: true });
viewport.addEventListener(
  "scroll",
  () => {
    if (!contextMenuElement.hidden) closeContextMenu();
  },
  { passive: true },
);
viewport.addEventListener(
  "wheel",
  (event) => {
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      event.preventDefault();
      viewport.scrollLeft += event.deltaY;
    }
  },
  { passive: false },
);

viewport.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  pressedCardHref =
    event.pointerType === "mouse" && event.button === 0
      ? event.target.closest(".cell")?.getAttribute("href") || null
      : null;
  stopInertia();
  dragging = true;
  suppressClick = false;
  lastPointerX = event.clientX;
  lastMoveTime = performance.now();
  velocity = 0;
  viewport.classList.add("dragging");
  viewport.setPointerCapture?.(event.pointerId);
});

viewport.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  const now = performance.now();
  const deltaX = event.clientX - lastPointerX;
  const elapsed = Math.max(1, now - lastMoveTime);
  viewport.scrollLeft -= deltaX;
  velocity = deltaX / elapsed;
  lastPointerX = event.clientX;
  lastMoveTime = now;
  if (Math.abs(deltaX) > 3) suppressClick = true;
  wrapScroll();
});

function endDrag() {
  if (!dragging) return;
  dragging = false;
  viewport.classList.remove("dragging");
  const destination = pressedCardHref;
  pressedCardHref = null;
  if (destination && !suppressClick) {
    location.assign(new URL(destination, location.href).href);
  }
  runInertia();
}

viewport.addEventListener("pointerup", endDrag);
viewport.addEventListener("pointercancel", endDrag);
viewport.addEventListener("lostpointercapture", endDrag);
viewport.addEventListener(
  "click",
  (event) => {
    if (suppressClick) {
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
      return;
    }
    if (!event.target.closest(".cell") && preview.dataset.href) hidePreview();
  },
  true,
);

window.addEventListener("resize", () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(build);
});

async function initialize() {
  const response = await fetch("/core/data/site-pages.json");
  if (!response.ok) throw new Error("Could not load Vengrath page registry");
  records = (await response.json()).filter(
    (record) =>
      typeof record.url === "string" &&
      record.url.startsWith("/") &&
      !record.url.startsWith("//") &&
      typeof record.title === "string" &&
      typeof record.image === "string",
  );

  renderFilters({
    filters,
    records,
    activeTags,
    search,
    clearButton: clearActiveFilters,
  });
  build();
}

initialize().catch((error) => {
  console.error(error);
  board.textContent = "Nie udało się wczytać kolekcji Vengrath.";
  board.style.color = "#ffb4b4";
});
