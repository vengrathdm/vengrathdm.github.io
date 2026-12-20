const grid = document.getElementById("chibi-grid");
const count = document.getElementById("gallery-count");
const error = document.getElementById("gallery-error");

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
    const link = document.createElement("a");
    link.className = "chibi-link";
    link.href = "/hof/?character=" + encodeURIComponent(character.id);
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