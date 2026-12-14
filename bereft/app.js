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

/* ===== Motion.dev & Anime.js v4 Runtime Loaders ===== */
let motionLib = null;
let animeLib = null;

const loadMotionEngines = async () => {
  const [mRes, aRes] = await Promise.allSettled([
    import("https://cdn.jsdelivr.net/npm/motion@12/+esm"),
    import("https://cdn.jsdelivr.net/npm/animejs@4/+esm")
  ]);
  if (mRes.status === "fulfilled") motionLib = mRes.value;
  if (aRes.status === "fulfilled") animeLib = aRes.value;
};

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  manifest: null,
  content: null,
  chronicle: null,
  lore: null,
  activeSection: "intro",
  deckIndex: 0,
  chronicleFilters: {
    chapterId: "all",
    tagCategory: "all",
    tagLabel: null,
    query: ""
  },
  loreFilters: {
    category: "all",
    query: "",
    activeId: null
  }
};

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

/* ===== Command Dock Spring Indicator (Motion.dev) ===== */
function syncDockIndicator(immediate = false) {
  const track = $("#dockTrack");
  const pill = $("#dockIndicator");
  const active = track?.querySelector('.dock-item[aria-current="page"]');
  if (!track || !pill || !active) return;

  active.scrollIntoView({ block: "nearest", inline: "nearest" });
  const x = active.offsetLeft;
  const w = active.offsetWidth;

  if (!immediate && motionLib?.animate && !reducedMotion()) {
    motionLib.animate(pill, { x, width: w }, { type: "spring", stiffness: 420, damping: 34 });
  } else {
    pill.style.transform = `translate3d(${x}px, 0, 0)`;
    pill.style.width = `${w}px`;
  }
}

/* ===== Section Router & Staggered Entrance (Anime.js v4) ===== */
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

function playSectionEntrance(sectionEl) {
  if (reducedMotion()) return;
  const targets = $$(".surface-card, .pillar-row, .section-intro", sectionEl).slice(0, 8);
  if (!targets.length) return;

  if (animeLib?.animate && animeLib?.stagger) {
    animeLib.animate(targets, {
      opacity: [0, 1],
      translateY: [10, 0],
      duration: 420,
      delay: animeLib.stagger(40),
      ease: "outCubic"
    });
  } else if (motionLib?.animate) {
    motionLib.animate(targets, { opacity: [0, 1], y: [10, 0] }, { duration: 0.36 });
  }
}

function animateStatusTelemetry() {
  if (reducedMotion()) {
    $$(".tension-bar__fill").forEach((bar) => {
      bar.style.transform = `scaleX(${Number(bar.dataset.pct || 0) / 100})`;
    });
    return;
  }

  $$(".tension-bar__fill").forEach((bar, i) => {
    const ratio = Number(bar.dataset.pct || 0) / 100;
    if (animeLib?.animate) {
      animeLib.animate(bar, {
        scaleX: [0, ratio],
        duration: 640,
        delay: i * 65,
        ease: "outQuint"
      });
    } else {
      bar.style.transform = `scaleX(${ratio})`;
    }
  });
}

function activateSection(nextId, { immediate = false } = {}) {
  const targetId = sectionIds.includes(nextId) ? nextId : "intro";
  state.activeSection = targetId;
  let activeEl = null;

  $$("[data-page-section]").forEach((sec) => {
    const active = sec.id === targetId;
    sec.hidden = !active;
    if (active) activeEl = sec;
  });

  $$(".dock-item").forEach((btn) => {
    if (btn.dataset.go === targetId) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });

  syncDockIndicator(immediate);
  ensureIframeLoaded(targetId);
  window.scrollTo({ top: 0, behavior: "instant" });

  if (!immediate && activeEl) {
    playSectionEntrance(activeEl);
    if (targetId === "status") animateStatusTelemetry();
  } else if (targetId === "status") {
    animateStatusTelemetry();
  }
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

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || $("#characterModal")?.open) return;
    const idx = Number(e.key) - 1;
    if (idx >= 0 && idx < sectionIds.length) {
      const target = sectionIds[idx];
      if (location.hash !== `#${target}`) history.pushState(null, "", `#${target}`);
      activateSection(target);
    }
  });

  const ro = new ResizeObserver(() => syncDockIndicator(true));
  if ($("#dockTrack")) ro.observe($("#dockTrack"));

  const initial = location.hash.replace("#", "").toLowerCase();
  activateSection(sectionIds.includes(initial) ? initial : "intro", { immediate: true });
}

/* ===== Ambient Glass Chime Audio ===== */
function initAmbientAudio() {
  const btn = $("#ambientToggle");
  if (!btn) return;
  let ctx = null;
  let master = null;
  let active = false;

  btn.onclick = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!ctx) {
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.0;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;

      [110, 164.81].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.value = hz;
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.55 : 0.22;
        osc.connect(g);
        g.connect(filter);
        osc.start();
      });

      filter.connect(master);
      master.connect(ctx.destination);
    }

    if (ctx.state === "suspended") ctx.resume();
    active = !active;
    master.gain.setTargetAtTime(active ? 0.045 : 0.0, ctx.currentTime, 0.45);
    btn.setAttribute("aria-pressed", String(active));
  };
}

/* ===== Accessible Top-Layer Modal (Modern Web Guidance) ===== */
let supportsDisplayTransitionCache;
function canTransitionDisplay() {
  if (supportsDisplayTransitionCache !== undefined) return supportsDisplayTransitionCache;
  if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  supportsDisplayTransitionCache = getComputedStyle(probe).display === "block";
  probe.remove();
  return supportsDisplayTransitionCache;
}

function supportsTopLayerExit() {
  return window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay();
}

async function closeTopLayerDialog(dialog) {
  if (!dialog?.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute("data-closing", "");
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 1200))
      ]);
    }
    if (!dialog.hasAttribute("data-closing")) return;
    dialog.removeAttribute("data-closing");
  }
  dialog.close();
}

function initModalDismiss(dialog) {
  if (!dialog) return;
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeTopLayerDialog(dialog);
  });

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) closeTopLayerDialog(dialog);
    });
  }
}

/* ===== 01. INTRO & KOKONUT MEMORY DECK ===== */
function layoutDeckCards(animateMove = true) {
  const cards = $$(".deck-card", $("#memoryDeck"));
  const total = cards.length;
  const items = state.content?.campaign?.missingFlips || [];
  if (!total) return;

  $("#deckCounter").textContent = `${String(state.deckIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;

  cards.forEach((card, i) => {
    const depth = (i - state.deckIndex + total) % total;
    card.dataset.depth = String(depth);
    card.style.zIndex = String(total - depth);
    card.tabIndex = depth === 0 ? 0 : -1;

    const props = {
      y: depth * 12,
      scale: 1 - depth * 0.045,
      opacity: depth === 0 ? 1 : Math.max(0.45, 1 - depth * 0.25)
    };

    if (animateMove && motionLib?.animate && !reducedMotion()) {
      motionLib.animate(card, props, { type: "spring", stiffness: 360, damping: 28 });
    } else {
      card.style.transform = `translate3d(0, ${props.y}px, 0) scale(${props.scale})`;
      card.style.opacity = String(props.opacity);
    }
  });

  const current = items[state.deckIndex];
  if (current) {
    const insp = $("#memoryInspector");
    insp.innerHTML = `
      <div class="inspector-pair">
        <div class="inspector-col">
          <span>${esc(current.frontTag)}</span>
          <h4>${esc(current.frontTitle)}</h4>
          <p>${esc(current.frontBody)}</p>
        </div>
        <div class="inspector-col inspector-col--trace">
          <span>${esc(current.backTag)}</span>
          <h4>${esc(current.backTitle)}</h4>
          <p>${esc(current.backBody)}</p>
        </div>
      </div>`;

    if (animateMove && animeLib?.animate && !reducedMotion()) {
      animeLib.animate(insp.querySelectorAll(".inspector-col"), {
        opacity: [0, 1],
        translateY: [8, 0],
        duration: 320,
        delay: animeLib.stagger ? animeLib.stagger(55) : 0,
        ease: "outCubic"
      });
    }
  }
}

function renderIntro() {
  const { campaign, dossier } = state.content;
  $("#heroKicker").textContent = campaign.kicker;
  $("#heroLead").innerHTML = `${esc(campaign.heroLead)} <span class="teal-bleed">Pustka zostawia ślad.</span>`;

  const accPanels = $$(".h-accordion__panel", $("#introAccordion"));
  (campaign.introAccordion || []).forEach((item, idx) => {
    const panel = accPanels[idx];
    if (!panel) return;
    panel.style.setProperty("--acc-bg", item.tone);
    panel.style.setProperty("--acc-pos", item.position || "center");
    panel.style.backgroundImage = `url('${item.image}')`;
    const h = panel.querySelector(".h-accordion__heading");
    if (h) h.textContent = item.heading;
  });

  $("#introCaptions").innerHTML = (campaign.introAccordion || [])
    .map((item) => `<div class="caption-col"><h4>${esc(item.heading)}</h4><p>${esc(item.caption)}</p></div>`)
    .join("");

  const deckHost = $("#memoryDeck");
  deckHost.replaceChildren();
  const flips = campaign.missingFlips || [];
  flips.forEach((item, idx) => {
    const btn = el("button", "deck-card");
    btn.type = "button";
    btn.innerHTML = `
      <span class="deck-card__tag">${esc(item.frontTag)}</span>
      <div>
        <h3>${esc(item.frontTitle)}</h3>
        <p>${esc(item.frontBody)}</p>
      </div>`;
    btn.onclick = () => {
      state.deckIndex = (idx + 1) % flips.length;
      layoutDeckCards(true);
    };
    deckHost.appendChild(btn);
  });

  $("#deckNextBtn").onclick = () => {
    if (!flips.length) return;
    state.deckIndex = (state.deckIndex + 1) % flips.length;
    layoutDeckCards(true);
  };
  layoutDeckCards(false);

  $("#pillarsGrid").innerHTML = (campaign.pillars || [])
    .map(
      (p) => `
      <article class="pillar-row">
        <div class="pillar-row__label">${esc(p.tag)}</div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.body)}</p>
      </article>`
    )
    .join("");

  $("#dossierList").innerHTML = (dossier || [])
    .map((d) => `<div><dt>${esc(d.label)}</dt><dd>${esc(d.value)}</dd></div>`)
    .join("");

  if (!reducedMotion()) {
    if (animeLib?.animate && animeLib?.stagger) {
      animeLib.animate($$(".scene-hero__copy > *"), {
        opacity: [0, 1],
        translateY: [12, 0],
        duration: 480,
        delay: animeLib.stagger(55),
        ease: "outQuint"
      });
    }
    if (motionLib?.scroll) {
      motionLib.scroll(motionLib.animate($("#scrollProgress"), { scaleX: [0, 1] }, { ease: "linear" }));
    }
    if (motionLib?.inView) {
      $$(".reveal-block").forEach((block) => {
        motionLib.inView(block, () => {
          motionLib.animate(block, { opacity: [0, 1], y: [14, 0] }, { duration: 0.42, ease: [0.22, 1, 0.36, 1] });
        });
      });
    }
  }
}

/* ===== 02. POSTACI ===== */
function openCharacterModal(item, isArchetype = true) {
  const modal = $("#characterModal");
  const img = $("#modalCharImg");
  img.src = item.image || item.portrait || "./res/graphics/hero-bereft.jpg";
  img.alt = item.title || item.name || "";

  $("#modalCharMeta").textContent = isArchetype ? "Archetyp utraty · Sesja Zero" : `${item.race || ""} · ${item.status || ""}`;
  $("#modalCharName").textContent = item.title || item.name || "";
  $("#modalCharRole").textContent = item.role || "";

  const bioEl = $("#modalCharBio");
  if (isArchetype) {
    bioEl.innerHTML = `
      <p>${esc(item.hook)}</p>
      <p><strong>Wyposażenie:</strong> ${esc(item.equipment)}</p>`;
    $("#modalCharMissing").textContent = `Rzecz utracona: ${item.missingThing || ""}`;
  } else {
    bioEl.innerHTML = `<p>${esc(item.bio || item.note || "")}</p>`;
    $("#modalCharMissing").textContent = item.missingThing ? `Rzecz utracona: ${item.missingThing}` : "";
  }

  $("#modalCharToNotes").onclick = async () => {
    await closeTopLayerDialog(modal);
    history.pushState(null, "", "#notatki");
    activateSection("notatki");
  };

  modal.removeAttribute("data-closing");
  modal.showModal();
}

function renderPostaci() {
  const chars = state.content?.characters || [];
  const host = $("#pcGridHost");
  host.replaceChildren();

  if (!chars.length) {
    $("#pcRosterLead").textContent =
      "Kampania oczekuje na Sesję Zero. Wybierz jeden z czterech archetypów poniżej, aby poznać utracone wspomnienie i wyposażenie startowe.";
    const notice = el("div", "surface-card");
    notice.innerHTML = `
      <h3>Drużyna w przygotowaniu</h3>
      <p>Karty bohaterów pojawią się tutaj po rozegraniu Sesji Zero.</p>`;
    host.appendChild(notice);
  } else {
    $("#pcRosterLead").textContent = `Powołani bohaterowie (${chars.length}).`;
    const grid = el("div", "pc-cards-grid");
    chars.forEach((ch) => {
      const card = el("button", "pc-card");
      card.type = "button";
      card.innerHTML = `<h4>${esc(ch.name)}</h4><div>${esc(ch.role || "")}</div><p>${esc(ch.bio || "")}</p>`;
      card.onclick = () => openCharacterModal(ch, false);
      grid.appendChild(card);
    });
    host.appendChild(grid);
  }

  const accHost = $("#archetypeAccordion");
  accHost.replaceChildren();
  (state.content?.originArchetypes || []).forEach((arch) => {
    const panel = el("button", "h-accordion__panel");
    panel.type = "button";
    panel.style.setProperty("--acc-bg", arch.tone || "#1a1a1c");
    panel.style.backgroundImage = `url('${arch.image}')`;
    panel.appendChild(el("span", "h-accordion__heading", arch.title));
    panel.onclick = () => openCharacterModal(arch, true);
    accHost.appendChild(panel);
  });

  const modal = $("#characterModal");
  initModalDismiss(modal);
  $("#closeCharModal").onclick = () => closeTopLayerDialog(modal);
}

/* ===== 03. KRONIKA (Developer-Managed) ===== */
function renderChronicle() {
  const chr = state.chronicle;
  if (!chr) return;

  $("#chronicleDesc").textContent = chr.description || "";
  const plBtn = $("#chroniclePlaylistBtn");
  if (chr.playlistUrl) {
    plBtn.href = chr.playlistUrl;
    plBtn.hidden = false;
  } else {
    plBtn.hidden = true;
  }

  const sessions = chr.sessions || [];
  const chapters = chr.chapters || [];
  const catMap = new Map((chr.tagCategories || []).map((c) => [c.id, c]));
  const hasAnyTags = sessions.some((s) => (s.tags || []).length > 0);
  if (!hasAnyTags) {
    state.chronicleFilters.tagCategory = "all";
    state.chronicleFilters.tagLabel = null;
  }

  const pillsHost = $("#chapterPills");
  pillsHost.replaceChildren();
  const allBtn = el("button", "filter-pill", `Wszystkie (${sessions.length})`);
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
    const chip = el("button", "jump-chip", `S${String(s.sessionNumber).padStart(2, "0")}`);
    chip.type = "button";
    chip.title = s.title;
    chip.onclick = () => {
      const target = $(`#session-card-${s.sessionNumber}`);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    jumpStrip.appendChild(chip);
  });

  const tagDock = $("#tagFilterDock");
  const catHost = $("#tagCategoryTabs");
  const tagCloud = $("#tagCloud");
  if (tagDock) tagDock.hidden = !hasAnyTags;

  if (hasAnyTags) {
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
  } else {
    catHost.replaceChildren();
    tagCloud.replaceChildren();
  }

  const q = state.chronicleFilters.query.trim().toLocaleLowerCase();
  const filtered = sessions.filter((s) => {
    if (state.chronicleFilters.chapterId !== "all" && s.chapterId !== state.chronicleFilters.chapterId) return false;
    if (state.chronicleFilters.tagCategory !== "all" && !(s.tags || []).some((t) => t.category === state.chronicleFilters.tagCategory)) return false;
    if (state.chronicleFilters.tagLabel && !(s.tags || []).some((t) => t.label === state.chronicleFilters.tagLabel)) return false;
    if (q) {
      const hay = [String(s.sessionNumber), s.title, s.description, ...(s.tags || []).map((t) => t.label)].join(" ").toLocaleLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const hasFilters = Boolean(q || state.chronicleFilters.chapterId !== "all" || state.chronicleFilters.tagCategory !== "all" || state.chronicleFilters.tagLabel);
  $("#clearChronicleFilters").hidden = !hasFilters;
  $("#chronicleCounter").textContent = sessions.length
    ? `${filtered.length} z ${sessions.length} sesji`
    : "0 nagranych sesji";

  const listHost = $("#chronicleList");
  listHost.replaceChildren();

  if (!sessions.length) {
    const empty = el("div", "surface-card");
    const acts = state.content?.status?.acts || [];
    empty.innerHTML = `
      <h3>Kronika oczekuje na pierwszą sesję</h3>
      <p>Po rozpoczęciu rozgrywki pojawią się tu zapisy wydarzeń oraz nagrania wideo z trzech planowanych aktów:</p>
      <div class="chronicle-empty-acts">
        ${acts
          .map(
            (a) => `
          <div class="chronicle-act-card">
            <span>${esc(a.number)} · ${esc(a.status)}</span>
            <h4>${esc(a.title)}</h4>
            <p>${esc(a.summary)}</p>
          </div>`
          )
          .join("")}
      </div>`;
    listHost.appendChild(empty);
    return;
  }

  chapters.forEach((ch) => {
    const groupSessions = filtered.filter((s) => s.chapterId === ch.id);
    if (!groupSessions.length) return;
    const group = el("section", "chapter-group");
    group.innerHTML = `<div class="chapter-group__head"><span class="chapter-group__badge">${esc(ch.number)}</span><h3>${esc(ch.title)}</h3></div>`;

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

      if ((s.tags || []).length) {
        const tagsWrap = el("div", "chronicle-session__tags");
        s.tags.forEach((t) => {
          const cat = catMap.get(t.category);
          const chip = el("span", "session-tag", `${cat?.glyph || "✦"} ${t.label}`);
          chip.style.setProperty("--tag-color", cat?.color || "#00d4aa");
          chip.onclick = (e) => {
            e.stopPropagation();
            state.chronicleFilters.tagCategory = t.category;
            state.chronicleFilters.tagLabel = t.label;
            renderChronicle();
          };
          tagsWrap.appendChild(chip);
        });
        info.appendChild(tagsWrap);
      }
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
            const link = el("a", "btn btn--secondary btn--sm", `${v.label || "Nagranie"} ↗`);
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
}

/* ===== 06. LORE ===== */
function renderLore() {
  const lore = state.lore;
  if (!lore) return;

  const catHost = $("#loreCategories");
  catHost.replaceChildren();
  (lore.categories || []).forEach((cat) => {
    const btn = el("button", "lore-cat-btn", cat.label);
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
    sheet.innerHTML = `<p>Brak haseł pasujących do wyszukiwania.</p>`;
    return;
  }

  sheet.innerHTML = `
    ${current.banner ? `<img class="lore-sheet__banner" src="${esc(current.banner)}" alt="${esc(current.title)}" />` : ""}
    <h3>${esc(current.title)}</h3>
    <p><em>${esc(current.summary)}</em></p>
    ${(current.meta || []).length ? `<div class="lore-meta-grid">${current.meta.map((m) => `<div class="lore-meta-item"><span>${esc(m.label)}</span><strong>${esc(m.value)}</strong></div>`).join("")}</div>` : ""}
    ${(current.body || []).map((p) => `<p>${esc(p)}</p>`).join("")}
    ${(current.tags || []).length ? `<div class="lore-sheet__tags">${current.tags.map((t) => `<span class="lore-tag">${esc(t)}</span>`).join("")}</div>` : ""}`;

  if (animeLib?.animate && !reducedMotion()) {
    animeLib.animate(sheet, { opacity: [0, 1], translateY: [6, 0], duration: 240, ease: "outCubic" });
  }
}

function initLore() {
  renderLore();
  $("#loreSearch").oninput = (e) => {
    state.loreFilters.query = e.target.value;
    renderLore();
  };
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
      <div class="tension-item">
        <div class="tension-item__head">
          <span>${esc(t.name)}</span>
          <strong>${esc(t.percent)}%</strong>
        </div>
        <div class="tension-bar"><div class="tension-bar__fill" data-pct="${Number(t.percent) || 0}"></div></div>
        <p>${esc(t.detail)}</p>
      </div>`
    )
    .join("");

  $("#checklistHost").innerHTML = (st.checklist || [])
    .map(
      (item) => `
      <div class="milestone-item">
        <strong>${esc(item.title)}</strong>
        <p>${esc(item.note)}</p>
      </div>`
    )
    .join("");

  $("#statusActs").innerHTML = (st.acts || [])
    .map(
      (a) => `
      <div class="act-card">
        <span>${esc(a.number)} · ${esc(a.status)}</span>
        <h4>${esc(a.title)}</h4>
        <p>${esc(a.summary)}</p>
      </div>`
    )
    .join("");
}

/* ===== Bootstrap ===== */
async function bootstrap() {
  await loadMotionEngines();
  initRouter();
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
    renderPostaci();
    initKronika();
    initLore();
    renderStatus();
    if (state.activeSection === "status") animateStatusTelemetry();
    syncDockIndicator(true);
  } catch (err) {
    console.error("Błąd ładowania danych Bereft:", err);
  }
}

bootstrap();
