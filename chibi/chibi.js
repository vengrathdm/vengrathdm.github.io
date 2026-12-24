const grid = document.getElementById("chibi-grid");
const count = document.getElementById("gallery-count");
const search = document.getElementById("character-search");
const sortOptions = document.getElementById("sort-options");
const filterTypes = document.getElementById("filter-types");
const filterValues = document.getElementById("filter-values");
const filterValueSearch = document.getElementById("filter-value-search");
const dock = document.getElementById("gallery-dock");
const dockToggle = document.getElementById("dock-toggle");
const filterReset = document.getElementById("filter-reset");
const galleryCount = document.getElementById("gallery-count");
let currentSort = "chronology";
let currentFilterType = "none";
let currentFilterValue = "";
let availableFilterValues = [];
let refreshGalleryView = () => {};
let refreshFilterValues = () => {};
let refreshSortOptions = () => {};
let refreshFilterTypes = () => {};
const error = document.getElementById("gallery-error");
const overlay = document.getElementById("dossier-overlay");
const dossierFrame = document.getElementById("dossier-frame");

const closeDossier = () => {
  if (overlay.open) overlay.close();
  dossierFrame.removeAttribute("src");
};
document.getElementById("dossier-close").addEventListener("click", closeDossier);
overlay.addEventListener("click", event => {
  if (event.target === overlay) closeDossier();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && overlay.open) closeDossier();
});

function openDossier(character) {
  dossierFrame.src = "/hof/?character=" + encodeURIComponent(character.id) + "&embed=1";
  if (!overlay.open) overlay.showModal();
}

// Build a compact alpha mask for each transparent WebP. Pointer hits are
// tested against the actual non-transparent pixels, not the image rectangle.
async function makeAlphaMask(image) {
  // Pointer hit-testing only needs a coarse silhouette. Downsampling here
  // avoids allocating and scanning a full-resolution RGBA buffer per figure.
  const scale = Math.min(1, 128 / image.naturalWidth, 164 / image.naturalHeight);
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);
  const rgba = context.getImageData(0, 0, width, height).data;
  const mask = new Uint8Array(width * height);
  for (let i = 0, p = 3; i < mask.length; i++, p += 4) {
    mask[i] = rgba[p] > 24 ? 1 : 0;
  }
  return { width, height, mask };
}

const figureTooltip = document.createElement("div");
figureTooltip.className = "chibi-tooltip";
figureTooltip.setAttribute("role", "tooltip");
const tooltipPortrait = document.createElement("img");
tooltipPortrait.className = "chibi-tooltip-portrait";
tooltipPortrait.alt = "";
const tooltipName = document.createElement("span");
tooltipName.className = "chibi-tooltip-name";
figureTooltip.append(tooltipPortrait, tooltipName);
figureTooltip.hidden = true;
document.body.append(figureTooltip);

let hoveredFigure = null;
let hoverTimer = null;
let hoveredOriginalZIndex = null;

function clearFigureHover() {
  if (hoverTimer !== null) clearTimeout(hoverTimer);
  hoverTimer = null;
  if (hoveredFigure) {
    hoveredFigure.classList.remove("is-hovered");
    if (hoveredOriginalZIndex !== null) {
      hoveredFigure.style.zIndex = hoveredOriginalZIndex;
    }
  }
  hoveredFigure = null;
  hoveredOriginalZIndex = null;
  figureTooltip.hidden = true;
}

function setFigureHover(figure) {
  if (figure === hoveredFigure) return;
  clearFigureHover();
  if (!figure) return;
  hoveredFigure = figure;
  figure.classList.add("is-hovered");
  hoverTimer = setTimeout(() => {
    if (hoveredFigure !== figure) return;
    // Raise the figure only after the same 600ms delay as the tooltip.
    hoveredOriginalZIndex = figure.style.zIndex;
    figure.style.zIndex = "2147483647";
    tooltipPortrait.src = figure.character.portrait || "";
    tooltipPortrait.hidden = !figure.character.portrait;
    tooltipName.textContent = figure.character.character;
    const rect = figure.getBoundingClientRect();
    figureTooltip.hidden = false;
    const tooltipRect = figureTooltip.getBoundingClientRect();
    const left = Math.max(8, Math.min(window.innerWidth - tooltipRect.width - 8,
      rect.left + rect.width / 2 - tooltipRect.width / 2));
    const top = Math.max(8, rect.top - tooltipRect.height - 8);
    figureTooltip.style.left = left + "px";
    figureTooltip.style.top = top + "px";
  }, 600);
}

function applySearch() {
  const query = search.value.trim().toLocaleLowerCase();
  for (const figure of grid.querySelectorAll(".chibi-link")) {
    const name = String(figure.character.character || "").toLocaleLowerCase();
    const matches = !query || name.includes(query);
    figure.classList.toggle("is-dimmed", !matches);
    figure.setAttribute("aria-disabled", matches ? "false" : "true");
    figure.tabIndex = matches ? 0 : -1;
  }
}

search.addEventListener("input", () => refreshGalleryView());
filterValueSearch.addEventListener("input", () => {
  renderFilterValues(availableFilterValues);
});
const sortChoices=[["chronology","Chronology"],["player","Player"],["random","Random"],["race","Race"],["class","Class"]];
const filterChoices=[["none","All characters"],["campaign","Campaign"],["class","Class"],["race","Race"]];
function makeDockOption(value,label,selected,onSelect){const button=document.createElement("button");button.type="button";button.className="dock-option";button.setAttribute("aria-pressed",selected?"true":"false");const dot=document.createElement("span");dot.className="dock-option-indicator";dot.setAttribute("aria-hidden","true");const caption=document.createElement("span");caption.className="dock-option-label";caption.textContent=label;button.append(dot,caption);button.addEventListener("click",()=>onSelect(value));return button;}
function renderSortOptions(){sortOptions.replaceChildren();for(const [value,label] of sortChoices)sortOptions.append(makeDockOption(value,label,currentSort===value,next=>{currentSort=next;renderSortOptions();refreshGalleryView();}));}
function renderFilterTypes(){filterTypes.replaceChildren();for(const [value,label] of filterChoices)filterTypes.append(makeDockOption(value,label,currentFilterType===value,next=>{currentFilterType=next;currentFilterValue="";refreshFilterValues();renderFilterTypes();refreshGalleryView();}));}
function renderFilterValues(values){
  filterValues.replaceChildren();
  if(currentFilterType==="none"||!values.length){
    const empty=document.createElement("span");
    empty.className="dock-empty";
    empty.textContent=currentFilterType==="none"?"Choose a filter category.":"No values available.";
    filterValues.append(empty);
    return;
  }
  const query=filterValueSearch.value.trim().toLocaleLowerCase();
  const matches=values.filter(value=>value.toLocaleLowerCase().includes(query));
  if(!matches.length){
    const empty=document.createElement("span");
    empty.className="dock-empty";
    empty.textContent="No matching values.";
    filterValues.append(empty);
    return;
  }
  for(const value of matches){
    filterValues.append(makeDockOption(value,value,currentFilterValue===value,next=>{
      currentFilterValue=currentFilterValue===next?"":next;
      renderFilterValues(availableFilterValues);
      refreshGalleryView();
    }));
  }
}
dockToggle.addEventListener("click",()=>{const pinned=dock.classList.toggle("is-pinned");dockToggle.setAttribute("aria-expanded",pinned?"true":"false");});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&dock.classList.contains("is-pinned")){dock.classList.remove("is-pinned");dockToggle.setAttribute("aria-expanded","false");dockToggle.focus();}});
filterReset.addEventListener("click",()=>{currentSort="chronology";currentFilterType="none";currentFilterValue="";search.value="";filterValueSearch.value="";refreshSortOptions();refreshFilterTypes();refreshFilterValues();refreshGalleryView();});

// Render the dock controls immediately; character-dependent values are
// populated once the roster data has loaded.
renderSortOptions();
renderFilterTypes();
renderFilterValues([]);

// Spatial buckets keep pointer hit-testing proportional to the few figures
// near the pointer, rather than scanning the entire gallery on every move.
const HIT_BUCKET_SIZE = 256;
const hitBuckets = new Map();
let interactionsEnabled = false;

function rebuildHitIndex() {
  hitBuckets.clear();
  for (const figure of grid.querySelectorAll(".chibi-link")) {
    const rect = figure.getBoundingClientRect();
    const left = rect.left + window.scrollX;
    const top = rect.top + window.scrollY;
    const right = left + rect.width;
    const bottom = top + rect.height;
    const minX = Math.floor(left / HIT_BUCKET_SIZE);
    const maxX = Math.floor(right / HIT_BUCKET_SIZE);
    const minY = Math.floor(top / HIT_BUCKET_SIZE);
    const maxY = Math.floor(bottom / HIT_BUCKET_SIZE);
    for (let by = minY; by <= maxY; by++) {
      for (let bx = minX; bx <= maxX; bx++) {
        const key = bx + ":" + by;
        let bucket = hitBuckets.get(key);
        if (!bucket) hitBuckets.set(key, bucket = []);
        bucket.push(figure);
      }
    }
  }
}

function hitFigure(clientX, clientY) {
  const pageX = clientX + window.scrollX;
  const pageY = clientY + window.scrollY;
  const key = Math.floor(pageX / HIT_BUCKET_SIZE) + ":" +
    Math.floor(pageY / HIT_BUCKET_SIZE);
  // Buckets are populated in DOM order; reverse preserves the previous
  // topmost-first hit-testing behavior.
  const figures = hitBuckets.get(key);
  if (!figures) return null;
  for (let i = figures.length - 1; i >= 0; i--) {
    const figure = figures[i];
    const rect = figure.getBoundingClientRect();
    if (clientX < rect.left || clientX >= rect.right ||
        clientY < rect.top || clientY >= rect.bottom) continue;
    const image = figure.querySelector("img");
    const alpha = image.alphaMask;
    if (!alpha) continue;
    const x = Math.min(alpha.width - 1, Math.floor((clientX - rect.left) / rect.width * alpha.width));
    const y = Math.min(alpha.height - 1, Math.floor((clientY - rect.top) / rect.height * alpha.height));
    if (alpha.mask[y * alpha.width + x] && !figure.classList.contains("is-dimmed")) return figure;
  }
  return null;
}

function enableGalleryInteractions() {
  grid.addEventListener("pointerdown", event => {
    if (!interactionsEnabled) return;
    const figure = hitFigure(event.clientX, event.clientY);
    if (!figure) return;
    event.preventDefault();
    openDossier(figure.character);
  });
  grid.addEventListener("pointermove", event => {
    if (!interactionsEnabled) return;
    const figure = hitFigure(event.clientX, event.clientY);
    grid.classList.toggle("over-figure", Boolean(figure));
    setFigureHover(figure);
  });
  grid.addEventListener("pointerleave", () => {
    grid.classList.remove("over-figure");
    clearFigureHover();
  });
  grid.addEventListener("keydown", event => {
    if ((event.key === "Enter" || event.key === " ") &&
        event.target.matches(".chibi-link") &&
        !event.target.classList.contains("is-dimmed")) {
      event.preventDefault();
      openDossier(event.target.character);
    }
  });
}

async function loadGallery() {
  const charactersResponse = await fetch("/core/data/characters.json");
  if (!charactersResponse.ok) throw new Error("Gallery data unavailable");
  const characters = await charactersResponse.json();
  // The character database is the source of truth. A chibi appears as soon
  // as its matching /core/chibi/<id>.webp asset is added to the repository.
  const uniqueCharacters = [...new Map(
    characters.filter(character => character.id).map(character => [character.id, character])
  ).values()];
  let figures = [];
  let allFigures = [];

  async function loadCharacterFigure(character) {
    const imagePath = "/core/chibi/" + character.id + ".webp";
    const image = new Image();
    image.alt = "";
    image.decoding = "async";
    image.draggable = false;
    image.src = imagePath;
    try {
      await image.decode();
    } catch (imageError) {
      return null;
    }
    const link = document.createElement("button");
    link.className = "chibi-link";
    link.type = "button";
    link.character = character;
    link.rosterIndex = uniqueCharacters.findIndex(item => item.id === character.id);
    link.tabIndex = 0;
    link.setAttribute("aria-label", "Otwórz dossier: " + character.character);
    link.append(image);

    // Silhouette extraction is deliberately detached from image display.
    // The figure is usable by keyboard immediately; pointer hit-testing
    // becomes available as soon as its alpha mask finishes.
    const prepareMask = () => {
      makeAlphaMask(image).then(mask => {
        image.alphaMask = mask;
      }).catch(maskError => {
        console.warn("Could not prepare hit mask for " + character.id, maskError);
      });
    };
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(prepareMask, { timeout: 1500 });
    } else {
      window.setTimeout(prepareMask, 0);
    }
    return link;
  }

  // Images are decoded and displayed independently. A small worker pool
  // limits simultaneous image decodes, while each completed image is
  // appended immediately instead of waiting for the slowest item in a batch.
  const loadedFigures = new Array(uniqueCharacters.length);
  const LOAD_CONCURRENCY = 6;
  let nextCharacterIndex = 0;
  let completed = 0;

  function layoutLoadingFigures() {
    const stageWidth = Math.max(1, grid.clientWidth);
    const imageWidth = Math.max(76, Math.min(stageWidth * 0.18, 198));
    const cellWidth = imageWidth * 81 / 198;
    const inset = stageWidth * 0.10;
    const usableWidth = stageWidth - inset * 2;
    const columns = Math.max(1, Math.floor(usableWidth / cellWidth));
    const actualCellWidth = usableWidth / columns;
    const cellHeight = actualCellWidth * 1.09725;
    const rows = Math.max(1, Math.ceil(uniqueCharacters.length / columns));
    const stageHeight = Math.max(1, rows * cellHeight / 0.9);
    grid.style.width = "100%";
    grid.style.height = stageHeight + "px";
    grid.style.aspectRatio = "auto";
    loadedFigures.forEach((figure, index) => {
      if (!figure) return;
      const column = index % columns;
      const row = Math.floor(index / columns);
      figure.style.left = ((inset + (column + 0.5) * actualCellWidth) / stageWidth * 100) + "%";
      figure.style.top = (((stageHeight * 0.05) + (row + 0.5) * cellHeight) / stageHeight * 100) + "%";
      figure.style.transform = "translate(-50%, -50%)";
      figure.style.zIndex = String(row * 1000);
    });
    if (interactionsEnabled) rebuildHitIndex();
  }

  async function loadWorker() {
    while (true) {
      const index = nextCharacterIndex++;
      if (index >= uniqueCharacters.length) return;
      const figure = await loadCharacterFigure(uniqueCharacters[index]);
      loadedFigures[index] = figure;
      if (figure) {
        grid.append(figure);
        layoutLoadingFigures();
      }
      completed++;
      galleryCount.textContent = "LOADING " + completed + " / " + uniqueCharacters.length;
    }
  }

  // Enable the event delegation before loading. Each newly positioned figure
  // is added to the spatial index; its pointer hit-test activates when its
  // asynchronously generated alpha mask becomes available.
  interactionsEnabled = true;
  enableGalleryInteractions();
  await Promise.all(Array.from(
    { length: Math.min(LOAD_CONCURRENCY, uniqueCharacters.length) },
    () => loadWorker()
  ));

  for (const figure of loadedFigures) {
    if (!figure) continue;
    figures.push(figure);
  }
  const visible = figures.length;

  // Keep the loaded roster in canonical character-database order.
  allFigures = [...figures];
  // Width-first responsive crowd layout: the viewport width sets the stage,
  // while the roster determines how far the stage extends vertically.
  // Keep the established image size while reducing horizontal cell pitch
  // by 10%: 90px -> 81px at the 198px maximum image width.
  const referenceImageWidth = 198;
  const referenceCellWidth = 81;
  const rowPitch = 1.09725;
  const total = uniqueCharacters.length;
  const rowOffsets = Array.from({ length: total }, () => Math.random() * 0.8 - 0.4);
  const horizontalJitters = Array.from({ length: total }, () => Math.random() * 0.1 - 0.05);
  const verticalJitters = Array.from({ length: total }, () => Math.random() * 0.1 - 0.05);

  function layoutCrowd() {
    const stageWidth = Math.max(1, grid.clientWidth);
    // Keep this in sync with .chibi-link's clamp(76px, 18cqw, 198px).
    // The 5% inset reserves an even perimeter without changing figure size.
    const imageWidth = Math.max(76, Math.min(stageWidth * 0.18, referenceImageWidth));
    const nominalCellWidth = imageWidth * referenceCellWidth / referenceImageWidth;
    const horizontalInset = stageWidth * 0.10;
    const usableWidth = stageWidth - horizontalInset * 2;
    const columns = Math.max(1, Math.floor(usableWidth / nominalCellWidth));
    const preserveRosterSlots = currentSort === "chronology" &&
      currentFilterType === "none" && !currentFilterValue && !search.value.trim();
    const layoutCount = preserveRosterSlots ? uniqueCharacters.length : figures.length;
    const rows = Math.max(1, Math.ceil(layoutCount / columns));
    const cellWidthActual = usableWidth / columns;
    const cellHeight = cellWidthActual * rowPitch;
    const contentHeight = rows * cellHeight;
    const stageHeight = contentHeight / 0.9;
    const verticalInset = stageHeight * 0.05;

    grid.style.width = "100%";
    grid.style.height = stageHeight + "px";
    grid.style.aspectRatio = "auto";

    figures.forEach((figure, index) => {
      // In the unfiltered chronological view, retain each character's
      // original roster slot. Missing artwork therefore leaves a visible gap
      // instead of pulling later figures forward to fill it.
      const slot = preserveRosterSlots ? figure.rosterIndex : index;
      const column = slot % columns;
      const row = Math.floor(slot / columns);
      const rowOffset = rowOffsets[row];
      const horizontalJitter = horizontalJitters[slot];
      const verticalJitter = verticalJitters[slot];
      const xPixels = horizontalInset + (column + 0.5) * cellWidthActual +
        rowOffset * cellWidthActual + horizontalJitter * cellWidthActual;
      const yPixels = verticalInset + (row + 0.5) * cellHeight +
        verticalJitter * cellHeight;
      const x = xPixels / stageWidth * 100;
      const y = yPixels / stageHeight * 100;

      figure.style.left = x + "%";
      figure.style.top = y + "%";
      // Row is the dominant depth key; within a row, lower displacement wins.
      const withinRowDepth = Math.floor((verticalJitter + 0.05) * 10000);
      figure.style.zIndex = String(row * 1000 + withinRowDepth);
      figure.style.transform = "translate(-50%, -50%)";
    });
    if (interactionsEnabled) rebuildHitIndex();
  }

  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function characterIdNumber(character) {
    const match = String(character.id || "").match(/(\d+)$/);
    return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
  }

  function sortFigures(items) {
    const sorted = [...items];
    const byText = (a, b, getter) => String(getter(a) || "").localeCompare(
      String(getter(b) || ""), undefined, { sensitivity: "base", numeric: true }
    );
    switch (currentSort) {
      case "player":
        sorted.sort((a, b) => byText(a.character, b.character, c => c.player) ||
          byText(a.character, b.character, c => c.character));
        break;
      case "race":
        sorted.sort((a, b) => byText(a.character, b.character, c => c.race) ||
          byText(a.character, b.character, c => c.character));
        break;
      case "class":
        sorted.sort((a, b) => byText(a.character, b.character, c => (c.classes || []).join(", ")) ||
          byText(a.character, b.character, c => c.character));
        break;
      case "random":
        return shuffle(sorted);
      case "chronology":
      default:
        sorted.sort((a, b) => characterIdNumber(a.character) - characterIdNumber(b.character));
    }
    return sorted;
  }

  function populateFilterValues() {
    const type = currentFilterType;
    const previous = currentFilterValue;
    const values = new Set();
    if (type !== "none") {
      for (const figure of allFigures) {
        const character = figure.character;
        const raw = type === "campaign" ? character.campaigns : type === "class" ? character.classes : character.race;
        for (const value of (Array.isArray(raw) ? raw : [raw])) if (typeof value === "string" && value.trim()) values.add(value.trim());
      }
    }
    availableFilterValues = [...values].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
    currentFilterValue = values.has(previous) ? previous : "";
    renderFilterValues(availableFilterValues);
  }

  refreshGalleryView = renderGalleryView;
  refreshFilterValues = populateFilterValues;
  refreshSortOptions = renderSortOptions;
  refreshFilterTypes = renderFilterTypes;

  function renderGalleryView() {
    const type = currentFilterType;
    const selected = currentFilterValue;
    const query = search.value.trim().toLocaleLowerCase();
    const filtered = allFigures.filter(figure => {
      const character = figure.character;
      if (type !== "none" && selected) {
        const raw = type === "campaign" ? character.campaigns :
          type === "class" ? character.classes : character.race;
        const values = (Array.isArray(raw) ? raw : [raw]).filter(value => typeof value === "string");
        if (!values.includes(selected)) return false;
      }
      if (query) {
        const searchable = [character.character, character.player, character.id]
          .filter(Boolean).join(" ").toLocaleLowerCase();
        if (!searchable.includes(query)) return false;
      }
      return true;
    });
    figures = sortFigures(filtered);
    const fragment = document.createDocumentFragment();
    for (const figure of figures) {
      figure.classList.remove("is-dimmed");
      figure.setAttribute("aria-disabled", "false");
      fragment.append(figure);
    }
    grid.replaceChildren(fragment);
    layoutCrowd();
    galleryCount.textContent = figures.length + (figures.length === 1 ? " POSTAĆ" : " POSTACI");
    grid.setAttribute("aria-busy", "false");
  }

  populateFilterValues();
  renderGalleryView();

  // Final ordering and layout have changed; refresh the spatial hit index.
  // Event handlers were attached before loading so early figures were usable.
  rebuildHitIndex();

  // Observe the grid's actual column width, including changes caused by
  // viewport resizing or other layout changes that do not emit window resize.
  let lastStageWidth = grid.clientWidth;
  const gridResizeObserver = new ResizeObserver(() => {
    const currentWidth = grid.clientWidth;
    if (currentWidth !== lastStageWidth) {
      lastStageWidth = currentWidth;
      layoutCrowd();
    }
  });
  gridResizeObserver.observe(grid);


}
loadGallery().catch(errorValue => {
  console.error("Nie udało się wczytać galerii chibi:", errorValue);
  galleryCount.textContent = "BŁĄD";
  grid.setAttribute("aria-busy", "false");
  error.hidden = false;
});

