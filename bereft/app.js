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

const state = {
  manifest: null,
  content: null,
  chronicle: null,
  lore: null,
  activeSection: "intro",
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

/* ===== Section Router + Mobile Spine Drawer ===== */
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

function setMobileNav(open) {
  const spine = $("#navTabs");
  const orb = $("#mobileNavOrb");
  if (!spine || !orb) return;
  spine.dataset.open = String(open);
  orb.setAttribute("aria-expanded", String(open));
}

function activateSection(nextId) {
  const targetId = sectionIds.includes(nextId) ? nextId : "intro";
  state.activeSection = targetId;
  $$("[data-page-section]").forEach((sec) => {
    const active = sec.id === targetId;
    sec.hidden = !active;
    sec.classList.remove("is-active");
    if (active) {
      void sec.offsetWidth;
      sec.classList.add("is-active");
    }
  });
  $$(".spine-tab").forEach((btn) => {
    if (btn.dataset.go === targetId) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
  setMobileNav(false);
  ensureIframeLoaded(targetId);
  window.scrollTo({ top: 0, behavior: "instant" });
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

  const mobOrb = $("#mobileNavOrb");
  if (mobOrb) {
    mobOrb.onclick = () => {
      const open = $("#navTabs")?.dataset.open === "true";
      setMobileNav(!open);
    };
  }

  const initial = location.hash.replace("#", "").toLowerCase();
  activateSection(sectionIds.includes(initial) ? initial : "intro");
}

/* ===== Subtle Hero Pointer Parallax (60+ fps transform via rAF) ===== */
function initHeroParallax() {
  const stage = $("#heroStage");
  const layer = $("#heroParallax");
  if (!stage || !layer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let raf = 0;
  let tx = 0;
  let ty = 0;

  stage.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      const rect = stage.getBoundingClientRect();
      tx = ((e.clientX - rect.left) / rect.width - 0.5) * -18;
      ty = ((e.clientY - rect.top) / rect.height - 0.5) * -12;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          layer.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(1.03)`;
          raf = 0;
        });
      }
    },
    { passive: true }
  );

  stage.addEventListener("pointerleave", () => {
    layer.style.transform = "translate3d(0, 0, 0) scale(1)";
  });
}

/* ===== Eerie Glass Chime Atmosphere Audio ===== */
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
      filter.frequency.value = 460;

      const freqs = [110, 164.81, 233.08];
      freqs.forEach((hz, i) => {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.value = hz;
        const subGain = ctx.createGain();
        subGain.gain.value = i === 0 ? 0.6 : 0.25;
        osc.connect(subGain);
        subGain.connect(filter);
        osc.start();
      });

      filter.connect(master);
      master.connect(ctx.destination);
    }

    if (ctx.state === "suspended") ctx.resume();
    active = !active;
    master.gain.setTargetAtTime(active ? 0.05 : 0.0, ctx.currentTime, 0.5);
    btn.setAttribute("aria-pressed", String(active));
  };
}

/* ===== 01. INTRO ===== */
function renderIntro() {
  const { campaign, dossier } = state.content;
  $("#heroKicker").textContent = campaign.kicker;
  $("#heroLead").textContent = campaign.heroLead;

  const accPanels = $$(".h-accordion__panel", $("#introAccordion"));
  (campaign.introAccordion || []).forEach((item, idx) => {
    const panel = accPanels[idx];
    if (!panel) return;
    panel.style.setProperty("--acc-bg", item.tone);
    panel.style.backgroundImage = `url('${item.image}')`;
    const h = panel.querySelector(".h-accordion__heading");
    if (h) h.textContent = item.heading;
  });

  $("#introCaptions").innerHTML = (campaign.introAccordion || [])
    .map((item) => `<div class="caption-col"><h4>${esc(item.heading)}</h4><p>${esc(item.caption)}</p></div>`)
    .join("");

  const flipsHost = $("#missingFlips");
  flipsHost.replaceChildren();
  (campaign.missingFlips || []).forEach((card) => {
    const btn = el("button", "flip-card");
    btn.type = "button";
    btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = `
      <span class="flip-card__inner">
        <span class="flip-face flip-face--front">
          <span class="flip-face__tag">${esc(card.frontTag)}</span>
          <div>
            <h3>${esc(card.frontTitle)}</h3>
            <p>${esc(card.frontBody)}</p>
          </div>
        </span>
        <span class="flip-face flip-face--back">
          <span class="flip-face__tag">${esc(card.backTag)}</span>
          <div>
            <h3>${esc(card.backTitle)}</h3>
            <p>${esc(card.backBody)}</p>
          </div>
        </span>
      </span>`;
    btn.onclick = () => {
      const flipped = btn.classList.toggle("is-flipped");
      btn.setAttribute("aria-pressed", String(flipped));
    };
    flipsHost.appendChild(btn);
  });

  $("#pillarsGrid").innerHTML = (campaign.pillars || [])
    .map(
      (p) => `
      <article class="glass-panel pillar-card">
        <div class="pillar-card__tag">${esc(p.tag)}</div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.body)}</p>
      </article>`
    )
    .join("");

  $("#dossierList").innerHTML = (dossier || [])
    .map((d) => `<div><dt>${esc(d.label)}</dt><dd>${esc(d.value)}</dd></div>`)
    .join("");
}

/* ===== 02. POSTACI ===== */
function openCharacterModal(item, isArchetype = true) {
  const img = $("#modalCharImg");
  img.src = item.image || item.portrait || "./res/graphics/hero-bereft.jpg";
  img.alt = item.title || item.name || "";

  $("#modalCharMeta").textContent = isArchetype ? "ARCHETYP UTRATY · SESJA ZERO" : `${item.race || ""} · ${item.status || ""}`;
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

  $("#modalCharToNotes").onclick = () => {
    $("#characterModal").close();
    history.pushState(null, "", "#notatki");
    activateSection("notatki");
  };

  $("#characterModal").showModal();
}

function renderPostaci() {
  const chars = state.content?.characters || [];
  const host = $("#pcGridHost");
  host.replaceChildren();

  if (!chars.length) {
    $("#pcRosterLead").textContent =
      "Kampania oczekuje na Sesję Zero — drużyna nie została jeszcze powołana. Poniżej znajdują się cztery archetypy wejścia w Osierocone Miasto.";
    const notice = el("section", "glass-panel pc-empty-card");
    notice.innerHTML = `
      <h3>Drużyna w przygotowaniu</h3>
      <p>Po rozpoczęciu Sesji Zero w tym miejscu znajdą się karty bohaterów graczy. Wybierz dowolny z archetypów poniżej, aby poznać jego utracone wspomnienie i ekwipunek.</p>`;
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
    panel.style.setProperty("--acc-bg", arch.tone || "#11142c");
    panel.style.backgroundImage = `url('${arch.image}')`;
    panel.appendChild(el("span", "h-accordion__heading", arch.title));
    panel.onclick = () => openCharacterModal(arch, true);
    accHost.appendChild(panel);
  });

  $("#closeCharModal").onclick = () => $("#characterModal").close();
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
    ? `Wyświetlono ${filtered.length} z ${sessions.length} sesji`
    : "0 nagranych sesji · przed Sesją Zero";

  const listHost = $("#chronicleList");
  listHost.replaceChildren();

  if (!sessions.length) {
    const empty = el("section", "glass-panel chronicle-empty-card");
    const acts = state.content?.status?.acts || [];
    empty.innerHTML = `
      <h3>Kronika oczekuje na pierwszą sesję</h3>
      <p>Po rozpoczęciu rozgrywki pojawią się tu zapisy wydarzeń oraz nagrania wideo z kolejnych aktów:</p>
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
    group.innerHTML = `<div class="chapter-group__head"><span class="chapter-group__badge">AKT ${esc(ch.number)}</span><h3>${esc(ch.title)}</h3></div>`;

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
          chip.style.setProperty("--tag-color", cat?.color || "#d8ff4b");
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
            const link = el("a", "spring-btn spring-btn--sm", `${v.label || "Nagranie"} ↗`);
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
    const btn = el("button", "lore-cat-btn", `${cat.glyph || "◫"} ${cat.label}`);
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
        <div class="tension-bar"><div class="tension-bar__fill" style="transform:scaleX(${(Number(t.percent) || 0) / 100})"></div></div>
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
  initRouter();
  initHeroParallax();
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
  } catch (err) {
    console.error("Błąd ładowania danych Bereft:", err);
  }
}

bootstrap();
