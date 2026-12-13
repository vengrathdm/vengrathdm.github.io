const SECTIONS = ["intro", "postaci", "kronika", "mapa", "notatki", "lore", "status"];
const ARCHIVIST_STORAGE_KEY = "rise-of-tiamat.archivist.v1";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text != null) n.textContent = text;
  return n;
}

async function loadJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Nie udało się wczytać ${path} (HTTP ${res.status}).`);
  return res.json();
}

/* ===== Global State ===== */
let appData = {
  manifest: null,
  content: null,
  chronicleOfficial: null,
  chronicle: null,
  lore: null,
  characters: [],
  achievements: new Map()
};

let currentSection = "intro";
let wipeBusy = false;
let activePlayerClose = null;

const chronicleState = {
  query: "",
  chapterId: "all",
  tagCategory: "all",
  tagLabel: null
};

const loreState = {
  query: "",
  category: "Wszystkie",
  selectedId: null
};

/* ===== 1. Section Router + Scale Transition ===== */
function setIframeVisibility(sectionId) {
  if (sectionId === "mapa") {
    const frame = $("#mapaFrame");
    if (frame && !frame.getAttribute("src")) frame.src = frame.dataset.src;
    frame?.contentWindow?.postMessage({ type: "vengrath:panel-visible" }, "*");
  }
  if (sectionId === "notatki") {
    const frame = $("#notatkiFrame");
    if (frame && !frame.getAttribute("src")) frame.src = frame.dataset.src;
    frame?.contentWindow?.postMessage({ type: "vengrath:panel-visible" }, "*");
  }
}

function applySection(id, pushHash = true) {
  if (!SECTIONS.includes(id)) id = "intro";
  currentSection = id;
  $$("[data-page-section]").forEach((sec) => {
    const active = sec.id === id;
    sec.hidden = !active;
    sec.classList.toggle("is-active", active);
  });
  $$("#navTabs .nav-tab").forEach((btn) => {
    const active = btn.dataset.go === id;
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
  if (pushHash) {
    try {
      history.replaceState(null, "", "#" + id);
    } catch (_) {}
  }
  window.scrollTo(0, 0);
  setIframeVisibility(id);
  if (id === "status") animateStatusMetrics();
}

function navigateTo(id, pushHash = true, instant = false) {
  if (!SECTIONS.includes(id)) id = "intro";
  if (!instant && id === currentSection) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (instant || reduced || wipeBusy) {
    applySection(id, pushHash);
    return;
  }
  wipeBusy = true;
  const wipe = $("#scale-transition");
  wipe.classList.remove("run");
  void wipe.offsetWidth;
  wipe.classList.add("run");
  setTimeout(() => applySection(id, pushHash), 410);
  setTimeout(() => {
    wipeBusy = false;
  }, 960);
}

function initRouter() {
  $$("#navTabs .nav-tab").forEach((btn) => {
    btn.style.setProperty("--tab-accent", btn.dataset.accent || "#d6a756");
    btn.addEventListener("click", () => navigateTo(btn.dataset.go));
  });
  $$("[data-go]").forEach((btn) => {
    if (!btn.classList.contains("nav-tab")) {
      btn.addEventListener("click", () => navigateTo(btn.dataset.go));
    }
  });
  window.addEventListener("hashchange", () => {
    const h = location.hash.slice(1);
    if (SECTIONS.includes(h)) navigateTo(h, false, true);
  });

  const nav = $("#imperialNav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 18);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

/* ===== 2. Hero Compare & Intro Section ===== */
function renderIntro(content) {
  const c = content.campaign;
  $("#heroKicker").textContent = c.kicker;
  $("#heroLead").textContent = c.lead;
  $("#introTitle").textContent = c.introTitle;

  const copyHost = $("#introCopy");
  copyHost.replaceChildren(...(c.introParagraphs || []).map((t) => el("p", "", t)));

  const dossierHost = $("#introDossier");
  dossierHost.replaceChildren(
    ...(c.dossier || []).map(([label, val]) => {
      const row = el("div", "dossier-row");
      const strong = el("strong", label.includes("STATUS") ? "is-victory" : "", val);
      row.append(el("span", "", label), strong);
      return row;
    })
  );

  // Hero before/after comparison slider
  const range = $("#heroCompareRange");
  const box = $("#heroCompareBox");
  const syncCompare = (val) => {
    const clamped = Math.max(0, Math.min(100, Number(val)));
    box.style.setProperty("--compare", clamped + "%");
    range.value = clamped;
  };
  range.addEventListener("input", (e) => syncCompare(e.target.value));
  syncCompare(0);

  // Five Dragon Masks Interactive Wheel
  const masks = c.masks || [];
  const svg = $("#masksWheel");
  const detail = $("#maskDetail");
  let selectedMask = 0;

  function renderMasksWheel() {
    const pts = masks.map((_, i) => {
      const ang = ((i * 72 - 90) * Math.PI) / 180;
      return [260 + Math.cos(ang) * 182, 260 + Math.sin(ang) * 182];
    });
    let pentagon = "";
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const d = pts[(i + 2) % pts.length];
      pentagon += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="rgba(214,167,86,0.45)" stroke-width="1.5"/>`;
      pentagon += `<line x1="${a[0]}" y1="${a[1]}" x2="${d[0]}" y2="${d[1]}" stroke="rgba(214,167,86,0.22)" stroke-width="1"/>`;
    }
    const nodes = masks
      .map((m, i) => {
        const [x, y] = pts[i];
        return `<g class="mask-node ${i === selectedMask ? "is-selected" : ""}" data-mask-idx="${i}" style="--mask-color:${m.color}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${esc(m.name)}">
          <circle class="seal-bg" r="46"/>
          <circle r="36" fill="none" stroke="${m.color}" stroke-opacity="0.5" stroke-dasharray="3 5"/>
          <text y="-2" style="fill:${m.color};font-size:18px">❖</text>
          <text y="16" style="font-size:11px">${esc(m.name.split(" ")[0].toUpperCase())}</text>
        </g>`;
      })
      .join("");

    svg.innerHTML = `
      <g class="wheel-spin">
        <circle cx="260" cy="260" r="244" fill="none" stroke="rgba(214,167,86,0.26)" stroke-dasharray="3 9"/>
        <circle cx="260" cy="260" r="226" fill="none" stroke="rgba(184,41,39,0.35)"/>
      </g>
      <circle cx="260" cy="260" r="70" fill="rgba(19,13,14,0.92)" stroke="#d6a756" stroke-width="2"/>
      <text x="260" y="253" text-anchor="middle" fill="#f0cb78" font-family="Cinzel,serif" font-size="14" font-weight="700">KORONA</text>
      <text x="260" y="274" text-anchor="middle" fill="#d8c7b0" font-family="Cinzel,serif" font-size="12">TIAMAT</text>
      ${pentagon}${nodes}`;

    svg.querySelectorAll(".mask-node").forEach((g) => {
      const pick = () => {
        selectedMask = Number(g.dataset.maskIdx);
        renderMasksWheel();
      };
      g.addEventListener("click", pick);
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pick();
        }
      });
    });

    const m = masks[selectedMask];
    if (m) {
      detail.style.setProperty("--mask-color", m.color);
      detail.style.setProperty("--mask-glow", m.glow);
      detail.innerHTML = `
        <div class="mask-detail__aspect">${esc(m.aspect)}</div>
        <h3>${esc(m.name)}</h3>
        <div class="mask-detail__meta">
          <div><strong>Nosiciel Purpury:</strong> ${esc(m.bearer)}</div>
          <div><strong>Domena:</strong> ${esc(m.domain)}</div>
        </div>
        <p>${esc(m.summary)}</p>
        <span class="mask-detail__status">${esc(m.status)}</span>`;
    }
  }
  renderMasksWheel();

  // Four Pillars
  $("#pillarsGrid").innerHTML = (c.pillars || [])
    .map(
      (p) => `<article class="pillar-card">
        <div class="pillar-card__num">${esc(p.number)}</div>
        <div class="pillar-card__tag">${esc(p.tag)}</div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.text)}</p>
      </article>`
    )
    .join("");
}

/* ===== 3. Postaci Section + Modal ===== */
function translateList(items, dict) {
  return (items || []).map((x) => dict?.[x] || x).join(", ");
}

function renderCharacters(content) {
  const cfg = content.characters;
  $("#charactersKicker").textContent = cfg.kicker;
  $("#charactersTitle").textContent = cfg.title;
  $("#charactersDescription").textContent = cfg.description;

  const gallery = $("#partyGallery");
  gallery.replaceChildren();

  appData.characters.forEach((char, idx) => {
    const role = cfg.roles?.[char.id] || "";
    const classesPl = translateList(char.classes, cfg.classTranslations);
    const racePl = cfg.raceTranslations?.[char.race] || char.race;
    const badges = (char.achievementIds || [])
      .map((id) => appData.achievements.get(id))
      .filter(Boolean);

    const card = el("button", "hero-card-pc ornament-box");
    card.type = "button";
    card.setAttribute("aria-label", `Otwórz kartę bohatera ${char.character}`);
    card.innerHTML = `
      <div class="hero-card-pc__portrait">
        <div class="hero-card-pc__badges">
          ${badges.map((a) => `<span class="pc-badge" title="${esc(a.name)}">${esc(a.icon || "✦")}</span>`).join("")}
        </div>
        <img src="${esc(char.portrait)}" alt="Portret ${esc(char.character)}" loading="lazy" />
        <span class="hero-card-pc__status">${esc(char.status)}</span>
      </div>
      <div class="hero-card-pc__body">
        <span class="hero-card-pc__player">№ 0${idx + 1} · GRACZ: ${esc(char.player)}</span>
        <h3>${esc(char.character)}</h3>
        <p class="hero-card-pc__role">${esc(role)}</p>
        <div class="hero-card-pc__meta">
          <span>${esc(classesPl)}</span>
          <span>${esc(racePl)}</span>
          <span>${badges.length} odznaczeń</span>
        </div>
      </div>`;

    card.addEventListener("pointermove", (e) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateY(-4px)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
    card.addEventListener("click", () => openCharacterModal(char, classesPl, racePl, role, badges));
    gallery.appendChild(card);
  });
}

function openCharacterModal(char, classesPl, racePl, role, badges) {
  const dlg = $("#characterModal");
  $("#modalCharImg").src = char.portrait;
  $("#modalCharImg").alt = `Portret ${char.character}`;
  $("#modalCharStatus").textContent = char.status;
  $("#modalCharMeta").textContent = `GRACZ: ${char.player} · ${classesPl.toUpperCase()} · ${racePl.toUpperCase()}`;
  $("#modalCharName").textContent = char.character;
  $("#modalCharRole").textContent = role;
  $("#modalCharTags").innerHTML = `<span>${esc(classesPl)}</span><span>${esc(racePl)}</span><span>${esc(char.status)}</span>`;

  $("#modalCharAchievements").innerHTML = badges.length
    ? badges
        .map((a) => `<div class="ach-row"><span>${esc(a.icon || "✦")}</span><div><strong>${esc(a.name)}</strong> — ${esc(a.description)}</div></div>`)
        .join("")
    : `<div class="ach-row"><span>✦</span><div>Brak przypisanych odznaczeń.</div></div>`;

  $("#modalCharHistory").textContent =
    char.history && char.history !== "Brak zapisków."
      ? char.history
      : "W archiwum drużyny nie zachowano pisemnego życiorysu tej postaci z czasu przed wyruszeniem przeciw Kultowi Smoka.";

  $("#modalCharToNotes").onclick = () => {
    dlg.close();
    jumpToNotesEntity(char.character);
  };
  dlg.showModal();
}

$("#closeCharModal")?.addEventListener("click", () => $("#characterModal").close());
$("#characterModal")?.addEventListener("click", (e) => {
  if (e.target === $("#characterModal")) $("#characterModal").close();
});

/* ===== 4. Kronika Section + Archivist Mode ===== */
function ytTarget(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") return { videoId: u.pathname.split("/").filter(Boolean)[0] };
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const videoId = u.searchParams.get("v") || u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
      const playlistId = u.searchParams.get("list");
      if (videoId) return { videoId, playlistId };
      if (playlistId) return { playlistId };
    }
  } catch (_) {}
  return null;
}

function loadChronicleWithDraft(official) {
  try {
    const saved = localStorage.getItem(ARCHIVIST_STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (_) {}
  return JSON.parse(JSON.stringify(official));
}

function saveChronicleDraft() {
  try {
    localStorage.setItem(ARCHIVIST_STORAGE_KEY, JSON.stringify(appData.chronicle));
  } catch (_) {}
}

function highlightMatch(text, query) {
  const safe = esc(text);
  if (!query) return safe;
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return safe.replace(new RegExp(`(${escapedQuery})`, "gi"), "<mark>$1</mark>");
}

function renderChronicle() {
  const chr = appData.chronicle;
  if (!chr) return;
  $("#chronicleKicker").textContent = chr.kicker || "ARCHIWUM SESJI · 03";
  $("#chronicleTitle").textContent = chr.title || "Kronika Wyprawy";
  $("#chronicleDescription").textContent = chr.description || "";
  $("#chroniclePlaylistLink").href = chr.playlistUrl || "#";

  const catMap = new Map((chr.tagCategories || []).map((c) => [c.id, c]));
  const chapters = chr.chapters || [];
  const sessions = chr.sessions || [];

  // Chapter Pills
  const chHost = $("#chapterPills");
  chHost.replaceChildren();
  const allBtn = el("button", "chapter-pill", `Wszystkie (${sessions.length})`);
  allBtn.type = "button";
  allBtn.setAttribute("aria-pressed", String(chronicleState.chapterId === "all"));
  allBtn.onclick = () => {
    chronicleState.chapterId = "all";
    renderChronicle();
  };
  chHost.appendChild(allBtn);

  chapters.forEach((ch) => {
    const cnt = sessions.filter((s) => s.chapterId === ch.id).length;
    const b = el("button", "chapter-pill", `Rozdział ${ch.number} (${cnt})`);
    b.type = "button";
    b.style.setProperty("--pill-color", ch.color || "#d6a756");
    b.setAttribute("aria-pressed", String(chronicleState.chapterId === ch.id));
    b.onclick = () => {
      chronicleState.chapterId = chronicleState.chapterId === ch.id ? "all" : ch.id;
      renderChronicle();
    };
    chHost.appendChild(b);
  });

  // Tag Category Tabs
  const catHost = $("#tagCategoryTabs");
  catHost.replaceChildren();
  const allCat = el("button", "tag-cat-tab", "Wszystkie kategorie tagów");
  allCat.type = "button";
  allCat.setAttribute("aria-pressed", String(chronicleState.tagCategory === "all"));
  allCat.onclick = () => {
    chronicleState.tagCategory = "all";
    chronicleState.tagLabel = null;
    renderChronicle();
  };
  catHost.appendChild(allCat);

  (chr.tagCategories || []).forEach((cat) => {
    const b = el("button", "tag-cat-tab", `${cat.icon} ${cat.label}`);
    b.type = "button";
    b.style.setProperty("--pill-color", cat.color);
    b.setAttribute("aria-pressed", String(chronicleState.tagCategory === cat.id));
    b.onclick = () => {
      chronicleState.tagCategory = chronicleState.tagCategory === cat.id ? "all" : cat.id;
      chronicleState.tagLabel = null;
      renderChronicle();
    };
    catHost.appendChild(b);
  });

  // Tag Cloud (unique tags matching active category)
  const tagMap = new Map();
  sessions.forEach((s) => {
    (s.tags || []).forEach((t) => {
      if (chronicleState.tagCategory !== "all" && t.category !== chronicleState.tagCategory) return;
      const key = `${t.category}|${t.label}`;
      tagMap.set(key, (tagMap.get(key) || 0) + 1);
    });
  });
  const tagCloud = $("#tagCloud");
  tagCloud.replaceChildren();
  [...tagMap.entries()].forEach(([key, count]) => {
    const [catId, label] = key.split("|");
    const cat = catMap.get(catId);
    const b = el("button", "tag-filter-pill", `${cat?.icon || "✦"} ${label} (${count})`);
    b.type = "button";
    b.style.setProperty("--pill-color", cat?.color || "#d6a756");
    b.setAttribute("aria-pressed", String(chronicleState.tagLabel === label));
    b.onclick = () => {
      chronicleState.tagLabel = chronicleState.tagLabel === label ? null : label;
      renderChronicle();
    };
    tagCloud.appendChild(b);
  });

  // Filter Sessions
  const q = chronicleState.query.trim().toLocaleLowerCase();
  const filtered = sessions.filter((s) => {
    if (chronicleState.chapterId !== "all" && s.chapterId !== chronicleState.chapterId) return false;
    if (chronicleState.tagCategory !== "all" && !(s.tags || []).some((t) => t.category === chronicleState.tagCategory)) return false;
    if (chronicleState.tagLabel && !(s.tags || []).some((t) => t.label === chronicleState.tagLabel)) return false;
    if (q) {
      const hay = [s.title, s.description, ...(s.tags || []).map((t) => t.label)].join(" ").toLocaleLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const hasFilters = Boolean(q || chronicleState.chapterId !== "all" || chronicleState.tagCategory !== "all" || chronicleState.tagLabel);
  $("#clearChronicleFilters").hidden = !hasFilters;
  $("#chronicleCounter").textContent = `Wyświetlono ${filtered.length} z ${sessions.length} sesji`;

  // Session Jump Strip
  const jumpHost = $("#sessionJumpStrip");
  jumpHost.replaceChildren();
  const visibleNums = new Set(filtered.map((s) => s.sessionNumber));
  sessions.forEach((s) => {
    const numStr = String(s.sessionNumber).padStart(2, "0");
    const btn = el("button", "jump-num" + (visibleNums.has(s.sessionNumber) ? "" : " is-dim"), numStr);
    btn.type = "button";
    btn.title = s.title;
    btn.onclick = () => {
      const target = document.getElementById("session-card-" + s.sessionNumber);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    jumpHost.appendChild(btn);
  });

  // Render Grouped by Chapters
  const listHost = $("#chronicleList");
  listHost.replaceChildren();

  if (!filtered.length) {
    listHost.innerHTML = `<div class="imperial-card" style="padding:36px;text-align:center;color:var(--text-3)">Brak sesji spełniających wybrane kryteria wyszukiwania.</div>`;
    populateArchivistSelects();
    return;
  }

  const archivistOpen = !$("#archivistPanel").hidden;
  chapters.forEach((ch) => {
    const groupSessions = filtered.filter((s) => s.chapterId === ch.id);
    if (!groupSessions.length) return;

    const group = el("section", "chapter-group");
    group.style.setProperty("--chapter-color", ch.color || "#d6a756");
    group.innerHTML = `
      <header class="chapter-group__head">
        <span class="chapter-group__badge">ROZDZIAŁ ${esc(ch.number)}</span>
        <div>
          <h3>${esc(ch.title)}</h3>
          <p>${esc(ch.subtitle)}</p>
        </div>
      </header>`;

    groupSessions.forEach((s) => {
      const numStr = String(s.sessionNumber).padStart(2, "0");
      const card = el("article", "chronicle-session");
      card.id = "session-card-" + s.sessionNumber;

      const head = el("div", "chronicle-session__head");
      head.tabIndex = 0;
      head.setAttribute("role", "button");
      head.setAttribute("aria-expanded", "false");

      const numSpan = el("span", "chronicle-session__num", numStr);
      const infoWrap = el("div");
      const titleEl = el("div", "chronicle-session__title");
      titleEl.innerHTML = highlightMatch(s.title, q);
      infoWrap.appendChild(titleEl);

      const tagsWrap = el("div", "chronicle-session__tags");
      (s.tags || []).forEach((t, tIdx) => {
        const cat = catMap.get(t.category);
        const chip = el("span", "session-tag");
        chip.style.setProperty("--tag-color", cat?.color || "#d6a756");
        chip.textContent = `${cat?.icon || "✦"} ${t.label}`;
        chip.title = `Filtruj po tagu: ${t.label} (${cat?.label || t.category})`;
        chip.addEventListener("click", (e) => {
          e.stopPropagation();
          chronicleState.tagCategory = t.category;
          chronicleState.tagLabel = t.label;
          renderChronicle();
        });
        if (archivistOpen) {
          const rm = el("button", "session-tag__remove", "×");
          rm.type = "button";
          rm.title = "Usuń tag z sesji";
          rm.addEventListener("click", (e) => {
            e.stopPropagation();
            s.tags.splice(tIdx, 1);
            saveChronicleDraft();
            renderChronicle();
          });
          chip.appendChild(rm);
        }
        tagsWrap.appendChild(chip);
      });
      infoWrap.appendChild(tagsWrap);

      const actionsWrap = el("div", "chronicle-session__actions");
      actionsWrap.addEventListener("click", (e) => e.stopPropagation());

      const playersWrap = el("div", "inline-player-wrap");
      playersWrap.hidden = true;

      const links = Array.isArray(s.recordings) ? s.recordings : [];
      links.forEach((rec, idx) => {
        const target = ytTarget(rec.url);
        const label = links.length > 1 ? `Odtwórz Część ${idx + 1}` : "Odtwórz nagranie";
        if (target) {
          const playBtn = el("button", "btn-imperial btn-imperial--sm", label);
          playBtn.type = "button";
          playBtn.setAttribute("aria-expanded", "false");

          const panel = el("div", "inline-player");
          panel.hidden = true;
          panel.innerHTML = `
            <div class="inline-player__head">
              <strong>${esc(s.title)}</strong>
              <span>SESJA ${numStr}${links.length > 1 ? " · CZĘŚĆ " + (idx + 1) : ""}</span>
            </div>
            <div class="inline-player__video"></div>
            <div class="inline-player__foot">
              <span>Odtwarzacz YouTube (tryb prywatności)</span>
              <a href="${esc(rec.url)}" target="_blank" rel="noopener noreferrer">Otwórz bezpośrednio w YouTube ↗</a>
            </div>`;
          const videoBox = $(".inline-player__video", panel);

          const close = () => {
            videoBox.replaceChildren();
            panel.hidden = true;
            playersWrap.hidden = playersWrap.querySelectorAll(".inline-player:not([hidden])").length === 0;
            playBtn.setAttribute("aria-expanded", "false");
            playBtn.textContent = label;
            if (activePlayerClose === close) activePlayerClose = null;
          };

          playBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (!panel.hidden) {
              close();
              return;
            }
            if (activePlayerClose) activePlayerClose();
            const iframe = document.createElement("iframe");
            iframe.src = target.videoId
              ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(target.videoId)}?rel=0`
              : `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(target.playlistId)}`;
            iframe.title = s.title;
            iframe.loading = "lazy";
            iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
            iframe.allowFullscreen = true;
            videoBox.replaceChildren(iframe);
            panel.hidden = false;
            playersWrap.hidden = false;
            playBtn.setAttribute("aria-expanded", "true");
            playBtn.textContent = "Zamknij";
            activePlayerClose = close;
          });

          actionsWrap.appendChild(playBtn);
          playersWrap.appendChild(panel);
        }
      });

      const body = el("div", "chronicle-session__body");
      body.hidden = true;
      body.innerHTML = `<p>${highlightMatch(s.description, q)}</p>`;

      const toggleDesc = () => {
        const open = body.hidden;
        body.hidden = !open;
        head.setAttribute("aria-expanded", String(open));
      };
      head.addEventListener("click", toggleDesc);
      head.addEventListener("keydown", (e) => {
        if (e.target === head && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          toggleDesc();
        }
      });

      head.append(numSpan, infoWrap, actionsWrap);
      card.append(head, playersWrap, body);
      group.appendChild(card);
    });

    listHost.appendChild(group);
  });

  populateArchivistSelects();
}

function populateArchivistSelects() {
  const chr = appData.chronicle;
  if (!chr) return;
  const sessionOpts = (chr.sessions || [])
    .map((s) => `<option value="${s.sessionNumber}">Sesja ${String(s.sessionNumber).padStart(2, "0")} — ${esc(s.title)}</option>`)
    .join("");
  $("#archSessionSelect").innerHTML = sessionOpts;
  $("#archMetaSessionSelect").innerHTML = sessionOpts;
  $("#archTagCategory").innerHTML = (chr.tagCategories || [])
    .map((c) => `<option value="${esc(c.id)}">${esc(c.icon)} ${esc(c.label)}</option>`)
    .join("");
  $("#archChapterSelect").innerHTML = (chr.chapters || [])
    .map((ch) => `<option value="${esc(ch.id)}">${esc(ch.title)}</option>`)
    .join("");
}

function initChronicleControls() {
  $("#chronicleSearch").addEventListener("input", (e) => {
    chronicleState.query = e.target.value;
    renderChronicle();
  });
  $("#clearChronicleFilters").addEventListener("click", () => {
    chronicleState.query = "";
    chronicleState.chapterId = "all";
    chronicleState.tagCategory = "all";
    chronicleState.tagLabel = null;
    $("#chronicleSearch").value = "";
    renderChronicle();
  });

  $("#toggleArchivistBtn").addEventListener("click", () => {
    const panel = $("#archivistPanel");
    const open = panel.hidden;
    panel.hidden = !open;
    $("#toggleArchivistBtn").setAttribute("aria-expanded", String(open));
    renderChronicle();
  });

  $("#archivistTagForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const num = Number($("#archSessionSelect").value);
    const cat = $("#archTagCategory").value;
    const label = $("#archTagLabel").value.trim();
    if (!label) return;
    const session = appData.chronicle.sessions.find((s) => s.sessionNumber === num);
    if (!session) return;
    session.tags = session.tags || [];
    if (!session.tags.some((t) => t.category === cat && t.label.toLocaleLowerCase() === label.toLocaleLowerCase())) {
      session.tags.push({ category: cat, label });
    }
    $("#archTagLabel").value = "";
    saveChronicleDraft();
    renderChronicle();
  });

  $("#archivistChapterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const num = Number($("#archMetaSessionSelect").value);
    const chapterId = $("#archChapterSelect").value;
    const extraUrl = $("#archExtraYtUrl").value.trim();
    const session = appData.chronicle.sessions.find((s) => s.sessionNumber === num);
    if (!session) return;
    if (chapterId) session.chapterId = chapterId;
    if (extraUrl) {
      session.recordings = session.recordings || [];
      if (!session.recordings.some((r) => r.url === extraUrl)) {
        session.recordings.push({ url: extraUrl });
      }
      $("#archExtraYtUrl").value = "";
    }
    saveChronicleDraft();
    renderChronicle();
  });

  $("#exportChronicleBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(appData.chronicle, null, 2) + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "chronicle.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  $("#resetChronicleBtn").addEventListener("click", () => {
    localStorage.removeItem(ARCHIVIST_STORAGE_KEY);
    appData.chronicle = JSON.parse(JSON.stringify(appData.chronicleOfficial));
    renderChronicle();
  });
}

/* ===== 5. Lore Wiki ===== */
function renderLore() {
  const lore = appData.lore;
  if (!lore) return;
  const entries = lore.entries || [];
  const cats = ["Wszystkie", ...(lore.categories || [])];

  const catHost = $("#loreCategories");
  catHost.replaceChildren();
  cats.forEach((cat) => {
    const count = cat === "Wszystkie" ? entries.length : entries.filter((e) => e.category === cat).length;
    const b = el("button", "lore-cat-btn");
    b.type = "button";
    b.setAttribute("aria-pressed", String(loreState.category === cat));
    b.innerHTML = `<span>${esc(cat)}</span><small>${count}</small>`;
    b.onclick = () => {
      loreState.category = cat;
      renderLore();
    };
    catHost.appendChild(b);
  });

  const q = loreState.query.trim().toLocaleLowerCase();
  const filtered = entries.filter((e) => {
    if (loreState.category !== "Wszystkie" && e.category !== loreState.category) return false;
    if (q) {
      const hay = [e.title, e.subtitle, e.category, ...(e.paragraphs || [])].join(" ").toLocaleLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  $("#loreCount").textContent = String(filtered.length);
  const idxHost = $("#loreIndexList");
  idxHost.replaceChildren();

  if (!filtered.length) {
    idxHost.innerHTML = `<li style="padding:14px;color:var(--text-3)">Brak wpisów dla podanego filtra.</li>`;
    $("#loreSheet").innerHTML = `<p style="color:var(--text-3)">Wybierz inną kategorię lub wyczyść wyszukiwanie.</p>`;
    return;
  }

  if (!filtered.some((e) => e.id === loreState.selectedId)) {
    loreState.selectedId = filtered[0].id;
  }

  filtered.forEach((entry) => {
    const li = el("li");
    const btn = el("button", "lore-index__btn");
    btn.type = "button";
    btn.style.setProperty("--entry-accent", entry.accent || "#d6a756");
    btn.setAttribute("aria-selected", String(entry.id === loreState.selectedId));
    btn.innerHTML = `<small>${esc(entry.code)} · ${esc(entry.category)}</small><strong>${esc(entry.title)}</strong>`;
    btn.onclick = () => {
      loreState.selectedId = entry.id;
      renderLore();
    };
    li.appendChild(btn);
    idxHost.appendChild(li);
  });

  const active = filtered.find((e) => e.id === loreState.selectedId) || filtered[0];
  const sheet = $("#loreSheet");
  sheet.style.setProperty("--entry-accent", active.accent || "#d6a756");
  const entryById = new Map(entries.map((e) => [e.id, e]));

  const crossLabels = {
    mapa: "Pokaż lokację na Mapie Wybrzeża Mieczy",
    notatki: "Znajdź w Sieci Powiązań",
    kronika: "Szukaj powiązanych sesji w Kronice",
    intro: "Otwórz Krąg Masek w Intro",
    status: "Zobacz bilans w Statusie"
  };

  sheet.innerHTML = `
    ${active.banner ? `<img class="lore-sheet__banner" src="${esc(active.banner)}" alt="${esc(active.title)}" />` : ""}
    <div class="lore-sheet__code">${esc(active.code)} · ${esc(active.category)}</div>
    <h3>${esc(active.title)}</h3>
    <p class="lore-sheet__sub">${esc(active.subtitle)}</p>
    ${active.quote ? `<blockquote class="lore-sheet__quote">„${esc(active.quote)}”</blockquote>` : ""}
    ${
      active.facts?.length
        ? `<div class="lore-facts">${active.facts
            .map(([k, v]) => `<div class="lore-fact"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`)
            .join("")}</div>`
        : ""
    }
    <div class="lore-sheet__body">${(active.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("")}</div>
    ${
      active.relatedIds?.length
        ? `<div class="lore-related"><h4>Powiązane wpisy kompendium</h4><div class="lore-related__links">${active.relatedIds
            .map((rid) => entryById.get(rid))
            .filter(Boolean)
            .map((rel) => `<button type="button" class="btn-imperial btn-imperial--ghost btn-imperial--sm" data-lore-jump="${esc(rel.id)}">${esc(rel.title)}</button>`)
            .join("")}</div></div>`
        : ""
    }
    ${
      active.crossLink
        ? `<div class="lore-cross-link"><button type="button" class="btn-imperial btn-imperial--sm" id="loreCrossBtn">${esc(crossLabels[active.crossLink.section] || "Przejdź do sekcji")}</button></div>`
        : ""
    }`;

  sheet.querySelectorAll("[data-lore-jump]").forEach((b) => {
    b.onclick = () => {
      loreState.category = "Wszystkie";
      loreState.query = "";
      $("#loreSearch").value = "";
      loreState.selectedId = b.dataset.loreJump;
      renderLore();
    };
  });

  $("#loreCrossBtn", sheet)?.addEventListener("click", () => {
    const link = active.crossLink;
    if (link.section === "mapa") jumpToMapPin(link.query);
    else if (link.section === "notatki") jumpToNotesEntity(link.query);
    else if (link.section === "kronika") {
      chronicleState.query = link.query || "";
      $("#chronicleSearch").value = chronicleState.query;
      renderChronicle();
      navigateTo("kronika");
    } else {
      navigateTo(link.section);
    }
  });
}

function initLoreSearch() {
  $("#loreSearch").addEventListener("input", (e) => {
    loreState.query = e.target.value;
    renderLore();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && currentSection === "lore" && document.activeElement?.tagName !== "INPUT") {
      e.preventDefault();
      $("#loreSearch").focus();
    }
  });
}

/* ===== 6. Cross-section Jumps into Iframes ===== */
function jumpToMapPin(query) {
  navigateTo("mapa");
  const frame = $("#mapaFrame");
  const send = () => frame?.contentWindow?.postMessage({ type: "vengrath:focus-pin", query }, "*");
  setTimeout(send, 500);
}

function jumpToNotesEntity(query) {
  navigateTo("notatki");
  const frame = $("#notatkiFrame");
  const send = () => frame?.contentWindow?.postMessage({ type: "vengrath:focus-entity", query }, "*");
  setTimeout(send, 550);
}

/* ===== 7. Status Section ===== */
function renderStatus(content) {
  const st = content.status;
  $("#statusKicker").textContent = st.kicker;
  $("#statusTitle").textContent = st.title;
  $("#statusBannerLabel").textContent = st.bannerLabel;
  $("#statusBannerHeadline").textContent = st.bannerHeadline;
  $("#statusBannerText").textContent = st.bannerText;

  $("#statusMetrics").innerHTML = (st.metrics || [])
    .map((m) => `<div class="metric-box"><strong data-target="${m.value}">0</strong><span>${esc(m.label)}</span></div>`)
    .join("");

  $("#coalitionList").innerHTML = (st.coalition || [])
    .map(
      (f) => `<div class="coalition-item">
        <div class="coalition-item__top"><span>${esc(f.name)}</span><span>${f.power}%</span></div>
        <div class="coalition-item__sub">${esc(f.leader)} · ${esc(f.status)}</div>
        <div class="coalition-bar"><i style="width:${f.power}%;--bar-color:${esc(f.color)}"></i></div>
      </div>`
    )
    .join("");

  const cfg = content.characters;
  $("#statusRoster").innerHTML = appData.characters
    .map((char) => {
      const classesPl = translateList(char.classes, cfg.classTranslations);
      const racePl = cfg.raceTranslations?.[char.race] || char.race;
      return `<li>
        <img src="${esc(char.portrait)}" alt="" loading="lazy" />
        <div><strong>${esc(char.character)}</strong><small>${esc(classesPl)} · ${esc(racePl)} · Gracz: ${esc(char.player)}</small></div>
        <em>${esc(char.status)}</em>
      </li>`;
    })
    .join("");

  const arcsHost = $("#statusArcs");
  arcsHost.innerHTML = (st.arcs || [])
    .map(
      (a) => `<article class="arc-card">
        <span>ROZDZIAŁ ${esc(a.number)} · ${esc(a.sessions)}</span>
        <h4>${esc(a.title)}</h4>
        <p>${esc(a.summary)}</p>
        <button type="button" class="btn-imperial btn-imperial--ghost btn-imperial--sm" data-arc-id="${esc(a.id)}">Otwórz w Kronice</button>
      </article>`
    )
    .join("");

  arcsHost.querySelectorAll("[data-arc-id]").forEach((btn) => {
    btn.onclick = () => {
      chronicleState.chapterId = btn.dataset.arcId;
      chronicleState.query = "";
      chronicleState.tagCategory = "all";
      chronicleState.tagLabel = null;
      renderChronicle();
      navigateTo("kronika");
    };
  });
}

function animateStatusMetrics() {
  $$("#statusMetrics [data-target]").forEach((elNum) => {
    const target = Number(elNum.dataset.target);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      elNum.textContent = String(target);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / 650);
      elNum.textContent = String(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/* ===== 8. Volcanic Embers Canvas & Optional Web Audio Drone ===== */
function startEmbersCanvas() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = $("#embers");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let w = 0;
  let h = 0;
  const particles = Array.from({ length: 42 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1 + Math.random() * 2.2,
    vy: 0.0004 + Math.random() * 0.0008,
    phase: Math.random() * Math.PI * 2,
    gold: Math.random() > 0.45
  }));
  const resize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  function frame(t) {
    ctx.clearRect(0, 0, w, h);
    particles.forEach((p) => {
      p.y -= p.vy;
      if (p.y < -0.02) {
        p.y = 1.02;
        p.x = Math.random();
      }
      const px = (p.x + Math.sin(t / 2200 + p.phase) * 0.015) * w;
      const py = p.y * h;
      const alpha = 0.28 + 0.35 * Math.sin(t / 900 + p.phase);
      ctx.fillStyle = p.gold ? `rgba(240, 203, 120, ${alpha})` : `rgba(214, 59, 47, ${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function initAmbientAudio() {
  const btn = $("#ambientToggle");
  let ctx = null;
  let master = null;
  let active = false;

  btn.addEventListener("click", () => {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 180;
      filter.connect(master);

      [55, 82.41, 110].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = idx === 0 ? 0.45 : 0.22;
        osc.connect(g).connect(filter);
        osc.start();
      });
    }
    if (ctx.state === "suspended") ctx.resume();
    active = !active;
    master.gain.setTargetAtTime(active ? 0.07 : 0, ctx.currentTime, 0.4);
    btn.setAttribute("aria-pressed", String(active));
  });
}

/* ===== 9. Bootstrap ===== */
async function init() {
  initRouter();
  startEmbersCanvas();
  initAmbientAudio();
  initChronicleControls();
  initLoreSearch();

  const [manifest, content, chronicleOfficial, lore, allCharacters, allAchievements] = await Promise.all([
    loadJson("./manifest.json"),
    loadJson("./content.json"),
    loadJson("./chronicle.json"),
    loadJson("./lore.json"),
    loadJson("/core/data/characters.json"),
    loadJson("/core/data/achievements.json")
  ]);

  appData.manifest = manifest;
  appData.content = content;
  appData.chronicleOfficial = chronicleOfficial;
  appData.chronicle = loadChronicleWithDraft(chronicleOfficial);
  appData.lore = lore;

  const charById = new Map(allCharacters.map((c) => [c.id, c]));
  appData.characters = (content.characters?.characterIds || []).map((id) => charById.get(id)).filter(Boolean);
  appData.achievements = new Map(allAchievements.map((a) => [a.id, a]));

  $("#navPlaylist").href = manifest.playlistUrl;
  renderIntro(content);
  renderCharacters(content);
  renderChronicle();
  renderLore();
  renderStatus(content);

  const initialHash = location.hash.slice(1);
  if (SECTIONS.includes(initialHash) && initialHash !== "intro") {
    applySection(initialHash, false);
  }
}

init().catch((err) => {
  console.error("Błąd uruchamiania portalu Rise of Tiamat:", err);
  const msg = el("p", "imperial-card", "Nie udało się wczytać archiwum kampanii Rise of Tiamat. Odśwież stronę.");
  msg.style.cssText = "margin:90px auto;max-width:600px;padding:20px;text-align:center;";
  document.body.prepend(msg);
});
