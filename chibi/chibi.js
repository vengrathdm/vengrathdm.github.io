const grid = document.getElementById("chibi-grid");
const count = document.getElementById("gallery-count");
const search = document.getElementById("character-search");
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
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const rgba = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const mask = new Uint8Array(canvas.width * canvas.height);
  for (let i = 0, p = 3; i < mask.length; i++, p += 4) {
    mask[i] = rgba[p] > 24 ? 1 : 0;
  }
  return { width: canvas.width, height: canvas.height, mask };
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

function clearFigureHover() {
  if (hoverTimer !== null) clearTimeout(hoverTimer);
  hoverTimer = null;
  if (hoveredFigure) hoveredFigure.classList.remove("is-hovered");
  hoveredFigure = null;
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

search.addEventListener("input", applySearch);

function hitFigure(clientX, clientY) {
  // Reverse DOM order: the visually uppermost figure wins overlapping hits.
  const figures = [...grid.querySelectorAll(".chibi-link")].reverse();
  for (const figure of figures) {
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

grid.addEventListener("pointerdown", event => {
  const figure = hitFigure(event.clientX, event.clientY);
  if (!figure) return;
  event.preventDefault();
  openDossier(figure.character);
});
grid.addEventListener("pointermove", event => {
  const figure = hitFigure(event.clientX, event.clientY);
  grid.classList.toggle("over-figure", Boolean(figure));
  setFigureHover(figure);
});
grid.addEventListener("pointerleave", () => {
  grid.classList.remove("over-figure");
  clearFigureHover();
});

async function loadGallery() {
  const [rosterResponse, charactersResponse] = await Promise.all([
    fetch("./characters.json"),
    fetch("/core/data/characters.json")
  ]);
  if (!rosterResponse.ok || !charactersResponse.ok) throw new Error("Gallery data unavailable");
  const [roster, characters] = await Promise.all([
    rosterResponse.json(), charactersResponse.json()
  ]);
  const byId = new Map(characters.map(character => [character.id, character]));
  const fragment = document.createDocumentFragment();
  const figures = [];
  let visible = 0;

  for (const entry of roster) {
    const character = byId.get(entry.id);
    if (!character || !entry.image) continue;
    const link = document.createElement("button");
    link.className = "chibi-link";
    link.type = "button";
    link.character = character;
    link.tabIndex = 0;
    link.setAttribute("aria-label", "Otwórz dossier: " + character.character);

    const image = document.createElement("img");
    image.src = entry.image;
    image.alt = "";
    image.loading = "eager";
    image.decoding = "async";
    image.draggable = false;
    image.addEventListener("load", async () => {
      try { image.alphaMask = await makeAlphaMask(image); }
      catch (maskError) { console.warn("Nie udało się odczytać maski chibi:", entry.image, maskError); }
    }, { once: true });
    image.addEventListener("error", () => link.remove(), { once: true });
    link.append(image);
    figures.push(link);
    visible++;
  }

  // Shuffle the roster and assign loose, overlapping positions in a fresh crowd.
  for (let i = figures.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [figures[i], figures[j]] = [figures[j], figures[i]];
  }
  const baseSlots = [
    { x: 41.4, y: 39.5 }, { x: 50, y: 37.2 }, { x: 58.6, y: 40 },
    { x: 39.2, y: 49.3 }, { x: 48.8, y: 47.5 }, { x: 59.3, y: 50 },
    { x: 42, y: 58.2 }, { x: 51.2, y: 59.4 }, { x: 58, y: 57.6 }
  ];

  // Keep the original compact arrangement for nine figures. As the roster
  // grows, expand the crowd's footprint and distribute figures across a
  // progressively finer grid instead of stacking repeated copies at nine spots.
  const total = figures.length;
  const expansion = Math.sqrt(Math.min(1, Math.max(0, (total - 9) / (270 - 9))));
  const crowdWidth = 20 + 68 * expansion;
  const crowdHeight = 22 + 62 * expansion;
  const columns = Math.ceil(Math.sqrt(total * (crowdWidth / crowdHeight)));
  const rows = Math.ceil(total / columns);
  const positions = total <= 9
    ? baseSlots.slice(0, total).map(slot => ({
        x: slot.x + (Math.random() * 2 - 1),
        y: slot.y + (Math.random() * 2.6 - 1.3)
      }))
    : Array.from({ length: total }, (_, index) => {
        const column = index % columns;
        const row = Math.floor(index / columns);
        const cellWidth = crowdWidth / columns;
        const cellHeight = crowdHeight / rows;
        return {
          x: 50 - crowdWidth / 2 + (column + 0.5) * cellWidth + (Math.random() - 0.5) * cellWidth * 0.5,
          y: 48 - crowdHeight / 2 + (row + 0.5) * cellHeight + (Math.random() - 0.5) * cellHeight * 0.5
        };
      });

  figures.forEach((figure, index) => {
    const position = positions[index];
    figure.style.left = position.x + "%";
    figure.style.top = position.y + "%";
    figure.style.zIndex = String(Math.floor(position.y * 10 + Math.random() * 100));
    figure.style.transform = "translate(-50%, -50%)";
    fragment.append(figure);
  });

  grid.replaceChildren(fragment);
  applySearch();
  count.textContent = visible + (visible === 1 ? " POSTAĆ" : " POSTACI");
}
loadGallery().catch(errorValue => {
  console.error("Nie udało się wczytać galerii chibi:", errorValue);
  count.textContent = "BŁĄD";
  error.hidden = false;
});

// Keep the crowd usable without a mouse.
grid.addEventListener("keydown", event => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches(".chibi-link") && !event.target.classList.contains("is-dimmed")) {
    event.preventDefault();
    openDossier(event.target.character);
  }
});
