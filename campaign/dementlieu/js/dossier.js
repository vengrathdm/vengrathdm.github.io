// #postaci — Horizontal Accordion & Clean Refactored Character Dossier
const STAT_LABELS = ["Siła", "Zręczność", "Kondycja", "Inteligencja", "Mądrość", "Charyzma"];

const ICON_PATHS = {
  weapon: '<path d="M5 19 19 5M14 5h5v5M4 20l4-1-3-3-1 4Z"/>',
  armor: '<path d="M8 4 12 6 16 4 20 8 17 12 16 20H8L7 12 4 8 8 4Z"/><path d="m8 4 4 5 4-5M12 9v11"/>',
  shield: '<path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/>',
  helm: '<path d="M4 14a8 8 0 0 1 16 0v3H4v-3Z"/><path d="M12 6v7m-5 4 1 3h8l1-3"/>',
  amulet: '<path d="M7 4 12 2l5 2-1 7-4 8-4-8-1-7Z"/><circle cx="12" cy="9" r="2"/>',
  ring: '<circle cx="12" cy="14" r="6"/><path d="m9 6 3-4 3 4-3 2-3-2Z"/>',
  pack: '<path d="M8 6V4h8v2M6 7h12l1 13H5L6 7Z"/><path d="M9 7v5h6V7M9 16h6"/>',
};

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

function iconSvg(kind) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[kind] || ICON_PATHS.pack}</svg>`;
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
        <small class="meta">${esc(c.shortTitle)} · Poz. ${c.level}</small>
      </div>`
    )
    .join("");

  if (statusRoster) {
    statusRoster.innerHTML = characters
      .map(
        (c, i) => `
        <li>
          <button class="fate-row" type="button" data-i="${i}">
            <img src="${esc(c.img)}" alt="" loading="lazy">
            <span class="fate-row__info">
              <strong>${esc(c.name)}</strong>
              <small>${esc(c.race)} · ${esc(c.classes)} · Gracz: ${esc(c.player)}</small>
            </span>
            <span class="fate-row__status">${esc(c.status)}</span>
          </button>
        </li>`
      )
      .join("");

    statusRoster.addEventListener("click", (e) => {
      const btn = e.target.closest(".fate-row");
      if (!btn) return;
      const idx = Number(btn.dataset.i);
      navigate("postaci");
      setTimeout(() => openDossier(idx), 520);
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
            <span class="dossier-kicker">In Lieu of Dementlieu</span>
            <h2>${esc(c.name)}</h2>
            <span class="dossier-level">Poziom ${c.level} · Gracz: ${esc(c.player)}</span>
            <span class="dossier-subtitle">${esc(c.classes)} · ${esc(c.race)} · ${esc(c.status)}</span>
          </div>
          <button type="button" class="dossier-close" id="dossierCloseBtn">← Galeria</button>
        </div>

        <nav class="dossier-equipment-dock" aria-label="Wyposażenie postaci">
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
            <div class="dossier-vital"><b>${c.hp}</b><span>PW</span></div>
            <div class="dossier-vital"><b>${c.ac}</b><span>KP</span></div>
            <div class="dossier-vital"><b>${esc(c.speed)}</b><span>Szybkość</span></div>
          </div>
          <div class="dossier-info-title">Cechy bohatera</div>
          <div class="dossier-abilities">
            ${STAT_LABELS.map((label, k) => `<div class="dossier-ability"><span>${label}</span><b>${c.stats[k]}</b></div>`).join("")}
          </div>
        </section>

        <section class="dossier-item-popover parchment-slip" id="dossierPopover" hidden role="dialog" aria-labelledby="dossierItemTitle">
          <div class="wax-pin" aria-hidden="true"></div>
          <button class="dossier-popover-close" type="button" aria-label="Zamknij">×</button>
          <span class="dossier-popover-type" id="dossierItemType"></span>
          <h3 id="dossierItemTitle"></h3>
          <p id="dossierItemDesc"></p>
        </section>
      </div>`;

    panel.querySelector("#dossierCloseBtn").addEventListener("click", closeDossier);

    // Fisheye hover dock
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
        btn.style.setProperty("--dock-scale", (1 + influence * 0.62).toFixed(3));
        btn.style.setProperty("--dock-shift", `${(dir * influence * 5).toFixed(1)}px`);
      });
    });
    dock.addEventListener("pointerleave", resetDock);

    // Equipment parchment popover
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
        pop.querySelector("#dossierItemType").textContent = `Wyposażenie · ${item.type}`;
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
        const top = Math.max(16, Math.min(anchor.top + anchor.height / 2 - cardH / 2, window.innerHeight - cardH - 120));
        pop.style.left = `${left}px`;
        pop.style.top = `${top}px`;
      });
    });

    // Right-edge portrait switcher rail
    removeRoster();
    rosterEl = document.createElement("nav");
    rosterEl.className = "dossier-roster is-visible";
    rosterEl.setAttribute("aria-label", "Przełącz bohatera");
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
          { opacity: 0, transform: "translateY(10px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 480, easing: "cubic-bezier(.22,.7,.25,1)" }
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
