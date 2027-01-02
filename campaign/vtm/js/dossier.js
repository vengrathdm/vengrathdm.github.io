// #postaci — Coterie Accordion & V5 Kindred Character Dossier
const V5_ATTRS = ["Siła", "Zręczność", "Kondycja", "Charyzma", "Manipulacja", "Opanowanie"];

const ICON_PATHS = {
  weapon: '<path d="M5 19 19 5M14 5h5v5M4 20l4-1-3-3-1 4Z"/>',
  armor: '<path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z"/>',
  device: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  keycard: '<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M3 10h18M7 14h4"/>',
  amulet: '<path d="M12 3 19 12 12 21 5 12 12 3Z"/><circle cx="12" cy="12" r="2"/>',
  ring: '<circle cx="12" cy="14" r="6"/><path d="m9 6 3-4 3 4-3 2-3-2Z"/>',
  file: '<path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v4h4M9 12h6M9 16h4"/>',
};

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

function dots(n) {
  const count = Math.max(0, Math.min(5, Number(n) || 0));
  return "●".repeat(count) + "○".repeat(5 - count);
}

function iconSvg(kind) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[kind] || ICON_PATHS.file}</svg>`;
}

export function initCharacters(characters, navigate) {
  const section = document.getElementById("postaci");
  const acc = document.getElementById("acc");
  const panel = document.getElementById("characterDisplay");
  const statusRoster = document.getElementById("statusRoster");

  let activeIndex = -1;
  let rosterEl = null;

  acc.innerHTML = characters
    .map(
      (c, i) => `
      <div class="acc-card" style="--card-tint:${esc(c.tint)}" data-i="${i}" tabindex="0" role="button">
        <img src="${esc(c.img)}" alt="${esc(c.name)}" loading="lazy">
        <h3>${esc(c.name)}</h3>
        <small class="meta">${esc(c.shortTitle)}</small>
      </div>`
    )
    .join("");

  if (statusRoster) {
    statusRoster.innerHTML = characters
      .map(
        (c, i) => `
        <li>
          <button class="coterie-row" type="button" data-i="${i}">
            <img src="${esc(c.img)}" alt="" loading="lazy">
            <span class="coterie-row__info">
              <strong>${esc(c.name)}</strong>
              <small>Klan ${esc(c.clan)} · ${esc(c.generation)} · Gracz: ${esc(c.player)}</small>
            </span>
            <span class="coterie-row__status">${esc(c.status)}</span>
          </button>
        </li>`
      )
      .join("");

    statusRoster.addEventListener("click", (e) => {
      const btn = e.target.closest(".coterie-row");
      if (!btn) return;
      const idx = Number(btn.dataset.i);
      navigate("postaci");
      setTimeout(() => openDossier(idx), 460);
    });
  }

  function removeRoster() {
    if (rosterEl) {
      rosterEl.remove();
      rosterEl = null;
    }
  }

  function closeDossier() {
    if (activeIndex < 0) return;
    activeIndex = -1;
    removeRoster();
    panel.hidden = true;
    panel.replaceChildren();
    panel.style.backgroundImage = "";
    section.classList.remove("is-dossier");
    section.scrollTop = 0;
  }

  function renderDossier(idx) {
    const c = characters[idx];
    if (!c) return;
    activeIndex = idx;
    panel.style.backgroundImage = `url("${c.img.replace(/["\\]/g, "")}")`;
    panel.hidden = false;

    panel.innerHTML = `
      <div class="dossier-inner">
        <div class="dossier-top">
          <div class="dossier-brand">
            <span class="dossier-kicker">DOSSIER // KLAN ${esc(c.clan)} · ${esc(c.generation)}</span>
            <h2>${esc(c.name)}</h2>
            <span class="dossier-level">Człowieczeństwo ${c.humanity} · Drapieżnik: ${esc(c.predator)}</span>
            <span class="dossier-subtitle">${esc(c.status)} · Gracz: ${esc(c.player)}</span>
          </div>
          <button type="button" class="dossier-close" id="dossierCloseBtn">← Koteria</button>
        </div>

        <nav class="dossier-equipment-dock" aria-label="Ekwipunek i zasoby">
          ${c.items
            .map(
              (item, j) => `
              <button class="dossier-slot" type="button" data-item="${j}" aria-label="${esc(item.name)}" aria-expanded="false" title="${esc(item.name)}">
                ${iconSvg(item.icon)}
              </button>`
            )
            .join("")}
        </nav>

        <section class="dossier-info">
          <div class="dossier-vitals">
            <div class="dossier-vital"><b>${c.health}</b><span>Zdrowie</span></div>
            <div class="dossier-vital"><b>${c.willpower}</b><span>Siła Woli</span></div>
            <div class="dossier-vital"><b>${c.bloodPotency}</b><span>Potęga Krwi</span></div>
          </div>
          <div class="dossier-info-title">Atrybuty V5</div>
          <div class="dossier-abilities">
            ${V5_ATTRS.map((label, k) => `<div class="dossier-ability"><span>${label}</span><b>${dots(c.stats[k])}</b></div>`).join("")}
          </div>
        </section>

        <section class="dossier-item-popover classified-file" id="dossierPopover" hidden role="dialog" aria-labelledby="dossierItemTitle">
          <button class="dossier-popover-close" type="button" aria-label="Zamknij">×</button>
          <span class="dossier-popover-type" id="dossierItemType"></span>
          <h3 id="dossierItemTitle"></h3>
          <p id="dossierItemDesc"></p>
        </section>
      </div>`;

    panel.querySelector("#dossierCloseBtn").addEventListener("click", closeDossier);

    const dock = panel.querySelector(".dossier-equipment-dock");
    const slots = [...dock.querySelectorAll(".dossier-slot")];
    const resetDock = () =>
      slots.forEach((btn) => {
        btn.style.setProperty("--dock-scale", "1");
        btn.style.setProperty("--dock-shift", "0px");
      });

    dock.addEventListener("pointermove", (e) => {
      const rect = dock.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      slots.forEach((btn) => {
        const cx = btn.offsetLeft + btn.offsetWidth / 2;
        const cy = btn.offsetTop + btn.offsetHeight / 2;
        const dist = Math.hypot(px - cx, py - cy);
        const influence = Math.max(0, 1 - dist / 120);
        const dir = cx < rect.width / 2 ? -1 : 1;
        btn.style.setProperty("--dock-scale", (1 + influence * 0.45).toFixed(3));
        btn.style.setProperty("--dock-shift", `${(dir * influence * 4).toFixed(1)}px`);
      });
    });
    dock.addEventListener("pointerleave", resetDock);

    const pop = panel.querySelector("#dossierPopover");
    const closePop = () => {
      pop.hidden = true;
      slots.forEach((b) => b.setAttribute("aria-expanded", "false"));
    };
    pop.querySelector(".dossier-popover-close").addEventListener("click", closePop);

    slots.forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = c.items[Number(btn.dataset.item)];
        if (!item) return;
        slots.forEach((b) => b.setAttribute("aria-expanded", "false"));
        btn.setAttribute("aria-expanded", "true");
        pop.querySelector("#dossierItemType").textContent = `Zasób // ${item.type}`;
        pop.querySelector("#dossierItemTitle").textContent = item.name;
        pop.querySelector("#dossierItemDesc").textContent = item.description;
        pop.hidden = false;

        const anchor = btn.getBoundingClientRect();
        const cardW = Math.min(380, window.innerWidth - 32);
        const cardH = pop.getBoundingClientRect().height;
        let left = anchor.right + 18;
        if (left + cardW > window.innerWidth - 130) {
          left = Math.max(16, anchor.left - cardW - 18);
        }
        const top = Math.max(16, Math.min(anchor.top + anchor.height / 2 - cardH / 2, window.innerHeight - cardH - 110));
        pop.style.left = `${left}px`;
        pop.style.top = `${top}px`;
      });
    });

    removeRoster();
    rosterEl = document.createElement("nav");
    rosterEl.className = "dossier-roster is-visible";
    rosterEl.setAttribute("aria-label", "Przełącz postać");
    rosterEl.innerHTML = characters
      .map(
        (other, j) => `
        <button class="dossier-roster-item" type="button" data-char="${j}" aria-current="${j === idx ? "true" : "false"}">
          <img src="${esc(other.img)}" alt="${esc(other.name)}">
          <span>${esc(other.name.split(" ")[0])}</span>
        </button>`
      )
      .join("");

    rosterEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-char]");
      if (!btn) return;
      const next = Number(btn.dataset.char);
      if (next !== activeIndex) renderDossier(next);
    });

    document.body.appendChild(rosterEl);
  }

  function openDossier(idx) {
    section.classList.add("is-dossier");
    renderDossier(idx);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      panel.animate(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 420, easing: "cubic-bezier(.22,.7,.25,1)" }
      );
    }
  }

  acc.addEventListener("click", (e) => {
    const card = e.target.closest(".acc-card");
    if (card) openDossier(Number(card.dataset.i));
  });

  acc.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("acc-card")) {
      e.preventDefault();
      openDossier(Number(e.target.dataset.i));
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && section.classList.contains("is-dossier")) {
      e.preventDefault();
      closeDossier();
    }
  });

  return {
    closeIfOpen: closeDossier,
  };
}
