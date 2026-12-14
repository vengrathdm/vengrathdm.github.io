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
  trialIndex: 0,
  trialMode: "hypothesis",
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

function activateSection(nextId) {
  const targetId = sectionIds.includes(nextId) ? nextId : "intro";
  state.activeSection = targetId;
  $$("[data-page-section]").forEach((sec) => {
    const active = sec.id === targetId;
    sec.hidden = !active;
    sec.classList.toggle("is-active", active);
  });
  $$(".dock-tab").forEach((btn) => {
    if (btn.dataset.go === targetId) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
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

  const initial = location.hash.replace("#", "").toLowerCase();
  activateSection(sectionIds.includes(initial) ? initial : "intro");
}

/* ===== Subtle Basalt & Mist WebAudio Atmosphere ===== */
function initAmbientAudio() {
  const btn = $("#ambientToggle");
  if (!btn) return;
  let ctx = null;
  let gainNode = null;
  let active = false;

  btn.onclick = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!ctx) {
      ctx = new AudioCtx();
      gainNode = ctx.createGain();
      gainNode.gain.value = 0.0;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 180;

      const osc1 = ctx.createOscillator();
      osc1.type = "sawtooth";
      osc1.frequency.value = 55;
      const osc2 = ctx.createOscillator();
      osc2.type = "triangle";
      osc2.frequency.value = 82.4;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc1.start();
      osc2.start();
    }

    if (ctx.state === "suspended") ctx.resume();
    active = !active;
    gainNode.gain.setTargetAtTime(active ? 0.045 : 0.0, ctx.currentTime, 0.45);
    btn.setAttribute("aria-pressed", String(active));
  };
}

/* ===== 01. INTRO ===== */
function renderTrialConsole() {
  const trials = state.content?.curseTrials || [];
  if (!trials.length) return;
  const trial = trials[state.trialIndex] || trials[0];

  const tabsHost = $("#trialTabs");
  tabsHost.replaceChildren();
  trials.forEach((tr, idx) => {
    const b = el("button", "trial-tab", `${tr.code} · ${tr.title}`);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(idx === state.trialIndex));
    b.onclick = () => {
      state.trialIndex = idx;
      renderTrialConsole();
    };
    tabsHost.appendChild(b);
  });

  $("#trialModeHypothesis").setAttribute("aria-pressed", String(state.trialMode === "hypothesis"));
  $("#trialModeCatastrophe").setAttribute("aria-pressed", String(state.trialMode === "catastrophe"));

  const out = $("#trialReadout");
  if (state.trialMode === "hypothesis") {
    const t = trial.telemetry;
    out.innerHTML = `
      <div class="trial-readout__meta">
        <span>${esc(t.coord)}</span>
        <span>${esc(t.status)}</span>
      </div>
      <h3>${esc(trial.title)}</h3>
      <p>${esc(t.hypothesis)}</p>
      <ul class="trial-readings">${(t.readings || []).map((r) => `<li>${esc(r)}</li>`).join("")}</ul>`;
  } else {
    const c = trial.catastrophe;
    out.innerHTML = `
      <div class="trial-readout__meta">
        <span>${esc(c.taboo)}</span>
        <span>PAMIĘĆ PLEMIENIA</span>
      </div>
      <h3>${esc(trial.title)}</h3>
      <p>${esc(c.outcome)}</p>
      <div class="trial-scar">${esc(c.scar)}</div>`;
  }
}

function renderIntro() {
  const { campaign, dossier } = state.content;
  $("#heroKicker").textContent = campaign.kicker;
  $("#heroLead").textContent = campaign.heroLead;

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
    .map((item) => `<div class="strata-caption"><h4>${esc(item.heading)}</h4><p>${esc(item.caption)}</p></div>`)
    .join("");

  $("#pillarsGrid").innerHTML = (campaign.pillars || [])
    .map(
      (p) => `
      <article class="pillar-stone">
        <div class="pillar-stone__tag">${esc(p.tag)}</div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.body)}</p>
      </article>`
    )
    .join("");

  $("#dossierList").innerHTML = (dossier || [])
    .map((d) => `<div><dt>${esc(d.label)}</dt><dd>${esc(d.value)}</dd></div>`)
    .join("");

  $("#trialModeHypothesis").onclick = () => {
    state.trialMode = "hypothesis";
    renderTrialConsole();
  };
  $("#trialModeCatastrophe").onclick = () => {
    state.trialMode = "catastrophe";
    renderTrialConsole();
  };
  renderTrialConsole();
}

/* ===== 02. POSTACI ===== */
function openCharacterModal(item, isArchetype = true) {
  const img = $("#modalCharImg");
  img.src = item.image || item.portrait || "./res/graphics/hero-tor-o-gon.jpg";
  img.alt = item.title || item.name || "";

  $("#modalCharMeta").textContent = isArchetype ? "ARCHETYP POCHODZENIA · SESJA ZERO" : `${item.race || ""} · ${item.status || ""}`;
  $("#modalCharName").textContent = item.title || item.name || "";
  $("#modalCharRole").textContent = item.role || "";

  const bioEl = $("#modalCharBio");
  if (isArchetype) {
    bioEl.innerHTML = `
      <p>${esc(item.hook)}</p>
      <p><strong>Wyposażenie neolityczne:</strong> ${esc(item.equipment)}</p>`;
    $("#modalCharRelation").textContent = `Relacja z Tor-O-Gonem: ${item.relationToLord || ""}`;
  } else {
    bioEl.innerHTML = `<p>${esc(item.bio || item.note || "")}</p>`;
    $("#modalCharRelation").textContent = item.relation ? `Więź z doliną: ${item.relation}` : "";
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
      "Kampania oczekuje na Sesję Zero — drużyna graczy nie została jeszcze powołana. Poniżej przedstawiono cztery możliwe archetypy wejścia w świat doliny.";
    const notice = el("section", "monolith-panel pc-empty-panel");
    notice.innerHTML = `
      <h3>Drużyna oczekuje na powołanie</h3>
      <p>Po ustaleniu składu na Sesji Zero pojawią się tu karty bohaterów graczy. Na ten moment wybierz jeden z archetypów doliny poniżej, aby zapoznać się z jego rolą i ekwipunkiem.</p>`;
    host.appendChild(notice);
  } else {
    $("#pcRosterLead").textContent = `Powołani bohaterowie wyprawy (${chars.length}).`;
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
    panel.style.setProperty("--acc-bg", arch.tone || "#17191a");
    panel.style.backgroundImage = `url('${arch.image}')`;
    panel.appendChild(el("span", "h-accordion__heading", arch.title));
    panel.onclick = () => openCharacterModal(arch, true);
    accHost.appendChild(panel);
  });

  $("#closeCharModal").onclick = () => $("#characterModal").close();
}

/* ===== 03. KRONIKA (Developer-Managed Archive) ===== */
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
    const empty = el("section", "monolith-panel chronicle-empty-card");
    const acts = state.content?.status?.acts || [];
    empty.innerHTML = `
      <h3>Kronika oczekuje na pierwszą sesję</h3>
      <p>Po rozegraniu Sesji 01 w tym miejscu pojawią się zapisy wydarzeń oraz nagrania wideo uporządkowane według trzech aktów wyprawy:</p>
      <div class="chronicle-empty-acts">
        ${acts
          .map(
            (a) => `
          <div class="chronicle-act-preview">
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

      if ((s.tags || []).length) {
        const tagsWrap = el("div", "chronicle-session__tags");
        s.tags.forEach((t) => {
          const cat = catMap.get(t.category);
          const chip = el("span", "session-tag", `${cat?.glyph || "✦"} ${t.label}`);
          chip.style.setProperty("--tag-color", cat?.color || "#5bc8be");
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
            const link = el("a", "flint-btn flint-btn--sm", `${v.label || "Nagranie"} ↗`);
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
        <div class="tension-bar"><div class="tension-bar__fill" style="width:${Number(t.percent) || 0}%"></div></div>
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
    console.error("Błąd ładowania danych Tor-O-Gon:", err);
  }
}

bootstrap();
