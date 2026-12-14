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

const STORAGE_KEY_CHRONICLE = "curse-of-strahd.chronicle.v1";

const state = {
  manifest: null,
  content: null,
  chronicle: null,
  lore: null,
  characters: [],
  activeSection: "intro",
  pcFilter: "all",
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

function activateSection(nextId) {
  const targetId = sectionIds.includes(nextId) ? nextId : "intro";
  state.activeSection = targetId;
  $$("[data-page-section]").forEach((sec) => {
    const active = sec.id === targetId;
    sec.hidden = !active;
    sec.classList.toggle("is-active", active);
  });
  $$(".folio-tab").forEach((btn) => {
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

/* ===== 01. INTRO ===== */
function renderIntro() {
  const { campaign, dossier } = state.content;
  $("#heroLead").textContent = campaign.lead;
  $("#introTitle").innerHTML = `<span class="ink-highlight">${esc(campaign.introTitle)}</span>`;
  $("#introCopy").innerHTML = (campaign.introParagraphs || []).map((p) => `<p>${esc(p)}</p>`).join("");
  $("#dossierList").innerHTML = (dossier || [])
    .map((d) => `<div><dt>${esc(d.label)}</dt><dd>${esc(d.value)}</dd></div>`)
    .join("");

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
    .map((item) => `<div class="pillar-caption"><h4>${esc(item.heading)}</h4><p>${esc(item.caption)}</p></div>`)
    .join("");
}

/* ===== 02. POSTACI ===== */
function openCharacterModal(ch) {
  $("#modalCharImg").src = ch.portrait;
  $("#modalCharImg").alt = ch.name;
  $("#modalCharStatus").textContent = ch.status;
  $("#modalCharMeta").textContent = `GRACZ: ${ch.player} · ${ch.polishRace} · ${ch.polishClass}`;
  $("#modalCharName").textContent = ch.name;
  $("#modalCharRole").textContent = ch.role;
  $("#modalCharNote").textContent = ch.note;

  $("#modalCharToNotes").onclick = () => {
    $("#characterModal").close();
    history.pushState(null, "", "#notatki");
    activateSection("notatki");
  };

  $("#characterModal").showModal();
}

function renderPcLedger() {
  const filtered = state.characters.filter((c) => state.pcFilter === "all" || c.status === state.pcFilter);
  $("#pcCounter").textContent = `Wyświetlono ${filtered.length} z ${state.characters.length} bohaterów`;

  $$(".ledger-filter").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.pcFilter === state.pcFilter));
  });

  const host = $("#pcLedger");
  host.replaceChildren();
  filtered.forEach((ch) => {
    const btn = el("button", "roster-row");
    btn.type = "button";
    btn.innerHTML = `
      <div class="roster-row__head">
        <img src="${esc(ch.portrait)}" alt="${esc(ch.name)}" loading="lazy" />
        <div>
          <h4>${esc(ch.name)}</h4>
          <div class="roster-row__meta">${esc(ch.polishClass)} · Gracz: ${esc(ch.player)}</div>
          <span class="roster-row__status">${esc(ch.status)}</span>
        </div>
      </div>
      <p>${esc(ch.note)}</p>`;
    btn.onclick = () => openCharacterModal(ch);
    host.appendChild(btn);
  });
}

function renderPostaciAccordion() {
  const host = $("#pcAccordion");
  host.replaceChildren();
  state.characters.forEach((ch) => {
    const panel = el("button", "h-accordion__panel");
    panel.type = "button";
    panel.style.setProperty("--acc-bg", ch.accent || "#231e1f");
    panel.style.backgroundImage = `url('${ch.portrait}')`;
    const heading = el("span", "h-accordion__heading", ch.name);
    panel.appendChild(heading);
    panel.onclick = () => openCharacterModal(ch);
    host.appendChild(panel);
  });
}

function initPostaci() {
  renderPostaciAccordion();
  renderPcLedger();
  $$(".ledger-filter").forEach((btn) => {
    btn.onclick = () => {
      state.pcFilter = btn.dataset.pcFilter || "all";
      renderPcLedger();
    };
  });
  $("#closeCharModal").onclick = () => $("#characterModal").close();
}

/* ===== 03. KRONIKA (42 sessions preserved) ===== */
function getChronicleData() {
  return readStorage(STORAGE_KEY_CHRONICLE, null) || state.chronicle;
}

function saveChronicleData(chr) {
  state.chronicle = chr;
  writeStorage(STORAGE_KEY_CHRONICLE, chr);
}

function populateArchivistSelects(chr) {
  $("#archNewChapter").innerHTML = (chr.chapters || []).map((c) => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join("");
  $("#archTagCategory").innerHTML = (chr.tagCategories || []).map((c) => `<option value="${esc(c.id)}">${esc(c.glyph)} ${esc(c.label)}</option>`).join("");

  const sessions = chr.sessions || [];
  const sessOpts = sessions.map((s) => `<option value="${s.sessionNumber}">Sesja ${String(s.sessionNumber).padStart(2, "0")} — ${esc(s.title)}</option>`).join("");
  $("#archSessionSelect").innerHTML = sessOpts;
  $("#archYtSessionSelect").innerHTML = sessOpts;
  $("#archNewNum").value = String(sessions.length);
}

function renderChronicle() {
  const chr = getChronicleData();
  if (!chr) return;

  $("#chronicleDesc").textContent = chr.description || "";
  if (chr.playlistUrl) $("#chroniclePlaylistBtn").href = chr.playlistUrl;
  populateArchivistSelects(chr);

  const sessions = chr.sessions || [];
  const chapters = chr.chapters || [];
  const catMap = new Map((chr.tagCategories || []).map((c) => [c.id, c]));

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
      const hay = [String(s.sessionNumber), s.title, s.description, ...(s.tags || []).map((t) => t.label)].join(" ").toLocaleLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const hasFilters = Boolean(q || state.chronicleFilters.chapterId !== "all" || state.chronicleFilters.tagCategory !== "all" || state.chronicleFilters.tagLabel);
  $("#clearChronicleFilters").hidden = !hasFilters;
  $("#chronicleCounter").textContent = `Wyświetlono ${filtered.length} z ${sessions.length} sesji`;

  const listHost = $("#chronicleList");
  listHost.replaceChildren();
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
        chip.style.setProperty("--tag-color", cat?.color || "#8f1926");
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
            const link = el("a", "press-btn press-btn--sm", `${v.label || "Nagranie"} ↗`);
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
    const num = Number($("#archNewNum").value);
    const yt = $("#archNewYt").value.trim();
    cur.sessions.push({
      sessionNumber: Number.isFinite(num) ? num : cur.sessions.length,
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
    localStorage.removeItem(STORAGE_KEY_CHRONICLE);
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

  $("#statusRoster").innerHTML = state.characters
    .map((ch) => `<li><div><strong>${esc(ch.name)}</strong> · ${esc(ch.polishClass)} (${esc(ch.player)})</div><span>${esc(ch.status)}</span></li>`)
    .join("");

  $("#statusActs").innerHTML = (st.acts || [])
    .map(
      (a) => `
      <div class="act-row">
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
  try {
    const [manifest, content, chronicle, lore, globalChars] = await Promise.all([
      fetchJson("./manifest.json"),
      fetchJson("./content.json"),
      fetchJson("./chronicle.json"),
      fetchJson("./lore.json"),
      fetchJson("/core/data/characters.json")
    ]);
    state.manifest = manifest;
    state.content = content;
    state.chronicle = chronicle;
    state.lore = lore;

    const charList = Array.isArray(globalChars) ? globalChars : globalChars.characters || [];
    const byId = new Map(charList.map((c) => [c.id, c]));
    state.characters = (content.characters || []).map((cfg) => {
      const rec = byId.get(cfg.id) || {};
      return {
        ...cfg,
        name: rec.character || cfg.id,
        player: rec.player || "—",
        portrait: rec.portrait || "",
        status: rec.status || "Nieznana"
      };
    });

    renderIntro();
    initPostaci();
    initKronika();
    initLore();
    renderStatus();
  } catch (err) {
    console.error("Błąd ładowania danych Curse of Strahd:", err);
  }
}

bootstrap();
