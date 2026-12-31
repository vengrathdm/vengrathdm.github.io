const SECTIONS = ["intro", "postaci", "kronika"];
const ARCHIVIST_STORAGE_KEY = "heroes-of-baldurs-gate.archivist.v1";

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

const appData = {
  manifest: null,
  content: null,
  chronicleOfficial: null,
  chronicle: null,
  characters: [],
  achievements: new Map()
};

let currentSection = "intro";
let wipeBusy = false;
let activePlayerClose = null;
let statusFilter = "all";

const chronicleState = {
  query: "",
  chapterId: "all",
  tagCategory: "all",
  tagLabel: null
};

/* ===== 1. Section Router + Ink Wipe ===== */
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
    btn.style.setProperty("--tab-accent", btn.dataset.accent || "#c41e16");
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
  if (pushHash) {
    try {
      history.replaceState(null, "", "#" + id);
    } catch (_) {}
  }
  window.scrollTo(0, 0);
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
  const wipe = $("#inkTransition");
  wipe.classList.remove("run");
  void wipe.offsetWidth;
  wipe.classList.add("run");
  setTimeout(() => applySection(id, pushHash), 390);
  setTimeout(() => {
    wipeBusy = false;
  }, 900);
}

function initRouter() {
  $$("#navTabs .nav-tab").forEach((btn) => {
    btn.style.setProperty("--tab-accent", btn.dataset.accent || "#c41e16");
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

  const nav = $("#inkNav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 16);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

/* ===== 2. Intro + Clean Hero Preview + Three Legacies ===== */
function renderIntro(content) {
  const c = content.campaign;
  $("#heroKicker").textContent = c.kicker;
  $("#heroLine1").textContent = c.heroFirstLine || "Bohaterowie";
  $("#heroLine2").textContent = c.heroSecondLine || "Wrót Baldura";
  $("#heroLead").textContent = c.lead;
  $("#introTitle").textContent = c.introTitle;

  const cleanBtn = $("#heroCleanToggle");
  const heroStage = $("#heroStage");
  cleanBtn.addEventListener("click", () => {
    const clean = heroStage.classList.toggle("is-clean");
    cleanBtn.setAttribute("aria-pressed", String(clean));
    cleanBtn.textContent = clean ? "Pokaż panel tytułu" : "Podgląd pełnej grafiki";
  });

  $("#introCopy").replaceChildren(...(c.introParagraphs || []).map((t) => el("p", "", t)));

  $("#introDossier").replaceChildren(
    ...(c.dossier || []).map((rowItem) => {
      const row = el("div", "dossier-row");
      const isAlert = rowItem.label.includes("STATUS");
      row.append(el("span", "", rowItem.label), el("strong", isAlert ? "is-alert" : "", rowItem.value));
      return row;
    })
  );

  // Interactive Legacies
  const legacies = c.legacies || [];
  const tabsHost = $("#legaciesTabs");
  const detailHost = $("#legacyDetail");
  let activeLegacy = 0;

  function renderLegacies() {
    tabsHost.replaceChildren();
    legacies.forEach((leg, i) => {
      const b = el("button", "legacy-tab");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(i === activeLegacy));
      b.style.setProperty("--leg-accent", leg.accent);
      b.innerHTML = `<small>${esc(leg.code)}</small><strong>${esc(leg.title)}</strong>`;
      b.onclick = () => {
        activeLegacy = i;
        renderLegacies();
      };
      tabsHost.appendChild(b);
    });

    const cur = legacies[activeLegacy];
    if (cur) {
      detailHost.dataset.id = cur.id;
      detailHost.style.setProperty("--leg-accent", cur.accent);
      detailHost.innerHTML = `
        <span class="legacy-detail__badge">${esc(cur.badge)}</span>
        <h3>${esc(cur.title)}</h3>
        <div class="legacy-detail__orig">Motyw źródłowy: ${esc(cur.original)}</div>
        <p>${esc(cur.summary)}</p>`;
    }
  }
  renderLegacies();

  // Archive Fragments
  $("#fragmentsGrid").innerHTML = (c.archiveFragments || [])
    .map(
      (f) => `<article class="fragment-card">
        <div class="fragment-card__num">${esc(f.number)}</div>
        <div class="fragment-card__tag">${esc(f.tag)}</div>
        <h3>${esc(f.title)}</h3>
        <p>${esc(f.description)}</p>
      </article>`
    )
    .join("");
}

/* ===== 3. Postaci Section + Status Filter + Modal ===== */
function translateList(items, dict) {
  return (items || []).map((x) => dict?.[x] || x).join(", ");
}

function statusClass(status) {
  if (status === "Martwa") return "is-dead";
  if (status === "Porzucona") return "is-abandoned";
  return "is-retired";
}

function renderCharacters(content) {
  const cfg = content.characters;
  $("#charactersKicker").textContent = cfg.kicker;
  $("#charactersTitle").textContent = cfg.title;
  $("#charactersDescription").textContent = cfg.description;

  const statuses = ["all", "Martwa", "Porzucona", "Wycofana"];
  const labels = { all: "Wszystkie", Martwa: "Poległe", Porzucona: "Porzucone", Wycofana: "Wycofane" };
  const filtersHost = $("#statusFilters");
  filtersHost.replaceChildren();
  statuses.forEach((st) => {
    const count = st === "all" ? appData.characters.length : appData.characters.filter((c) => c.status === st).length;
    const b = el("button", "status-pill", `${labels[st]} (${count})`);
    b.type = "button";
    b.setAttribute("aria-pressed", String(statusFilter === st));
    b.onclick = () => {
      statusFilter = st;
      renderCharacters(content);
    };
    filtersHost.appendChild(b);
  });

  const visibleChars =
    statusFilter === "all" ? appData.characters : appData.characters.filter((c) => c.status === statusFilter);
  $("#rosterSummary").textContent = `Wyświetlono ${visibleChars.length} z ${appData.characters.length} postaci`;

  const gallery = $("#partyGallery");
  gallery.replaceChildren();

  visibleChars.forEach((char, idx) => {
    const classesPl = translateList(char.classes, cfg.classTranslations);
    const racePl = cfg.raceTranslations?.[char.race] || char.race;
    const note = cfg.notes?.[char.id] || "";
    const badges = (char.achievementIds || []).map((id) => appData.achievements.get(id)).filter(Boolean);

    const card = el("button", "pc-card cornered");
    card.type = "button";
    card.dataset.status = char.status || "";
    card.setAttribute("aria-label", `Otwórz akta postaci ${char.character}`);
    card.innerHTML = `
      <div class="pc-card__portrait">
        <div class="pc-card__badges">
          ${badges.map((a) => `<span class="pc-badge" title="${esc(a.name)}">${esc(a.icon || "✦")}</span>`).join("")}
        </div>
        <img src="${esc(char.portrait)}" alt="Portret ${esc(char.character)}" loading="lazy" />
        <span class="pc-card__status ${statusClass(char.status)}">${esc(char.status)}</span>
      </div>
      <div class="pc-card__body">
        <span class="pc-card__player">№ 0${idx + 1} · GRACZ: ${esc(char.player)}</span>
        <h3>${esc(char.character)}</h3>
        <p class="pc-card__note">${esc(note)}</p>
        <div class="pc-card__meta">
          <span>${esc(classesPl)}</span>
          <span>${esc(racePl)}</span>
          <span>${badges.length ? badges.length + " odznaczenie" : "Brak odznaczeń"}</span>
        </div>
      </div>`;

    card.addEventListener("pointermove", (e) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
    card.addEventListener("click", () => openCharacterModal(char, classesPl, racePl, note, badges));
    gallery.appendChild(card);
  });
}

function openCharacterModal(char, classesPl, racePl, note, badges) {
  const dlg = $("#characterModal");
  $("#modalCharImg").src = char.portrait;
  $("#modalCharImg").alt = `Portret ${char.character}`;
  $("#modalCharStatus").textContent = char.status;
  $("#modalCharMeta").textContent = `GRACZ: ${char.player} · ${classesPl.toUpperCase()} · ${racePl.toUpperCase()}`;
  $("#modalCharName").textContent = char.character;
  $("#modalCharTags").innerHTML = `<span>${esc(classesPl)}</span><span>${esc(racePl)}</span><span>${esc(char.status)}</span>`;

  $("#modalCharAchievements").innerHTML = badges.length
    ? badges
        .map((a) => `<div class="ach-row"><span>${esc(a.icon || "✦")}</span><div><strong>${esc(a.name)}</strong> — ${esc(a.description)}</div></div>`)
        .join("")
    : `<div class="ach-row"><span>✦</span><div>Brak przypisanych odznaczeń w Sali Chwały.</div></div>`;

  const historyText =
    char.history && char.history !== "Brak zapisków."
      ? char.history
      : note || "W archiwum nie zachowano dodatkowych zapisków z przebiegu kampanii dla tej postaci.";
  $("#modalCharHistory").textContent = historyText;
  dlg.showModal();
}

$("#closeCharModal")?.addEventListener("click", () => $("#characterModal").close());
$("#characterModal")?.addEventListener("click", (e) => {
  if (e.target === $("#characterModal")) $("#characterModal").close();
});

/* ===== 4. Kronika + Tryb Archiwisty ===== */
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
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return safe.replace(new RegExp(`(${escaped})`, "gi"), "<mark>$1</mark>");
}

function renderChronicle() {
  const chr = appData.chronicle;
  if (!chr) return;
  $("#chronicleKicker").textContent = chr.kicker;
  $("#chronicleTitle").textContent = chr.title;
  $("#chronicleDescription").textContent = chr.description;

  const plBtn = $("#chroniclePlaylistLink");
  if (chr.playlistUrl) {
    plBtn.href = chr.playlistUrl;
    plBtn.hidden = false;
  } else {
    plBtn.hidden = true;
  }

  const sessions = chr.sessions || [];
  const chapters = chr.chapters || [];
  const catMap = new Map((chr.tagCategories || []).map((c) => [c.id, c]));
  const controls = $("#chronicleControls");
  const listHost = $("#chronicleList");

  populateArchivistSelects();

  if (!sessions.length) {
    controls.hidden = true;
    listHost.innerHTML = `
      <div class="ink-card chronicle-empty-box cornered">
        <img src="./res/graphics/gate-seal.svg" alt="" aria-hidden="true" />
        <h3>Brak zachowanych nagrań sesji</h3>
        <p>Kampania Bohaterowie Wrót Baldura była bardzo krótka i zakończyła się nagle. W archiwum źródłowym nie odnotowano linków do nagrań wideo. Jeśli posiadasz zaginione zapiski lub nagrania, możesz je dodać w Trybie Archiwisty.</p>
        <button type="button" class="btn-ink btn-ink--teal btn-ink--sm" id="openArchivistInline">Otwórz Tryb Archiwisty</button>
      </div>`;
    $("#openArchivistInline", listHost)?.addEventListener("click", () => {
      $("#archivistPanel").hidden = false;
      $("#toggleArchivistBtn").setAttribute("aria-expanded", "true");
    });
    return;
  }

  controls.hidden = false;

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
    const b = el("button", "chapter-pill", `${ch.title} (${cnt})`);
    b.type = "button";
    b.style.setProperty("--pill-color", ch.color || "#c41e16");
    b.setAttribute("aria-pressed", String(chronicleState.chapterId === ch.id));
    b.onclick = () => {
      chronicleState.chapterId = chronicleState.chapterId === ch.id ? "all" : ch.id;
      renderChronicle();
    };
    chHost.appendChild(b);
  });

  // Tag Categories & Cloud
  const catHost = $("#tagCategoryTabs");
  catHost.replaceChildren();
  const allCat = el("button", "tag-cat-tab", "Wszystkie kategorie");
  allCat.type = "button";
  allCat.setAttribute("aria-pressed", String(chronicleState.tagCategory === "all"));
  allCat.onclick = () => {
    chronicleState.tagCategory = "all";
    chronicleState.tagLabel = null;
    renderChronicle();
  };
  catHost.appendChild(allCat);

  (chr.tagCategories || []).forEach((cat) => {
    const b = el("button", "tag-cat-tab", `${cat.glyph} ${cat.label}`);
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
    const b = el("button", "tag-filter-pill", `${cat?.glyph || "✦"} ${label} (${count})`);
    b.type = "button";
    b.style.setProperty("--pill-color", cat?.color || "#18b8a4");
    b.setAttribute("aria-pressed", String(chronicleState.tagLabel === label));
    b.onclick = () => {
      chronicleState.tagLabel = chronicleState.tagLabel === label ? null : label;
      renderChronicle();
    };
    tagCloud.appendChild(b);
  });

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

  listHost.replaceChildren();
  const archivistOpen = !$("#archivistPanel").hidden;

  chapters.forEach((ch) => {
    const groupSessions = filtered.filter((s) => s.chapterId === ch.id);
    if (!groupSessions.length) return;
    const group = el("section", "chapter-group");
    group.innerHTML = `<header class="chapter-group__head"><span class="chapter-group__badge">AKT ${esc(ch.number)}</span><h3>${esc(ch.title)}</h3></header>`;

    groupSessions.forEach((s) => {
      const numStr = String(s.sessionNumber).padStart(2, "0");
      const card = el("article", "chronicle-session");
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
        const chip = el("span", "session-tag", `${cat?.glyph || "✦"} ${t.label}`);
        chip.style.setProperty("--tag-color", cat?.color || "#18b8a4");
        chip.onclick = (e) => {
          e.stopPropagation();
          chronicleState.tagCategory = t.category;
          chronicleState.tagLabel = t.label;
          renderChronicle();
        };
        if (archivistOpen) {
          const rm = el("button", "session-tag__remove", "×");
          rm.type = "button";
          rm.onclick = (e) => {
            e.stopPropagation();
            s.tags.splice(tIdx, 1);
            saveChronicleDraft();
            renderChronicle();
          };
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
          const playBtn = el("button", "btn-ink btn-ink--sm", label);
          playBtn.type = "button";
          const panel = el("div", "inline-player");
          panel.hidden = true;
          panel.innerHTML = `
            <div class="inline-player__head"><strong>${esc(s.title)}</strong><span>SESJA ${numStr}</span></div>
            <div class="inline-player__video"></div>
            <div class="inline-player__foot"><span>Odtwarzacz YouTube</span><a href="${esc(rec.url)}" target="_blank" rel="noopener noreferrer">Otwórz w YouTube ↗</a></div>`;
          const videoBox = $(".inline-player__video", panel);
          const close = () => {
            videoBox.replaceChildren();
            panel.hidden = true;
            playersWrap.hidden = true;
            playBtn.textContent = label;
            if (activePlayerClose === close) activePlayerClose = null;
          };
          playBtn.onclick = () => {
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
            iframe.allowFullscreen = true;
            videoBox.replaceChildren(iframe);
            panel.hidden = false;
            playersWrap.hidden = false;
            playBtn.textContent = "Zamknij";
            activePlayerClose = close;
          };
          actionsWrap.appendChild(playBtn);
          playersWrap.appendChild(panel);
        }
      });

      const body = el("div", "chronicle-session__body");
      body.hidden = true;
      body.innerHTML = `<p>${highlightMatch(s.description || "Brak opisu.", q)}</p>`;

      const toggleDesc = () => {
        const open = body.hidden;
        body.hidden = !open;
        head.setAttribute("aria-expanded", String(open));
      };
      head.onclick = toggleDesc;
      head.append(numSpan, infoWrap, actionsWrap);
      card.append(head, playersWrap, body);
      group.appendChild(card);
    });

    listHost.appendChild(group);
  });
}

function populateArchivistSelects() {
  const chr = appData.chronicle;
  if (!chr) return;
  const chaptersOpts = (chr.chapters || []).map((c) => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join("");
  $("#archNewChapter").innerHTML = chaptersOpts;
  $("#archTagCategory").innerHTML = (chr.tagCategories || []).map((c) => `<option value="${esc(c.id)}">${esc(c.glyph)} ${esc(c.label)}</option>`).join("");

  const sessions = chr.sessions || [];
  const sessOpts = sessions.length
    ? sessions.map((s) => `<option value="${s.sessionNumber}">Sesja ${String(s.sessionNumber).padStart(2, "0")} — ${esc(s.title)}</option>`).join("")
    : `<option value="">Najpierw dodaj sesję</option>`;
  $("#archSessionSelect").innerHTML = sessOpts;
  $("#archYtSessionSelect").innerHTML = sessOpts;
  $("#archNewNum").value = String(sessions.length + 1);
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

  $("#archivistSessionForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const num = Number($("#archNewNum").value);
    const chapterId = $("#archNewChapter").value;
    const title = $("#archNewTitle").value.trim();
    const description = $("#archNewDesc").value.trim();
    const yt = $("#archNewYt").value.trim();
    if (!title) return;
    appData.chronicle.sessions.push({
      sessionNumber: num,
      chapterId,
      title,
      description,
      tags: [{ category: "miejsce", label: "Wrota Baldura" }],
      recordings: yt ? [{ url: yt }] : []
    });
    appData.chronicle.sessions.sort((a, b) => a.sessionNumber - b.sessionNumber);
    $("#archNewTitle").value = "";
    $("#archNewDesc").value = "";
    $("#archNewYt").value = "";
    saveChronicleDraft();
    renderChronicle();
  });

  $("#archivistTagForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const num = Number($("#archSessionSelect").value);
    const cat = $("#archTagCategory").value;
    const label = $("#archTagLabel").value.trim();
    const session = appData.chronicle.sessions.find((s) => s.sessionNumber === num);
    if (!session || !label) return;
    session.tags = session.tags || [];
    session.tags.push({ category: cat, label });
    $("#archTagLabel").value = "";
    saveChronicleDraft();
    renderChronicle();
  });

  $("#archivistExtraYtForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const num = Number($("#archYtSessionSelect").value);
    const url = $("#archExtraYtUrl").value.trim();
    const session = appData.chronicle.sessions.find((s) => s.sessionNumber === num);
    if (!session || !url) return;
    session.recordings = session.recordings || [];
    session.recordings.push({ url });
    $("#archExtraYtUrl").value = "";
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

/* ===== 5. Ink & Turquoise Spark Particles + Optional Web Audio ===== */
function startInkCanvas() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = $("#inkCanvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let w = 0;
  let h = 0;
  const dots = Array.from({ length: 34 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.2 + Math.random() * 2.4,
    vy: 0.00035 + Math.random() * 0.0006,
    phase: Math.random() * Math.PI * 2,
    kind: Math.random()
  }));
  const resize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  function frame(t) {
    ctx.clearRect(0, 0, w, h);
    dots.forEach((d) => {
      d.y -= d.vy;
      if (d.y < -0.02) {
        d.y = 1.02;
        d.x = Math.random();
      }
      const px = (d.x + Math.sin(t / 2400 + d.phase) * 0.015) * w;
      const py = d.y * h;
      const alpha = 0.24 + 0.3 * Math.sin(t / 1000 + d.phase);
      ctx.fillStyle =
        d.kind > 0.65
          ? `rgba(24, 184, 164, ${alpha})`
          : d.kind > 0.25
          ? `rgba(196, 30, 22, ${alpha})`
          : `rgba(247, 243, 234, ${alpha * 0.7})`;
      ctx.beginPath();
      ctx.arc(px, py, d.r, 0, Math.PI * 2);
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
  let on = false;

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
      filter.frequency.value = 170;
      filter.connect(master);
      [65.41, 98.0].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? "triangle" : "sine";
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.38 : 0.22;
        osc.connect(g).connect(filter);
        osc.start();
      });
    }
    if (ctx.state === "suspended") ctx.resume();
    on = !on;
    master.gain.setTargetAtTime(on ? 0.055 : 0, ctx.currentTime, 0.35);
    btn.setAttribute("aria-pressed", String(on));
  });
}

/* ===== 6. Bootstrap ===== */
async function init() {
  initRouter();
  startInkCanvas();
  initAmbientAudio();
  initChronicleControls();

  const [manifest, content, allCharacters, allAchievements] = await Promise.all([
    loadJson("./manifest.json"),
    loadJson("./content.json"),
    loadJson("/core/data/characters.json"),
    loadJson("/core/data/achievements.json")
  ]);

  appData.manifest = manifest;
  appData.content = content;
  appData.chronicleOfficial = content.chronicle;
  appData.chronicle = loadChronicleWithDraft(content.chronicle);

  const charById = new Map(allCharacters.map((c) => [c.id, c]));
  appData.characters = (content.characters?.characterIds || []).map((id) => charById.get(id)).filter(Boolean);
  appData.achievements = new Map(allAchievements.map((a) => [a.id, a]));

  renderIntro(content);
  renderCharacters(content);
  renderChronicle();

  const initialHash = location.hash.slice(1);
  if (SECTIONS.includes(initialHash) && initialHash !== "intro") {
    applySection(initialHash, false);
  }
}

init().catch((err) => {
  console.error("Nie udało się uruchomić strony Bohaterowie Wrót Baldura:", err);
  const msg = el("p", "ink-card", "Nie udało się wczytać archiwum kampanii Bohaterowie Wrót Baldura.");
  msg.style.cssText = "margin:90px auto;max-width:600px;padding:20px;text-align:center;";
  document.body.prepend(msg);
});
