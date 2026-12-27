(() => {
  "use strict";
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[char]);
  let characters = [];
  let mount = null;
  let activeIndex = 0;

  function render(index) {
    if (!mount || !characters.length) return;
    activeIndex = (index + characters.length) % characters.length;
    const character = characters[activeIndex];
    const tags = Array.isArray(character.tags) ? character.tags : [];
    const ties = Array.isArray(character.ties) ? character.ties : [];
    const roster = characters.map((person, i) => `
      <button class="echtra-dossier__portrait" type="button" data-character="${i}"
        aria-label="Pokaż ${escapeHtml(person.n)}" aria-current="${i === activeIndex}">
        <img src="${escapeHtml(person.img || "")}" alt="" loading="lazy">
        <span>${escapeHtml(person.n)}</span>
      </button>`).join("");
    mount.innerHTML = `
      <div class="echtra-dossier__backdrop" style="background-image:url('${escapeHtml(character.img || "")}')"></div>
      <button class="echtra-dossier__close" type="button" aria-label="Zamknij kartę">×</button>
      <div class="echtra-dossier__inner">
        <header class="echtra-dossier__identity">
          <div class="echtra-dossier__kicker">Echtra midst the Sidhe · Drużyna</div>
          <h2>${escapeHtml(character.n)}</h2>
          <div class="echtra-dossier__epithet">${escapeHtml(character.ep)}</div>
        </header>
        <div class="echtra-dossier__body">
          <section class="echtra-dossier__block"><h3>Opis</h3><p>${escapeHtml(character.d)}</p></section>
          <section class="echtra-dossier__block"><h3>Pierwsze wrażenie</h3><p>${escapeHtml(character.imp)}</p></section>
          <section class="echtra-dossier__block"><h3>Powiązania</h3><p>${ties.length ? ties.map(escapeHtml).join("<br>") : "Brak zapisanych powiązań."}</p></section>
          <section class="echtra-dossier__block"><h3>Znaki rozpoznawcze</h3><div class="echtra-dossier__tags">${tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join("")}</div></section>
          <div class="echtra-dossier__nav"><button type="button" data-step="-1">← Poprzednia</button><button type="button" data-step="1">Następna →</button></div>
        </div>
        <nav class="echtra-dossier__roster" aria-label="Wszyscy bohaterowie">${roster}</nav>
      </div>`;
    mount.hidden = false;
    mount.querySelector(".echtra-dossier__close").addEventListener("click", close);
    mount.querySelectorAll("[data-character]").forEach(button =>
      button.addEventListener("click", () => render(Number(button.dataset.character))));
    mount.querySelectorAll("[data-step]").forEach(button =>
      button.addEventListener("click", () => render(activeIndex + Number(button.dataset.step))));
    mount.querySelector(".echtra-dossier__inner").scrollTop = 0;
  }

  function open(index) {
    const section = document.getElementById("postaci");
    if (!section || !mount) return;
    section.classList.add("is-dossier");
    render(index);
    mount.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  function close() {
    const section = document.getElementById("postaci");
    if (!mount || !section) return;
    mount.hidden = true;
    mount.replaceChildren();
    section.classList.remove("is-dossier");
  }

  function init(data, target) {
    characters = Array.isArray(data) ? data : [];
    mount = target;
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && mount && !mount.hidden) close();
    });
  }

  window.EchtraDossier = Object.freeze({ init, open, close });
})();
