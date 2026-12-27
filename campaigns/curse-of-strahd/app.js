const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const createEl = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const VALID_SECTIONS = ["intro", "postaci", "kronika"];
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

const state = {
  content: null,
  chronicle: null,
  characters: [],
  activeSection: "intro",
  isTransitioning: false,
  chronicleFilters: {
    chapterId: "all",
    query: ""
  }
};

async function fetchJson(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
  return res.json();
}

function extractYouTubeId(url) {
  const match = String(url || "").match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

function buildHighlightedFragment(text, query) {
  const raw = String(text ?? "");
  const trimmed = String(query || "").trim();
  const frag = document.createDocumentFragment();
  if (!trimmed) {
    frag.append(document.createTextNode(raw));
    return frag;
  }

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  let lastIndex = 0;

  for (const match of raw.matchAll(regex)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      frag.append(document.createTextNode(raw.slice(lastIndex, start)));
    }
    const mark = document.createElement("mark");
    mark.textContent = match[0];
    frag.append(mark);
    lastIndex = start + match[0].length;
  }

  if (lastIndex < raw.length) {
    frag.append(document.createTextNode(raw.slice(lastIndex)));
  }
  return frag;
}

/* ===== Mutually-Exclusive Router & Pleated Velvet Curtain Transition ===== */
function applyActiveSection(sectionId) {
  const targetId = VALID_SECTIONS.includes(sectionId) ? sectionId : "intro";
  state.activeSection = targetId;

  $$("[data-page-section]").forEach((section) => {
    const isMatch = section.id === targetId;
    section.hidden = !isMatch;
    section.classList.toggle("is-active", isMatch);
  });

  $$(".clasp-tab").forEach((tab) => {
    if (tab.dataset.go === targetId) {
      tab.setAttribute("aria-current", "page");
    } else {
      tab.removeAttribute("aria-current");
    }
  });

  if (targetId === "intro") {
    startAshAnimation();
  } else {
    stopAshAnimation();
  }
}

function navigateTo(nextId, { pushHistory = true, instant = false } = {}) {
  const targetId = VALID_SECTIONS.includes(nextId) ? nextId : "intro";
  if (pushHistory && location.hash !== `#${targetId}`) {
    history.pushState(null, "", `#${targetId}`);
  }

  if (instant || reducedMotionQuery.matches || targetId === state.activeSection || state.isTransitioning) {
    applyActiveSection(targetId);
    if (!instant) window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  const curtain = $("#curtainVeil");
  if (!curtain) {
    applyActiveSection(targetId);
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  state.isTransitioning = true;
  curtain.classList.add("is-active");
  void curtain.offsetWidth;
  curtain.classList.add("is-closed");

  window.setTimeout(() => {
    applyActiveSection(targetId);
    window.scrollTo({ top: 0, behavior: "instant" });
    curtain.classList.remove("is-closed");

    window.setTimeout(() => {
      curtain.classList.remove("is-active");
      state.isTransitioning = false;
    }, 360);
  }, 350);
}

function initRouter() {
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-go]");
    if (!trigger) return;
    const target = trigger.dataset.go;
    if (!VALID_SECTIONS.includes(target)) return;
    event.preventDefault();
    navigateTo(target, { pushHistory: true, instant: false });
  });

  window.addEventListener("hashchange", () => {
    const hashId = location.hash.replace("#", "").toLowerCase();
    navigateTo(VALID_SECTIONS.includes(hashId) ? hashId : "intro", {
      pushHistory: false,
      instant: false
    });
  });

  const initialHash = location.hash.replace("#", "").toLowerCase();
  navigateTo(VALID_SECTIONS.includes(initialHash) ? initialHash : "intro", {
    pushHistory: false,
    instant: true
  });
}

/* ===== Hero Atmospheric Ash Canvas & Subtle Parallax ===== */
let ashFrameId = 0;
let ashCtx = null;
let ashMotes = [];

function resizeAshCanvas() {
  const canvas = $("#ashCanvas");
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  ashCtx = canvas.getContext("2d");
  if (ashCtx) ashCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function seedAshMotes(count = 36) {
  const canvas = $("#ashCanvas");
  if (!canvas) return;
  const w = canvas.clientWidth || 1200;
  const h = canvas.clientHeight || 720;
  ashMotes = Array.from({ length: count }, (_, idx) => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 0.9 + Math.random() * 1.9,
    vx: (Math.random() - 0.45) * 0.28,
    vy: -0.18 - Math.random() * 0.34,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.22 + Math.random() * 0.5,
    ember: idx % 4 === 0
  }));
}

function tickAsh() {
  const canvas = $("#ashCanvas");
  if (!canvas || !ashCtx) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  ashCtx.clearRect(0, 0, w, h);

  for (const m of ashMotes) {
    m.phase += 0.014;
    m.x += m.vx + Math.sin(m.phase) * 0.18;
    m.y += m.vy;

    if (m.y < -12) {
      m.y = h + 12;
      m.x = Math.random() * w;
    }
    if (m.x < -12) m.x = w + 12;
    if (m.x > w + 12) m.x = -12;

    ashCtx.beginPath();
    ashCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ashCtx.fillStyle = m.ember
      ? `rgba(182, 36, 54, ${m.alpha.toFixed(2)})`
      : `rgba(234, 224, 208, ${(m.alpha * 0.65).toFixed(2)})`;
    ashCtx.fill();
  }

  ashFrameId = window.requestAnimationFrame(tickAsh);
}

function startAshAnimation() {
  if (reducedMotionQuery.matches || document.hidden || state.activeSection !== "intro") return;
  if (ashFrameId) return;
  resizeAshCanvas();
  if (!ashMotes.length) seedAshMotes();
  ashFrameId = window.requestAnimationFrame(tickAsh);
}

function stopAshAnimation() {
  if (ashFrameId) {
    window.cancelAnimationFrame(ashFrameId);
    ashFrameId = 0;
  }
}

function initHeroAtmosphere() {
  const hero = $(".mirror-hero");
  const painting = $("#heroPainting");

  window.addEventListener("resize", () => {
    if (state.activeSection === "intro") resizeAshCanvas();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAshAnimation();
    else startAshAnimation();
  });

  if (hero && painting && window.matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", (event) => {
      if (reducedMotionQuery.matches) return;
      const rect = hero.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      painting.style.setProperty("--px", `${(-nx * 14).toFixed(1)}px`);
      painting.style.setProperty("--py", `${(-ny * 10).toFixed(1)}px`);
    });
  }

  startAshAnimation();
}

/* ===== Ambient .mp3 Music-Box Medallion Toggle ===== */
function initAmbientAudio() {
  const btn = $("#audioToggle");
  const audio = $("#ambientAudio");
  const caption = $(".medallion-caption");
  if (!btn || !audio) return;

  let fadeTimer = 0;
  const targetVolume = 0.42;

  const setPlayingState = (playing) => {
    btn.setAttribute("aria-pressed", String(playing));
    btn.setAttribute("aria-label", playing ? "Wycisz muzykę Barovii" : "Włącz muzykę Barovii");
    if (caption) caption.textContent = playing ? "Cisza" : "Motyw Barovii";
  };

  const clearFade = () => {
    if (fadeTimer) {
      window.clearInterval(fadeTimer);
      fadeTimer = 0;
    }
  };

  btn.addEventListener("click", async () => {
    clearFade();
    if (audio.paused) {
      audio.volume = 0;
      try {
        await audio.play();
        setPlayingState(true);
        fadeTimer = window.setInterval(() => {
          const next = Math.min(targetVolume, audio.volume + 0.04);
          audio.volume = next;
          if (next >= targetVolume) clearFade();
        }, 45);
      } catch {
        setPlayingState(false);
      }
    } else {
      setPlayingState(false);
      fadeTimer = window.setInterval(() => {
        const next = Math.max(0, audio.volume - 0.05);
        audio.volume = next;
        if (next <= 0) {
          clearFade();
          audio.pause();
        }
      }, 40);
    }
  });
}

/* ===== 01. INTRO ===== */
function renderIntro() {
  const campaign = state.content?.campaign;
  if (!campaign) return;

  $("#heroMeta").textContent = campaign.metaLine || "";
  $("#heroEpigraph").textContent = campaign.epigraph || "";
  $("#heroLead").textContent = campaign.lead || "";
  $("#introTitle").textContent = campaign.introTitle || "";

  const copyHost = $("#introCopy");
  copyHost.replaceChildren();
  const phrase = campaign.highlightPhrase || "";
  (campaign.introParagraphs || []).forEach((paragraph) => {
    const p = document.createElement("p");
    if (phrase && paragraph.includes(phrase)) {
      const idx = paragraph.indexOf(phrase);
      p.append(
        document.createTextNode(paragraph.slice(0, idx)),
        createEl("span", "blood-mark", phrase),
        document.createTextNode(paragraph.slice(idx + phrase.length))
      );
    } else {
      p.textContent = paragraph;
    }
    copyHost.appendChild(p);
  });

  const dossierHost = $("#dossierList");
  dossierHost.replaceChildren();
  (campaign.dossier || []).forEach((item) => {
    const row = document.createElement("div");
    row.append(createEl("dt", "", item.label), createEl("dd", "", item.value));
    dossierHost.appendChild(row);
  });

  const lawsHost = $("#threeLaws");
  lawsHost.replaceChildren();
  (campaign.threeLaws || []).forEach((law) => {
    const article = createEl("article", "epitaph-column");
    article.append(
      createEl("span", "epitaph-numeral", law.numeral),
      createEl("h3", "", law.title),
      createEl("p", "", law.text)
    );
    lawsHost.appendChild(article);
  });

  if (campaign.archivalPlate) {
    const img = $("#archivalPlateImg");
    const cap = $("#archivalPlateCaption");
    if (img) {
      img.src = campaign.archivalPlate.image;
      img.alt = campaign.archivalPlate.alt || "";
    }
    if (cap) cap.textContent = campaign.archivalPlate.caption || "";
  }
}

/* ===== 02. POSTACI — Accordion + Daguerreotype Case <dialog> ===== */
function openCharacterDialog(character) {
  const dialog = $("#characterDialog");
  if (!dialog) return;

  const velvetLeaf = $(".daguerreotype-case__velvet", dialog);
  const img = $("#dlgCharImg");
  img.src = character.portrait;
  img.alt = character.name;
  img.style.setProperty("--focal", character.focal || "50% 20%");

  if (velvetLeaf) velvetLeaf.dataset.status = character.status;
  const fateText = character.fateLabel || character.status;
  $("#dlgCharFate").textContent = character.status === "Martwa" ? `† ${fateText}` : fateText;
  $("#dlgCharName").textContent = character.name;
  $("#dlgCharRole").textContent = character.role;
  $("#dlgCharNote").textContent = character.note;

  const metaHost = $("#dlgCharMeta");
  metaHost.replaceChildren();
  const entries = [
    ["Gracz", character.player],
    ["Klasa", character.polishClass],
    ["Rasa", character.polishRace],
    ["Los", fateText]
  ];
  entries.forEach(([label, val]) => {
    const box = document.createElement("div");
    box.append(createEl("dt", "", label), createEl("dd", "", val));
    metaHost.appendChild(box);
  });

  dialog.showModal();
}

function initCharacterDialog() {
  const dialog = $("#characterDialog");
  const closeBtn = $("#dlgClose");
  if (!dialog) return;

  if (closeBtn) {
    closeBtn.addEventListener("click", () => dialog.close());
  }

  dialog.addEventListener("close", () => {
    dialog.returnValue = "";
  });

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (event) => {
      pressedOutside = isOutside(event);
    });
    dialog.addEventListener("pointerup", (event) => {
      if (pressedOutside && isOutside(event)) dialog.close();
      pressedOutside = false;
    });
  }
}

function renderPostaci() {
  const accordion = $("#charAccordion");
  const ledger = $("#fateLedger");
  if (!accordion || !ledger) return;

  accordion.replaceChildren();
  ledger.replaceChildren();

  state.characters.forEach((character) => {
    const panel = createEl("button", "char-panel");
    panel.type = "button";
    panel.dataset.status = character.status;
    panel.setAttribute("aria-label", `${character.name} — ${character.polishClass}, otwórz puzdro postaci`);

    const img = document.createElement("img");
    img.src = character.portrait;
    img.alt = "";
    img.loading = "lazy";
    img.style.setProperty("--focal", character.focal || "50% 20%");

    const heading = createEl("span", "char-panel-name", character.name);
    panel.append(img, heading);
    panel.addEventListener("click", () => openCharacterDialog(character));
    accordion.appendChild(panel);

    const row = createEl("button", "memorial-row");
    row.type = "button";
    row.dataset.status = character.status;

    const oval = document.createElement("img");
    oval.className = "memorial-row__oval";
    oval.src = character.portrait;
    oval.alt = "";
    oval.loading = "lazy";
    oval.style.setProperty("--focal", character.focal || "50% 20%");

    const main = createEl("div", "memorial-row__main");
    main.append(
      createEl("h4", "", character.name),
      createEl("div", "memorial-row__meta", `${character.polishClass} · ${character.role} · Gracz: ${character.player}`)
    );

    const fateLabel = character.fateLabel || character.status;
    const isFallen = character.status === "Martwa";
    const fateSpan = createEl(
      "span",
      isFallen ? "memorial-fate memorial-fate--fallen" : "memorial-fate",
      isFallen ? `† ${fateLabel}` : fateLabel
    );

    row.append(oval, main, fateSpan);
    row.addEventListener("click", () => openCharacterDialog(character));
    ledger.appendChild(row);
  });
}

/* ===== 03. KRONIKA — 4 Acts & 42 Sessions (Zero Tags) ===== */
function renderChronicle(openSessionNumber = null) {
  const chr = state.chronicle;
  if (!chr) return;

  $("#chronicleDesc").textContent = chr.description || "";
  if (chr.playlistUrl) {
    $("#chroniclePlaylistBtn").href = chr.playlistUrl;
  }

  const sessions = chr.sessions || [];
  const chapters = chr.chapters || [];
  const q = state.chronicleFilters.query.trim().toLocaleLowerCase();

  // Notched Act ribbon pennants
  const pillsHost = $("#chapterPills");
  pillsHost.replaceChildren();

  const allBtn = createEl("button", "act-pennant", `Wszystkie (${sessions.length})`);
  allBtn.type = "button";
  allBtn.setAttribute("aria-pressed", String(state.chronicleFilters.chapterId === "all"));
  allBtn.addEventListener("click", () => {
    state.chronicleFilters.chapterId = "all";
    renderChronicle();
  });
  pillsHost.appendChild(allBtn);

  chapters.forEach((chapter) => {
    const count = sessions.filter((s) => s.chapterId === chapter.id).length;
    const btn = createEl("button", "act-pennant", `${chapter.title} (${count})`);
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(state.chronicleFilters.chapterId === chapter.id));
    btn.addEventListener("click", () => {
      state.chronicleFilters.chapterId =
        state.chronicleFilters.chapterId === chapter.id ? "all" : chapter.id;
      renderChronicle();
    });
    pillsHost.appendChild(btn);
  });

  // Stitched archival session-jump patches
  const jumpHost = $("#sessionJumpStrip");
  jumpHost.replaceChildren();
  sessions.forEach((session) => {
    const code = `S${String(session.sessionNumber).padStart(2, "0")}`;
    const patch = createEl("button", "jump-patch", code);
    patch.type = "button";
    patch.title = session.title;
    patch.addEventListener("click", () => {
      const needReset =
        state.chronicleFilters.chapterId !== "all" ||
        state.chronicleFilters.query.trim() !== "";
      if (needReset) {
        state.chronicleFilters.chapterId = "all";
        state.chronicleFilters.query = "";
        $("#chronicleSearch").value = "";
      }
      renderChronicle(session.sessionNumber);
      const target = $(`#session-card-${session.sessionNumber}`);
      if (target) {
        target.open = true;
        target.scrollIntoView({
          behavior: reducedMotionQuery.matches ? "auto" : "smooth",
          block: "start"
        });
      }
    });
    jumpHost.appendChild(patch);
  });

  // Filter sessions
  const filtered = sessions.filter((session) => {
    if (state.chronicleFilters.chapterId !== "all" && session.chapterId !== state.chronicleFilters.chapterId) {
      return false;
    }
    if (q) {
      const code = `s${String(session.sessionNumber).padStart(2, "0")}`;
      const hay = [String(session.sessionNumber), code, session.title, session.description]
        .join(" ")
        .toLocaleLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const hasFilters = Boolean(q || state.chronicleFilters.chapterId !== "all");
  $("#clearChronicleFilters").hidden = !hasFilters;
  $("#chronicleCounter").textContent = `Wyświetlono ${filtered.length} z ${sessions.length} sesji`;

  const listHost = $("#chronicleChapters");
  listHost.replaceChildren();

  if (!filtered.length) {
    listHost.appendChild(createEl("p", "chronicle-empty", "Żadna z czterdziestu dwóch nocy nie odpowiada temu zapytaniu."));
    return;
  }

  chapters.forEach((chapter) => {
    const groupSessions = filtered.filter((s) => s.chapterId === chapter.id);
    if (!groupSessions.length) return;

    const group = createEl("section", "act-group");
    const head = createEl("header", "act-group__head");
    const labelWrap = createEl("div", "act-group__label");
    labelWrap.append(
      createEl("span", "act-group__num", `Akt ${chapter.number}`),
      createEl("h3", "", chapter.title)
    );
    head.appendChild(labelWrap);
    group.appendChild(head);

    groupSessions.forEach((session) => {
      const code = `S${String(session.sessionNumber).padStart(2, "0")}`;
      const details = createEl("details", "saga-entry");
      details.id = `session-card-${session.sessionNumber}`;
      if (openSessionNumber === session.sessionNumber) {
        details.open = true;
      }

      const summary = document.createElement("summary");
      const titleSpan = createEl("span", "saga-entry__title");
      titleSpan.appendChild(buildHighlightedFragment(session.title, q));
      summary.append(createEl("span", "saga-entry__num", code), titleSpan);

      const body = createEl("div", "saga-entry__body");
      const descP = document.createElement("p");
      descP.appendChild(buildHighlightedFragment(session.description, q));
      body.appendChild(descP);

      const videos = session.videos || [];
      if (videos.length) {
        const linksRow = createEl("div", "saga-entry__links");
        const embedMount = createEl("div", "saga-embed-mount");
        embedMount.hidden = true;

        videos.forEach((video, index) => {
          const baseLabel = videos.length > 1
            ? `${video.label || "Nagranie"} (${index + 1})`
            : (video.label || "Nagranie sesji");

          const watchLink = createEl(
            "a",
            "decree-ribbon decree-ribbon--oxblood decree-ribbon--sm",
            `${baseLabel} · YouTube ↗`
          );
          watchLink.href = video.url;
          watchLink.target = "_blank";
          watchLink.rel = "noopener noreferrer";
          linksRow.appendChild(watchLink);

          const ytId = extractYouTubeId(video.url);
          if (ytId) {
            const toggleBtn = createEl(
              "button",
              "saga-inline-toggle",
              videos.length > 1 ? `Odtwórz cz. ${index + 1} w kronice` : "Odtwórz nagranie w kronice"
            );
            toggleBtn.type = "button";
            toggleBtn.setAttribute("aria-expanded", "false");

            toggleBtn.addEventListener("click", () => {
              const existing = embedMount.querySelector(`[data-yt-id="${CSS.escape(ytId)}"]`);
              if (existing) {
                existing.remove();
                toggleBtn.setAttribute("aria-expanded", "false");
                toggleBtn.textContent = videos.length > 1
                  ? `Odtwórz cz. ${index + 1} w kronice`
                  : "Odtwórz nagranie w kronice";
                if (!embedMount.children.length) embedMount.hidden = true;
                return;
              }

              const box = createEl("div", "saga-embed-box");
              box.dataset.ytId = ytId;
              const iframe = document.createElement("iframe");
              iframe.src = `https://www.youtube-nocookie.com/embed/${ytId}`;
              iframe.title = `${session.title} — ${baseLabel}`;
              iframe.loading = "lazy";
              iframe.allowFullscreen = true;
              box.appendChild(iframe);
              embedMount.appendChild(box);
              embedMount.hidden = false;
              toggleBtn.setAttribute("aria-expanded", "true");
              toggleBtn.textContent = videos.length > 1
                ? `Ukryj cz. ${index + 1}`
                : "Zamknij odtwarzacz";
            });

            linksRow.appendChild(toggleBtn);
          }
        });

        body.append(linksRow, embedMount);
      }

      details.append(summary, body);
      group.appendChild(details);
    });

    listHost.appendChild(group);
  });
}

function initKronika() {
  renderChronicle();

  $("#chronicleSearch").addEventListener("input", (event) => {
    state.chronicleFilters.query = event.target.value;
    renderChronicle();
  });

  $("#clearChronicleFilters").addEventListener("click", () => {
    state.chronicleFilters.chapterId = "all";
    state.chronicleFilters.query = "";
    $("#chronicleSearch").value = "";
    renderChronicle();
  });
}

/* ===== Bootstrap ===== */
async function bootstrap() {
  initRouter();
  initHeroAtmosphere();
  initAmbientAudio();
  initCharacterDialog();

  try {
    const [content, chronicle, globalChars] = await Promise.all([
      fetchJson("./content.json"),
      fetchJson("./chronicle.json"),
      fetchJson("/core/data/characters.json").catch(() => null)
    ]);

    state.content = content;
    state.chronicle = chronicle;

    const charList = Array.isArray(globalChars) ? globalChars : globalChars?.characters || [];
    const byId = new Map(charList.map((c) => [c.id, c]));

    state.characters = (content.characters || []).map((cfg) => {
      const rec = byId.get(cfg.id) || {};
      return {
        ...cfg,
        name: rec.character || cfg.name || cfg.id,
        player: rec.player || cfg.player || "—",
        portrait: rec.portrait || cfg.portrait || "",
        status: rec.status || cfg.status || "Nieznana"
      };
    });

    renderIntro();
    renderPostaci();
    initKronika();
  } catch (err) {
    console.error("Błąd ładowania danych Curse of Strahd:", err);
  }
}

bootstrap();
