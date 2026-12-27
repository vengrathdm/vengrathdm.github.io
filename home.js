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
const search = $("#search");
const searchMount = $("#search-mount");
$("#search-focus").addEventListener("click", () => search.focus());
$("#search-clear").addEventListener("click", () => {
  if (!search.value) return;
  search.value = "";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  search.focus();
});

const emptyState = $("#empty-state");
const preview = $("#preview");
const contextMenuElement = $("#card-context-menu");
const contextPreview = $("#context-preview-backdrop");
const clearActiveFilters = $("#clear-active-filters");

let records = [];
const activeTags = new Set();
let resizeFrame = 0;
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
    // Exponential time-based damping keeps the same feel at 60, 144, 240 or 300 Hz.
    // The 230 ms time constant is independent of the display refresh rate.
    velocity *= Math.exp(-elapsed / 230);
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
  build();
}

search.addEventListener("input", () => {
  syncFilters();
  hidePreview();
  rebuildSearchResults();
});

search.addEventListener("keydown", (event) => {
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

viewport.addEventListener("contextmenu", (event) => {
  if (event.target.closest(".cell")) return;
  event.preventDefault();
  hidePreview();
  openContextMenu(null, event.clientX, event.clientY, search);
});

viewport.addEventListener("scroll", wrapScroll, { passive: true });
viewport.addEventListener(
  "wheel",
  (event) => {
    // Preserve native horizontal trackpad scrolling and its OS/browser momentum.
    // Map vertical wheel input to horizontal movement with a small, frame-rate-
    // independent impulse so mouse-wheel scrolling also has a natural glide.
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

    event.preventDefault();
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE
      ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
        ? viewport.clientWidth
        : 1;
    const delta = event.deltaY * unit;
    velocity = Math.max(-2.2, Math.min(2.2, velocity - delta * 0.0045));
    runInertia();
  },
  { passive: false },
);

viewport.addEventListener("pointerdown", (event) => {
  // Leave touch panning to the browser so native touch inertia remains intact.
  if (event.pointerType === "touch") return;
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

  // Smooth noisy pointer samples with a time-based low-pass filter. This avoids
  // refresh-rate-dependent velocity spikes on high-Hz mice and displays.
  const sampleVelocity = deltaX / elapsed;
  const blend = 1 - Math.exp(-elapsed / 28);
  velocity += (sampleVelocity - velocity) * blend;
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
