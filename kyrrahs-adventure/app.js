const SECTIONS = ["intro", "postaci", "kronika", "mapa", "notatki", "lore", "status"];
const SECTION_CUE = {
  intro: "02",
  postaci: "03",
  kronika: "04",
  mapa: "05",
  notatki: "06",
  lore: "07",
  status: "08"
};

const $ = (sel, root = document) => root.querySelector(sel);
const $all = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const escapeHtml = (val) =>
  String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

async function fetchJson(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

async function loadMotionEngines() {
  const [motionRes, animeRes] = await Promise.allSettled([
    import("https://cdn.jsdelivr.net/npm/motion@12/+esm"),
    import("https://cdn.jsdelivr.net/npm/animejs@4/+esm")
  ]);
  return {
    motion: motionRes.status === "fulfilled" ? motionRes.value : null,
    anime: animeRes.status === "fulfilled" ? animeRes.value : null
  };
}

function closeTopLayer(dialogEl) {
  if (!dialogEl || !dialogEl.open) return;
  if (prefersReducedMotion()) {
    dialogEl.close();
    return;
  }
  const canAnimateTopLayer = CSS.supports("transition-behavior: allow-discrete");
  if (!canAnimateTopLayer) {
    dialogEl.close();
    return;
  }
  dialogEl.setAttribute("data-closing", "");
  const finish = () => {
    dialogEl.removeAttribute("data-closing");
    if (dialogEl.open) dialogEl.close();
  };
  let timer = window.setTimeout(finish, 280);
  dialogEl.addEventListener(
    "transitionend",
    (e) => {
      if (e.target !== dialogEl) return;
      window.clearTimeout(timer);
      finish();
    },
    { once: true }
  );
}

function setupDialogLightDismiss(dialogEl, onClosedCue) {
  if (!dialogEl) return;
  dialogEl.addEventListener("cancel", (e) => {
    e.preventDefault();
    if (onClosedCue) onClosedCue();
    closeTopLayer(dialogEl);
  });
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    dialogEl.addEventListener("click", (e) => {
      if (e.target === dialogEl) {
        if (onClosedCue) onClosedCue();
        closeTopLayer(dialogEl);
      }
    });
  }
}

(async function init() {
  const [{ motion, anime }, contentRes, chronicleRes, loreRes, voicesRes] = await Promise.all([
    loadMotionEngines(),
    fetchJson("./content.json"),
    fetchJson("./chronicle.json"),
    fetchJson("./lore.json"),
    fetchJson("./kyrah-voices.json")
  ]);

  const voiceState = {
    enabled: true,
    cues: voicesRes.cues || [],
    byNumber: new Map((voicesRes.cues || []).map((c) => [String(c.number), c])),
    currentAudio: null,
    bubbleTimer: null,
    lastAccordionCueId: null
  };

  function showKyrahBubble(cue, durationMs = 5600) {
    const bubble = $("#kyrahBubble");
    const numEl = $("#kyrahBubbleNum");
    const textEl = $("#kyrahBubbleText");
    if (!bubble || !numEl || !textEl || !cue) return;
    numEl.textContent = `#${cue.number}`;
    textEl.textContent = cue.text;
    bubble.hidden = false;
    window.clearTimeout(voiceState.bubbleTimer);
    voiceState.bubbleTimer = window.setTimeout(() => {
      bubble.hidden = true;
    }, durationMs);
  }

  function playKyrahCue(cueNumber) {
    const key = String(cueNumber).padStart(2, "0");
    const cue = voiceState.byNumber.get(key);
    if (!cue) return;
    showKyrahBubble(cue);

    if (voiceState.currentAudio) {
      try {
        voiceState.currentAudio.pause();
        voiceState.currentAudio.currentTime = 0;
      } catch (_) {}
      voiceState.currentAudio = null;
    }

    if (!voiceState.enabled || !cue.file) return;
    try {
      const audio = new Audio(cue.file);
      audio.preload = "none";
      audio.addEventListener("error", () => {});
      audio.addEventListener("ended", () => {
        window.clearTimeout(voiceState.bubbleTimer);
        voiceState.bubbleTimer = window.setTimeout(() => {
          const b = $("#kyrahBubble");
          if (b) b.hidden = true;
        }, 1200);
      });
      voiceState.currentAudio = audio;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    } catch (_) {}
  }

  function bindKyrahToggle() {
    const toggleBtn = $("#kyrahVoiceToggle");
    const badge = $("#voiceStateBadge");
    if (!toggleBtn || !badge) return;
    toggleBtn.addEventListener("click", () => {
      voiceState.enabled = !voiceState.enabled;
      toggleBtn.setAttribute("aria-pressed", String(voiceState.enabled));
      badge.textContent = voiceState.enabled ? "ON" : "OFF";
      if (!voiceState.enabled && voiceState.currentAudio) {
        try {
          voiceState.currentAudio.pause();
        } catch (_) {}
      } else {
        playKyrahCue("01");
      }
    });
  }

  function renderCueSheet() {
    const list = $("#cueSheetList");
    if (!list) return;
    list.innerHTML = voiceState.cues
      .map(
        (cue) => `
      <div class="cue-row">
        <span class="cue-row__num">#${escapeHtml(cue.number)}</span>
        <div>
          <p class="cue-row__action">${escapeHtml(cue.action)}</p>
          <p class="cue-row__text">„${escapeHtml(cue.text)}”</p>
          <span class="cue-row__file">${escapeHtml(cue.file.replace("./", ""))} · ${escapeHtml(cue.tone)}</span>
        </div>
        <button type="button" class="btn btn--gold btn--sm" data-play-cue="${escapeHtml(cue.number)}">Testuj</button>
      </div>`
      )
      .join("");

    $all("[data-play-cue]", list).forEach((btn) => {
      btn.addEventListener("click", () => playKyrahCue(btn.dataset.playCue));
    });
  }

  // Scroll progress indicator
  function updateScrollProgress() {
    const bar = $("#scrollProgress");
    if (!bar) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    bar.style.transform = `scaleX(${ratio})`;
  }
  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  window.addEventListener("resize", updateScrollProgress);

  // Navigation & animated thumb dock indicator
  let activeSection = "intro";

  function moveDockIndicator(btn) {
    const track = $("#dockTrack");
    const ind = $("#dockIndicator");
    if (!track || !ind || !btn) return;
    const x = btn.offsetLeft - 5;
    const w = btn.offsetWidth;
    if (motion && typeof motion.animate === "function" && !prefersReducedMotion()) {
      motion.animate(ind, { x, width: w }, { type: "spring", stiffness: 460, damping: 34 });
    } else {
      ind.style.transform = `translateX(${x}px)`;
      ind.style.width = `${w}px`;
    }
    btn.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest", inline: "center" });
  }

  function activateSection(sectionId, { pushHash = true, withCue = false } = {}) {
    const target = SECTIONS.includes(sectionId) ? sectionId : "intro";
    activeSection = target;

    $all("[data-page-section]").forEach((sec) => {
      const match = sec.id === target;
      sec.hidden = !match;
      sec.classList.toggle("is-active", match);
    });

    const dockButtons = $all("#navTabs [data-go]");
    let activeBtn = null;
    dockButtons.forEach((btn) => {
      const isCurrent = btn.dataset.go === target;
      if (isCurrent) {
        btn.setAttribute("aria-current", "page");
        activeBtn = btn;
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    if (activeBtn) {
      requestAnimationFrame(() => moveDockIndicator(activeBtn));
    }

    if (target === "mapa") {
      const frame = $("#mapaFrame");
      if (frame && !frame.src && frame.dataset.src) frame.src = frame.dataset.src;
    }
    if (target === "notatki") {
      const frame = $("#notatkiFrame");
      if (frame && !frame.src && frame.dataset.src) frame.src = frame.dataset.src;
    }

    if (pushHash && location.hash !== `#${target}`) {
      history.replaceState(null, "", `#${target}`);
    }

    if (withCue && SECTION_CUE[target]) {
      playKyrahCue(SECTION_CUE[target]);
    }

    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    requestAnimationFrame(updateScrollProgress);

    if (anime && typeof anime.animate === "function" && !prefersReducedMotion()) {
      const activeSec = document.getElementById(target);
      if (activeSec) {
        anime.animate(activeSec.querySelectorAll(".manga-panel, .story-card"), {
          opacity: [0.85, 1],
          translateY: [10, 0],
          duration: 320,
          delay: anime.stagger ? anime.stagger(35) : 0,
          ease: "outQuad"
        });
      }
    }
  }

  // Hero & Intro content
  function renderIntro() {
    const camp = contentRes.campaign || {};
    const leadEl = $("#heroLead");
    if (leadEl) leadEl.textContent = camp.heroLead || "";

    const scroller = $("#storyScroller");
    const dots = $("#storyDots");
    const counter = $("#storyCounter");
    const panels = contentRes.storyPanels || [];

    if (scroller && dots) {
      scroller.innerHTML = panels
        .map(
          (p, idx) => `
        <article class="story-card" data-story-idx="${idx}" id="story-panel-${idx}">
          <div class="story-card__media">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
            <span class="story-card__sfx" lang="ja">${escapeHtml(p.sfx)}</span>
          </div>
          <div class="story-card__body">
            <span class="story-card__kicker">${escapeHtml(p.badge)}</span>
            <h3 class="story-card__title">${escapeHtml(p.title)}</h3>
            <p class="story-card__summary">${escapeHtml(p.summary)}</p>
            <p class="story-card__detail">${escapeHtml(p.detail)}</p>
          </div>
        </article>`
        )
        .join("");

      dots.innerHTML = panels
        .map(
          (p, idx) =>
            `<button type="button" class="story-dot ${idx === 0 ? "is-active" : ""}" data-dot-idx="${idx}" aria-label="Przejdź do: ${escapeHtml(p.title)}"></button>`
        )
        .join("");

      let activeStoryIdx = 0;
      const syncStoryUi = (idx) => {
        activeStoryIdx = Math.max(0, Math.min(panels.length - 1, idx));
        if (counter) {
          counter.textContent = `${String(activeStoryIdx + 1).padStart(2, "0")} / ${String(panels.length).padStart(2, "0")}`;
        }
        $all(".story-dot", dots).forEach((d, i) => d.classList.toggle("is-active", i === activeStoryIdx));
      };

      const cards = $all(".story-card", scroller);
      if ("onscrollsnapchange" in HTMLElement.prototype) {
        scroller.addEventListener("scrollsnapchange", (e) => {
          const snapped = e.snapTargetInline || e.snapTargetBlock;
          if (snapped && snapped.dataset.storyIdx !== undefined) {
            syncStoryUi(Number(snapped.dataset.storyIdx));
          }
        });
      } else if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
                syncStoryUi(Number(entry.target.dataset.storyIdx));
              }
            });
          },
          { root: scroller, threshold: [0.55] }
        );
        cards.forEach((card) => observer.observe(card));
      }

      const scrollToCard = (idx) => {
        const card = cards[idx];
        if (!card) return;
        card.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest", inline: "start" });
        syncStoryUi(idx);
      };

      $all(".story-dot", dots).forEach((btn) => {
        btn.addEventListener("click", () => {
          scrollToCard(Number(btn.dataset.dotIdx));
          playKyrahCue("11");
        });
      });

      const nextBtn = $("#storyNextBtn");
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          const next = (activeStoryIdx + 1) % panels.length;
          scrollToCard(next);
          playKyrahCue("11");
        });
      }
    }

    // Versus Duel
    const duels = contentRes.versusCards || [];
    let duelIdx = 0;
    let spotlightSide = "A";

    function renderDuel() {
      const duel = duels[duelIdx];
      if (!duel) return;
      const tEl = $("#versusTitle");
      const sEl = $("#versusSubtitle");
      const pEl = $("#duelPicker");
      const hEl = $("#versusHost");
      if (tEl) tEl.textContent = duel.title;
      if (sEl) sEl.textContent = duel.subtitle;
      if (pEl) {
        pEl.innerHTML = duels
          .map(
            (d, i) =>
              `<button type="button" class="filter-pill ${i === duelIdx ? "is-active" : ""}" data-duel-i="${i}">${escapeHtml(d.sideA.faction.split(" ")[0])} vs ${escapeHtml(d.sideB.faction.split(" ")[0])}</button>`
          )
          .join("");
        $all("[data-duel-i]", pEl).forEach((b) => {
          b.addEventListener("click", () => {
            duelIdx = Number(b.dataset.duelI);
            renderDuel();
            playKyrahCue("12");
          });
        });
      }
      if (hEl) {
        const sides = spotlightSide === "A" ? [duel.sideA, duel.sideB] : [duel.sideB, duel.sideA];
        hEl.innerHTML = sides
          .map(
            (side, idx) => `
          <div class="versus-side ${idx === 0 ? "is-spotlight" : ""}" style="--side-accent: ${escapeHtml(side.accent)}">
            <p class="versus-side__faction">${escapeHtml(side.faction)}</p>
            <h3 class="versus-side__champion">${escapeHtml(side.champion)}</h3>
            <p class="versus-side__summary">${escapeHtml(side.summary)}</p>
            <p class="versus-side__edge">Atut: ${escapeHtml(side.edge)}</p>
          </div>`
          )
          .join("");
      }
    }

    const toggleDuelBtn = $("#duelToggleBtn");
    if (toggleDuelBtn) {
      toggleDuelBtn.addEventListener("click", () => {
        spotlightSide = spotlightSide === "A" ? "B" : "A";
        renderDuel();
        playKyrahCue("12");
      });
    }
    renderDuel();

    // Pillars & Dossier
    const pillarsHost = $("#pillarsGrid");
    if (pillarsHost) {
      pillarsHost.innerHTML = (contentRes.campaign?.pillars ? contentRes.campaign.pillars : contentRes.pillars || [])
        .map(
          (p) => `
        <article class="manga-panel pillar-card">
          <span class="pillar-card__tag">${escapeHtml(p.tag)}</span>
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.body)}</p>
        </article>`
        )
        .join("");
    }

    const dossierHost = $("#dossierList");
    if (dossierHost) {
      dossierHost.innerHTML = (contentRes.dossier || [])
        .map(
          (row) => `
        <div class="dossier-list__row">
          <dt>${escapeHtml(row.label)}</dt>
          <dd>${escapeHtml(row.value)}</dd>
        </div>`
        )
        .join("");
    }
  }

  // Characters & Pure-CSS Full-Width Horizontal Hover Accordion
  function openModalForItem(item, metaLabel) {
    const modal = $("#characterModal");
    if (!modal) return;
    $("#modalCharImg").src = item.image || "./res/graphics/path-demigod.jpg";
    $("#modalCharImg").alt = item.title || item.name || "";
    $("#modalCharMeta").textContent = metaLabel;
    $("#modalCharName").textContent = item.title || item.name || "";
    $("#modalCharRole").textContent = item.role || "";

    const paragraphs = [];
    if (item.hook) paragraphs.push(item.hook);
    if (item.gift) paragraphs.push(`Dar przeznaczenia: ${item.gift}`);
    if (item.trial) paragraphs.push(`Próba chwały: ${item.trial}`);
    if (item.history) paragraphs.push(item.history);

    $("#modalCharBio").innerHTML = paragraphs.map((txt) => `<p>${escapeHtml(txt)}</p>`).join("");
    $("#modalCharComment").textContent = item.kyrahComment ? `Kyrah: „${item.kyrahComment}”` : "";
    modal.showModal();
    playKyrahCue("14");
  }

  function renderPostaci() {
    const chars = contentRes.characters || [];
    const paths = contentRes.epicPaths || [];
    const lead = $("#pcRosterLead");
    const grid = $("#pcGridHost");
    const acc = $("#epicPathAccordion");

    if (lead) {
      lead.textContent =
        chars.length > 0
          ? `W aktywnej drużynie znajduje się ${chars.length} bohaterów wyruszających z karczmy Kwaśny Trunek.`
          : "Drużyna zbierze się na Sesji Zero. Poniżej czekają cztery klasyczne Epickie Ścieżki stworzone pod kampanię Odyssey of the Dragonlords.";
    }

    if (grid) {
      if (chars.length === 0) {
        grid.innerHTML = `
          <div class="manga-panel pc-empty-panel">
            <h3>Lista drużyny otwarta przed Sesją Zero</h3>
            <p>Karty bohaterów pojawią się tutaj zaraz po pierwszym spotkaniu w karczmie Kwaśny Trunek.</p>
          </div>`;
      } else {
        grid.innerHTML = chars
          .map(
            (c, i) => `
          <button type="button" class="manga-panel pc-card" data-char-idx="${i}">
            <img src="${escapeHtml(c.portrait || "./res/graphics/path-demigod.jpg")}" alt="${escapeHtml(c.name)}" />
            <div class="pc-card__body">
              <span class="pc-card__meta">${escapeHtml(c.race || "")} · ${escapeHtml(c.class || "")}</span>
              <h3>${escapeHtml(c.name)}</h3>
            </div>
          </button>`
          )
          .join("");
        $all("[data-char-idx]", grid).forEach((btn) => {
          btn.addEventListener("click", () => {
            const char = chars[Number(btn.dataset.charIdx)];
            openModalForItem(char, `Postać gracza · ${char.player || "Drużyna"}`);
          });
        });
      }
    }

    if (acc) {
      acc.innerHTML = paths
        .map(
          (p) => `
        <button type="button" class="h-accordion__panel" data-path-id="${escapeHtml(p.id)}" data-kyrah-cue="13" style="--panel-tone: ${escapeHtml(p.tone)}; --panel-bg: url('${escapeHtml(p.image)}')">
          <h3 class="h-accordion__heading">${escapeHtml(p.title)}</h3>
        </button>`
        )
        .join("");

      $all(".h-accordion__panel", acc).forEach((panel) => {
        const item = paths.find((x) => x.id === panel.dataset.pathId);
        if (!item) return;
        panel.addEventListener("focus", () => {
          if (voiceState.lastAccordionCueId !== item.id) {
            voiceState.lastAccordionCueId = item.id;
            playKyrahCue("13");
          }
        });
        panel.addEventListener("click", () => openModalForItem(item, `Epicka Ścieżka · ${item.role}`));
      });
    }
  }

  // Kronika (tagi definiowane w pliku JSON, tylko do odczytu)
  function renderKronika() {
    const descEl = $("#chronicleDesc");
    const playlistBtn = $("#chroniclePlaylistBtn");
    const chapterHost = $("#chapterPills");
    const jumpHost = $("#sessionJumpStrip");
    const tagDock = $("#tagFilterDock");
    const tagCatHost = $("#tagCategoryTabs");
    const tagCloud = $("#tagCloud");
    const counter = $("#chronicleCounter");
    const searchEl = $("#chronicleSearch");
    const clearBtn = $("#clearChronicleFilters");
    const listEl = $("#chronicleList");

    const chapters = chronicleRes.chapters || [];
    const sessions = chronicleRes.sessions || [];
    const tagCats = chronicleRes.tagCategories || [];

    if (descEl) {
      descEl.textContent = sessions.length
        ? "Zapis kolejnych rozdziałów wyprawy wraz z odnośnikami do nagrań wideo."
        : "Kronika ruszy wraz z pierwszym odcinkiem wyprawy. Poniższe filtry aktów są gotowe na przyszłe wpisy.";
    }
    if (playlistBtn && chronicleRes.playlistUrl) {
      playlistBtn.href = chronicleRes.playlistUrl;
      playlistBtn.hidden = false;
    }

    let selectedChapter = "all";
    let selectedTagCat = "all";
    let selectedTag = "";
    let query = "";

    const allTags = [];
    sessions.forEach((s) => {
      (s.tags || []).forEach((t) => {
        const label = typeof t === "string" ? t : t.label;
        const cat = typeof t === "string" ? "thread" : t.category || "thread";
        if (label && !allTags.some((x) => x.label === label)) {
          allTags.push({ label, category: cat });
        }
      });
    });

    function draw() {
      const q = query.trim().toLowerCase();
      const filtered = sessions.filter((s) => {
        if (selectedChapter !== "all" && s.chapterId !== selectedChapter) return false;
        if (selectedTag) {
          const hasTag = (s.tags || []).some((t) => (typeof t === "string" ? t : t.label) === selectedTag);
          if (!hasTag) return false;
        }
        if (q) {
          const hay = `${s.number || ""} ${s.title || ""} ${s.summary || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (counter) {
        counter.textContent = `${filtered.length} z ${sessions.length} sesji`;
      }
      if (clearBtn) {
        clearBtn.hidden = !(selectedChapter !== "all" || selectedTag || q);
      }

      if (chapterHost) {
        chapterHost.innerHTML = [
          `<button type="button" class="filter-pill ${selectedChapter === "all" ? "is-active" : ""}" data-ch="all">Wszystkie akty</button>`,
          ...chapters.map(
            (c) =>
              `<button type="button" class="filter-pill ${selectedChapter === c.id ? "is-active" : ""}" data-ch="${escapeHtml(c.id)}">${escapeHtml(c.title)}</button>`
          )
        ].join("");
        $all("[data-ch]", chapterHost).forEach((b) => {
          b.addEventListener("click", () => {
            selectedChapter = b.dataset.ch;
            draw();
            playKyrahCue("17");
          });
        });
      }

      if (jumpHost) {
        jumpHost.innerHTML = filtered
          .map((s) => `<a class="filter-pill" href="#session-${escapeHtml(s.id)}">Odc. ${escapeHtml(s.number || "")}</a>`)
          .join("");
      }

      if (tagDock) {
        tagDock.hidden = allTags.length === 0;
        if (allTags.length > 0 && tagCatHost && tagCloud) {
          tagCatHost.innerHTML = [
            `<button type="button" class="filter-pill ${selectedTagCat === "all" ? "is-active" : ""}" data-tcat="all">Wszystkie kategorie</button>`,
            ...tagCats.map(
              (tc) =>
                `<button type="button" class="filter-pill ${selectedTagCat === tc.id ? "is-active" : ""}" data-tcat="${escapeHtml(tc.id)}">${escapeHtml(tc.label)}</button>`
            )
          ].join("");
          $all("[data-tcat]", tagCatHost).forEach((b) => {
            b.addEventListener("click", () => {
              selectedTagCat = b.dataset.tcat;
              draw();
            });
          });

          const visibleTags = allTags.filter((t) => selectedTagCat === "all" || t.category === selectedTagCat);
          tagCloud.innerHTML = visibleTags
            .map(
              (t) =>
                `<button type="button" class="filter-pill ${selectedTag === t.label ? "is-active" : ""}" data-tag="${escapeHtml(t.label)}">#${escapeHtml(t.label)}</button>`
            )
            .join("");
          $all("[data-tag]", tagCloud).forEach((b) => {
            b.addEventListener("click", () => {
              selectedTag = selectedTag === b.dataset.tag ? "" : b.dataset.tag;
              draw();
            });
          });
        }
      }

      if (!listEl) return;
      if (sessions.length === 0) {
        const ch = selectedChapter === "all" ? chapters[0] : chapters.find((c) => c.id === selectedChapter);
        listEl.innerHTML = `
          <div class="manga-panel tbc-banner">
            <p class="tbc-banner__sfx" lang="ja">ゴゴゴゴゴ · Ciąg dalszy nastąpi ➔</p>
            <h3>${escapeHtml(ch ? ch.title : "Odcinek 01 czeka na start")}</h3>
            <p>${escapeHtml(ch ? ch.description : "Pierwsze nagranie i streszczenie sesji pojawią się tu zaraz po spotkaniu w karczmie Kwaśny Trunek.")}</p>
          </div>`;
        return;
      }

      if (filtered.length === 0) {
        listEl.innerHTML = `
          <div class="manga-panel tbc-banner">
            <h3>Brak pasujących odcinków</h3>
            <p>Wyczyść wyszukiwanie lub zmień wybrany akt kampanii.</p>
          </div>`;
        return;
      }

      listEl.innerHTML = filtered
        .map((s) => {
          const videos = Array.isArray(s.videos) ? s.videos : s.videoUrl ? [{ label: "Nagranie YouTube", url: s.videoUrl }] : [];
          return `
          <article class="manga-panel session-card" id="session-${escapeHtml(s.id)}">
            <div class="session-card__head">
              <span class="counter-chip">Odcinek ${escapeHtml(s.number || "?")}</span>
              <span class="counter-chip">${escapeHtml(s.date || "")}</span>
            </div>
            <h3>${escapeHtml(s.title)}</h3>
            <p class="section-copy">${escapeHtml(s.summary || "")}</p>
            <div class="filter-row">
              ${videos.map((v) => `<a class="btn btn--cobalt btn--sm" href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(v.label || "Oglądaj")} ↗</a>`).join("")}
            </div>
          </article>`;
        })
        .join("");
    }

    if (searchEl) {
      searchEl.addEventListener("input", () => {
        query = searchEl.value;
        draw();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        selectedChapter = "all";
        selectedTagCat = "all";
        selectedTag = "";
        query = "";
        if (searchEl) searchEl.value = "";
        draw();
        playKyrahCue("18");
      });
    }
    draw();
  }

  // Lore Compendium
  function renderLore() {
    const cats = loreRes.categories || [];
    const entries = loreRes.entries || [];
    const catHost = $("#loreCategories");
    const countEl = $("#loreCount");
    const indexEl = $("#loreIndexList");
    const sheetEl = $("#loreSheet");
    const searchEl = $("#loreSearch");

    let activeCat = "all";
    let activeId = entries[0] ? entries[0].id : "";
    let query = "";

    function drawSheet(entry) {
      if (!sheetEl) return;
      if (!entry) {
        sheetEl.innerHTML = `<p class="section-copy">Brak pasujących zwojów w kompendium.</p>`;
        return;
      }
      sheetEl.innerHTML = `
        ${entry.image ? `<img class="lore-sheet__banner" src="${escapeHtml(entry.image)}" alt="${escapeHtml(entry.title)}" loading="lazy" />` : ""}
        <h3 class="lore-sheet__title">${escapeHtml(entry.title)}</h3>
        <p class="lore-sheet__summary">${escapeHtml(entry.summary)}</p>
        ${(entry.sections || [])
          .map(
            (sec) => `
          <div class="lore-sheet__section">
            <h4>${escapeHtml(sec.heading)}</h4>
            <p>${escapeHtml(sec.body)}</p>
          </div>`
          )
          .join("")}
        <div class="lore-tags">
          ${(entry.tags || []).map((t) => `<span class="lore-tag">#${escapeHtml(t)}</span>`).join("")}
        </div>`;
    }

    function drawList() {
      const q = query.trim().toLowerCase();
      const filtered = entries.filter((e) => {
        if (activeCat !== "all" && e.category !== activeCat) return false;
        if (q) {
          const hay = `${e.title} ${e.summary} ${(e.tags || []).join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (countEl) countEl.textContent = String(filtered.length);
      if (catHost) {
        catHost.innerHTML = [
          `<button type="button" class="filter-pill ${activeCat === "all" ? "is-active" : ""}" data-lcat="all">Wszystkie</button>`,
          ...cats.map(
            (c) => `<button type="button" class="filter-pill ${activeCat === c ? "is-active" : ""}" data-lcat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
          )
        ].join("");
        $all("[data-lcat]", catHost).forEach((b) => {
          b.addEventListener("click", () => {
            activeCat = b.dataset.lcat;
            drawList();
            playKyrahCue("21");
          });
        });
      }

      if (!filtered.some((e) => e.id === activeId)) {
        activeId = filtered[0] ? filtered[0].id : "";
      }

      if (indexEl) {
        indexEl.innerHTML = filtered
          .map(
            (e) =>
              `<li><button type="button" class="lore-item-btn ${e.id === activeId ? "is-active" : ""}" data-lid="${escapeHtml(e.id)}">${escapeHtml(e.title)}</button></li>`
          )
          .join("");
        $all("[data-lid]", indexEl).forEach((b) => {
          b.addEventListener("click", () => {
            activeId = b.dataset.lid;
            drawList();
            playKyrahCue("22");
          });
        });
      }

      drawSheet(filtered.find((e) => e.id === activeId));
    }

    if (searchEl) {
      searchEl.addEventListener("input", () => {
        query = searchEl.value;
        drawList();
      });
    }
    drawList();
  }

  // Status (lista kontrolna w pamięci sesji)
  function renderStatus() {
    const st = contentRes.status || {};
    const badgeEl = $("#statusBadgeText");
    const headEl = $("#statusHeadline");
    const sumEl = $("#statusSummary");
    const metEl = $("#statusMetrics");
    const tenEl = $("#tensionsList");
    const chkEl = $("#checklistHost");
    const actEl = $("#statusActs");

    if (badgeEl) badgeEl.textContent = st.badge || "";
    if (headEl) headEl.textContent = st.headline || "";
    if (sumEl) sumEl.textContent = st.summary || "";

    if (metEl) {
      metEl.innerHTML = (st.metrics || [])
        .map(
          (m) => `
        <div class="metric-box">
          <strong>${escapeHtml(m.value)}</strong>
          <span>${escapeHtml(m.label)}</span>
        </div>`
        )
        .join("");
    }

    if (tenEl) {
      tenEl.innerHTML = (st.domainTensions || [])
        .map(
          (t) => `
        <div class="tension-item">
          <div class="tension-item__head">
            <span>${escapeHtml(t.name)}</span>
            <span>${escapeHtml(t.percent)}%</span>
          </div>
          <div class="tension-track">
            <div class="tension-fill" style="--fill: ${Number(t.percent) || 0}%"></div>
          </div>
          <p>${escapeHtml(t.detail)}</p>
        </div>`
        )
        .join("");
    }

    if (chkEl) {
      const doneSet = new Set();
      const drawChecklist = () => {
        chkEl.innerHTML = (st.checklist || [])
          .map((c) => {
            const done = doneSet.has(c.id);
            return `
            <button type="button" class="check-btn ${done ? "is-done" : ""}" data-chk="${escapeHtml(c.id)}" aria-pressed="${done}">
              <span class="check-btn__box">${done ? "✓" : ""}</span>
              <span class="check-btn__copy">
                <strong>${escapeHtml(c.title)}</strong>
                <span>${escapeHtml(c.note)}</span>
              </span>
            </button>`;
          })
          .join("");
        $all("[data-chk]", chkEl).forEach((b) => {
          b.addEventListener("click", () => {
            if (doneSet.has(b.dataset.chk)) doneSet.delete(b.dataset.chk);
            else doneSet.add(b.dataset.chk);
            drawChecklist();
          });
        });
      };
      drawChecklist();
    }

    if (actEl) {
      actEl.innerHTML = (st.acts || [])
        .map(
          (a) => `
        <div class="act-card">
          <span class="act-card__num">${escapeHtml(a.number)}</span>
          <h4>${escapeHtml(a.title)}</h4>
          <p class="act-card__status">${escapeHtml(a.status)}</p>
          <p>${escapeHtml(a.summary)}</p>
        </div>`
        )
        .join("");
    }

    const oathBtn = $("#oathPulseBtn");
    if (oathBtn) {
      oathBtn.addEventListener("click", () => {
        playKyrahCue("23");
        if (anime && typeof anime.animate === "function" && !prefersReducedMotion()) {
          anime.animate(".status-banner", {
            scale: [1, 1.015, 1],
            duration: 380,
            ease: "outElastic(1, .6)"
          });
        }
      });
    }
  }

  // Bind navigation triggers & dialogs
  $all("[data-go]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.go;
      const customCue = btn.dataset.kyrahCue;
      activateSection(target, { pushHash: true, withCue: !customCue });
      if (customCue) playKyrahCue(customCue);
    });
  });

  const mapPop = $("#mapPopoutBtn");
  if (mapPop) mapPop.addEventListener("click", () => playKyrahCue("19"));

  const notesPop = $("#notesPopoutBtn");
  if (notesPop) notesPop.addEventListener("click", () => playKyrahCue("20"));

  const mascotBtn = $("#kyrahMascotBtn");
  if (mascotBtn) mascotBtn.addEventListener("click", () => playKyrahCue("24"));

  const charModal = $("#characterModal");
  setupDialogLightDismiss(charModal, () => playKyrahCue("16"));

  const closeCharBtn = $("#closeCharModal");
  if (closeCharBtn && charModal) {
    closeCharBtn.addEventListener("click", () => {
      playKyrahCue("16");
      closeTopLayer(charModal);
    });
  }

  const modalToNotesBtn = $("#modalCharToNotes");
  if (modalToNotesBtn && charModal) {
    modalToNotesBtn.addEventListener("click", () => {
      closeTopLayer(charModal);
      activateSection("notatki", { pushHash: true, withCue: false });
      playKyrahCue("15");
    });
  }

  const cueModal = $("#cueSheetModal");
  setupDialogLightDismiss(cueModal);

  const openCueBtn = $("#openCueSheetBtn");
  if (openCueBtn && cueModal) {
    openCueBtn.addEventListener("click", () => cueModal.showModal());
  }

  const closeCueBtn = $("#closeCueModal");
  if (closeCueBtn && cueModal) {
    closeCueBtn.addEventListener("click", () => closeTopLayer(cueModal));
  }

  bindKyrahToggle();
  renderCueSheet();
  renderIntro();
  renderPostaci();
  renderKronika();
  renderLore();
  renderStatus();

  const initialHash = location.hash.replace(/^#/, "").trim();
  activateSection(SECTIONS.includes(initialHash) ? initialHash : "intro", { pushHash: false, withCue: false });

  window.addEventListener("hashchange", () => {
    const next = location.hash.replace(/^#/, "").trim();
    if (SECTIONS.includes(next) && next !== activeSection) {
      activateSection(next, { pushHash: false, withCue: false });
    }
  });
})();
