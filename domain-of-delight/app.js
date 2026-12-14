const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

const STORAGE_KEYS = {
  roster: "domain-of-delight.roster.v1",
  chronicle: "domain-of-delight.chronicle.v1",
  checklist: "domain-of-delight.checklist.v1"
};

const state = {
  manifest: null,
  content: null,
  chronicle: null,
  lore: null,
  activeSection: "intro",
  talismanIndex: 0,
  gmVeilOpen: false,
  roster: [],
  chronicleFilters: {
    chapterId: "all",
    tagCategory: "all",
    tagLabel: null,
    query: ""
  },
  loreFilters: {
    category: "all",
    query: "",
    activeId: null,
    showGm: false
  }
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    /* ignore storage quota failures */
  }
}

async function fetchJson(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
  return res.json();
}

function extractYouTubeId(url) {
  const m = String(url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

function highlightText(text, query) {
  const safe = esc(text);
  const q = String(query || "").trim();
  if (!q) return safe;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return safe.replace(new RegExp(`(${escaped})`, "gi"), "<mark>$1</mark>");
}

/* ===== Section Router (Mutually Exclusive) ===== */
const sectionIds = ["intro", "postaci", "kronika", "mapa", "notatki", "lore", "status"];

function ensureIframeLoaded(sectionId) {
  if (sectionId === "mapa") {
    const f = $("#mapaFrame");
    if (f && !f.src && f.dataset.src) f.src = f.dataset.src;
  } else if (sectionId === "notatki") {
    const f = $("#notatkiFrame");
    if (f && !f.src && f.dataset.src) f.src = f.dataset.src;
  }
}

function activateSection(nextId, { skipAnimation = false } = {}) {
  const targetId = sectionIds.includes(nextId) ? nextId : "intro";
  if (targetId === state.activeSection && !skipAnimation) {
    ensureIframeLoaded(targetId);
    return;
  }
  const apply = () => {
    state.activeSection = targetId;
    $$("[data-page-section]").forEach((sec) => {
      const active = sec.id === targetId;
      sec.hidden = !active;
      sec.classList.toggle("is-active", active);
    });
    $$(".nav-tab").forEach((btn) => {
      if (btn.dataset.go === targetId) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    ensureIframeLoaded(targetId);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  if (skipAnimation) {
    apply();
    return;
  }
  const curtain = $("#curtainTransition");
  curtain.classList.remove("is-running");
  void curtain.offsetWidth;
  curtain.classList.add("is-running");
  setTimeout(apply, 190);
  setTimeout(() => curtain.classList.remove("is-running"), 490);
}

function initRouter() {
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-go]");
    if (!trigger) return;
    const target = trigger.dataset.go;
    if (!sectionIds.includes(target)) return;
    e.preventDefault();
    if (location.hash !== `#${target}`) {
      history.pushState(null, "", `#${target}`);
    }
    activateSection(target);
  });

  window.addEventListener("hashchange", () => {
    const h = location.hash.replace("#", "").toLowerCase();
    activateSection(sectionIds.includes(h) ? h : "intro");
  });

  const initial = location.hash.replace("#", "").toLowerCase();
  activateSection(sectionIds.includes(initial) ? initial : "intro", { skipAnimation: true });
}

/* ===== 01. INTRO ===== */
function renderTalismanReadout() {
  const list = state.content?.mistTalismans || [];
  const item = list[state.talismanIndex] || list[0];
  if (!item) return;

  const host = $("#talismanReadout");
  host.innerHTML = `
    <div class="talisman-readout__code">${esc(item.code)}</div>
    <h3>${esc(item.title)}</h3>
    <p>${esc(item.publicFlavor)}</p>
    ${state.gmVeilOpen ? `<div class="talisman-secret"><strong>Za Kurtyną (MG):</strong> ${esc(item.gmSecret)}</div>` : ""}`;
}

function renderGmVeil() {
  const veil = state.content?.gmVeil;
  if (!veil) return;

  $("#gmVeilWarning").textContent = veil.warning;
  $("#gmBioGrid").innerHTML = (veil.biography || [])
    .map((b) => `<article class="gm-bio-card"><h4>${esc(b.stage)}</h4><p>${esc(b.text)}</p></article>`)
    .join("");
  $("#gmPowersList").innerHTML = (veil.powers || []).map((p) => `<li>${esc(p)}</li>`).join("");
  $("#gmTormentList").innerHTML = (veil.torment || []).map((t) => `<li>${esc(t)}</li>`).join("");

  const rp = veil.roleplay || {};
  $("#gmRoleplayGrid").innerHTML = [
    ["Cecha Osobowości", rp.trait],
    ["Ideał", rp.ideal],
    ["Więź", rp.bond],
    ["Wada", rp.flaw]
  ]
    .map(([title, text]) => `<div class="gm-roleplay-card"><h4>${esc(title)}</h4><p>${esc(text)}</p></div>`)
    .join("");
}

function renderIntro() {
  const { campaign, dossier, mistTalismans } = state.content;
  $("#heroKicker").textContent = campaign.kicker;
  $("#heroLead").textContent = campaign.heroLead;

  $("#heroHallmarks").innerHTML = (campaign.hallmarks || [])
    .map((h) => `<span class="hallmark-pill">${esc(h)}</span>`)
    .join("");

  $("#pillarsGrid").innerHTML = (campaign.pillars || [])
    .map(
      (p) => `
      <article class="pillar-card">
        <div class="pillar-card__tag">${esc(p.tag)}</div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.body)}</p>
      </article>`
    )
    .join("");

  $("#noteworthyList").innerHTML = (campaign.noteworthyFeatures || [])
    .map((item) => `<li>${esc(item)}</li>`)
    .join("");

  $("#dossierList").innerHTML = (dossier || [])
    .map((d) => `<div><dt>${esc(d.label)}</dt><dd>${esc(d.value)}</dd></div>`)
    .join("");

  const tabsHost = $("#talismanTabs");
  tabsHost.replaceChildren();
  (mistTalismans || []).forEach((tal, idx) => {
    const btn = el("button", "talisman-tab", `${tal.code} · ${tal.title}`);
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(idx === state.talismanIndex));
    btn.onclick = () => {
      state.talismanIndex = idx;
      $$(".talisman-tab", tabsHost).forEach((t, j) => t.setAttribute("aria-selected", String(j === idx)));
      renderTalismanReadout();
    };
    tabsHost.appendChild(btn);
  });

  renderTalismanReadout();
  renderGmVeil();

  $("#gmVeilToggle").onclick = () => {
    state.gmVeilOpen = !state.gmVeilOpen;
    $("#gmVeilToggle").setAttribute("aria-pressed", String(state.gmVeilOpen));
    $("#gmVeilToggle").textContent = state.gmVeilOpen ? "Tryb MG: Zasłoń Kurtynę" : "Tryb MG: Odsłoń Kurtynę";
    $("#gmVeilPanel").hidden = !state.gmVeilOpen;
    renderTalismanReadout();
  };

  const cleanBtn = $("#heroCleanToggle");
  cleanBtn.onclick = () => {
    const next = cleanBtn.getAttribute("aria-pressed") !== "true";
    cleanBtn.setAttribute("aria-pressed", String(next));
    cleanBtn.textContent = next ? "Pokaż afisz premiery" : "Podgląd pełnego obrazu";
    $("#heroStage").classList.toggle("is-clean", next);
  };
}

/* ===== 02. POSTACI ===== */
function openCharacterModal(pc) {
  $("#modalCharMeta").textContent = `GRACZ: ${pc.player || "—"} · ${String(pc.race || "").toUpperCase()} · ${String(pc.charClass || "").toUpperCase()} · ${String(pc.status || "W przygotowaniu").toUpperCase()}`;
  $("#modalCharName").textContent = pc.name;
  $("#modalCharRole").textContent = pc.relation ? `Więź / Talizman: ${pc.relation}` : "";
  $("#modalCharBio").textContent = pc.bio || "";

  const rmBtn = $("#modalRemovePcBtn");
  rmBtn.hidden = !pc.local;
  rmBtn.onclick = () => {
    const saved = readStorage(STORAGE_KEYS.roster, []);
    writeStorage(STORAGE_KEYS.roster, saved.filter((item) => item.id !== pc.id));
    $("#characterModal").close();
    renderRoster();
  };

  $("#modalCharToNotes").onclick = () => {
    $("#characterModal").close();
    history.pushState(null, "", "#notatki");
    activateSection("notatki");
  };

  $("#characterModal").showModal();
}

function renderRoster() {
  const baseChars = state.content?.characters || [];
  const localChars = readStorage(STORAGE_KEYS.roster, []);
  const allChars = [
    ...baseChars.map((c) => ({ ...c, local: false })),
    ...localChars.map((c) => ({ ...c, local: true }))
  ];
  state.roster = allChars;

  $("#pcCountLabel").textContent = allChars.length
    ? `Liczba powołanych postaci: ${allChars.length}`
    : "0 powołanych postaci graczy (etap przed Sesją Zero)";

  const host = $("#pcGridHost");
  if (!allChars.length) {
    host.innerHTML = `
      <div class="velvet-panel pc-empty-card">
        <img src="./res/graphics/ui-mask-emblem.jpg" alt="" aria-hidden="true" />
        <h3>Obsada jeszcze nie wyszła na scenę</h3>
        <p>Kampania oczekuje na Sesję Zero. Kliknij <strong>Tryb MG: Dodaj Postać</strong> powyżej lub wybierz jeden z archetypów poniżej, aby przygotować bohatera.</p>
      </div>`;
  } else {
    const grid = el("div", "pc-grid");
    allChars.forEach((pc) => {
      const card = el("button", "pc-card");
      card.type = "button";
      card.innerHTML = `
        <span class="pc-card__status">${esc(pc.status || "W przygotowaniu")}</span>
        <h3>${esc(pc.name)}</h3>
        <div class="pc-card__meta">${esc(pc.race)} · ${esc(pc.charClass)} · Gracz: ${esc(pc.player)}</div>
        <p>${esc(pc.bio)}</p>`;
      card.onclick = () => openCharacterModal(pc);
      grid.appendChild(card);
    });
    host.replaceChildren(grid);
  }
}

function initPostaci() {
  renderRoster();

  const archHost = $("#archetypesGrid");
  archHost.replaceChildren();
  (state.content?.originArchetypes || []).forEach((arch) => {
    const card = el("article", "velvet-panel archetype-card");
    card.innerHTML = `
      <div>
        <div class="eyebrow">ARCHETYP POCHODZENIA</div>
        <h4>${esc(arch.title)}</h4>
        <div class="archetype-card__role">${esc(arch.role)}</div>
        <p>${esc(arch.hook)}</p>
        <p class="archetype-card__gear"><strong>Wyposażenie:</strong> ${esc(arch.equipment)}</p>
        <p class="archetype-card__rel"><strong>Napięcie z Domeną:</strong> ${esc(arch.relationToLord)}</p>
      </div>
      <div>
        <button type="button" class="btn-dia btn-dia--ghost btn-dia--sm">Użyj jako szablon w Trybie MG</button>
      </div>`;
    card.querySelector("button").onclick = () => {
      $("#gmRosterPanel").hidden = false;
      $("#toggleGmRosterBtn").setAttribute("aria-expanded", "true");
      $("#pcRaceInput").value = "Mieszkaniec Diavoli";
      $("#pcClassInput").value = arch.role;
      $("#pcRelationInput").value = arch.relationToLord;
      $("#pcBioInput").value = `${arch.hook} Wyposażenie startowe: ${arch.equipment}.`;
      $("#pcNameInput").focus();
    };
    archHost.appendChild(card);
  });

  $("#toggleGmRosterBtn").onclick = () => {
    const panel = $("#gmRosterPanel");
    const open = panel.hidden;
    panel.hidden = !open;
    $("#toggleGmRosterBtn").setAttribute("aria-expanded", String(open));
  };

  $("#addPcForm").onsubmit = (e) => {
    e.preventDefault();
    const localChars = readStorage(STORAGE_KEYS.roster, []);
    localChars.push({
      id: `pc-${Date.now().toString(36)}`,
      name: $("#pcNameInput").value.trim(),
      player: $("#pcPlayerInput").value.trim(),
      race: $("#pcRaceInput").value.trim(),
      charClass: $("#pcClassInput").value.trim(),
      status: $("#pcStatusInput").value,
      relation: $("#pcRelationInput").value.trim(),
      bio: $("#pcBioInput").value.trim()
    });
    writeStorage(STORAGE_KEYS.roster, localChars);
    e.target.reset();
    renderRoster();
  };

  $("#resetRosterBtn").onclick = () => {
    writeStorage(STORAGE_KEYS.roster, []);
    renderRoster();
  };

  $("#exportRosterBtn").onclick = () => {
    const blob = new Blob([JSON.stringify(state.roster, null, 2) + "\n"], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "diavola-postaci.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  $("#closeCharModal").onclick = () => $("#characterModal").close();
}

/* ===== 03. KRONIKA ===== */
function getChronicleData() {
  return readStorage(STORAGE_KEYS.chronicle, null) || state.chronicle;
}

function saveChronicleData(chr) {
  state.chronicle = chr;
  writeStorage(STORAGE_KEYS.chronicle, chr);
}

function populateArchivistSelects(chr) {
  $("#archNewChapter").innerHTML = (chr.chapters || []).map((c) => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join("");
  $("#archTagCategory").innerHTML = (chr.tagCategories || []).map((c) => `<option value="${esc(c.id)}">${esc(c.glyph)} ${esc(c.label)}</option>`).join("");

  const sessions = chr.sessions || [];
  const sessOpts = sessions.length
    ? sessions.map((s) => `<option value="${s.sessionNumber}">Sesja ${String(s.sessionNumber).padStart(2, "0")} — ${esc(s.title)}</option>`).join("")
    : `<option value="">Najpierw dodaj sesję</option>`;
  $("#archSessionSelect").innerHTML = sessOpts;
  $("#archYtSessionSelect").innerHTML = sessOpts;
  $("#archNewNum").value = String(sessions.length + 1);
}

function renderChronicle() {
  const chr = getChronicleData();
  if (!chr) return;

  $("#chronicleDesc").textContent = chr.description || "";
  const playlistBtn = $("#chroniclePlaylistBtn");
  if (chr.playlistUrl) {
    playlistBtn.href = chr.playlistUrl;
    playlistBtn.hidden = false;
  } else {
    playlistBtn.hidden = true;
  }

  populateArchivistSelects(chr);

  const sessions = chr.sessions || [];
  const chapters = chr.chapters || [];
  const catMap = new Map((chr.tagCategories || []).map((c) => [c.id, c]));

  const pillsHost = $("#chapterPills");
  pillsHost.replaceChildren();
  const allBtn = el("button", "filter-pill", `Wszystkie akty (${sessions.length})`);
  allBtn.type = "button";
  allBtn.setAttribute("aria-pressed", String(state.chronicleFilters.chapterId === "all"));
  allBtn.onclick = () => {
    state.chronicleFilters.chapterId = "all";
    renderChronicle();
  };
  pillsHost.appendChild(allBtn);

  chapters.forEach((ch) => {
    const count = sessions.filter((s) => s.chapterId === ch.id).length;
    const b = el("button", "filter-pill", `${ch.title} (${count})`);
    b.type = "button";
    b.setAttribute("aria-pressed", String(state.chronicleFilters.chapterId === ch.id));
    b.onclick = () => {
      state.chronicleFilters.chapterId = state.chronicleFilters.chapterId === ch.id ? "all" : ch.id;
      renderChronicle();
    };
    pillsHost.appendChild(b);
  });

  const jumpStrip = $("#sessionJumpStrip");
  jumpStrip.replaceChildren();
  sessions.forEach((s) => {
    const chip = el("button", "jump-chip", `#${String(s.sessionNumber).padStart(2, "0")}`);
    chip.type = "button";
    chip.title = s.title;
    chip.onclick = () => {
      const target = $(`#session-card-${s.sessionNumber}`);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    jumpStrip.appendChild(chip);
  });

  const catHost = $("#tagCategoryTabs");
  catHost.replaceChildren();
  const allCat = el("button", "tag-cat-tab", "Wszystkie kategorie");
  allCat.type = "button";
  allCat.setAttribute("aria-pressed", String(state.chronicleFilters.tagCategory === "all"));
  allCat.onclick = () => {
    state.chronicleFilters.tagCategory = "all";
    state.chronicleFilters.tagLabel = null;
    renderChronicle();
  };
  catHost.appendChild(allCat);

  (chr.tagCategories || []).forEach((cat) => {
    const b = el("button", "tag-cat-tab", `${cat.glyph} ${cat.label}`);
    b.type = "button";
    b.setAttribute("aria-pressed", String(state.chronicleFilters.tagCategory === cat.id));
    b.onclick = () => {
      state.chronicleFilters.tagCategory = state.chronicleFilters.tagCategory === cat.id ? "all" : cat.id;
      state.chronicleFilters.tagLabel = null;
      renderChronicle();
    };
    catHost.appendChild(b);
  });

  const tagMap = new Map();
  sessions.forEach((s) => {
    (s.tags || []).forEach((t) => {
      if (state.chronicleFilters.tagCategory !== "all" && t.category !== state.chronicleFilters.tagCategory) return;
      const key = `${t.category}|${t.label}`;
      tagMap.set(key, (tagMap.get(key) || 0) + 1);
    });
  });

  const tagCloud = $("#tagCloud");
  tagCloud.replaceChildren();
  [...tagMap.entries()].forEach(([key, count]) => {
    const [catId, label] = key.split("|");
    const cat = catMap.get(catId);
    const b = el("button", "tag-filter-pill", `${cat?.glyph || "✦"} ${label} (${count})`);
    b.type = "button";
    b.setAttribute("aria-pressed", String(state.chronicleFilters.tagLabel === label));
    b.onclick = () => {
      state.chronicleFilters.tagLabel = state.chronicleFilters.tagLabel === label ? null : label;
      renderChronicle();
    };
    tagCloud.appendChild(b);
  });

  const q = state.chronicleFilters.query.trim().toLocaleLowerCase();
  const filtered = sessions.filter((s) => {
    if (state.chronicleFilters.chapterId !== "all" && s.chapterId !== state.chronicleFilters.chapterId) return false;
    if (state.chronicleFilters.tagCategory !== "all" && !(s.tags || []).some((t) => t.category === state.chronicleFilters.tagCategory)) return false;
    if (state.chronicleFilters.tagLabel && !(s.tags || []).some((t) => t.label === state.chronicleFilters.tagLabel)) return false;
    if (q) {
      const hay = [s.title, s.description, ...(s.tags || []).map((t) => t.label)].join(" ").toLocaleLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const hasFilters = Boolean(q || state.chronicleFilters.chapterId !== "all" || state.chronicleFilters.tagCategory !== "all" || state.chronicleFilters.tagLabel);
  $("#clearChronicleFilters").hidden = !hasFilters;
  $("#chronicleCounter").textContent = `Wyświetlono ${filtered.length} z ${sessions.length} sesji`;

  const listHost = $("#chronicleList");
  listHost.replaceChildren();

  if (!sessions.length) {
    listHost.innerHTML = `
      <div class="velvet-panel chronicle-empty">
        <img src="./res/graphics/ui-mask-emblem.jpg" alt="" aria-hidden="true" />
        <h3>Kurtyna jeszcze nie poszła w górę</h3>
        <p>Kampania Diavola (Domain of Delight) oczekuje na premierową Sesję Zero. Po rozegraniu pierwszych spotkań tutaj pojawią się akty, tagi oraz nagrania YouTube.</p>
      </div>`;
    return;
  }

  if (!filtered.length) {
    listHost.innerHTML = `<div class="velvet-panel chronicle-empty"><p>Żadna zapisana sesja nie pasuje do wybranych filtrów.</p></div>`;
    return;
  }

  const archOpen = !$("#archivistPanel").hidden;
  chapters.forEach((ch) => {
    const groupSessions = filtered.filter((s) => s.chapterId === ch.id);
    if (!groupSessions.length) return;
    const group = el("section", "chapter-group");
    group.innerHTML = `<header class="chapter-group__head"><span class="chapter-group__badge">AKT ${esc(ch.number)}</span><h3>${esc(ch.title)}</h3></header>`;

    groupSessions.forEach((s) => {
      const numStr = String(s.sessionNumber).padStart(2, "0");
      const card = el("article", "chronicle-session");
      card.id = `session-card-${s.sessionNumber}`;

      const head = el("div", "chronicle-session__head");
      head.tabIndex = 0;
      head.setAttribute("role", "button");
      head.setAttribute("aria-expanded", "false");
      head.appendChild(el("span", "chronicle-session__num", numStr));

      const info = el("div");
      const titleEl = el("div", "chronicle-session__title");
      titleEl.innerHTML = highlightText(s.title, q);
      info.appendChild(titleEl);

      const tagsWrap = el("div", "chronicle-session__tags");
      (s.tags || []).forEach((t, tIdx) => {
        const cat = catMap.get(t.category);
        const chip = el("span", "session-tag", `${cat?.glyph || "✦"} ${t.label}`);
        chip.style.setProperty("--tag-color", cat?.color || "#e2c07d");
        chip.onclick = (e) => {
          e.stopPropagation();
          state.chronicleFilters.tagCategory = t.category;
          state.chronicleFilters.tagLabel = t.label;
          renderChronicle();
        };
        if (archOpen) {
          const rm = el("button", "session-tag__remove", "×");
          rm.type = "button";
          rm.setAttribute("aria-label", `Usuń tag ${t.label}`);
          rm.onclick = (e) => {
            e.stopPropagation();
            const cur = getChronicleData();
            const target = cur.sessions.find((x) => x.sessionNumber === s.sessionNumber);
            if (target) {
              target.tags.splice(tIdx, 1);
              saveChronicleData(cur);
              renderChronicle();
            }
          };
          chip.appendChild(rm);
        }
        tagsWrap.appendChild(chip);
      });
      info.appendChild(tagsWrap);
      head.appendChild(info);

      const body = el("div", "chronicle-session__body");
      body.hidden = true;
      const desc = el("p");
      desc.innerHTML = highlightText(s.description, q);
      body.appendChild(desc);

      if ((s.videos || []).length) {
        const vids = el("div", "chronicle-session__videos");
        s.videos.forEach((v) => {
          const ytId = extractYouTubeId(v.url);
          if (ytId) {
            const box = el("div", "yt-box");
            const iframe = document.createElement("iframe");
            iframe.dataset.ytSrc = `https://www.youtube-nocookie.com/embed/${ytId}`;
            iframe.title = `${s.title} — ${v.label || "Nagranie"}`;
            iframe.loading = "lazy";
            iframe.allowFullscreen = true;
            box.appendChild(iframe);
            vids.appendChild(box);
          } else {
            const link = el("a", "btn-dia btn-dia--ghost btn-dia--sm", `${v.label || "Nagranie"} ↗`);
            link.href = v.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            vids.appendChild(link);
          }
        });
        body.appendChild(vids);
      }

      const toggle = () => {
        const willOpen = body.hidden;
        body.hidden = !willOpen;
        head.setAttribute("aria-expanded", String(willOpen));
        if (willOpen) {
          $$("iframe[data-yt-src]", body).forEach((f) => {
            if (!f.src) f.src = f.dataset.ytSrc;
          });
        }
      };
      head.onclick = toggle;
      head.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      };

      card.append(head, body);
      group.appendChild(card);
    });

    listHost.appendChild(group);
  });
}

function initKronika() {
  renderChronicle();

  $("#chronicleSearch").oninput = (e) => {
    state.chronicleFilters.query = e.target.value;
    renderChronicle();
  };

  $("#clearChronicleFilters").onclick = () => {
    state.chronicleFilters = { chapterId: "all", tagCategory: "all", tagLabel: null, query: "" };
    $("#chronicleSearch").value = "";
    renderChronicle();
  };

  $("#toggleArchivistBtn").onclick = () => {
    const panel = $("#archivistPanel");
    const open = panel.hidden;
    panel.hidden = !open;
    $("#toggleArchivistBtn").setAttribute("aria-expanded", String(open));
    renderChronicle();
  };

  $("#addSessionForm").onsubmit = (e) => {
    e.preventDefault();
    const cur = JSON.parse(JSON.stringify(getChronicleData()));
    const num = Number($("#archNewNum").value) || cur.sessions.length + 1;
    const yt = $("#archNewYt").value.trim();
    cur.sessions.push({
      sessionNumber: num,
      chapterId: $("#archNewChapter").value,
      title: $("#archNewTitle").value.trim(),
      description: $("#archNewDesc").value.trim(),
      tags: [],
      videos: yt ? [{ label: "Nagranie sesji", url: yt }] : []
    });
    cur.sessions.sort((a, b) => a.sessionNumber - b.sessionNumber);
    saveChronicleData(cur);
    e.target.reset();
    renderChronicle();
  };

  $("#addTagForm").onsubmit = (e) => {
    e.preventDefault();
    const cur = JSON.parse(JSON.stringify(getChronicleData()));
    const num = Number($("#archSessionSelect").value);
    const target = cur.sessions.find((s) => s.sessionNumber === num);
    if (!target) return;
    target.tags.push({ category: $("#archTagCategory").value, label: $("#archTagLabel").value.trim() });
    saveChronicleData(cur);
    $("#archTagLabel").value = "";
    renderChronicle();
  };

  $("#addYtForm").onsubmit = (e) => {
    e.preventDefault();
    const cur = JSON.parse(JSON.stringify(getChronicleData()));
    const num = Number($("#archYtSessionSelect").value);
    const target = cur.sessions.find((s) => s.sessionNumber === num);
    if (!target) return;
    target.videos = target.videos || [];
    target.videos.push({
      label: $("#archYtLabel").value.trim() || "Nagranie dodatkowe",
      url: $("#archYtUrl").value.trim()
    });
    saveChronicleData(cur);
    $("#archYtUrl").value = "";
    renderChronicle();
  };

  $("#resetChronicleBtn").onclick = () => {
    localStorage.removeItem(STORAGE_KEYS.chronicle);
    fetchJson("./chronicle.json").then((fresh) => {
      state.chronicle = fresh;
      renderChronicle();
    });
  };

  $("#exportChronicleBtn").onclick = () => {
    const blob = new Blob([JSON.stringify(getChronicleData(), null, 2) + "\n"], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "chronicle.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
}

/* ===== 06. LORE ===== */
function renderLore() {
  const lore = state.lore;
  if (!lore) return;

  const cats = (lore.categories || []).filter((c) => !c.gmOnly || state.loreFilters.showGm);
  if (!cats.some((c) => c.id === state.loreFilters.category)) {
    state.loreFilters.category = "all";
  }

  const catHost = $("#loreCategories");
  catHost.replaceChildren();
  cats.forEach((cat) => {
    const btn = el("button", "lore-cat-btn", `${cat.glyph || "◈"} ${cat.label}`);
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(state.loreFilters.category === cat.id));
    btn.onclick = () => {
      state.loreFilters.category = cat.id;
      renderLore();
    };
    catHost.appendChild(btn);
  });

  const q = state.loreFilters.query.trim().toLocaleLowerCase();
  const entries = (lore.entries || []).filter((entry) => {
    if (entry.gmOnly && !state.loreFilters.showGm) return false;
    if (state.loreFilters.category !== "all" && entry.category !== state.loreFilters.category) return false;
    if (q) {
      const hay = [entry.title, entry.summary, ...(entry.body || []), ...(entry.tags || [])].join(" ").toLocaleLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  $("#loreCount").textContent = String(entries.length);
  if (!entries.some((e) => e.id === state.loreFilters.activeId)) {
    state.loreFilters.activeId = entries[0]?.id || null;
  }

  const listHost = $("#loreIndexList");
  listHost.replaceChildren();
  entries.forEach((entry) => {
    const li = document.createElement("li");
    const btn = el("button", "lore-entry-btn");
    btn.type = "button";
    btn.setAttribute("aria-current", String(entry.id === state.loreFilters.activeId));
    btn.innerHTML = `<small>${esc(entry.categoryLabel)}</small><span>${esc(entry.title)}</span>`;
    btn.onclick = () => {
      state.loreFilters.activeId = entry.id;
      renderLore();
    };
    li.appendChild(btn);
    listHost.appendChild(li);
  });

  const sheet = $("#loreSheet");
  const current = entries.find((e) => e.id === state.loreFilters.activeId);
  if (!current) {
    sheet.innerHTML = `<p class="panel-subcopy">Brak haseł pasujących do wyszukiwania.</p>`;
    return;
  }

  sheet.innerHTML = `
    ${current.banner ? `<img class="lore-sheet__banner" src="${esc(current.banner)}" alt="${esc(current.title)}" />` : ""}
    <div class="eyebrow">${esc(current.categoryLabel)}</div>
    <h3>${esc(current.title)}</h3>
    <p><em>${esc(current.summary)}</em></p>
    ${(current.meta || []).length ? `<div class="lore-meta-grid">${current.meta.map((m) => `<div class="lore-meta-item"><span>${esc(m.label)}</span><strong>${esc(m.value)}</strong></div>`).join("")}</div>` : ""}
    ${(current.body || []).map((p) => `<p>${esc(p)}</p>`).join("")}
    ${(current.tags || []).length ? `<div class="lore-sheet__tags">${current.tags.map((t) => `<span class="lore-tag">${esc(t)}</span>`).join("")}</div>` : ""}`;
}

function initLore() {
  renderLore();
  $("#loreSearch").oninput = (e) => {
    state.loreFilters.query = e.target.value;
    renderLore();
  };
  $("#loreGmToggle").onchange = (e) => {
    state.loreFilters.showGm = e.target.checked;
    renderLore();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && state.activeSection === "lore" && document.activeElement !== $("#loreSearch")) {
      e.preventDefault();
      $("#loreSearch").focus();
    }
  });
}

/* ===== 07. STATUS ===== */
function renderStatus() {
  const st = state.content?.status;
  if (!st) return;

  $("#statusBadgeText").textContent = st.badge;
  $("#statusHeadline").textContent = st.headline;
  $("#statusSummary").textContent = st.summary;

  $("#statusMetrics").innerHTML = (st.metrics || [])
    .map((m) => `<div class="metric-card"><strong>${esc(m.value)}</strong><span>${esc(m.label)}</span></div>`)
    .join("");

  $("#tensionsList").innerHTML = (st.domainTensions || [])
    .map(
      (t) => `
      <div class="tension-row">
        <div class="tension-row__head"><span>${esc(t.name)}</span><strong>${esc(t.percent)}%</strong></div>
        <div class="tension-bar"><span style="width:${Number(t.percent) || 0}%"></span></div>
        <p>${esc(t.detail)}</p>
      </div>`
    )
    .join("");

  const savedChecks = readStorage(STORAGE_KEYS.checklist, {});
  const chkHost = $("#checklistHost");
  chkHost.replaceChildren();
  (st.checklist || []).forEach((item) => {
    const checked = Boolean(savedChecks[item.id]);
    const label = el("label", `check-item${checked ? " is-checked" : ""}`);
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = checked;
    cb.onchange = () => {
      const next = readStorage(STORAGE_KEYS.checklist, {});
      next[item.id] = cb.checked;
      writeStorage(STORAGE_KEYS.checklist, next);
      label.classList.toggle("is-checked", cb.checked);
    };
    const txt = el("div");
    txt.innerHTML = `<strong>${esc(item.title)}</strong><small>${esc(item.note)}</small>`;
    label.append(cb, txt);
    chkHost.appendChild(label);
  });

  $("#statusActs").innerHTML = (st.acts || [])
    .map(
      (a) => `
      <article class="act-card">
        <div class="act-card__badge">${esc(a.number)} · ${esc(a.status)}</div>
        <h4>${esc(a.title)}</h4>
        <p>${esc(a.summary)}</p>
      </article>`
    )
    .join("");
}

/* ===== Footlight Dust Canvas & Optional Web Audio Drone ===== */
function initFootlightCanvas() {
  const canvas = $("#footlightCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const dots = Array.from({ length: 44 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: i % 6 === 0 ? 2.2 : 1.0 + Math.random() * 1.4,
    vx: (Math.random() - 0.5) * 0.00016,
    vy: -0.00011 - Math.random() * 0.00022,
    ruby: i % 5 === 0
  }));

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  const tick = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const d of dots) {
      d.x = (d.x + d.vx + 1) % 1;
      d.y = (d.y + d.vy + 1) % 1;
      ctx.beginPath();
      ctx.arc(d.x * canvas.width, d.y * canvas.height, d.r, 0, Math.PI * 2);
      ctx.fillStyle = d.ruby ? "rgba(201, 27, 66, 0.24)" : "rgba(226, 192, 125, 0.24)";
      ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function initAmbientAudio() {
  let audioCtx = null;
  let gainNode = null;
  const btn = $("#ambientToggle");

  btn.onclick = () => {
    const active = btn.getAttribute("aria-pressed") === "true";
    if (!active) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) {
        audioCtx = new AC();
        gainNode = audioCtx.createGain();
        gainNode.gain.value = 0.032;
        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        osc1.type = "sine";
        osc1.frequency.value = 55;
        osc2.type = "triangle";
        osc2.frequency.value = 82.4;
        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        osc1.start();
        osc2.start();
      } else if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      if (gainNode) gainNode.gain.value = 0.032;
      btn.setAttribute("aria-pressed", "true");
    } else {
      if (gainNode) gainNode.gain.value = 0;
      btn.setAttribute("aria-pressed", "false");
    }
  };
}

/* ===== Bootstrap ===== */
async function bootstrap() {
  initRouter();
  initFootlightCanvas();
  initAmbientAudio();

  try {
    const [manifest, content, chronicle, lore] = await Promise.all([
      fetchJson("./manifest.json"),
      fetchJson("./content.json"),
      fetchJson("./chronicle.json"),
      fetchJson("./lore.json")
    ]);
    state.manifest = manifest;
    state.content = content;
    state.chronicle = chronicle;
    state.lore = lore;

    renderIntro();
    initPostaci();
    initKronika();
    initLore();
    renderStatus();
  } catch (err) {
    console.error("Błąd ładowania danych Diavoli:", err);
  }
}

bootstrap();
