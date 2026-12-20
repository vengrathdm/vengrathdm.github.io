const grid = document.getElementById("chibi-grid");
const count = document.getElementById("gallery-count");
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
  let visible = 0;

  roster.forEach(entry => {
    const character = byId.get(entry.id);
    if (!character || !entry.image) return;
    const link = document.createElement("button");
    link.className = "chibi-link";
    link.type = "button";
    link.addEventListener("click", () => {
      dossierFrame.src = "/hof/?character=" + encodeURIComponent(character.id) + "&embed=1";
      if (!overlay.open) overlay.showModal();
    });
    link.setAttribute("aria-label", "Otwórz dossier: " + character.character);
    link.title = character.character;

    const image = document.createElement("img");
    image.src = entry.image;
    image.alt = character.character;
    image.loading = "lazy";
    image.decoding = "async";
    image.width = 160;
    image.height = 200;
    image.addEventListener("error", () => link.remove(), { once: true });
    link.append(image);
    fragment.append(link);
    visible++;
  });

  grid.replaceChildren(fragment);
  count.textContent = visible + (visible === 1 ? " POSTAĆ" : " POSTACI");
}
loadGallery().catch(errorValue => {
  console.error("Nie udało się wczytać galerii chibi:", errorValue);
  count.textContent = "BŁĄD";
  error.hidden = false;
});