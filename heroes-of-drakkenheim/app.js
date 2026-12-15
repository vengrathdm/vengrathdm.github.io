const SECTIONS = ["intro", "postaci", "kronika", "mapa", "notatki", "lore", "status"];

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
  if (prefersReducedMotion() || !CSS.supports("transition-behavior: allow-discrete")) {
    dialogEl.close();
    return;
  }
  dialogEl.setAttribute("data-closing", "");
  const finish = () => {
    dialogEl.removeAttribute("data-closing");
    if (dialogEl.open) dialogEl.close();
  };
  const timer = window.setTimeout(finish, 260);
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

function setupDialogLightDismiss(dialogEl) {
  if (!dialogEl) return;
  dialogEl.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeTopLayer(dialogEl);
  });
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    dialogEl.addEventListener("click", (e) => {
      if (e.target === dialogEl) closeTopLayer(dialogEl);
    });
  }
}

function attachPointerTilt(cardEl) {
  if (!cardEl || prefersReducedMotion() || window.matchMedia("(hover: none)").matches) return;
  cardEl.addEventListener("pointermove", (e) => {
    const r = cardEl.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    cardEl.style.transform = `perspective(840px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg)`;
  });
  cardEl.addEventListener("pointerleave", () => {
    cardEl.style.transform = "";
  });
}

(async function init() {
  const [{ motion, anime }, contentRes, chronicleRes, loreRes, coreCharsRes, achRes] = await Promise.all([
    loadMotionEngines(),
    fetchJson("./content.json"),
    fetchJson("./chronicle.json"),
    fetchJson("./lore.json"),
    fetchJson("/core/data/characters.json").catch(() => []),
    fetchJson("/core/data/achievements.json").catch(() => [])
  ]);

  // Merge core registry records with inline fallback descriptions
  const rawCoreList = Array.isArray(coreCharsRes)
    ? coreCharsRes
    : coreCharsRes?.characters || Object.values(coreCharsRes || {});
  const coreMap = new Map(rawCoreList.map((c) => [c.id, c]));
  const fallbackList = contentRes.charactersMeta?.fallbackCharacters || [];
  const fallbackMap = new Map(fallbackList.map((c) => [c.id, c]));
  const charIds = contentRes.charactersMeta?.characterIds || fallbackList.map((c) => c.id);
  const characters = charIds
    .map((id) => ({ ...(fallbackMap.get(id) || {}), ...(coreMap.get(id) || {}) }))
    .filter((c) => c.id);

  const rawAchList = Array.isArray(achRes) ? achRes : achRes?.achievements || Object.values(achRes || {});
  const achMap = new Map(rawAchList.map((a) => [a.id, a]));

  // Ambient Mist & Delerium Spore Canvas
  const canvas = $("#hazeCanvas");
  const hazeToggleBtn = $("#hazeToggleBtn");
  const hazeState = {
    paused: prefersReducedMotion(),
    intensity: 0.72,
    pointerX: 0,
    pointerY: 0,
    rafId: 0
  };

  function startHazeCanvas() {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const spores = Array.from({ length: 46 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + (i % 4) * 1.1,
      vx: (Math.random() - 0.5) * 0.00035,
      vy: -0.00018 - Math.random() * 0.00035,
      amethyst: i % 3 !== 0
    }));

    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);
      const count = Math.max(10, Math.round(spores.length * hazeState.intensity));
      for (let i = 0; i < count; i++) {
        const s = spores[i];
        if (!hazeState.paused) {
          s.x += s.vx + hazeState.pointerX * 0.00008;
          s.y += s.vy * (0.7 + hazeState.intensity * 0.8);
          if (s.y < -0.04) s.y = 1.04;
          if (s.x < -0.04) s.x = 1.04;
          if (s.x > 1.04) s.x = -0.04;
        }
        const cx = s.x * width;
        const cy = s.y * height;
        ctx.beginPath();
        ctx.arc(cx, cy, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.amethyst
          ? `rgba(159, 121, 178, ${(0.22 + hazeState.intensity * 0.25).toFixed(2)})`
          : `rgba(111, 130, 125, ${(0.18 + hazeState.intensity * 0.2).toFixed(2)})`;
        ctx.fill();
      }
      if (!hazeState.paused) {
        hazeState.rafId = requestAnimationFrame(drawFrame);
      }
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", (e) => {
      hazeState.pointerX = e.clientX / Math.max(1, width) - 0.5;
      hazeState.pointerY = e.clientY / Math.max(1, height) - 0.5;
      const heroImg = $("#heroBgImg");
      if (heroImg && !hazeState.paused && !prefersReducedMotion()) {
        heroImg.style.transform = `scale(1.05) translate(${(-hazeState.pointerX * 12).toFixed(1)}px, ${(-hazeState.pointerY * 8).toFixed(1)}px)`;
      }
    });

    if (hazeToggleBtn) {
      hazeToggleBtn.textContent = hazeState.paused ? "Wznów mgłę" : "Wstrzymaj mgłę";
      hazeToggleBtn.addEventListener("click", () => {
        hazeState.paused = !hazeState.paused;
        hazeToggleBtn.textContent = hazeState.paused ? "Wznów mgłę" : "Wstrzymaj mgłę";
        cancelAnimationFrame(hazeState.rafId);
        if (!hazeState.paused) drawFrame();
        else drawFrame();
      });
    }

    drawFrame();
  }
  startHazeCanvas();

  // Soundtrack Player
  const audioBtn = $("#audioToggleBtn");
  const audioLabel = $("#audioBtnLabel");
  let bgAudio = null;
  let audioPlaying = false;
  if (audioBtn) {
    audioBtn.addEventListener("click", () => {
      if (!bgAudio) {
        bgAudio = new Audio("./res/audio/Drakkenheim.mp3");
        bgAudio.loop = true;
      }
      if (audioPlaying) {
        bgAudio.pause();
        audioPlaying = false;
        audioBtn.classList.remove("is-playing");
        if (audioLabel) audioLabel.textContent = "Odtwórz motyw";
      } else {
        bgAudio.play().catch(() => {});
        audioPlaying = true;
        audioBtn.classList.add("is-playing");
        if (audioLabel) audioLabel.textContent = "Wycisz motyw";
      }
    });
  }

  // Scroll Progress Bar
  function updateScrollProgress() {
    const bar = $("#scrollProgress");
    if (!bar) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    bar.style.transform = `scaleX(${ratio})`;
  }
  window.addEventListener("scroll", updateScrollProgress, { passive: true });

  // Section Navigation with View Transitions + Indicator Pill
  let activeSection = "intro";

  function moveRailIndicator(btn) {
    const ind = $("#railIndicator");
    if (!ind || !btn) return;
    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    const props = isDesktop
      ? { x: 0, y: btn.offsetTop, width: btn.offsetWidth, height: btn.offsetHeight }
      : { x: btn.offsetLeft, y: 0, width: btn.offsetWidth, height: btn.offsetHeight };

    if (motion && typeof motion.animate === "function" && !prefersReducedMotion()) {
      motion.animate(ind, props, { type: "spring", stiffness: 420, damping: 32 });
    } else {
      ind.style.transform = `translate(${props.x}px, ${props.y}px)`;
      ind.style.width = `${props.width}px`;
      ind.style.height = `${props.height}px`;
    }
    if (!isDesktop) {
      btn.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest", inline: "center" });
    }
  }

  function applySection(sectionId, pushHash = true) {
    const target = SECTIONS.includes(sectionId) ? sectionId : "intro";
    activeSection = target;

    $all("[data-page-section]").forEach((sec) => {
      const match = sec.id === target;
      sec.hidden = !match;
      sec.classList.toggle("is-active", match);
    });

    let activeBtn = null;
    $all("#navTabs [data-go]").forEach((btn) => {
      const current = btn.dataset.go === target;
      if (current) {
        btn.setAttribute("aria-current", "page");
        activeBtn = btn;
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    if (activeBtn) requestAnimationFrame(() => moveRailIndicator(activeBtn));

    if (target === "mapa") {
      const f = $("#mapaFrame");
      if (f && !f.src && f.dataset.src) f.src = f.dataset.src;
    }
    if (target === "notatki") {
      const f = $("#notatkiFrame");
      if (f && !f.src && f.dataset.src) f.src = f.dataset.src;
    }

    if (pushHash && location.hash !== `#${target}`) {
      history.replaceState(null, "", `#${target}`);
    }

    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    requestAnimationFrame(updateScrollProgress);

    if (anime && typeof anime.animate === "function" && !prefersReducedMotion()) {
      const activeEl = document.getElementById(target);
      if (activeEl) {
        anime.animate(activeEl.querySelectorAll(".chamfer-card"), {
          opacity: [0.85, 1],
          translateY: [10, 0],
          duration: 340,
          delay: anime.stagger ? anime.stagger(35) : 0,
          ease: "outQuad"
        });
      }
    }
  }

  function activateSection(sectionId, pushHash = true) {
    if ("startViewTransition" in document && !prefersReducedMotion()) {
      document.startViewTransition(() => applySection(sectionId, pushHash));
    } else {
      applySection(sectionId, pushHash);
    }
  }

  window.addEventListener("resize", () => {
    const curBtn = $(`#navTabs [data-go="${activeSection}"]`);
    if (curBtn) moveRailIndicator(curBtn);
    updateScrollProgress();
  });

  // Render #intro
  function renderIntro() {
    const camp = contentRes.campaign || {};
    $("#heroKicker").textContent = camp.kicker || "";
    $("#heroLead").textContent = camp.lead || "";
    const ytHref = camp.playlistUrl || "https://www.youtube.com/playlist?list=PL-Lm83myvu0gBFw0xXSuH_wkSsoMBIeBv";
    $("#heroPlaylistBtn").href = ytHref;
    $("#chroniclePlaylistBtn").href = ytHref;

    $("#introTitle").textContent = camp.introTitle || "";
    $("#introParagraphs").innerHTML = (camp.introParagraphs || [])
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join("");

    $("#dossierList").innerHTML = (camp.dossier || [])
      .map(
        (d) => `
      <div class="dossier-list__row">
        <dt>${escapeHtml(d.label)}</dt>
        <dd>${escapeHtml(d.value)}</dd>
      </div>`
      )
      .join("");

    const partyImg = $("#partyImage");
    if (partyImg) partyImg.src = camp.partyImage || "/heroes-of-drakkenheim/res/graphics/archive-image.jpg";
    $("#partyTitle").textContent = camp.partyTitle || "";
    $("#partyDescription").textContent = camp.partyDescription || "";
    attachPointerTilt($("#partyArchiveCard"));

    // Contamination Scanner
    const stages = contentRes.contaminationStages || [];
    let currentStageIdx = 3;

    function drawStage(idx) {
      const stage = stages[idx];
      if (!stage) return;
      currentStageIdx = idx;
      hazeState.intensity = stage.intensity;
      $("#contamLevelBadge").textContent = `Poziom ${stage.level} / ${stages.length}`;
      $("#contamBar").style.width = `${stage.percent}%`;
      $all(".stage-btn", $("#contamSteps")).forEach((b, i) => b.classList.toggle("is-active", i === idx));
      $("#contamReadout").innerHTML = `
        <h3>${escapeHtml(stage.title)}</h3>
        <p><strong>Objaw:</strong> ${escapeHtml(stage.symptom)}</p>
        <p><strong>Konsekwencja:</strong> ${escapeHtml(stage.effect)}</p>`;
    }

    $("#contamSteps").innerHTML = stages
      .map(
        (s, i) =>
          `<button type="button" class="stage-btn ${i === currentStageIdx ? "is-active" : ""}" data-stage-i="${i}">${escapeHtml(s.title)}</button>`
      )
      .join("");

    $all("[data-stage-i]", $("#contamSteps")).forEach((btn) => {
      btn.addEventListener("click", () => drawStage(Number(btn.dataset.stageI)));
    });
    drawStage(currentStageIdx);

    // 5-Faction Matrix
    const factions = contentRes.factions || [];
    let factionIdx = 0;

    function drawFaction(idx) {
      const f = factions[idx];
      if (!f) return;
      factionIdx = idx;
      $all("[data-fac-i]", $("#factionTabs")).forEach((b, i) => b.classList.toggle("is-active", i === idx));
      $("#factionDetail").innerHTML = `
        <h3>${escapeHtml(f.name)}</h3>
        <p class="faction-detail__motto">„${escapeHtml(f.motto)}”</p>
        <div class="faction-detail__meta">
          <span class="telemetry-chip">Stanowisko: ${escapeHtml(f.stance)}</span>
          <span class="telemetry-chip telemetry-chip--amethyst">Napięcie: ${escapeHtml(f.tension)}%</span>
        </div>
        <p class="section-copy">${escapeHtml(f.goal)}</p>`;
    }

    $("#factionTabs").innerHTML = factions
      .map(
        (f, i) =>
          `<button type="button" class="pill-btn ${i === factionIdx ? "is-active" : ""}" data-fac-i="${i}">${escapeHtml(f.name)}</button>`
      )
      .join("");

    $all("[data-fac-i]", $("#factionTabs")).forEach((btn) => {
      btn.addEventListener("click", () => drawFaction(Number(btn.dataset.facI)));
    });
    drawFaction(factionIdx);
  }

  // Modal Character Card
  function openCharacterModal(c) {
    const modal = $("#characterModal");
    if (!modal || !c) return;
    $("#modalCharImg").src = c.portrait || "/heroes-of-drakkenheim/res/graphics/archive-image.jpg";
    $("#modalCharImg").alt = c.character || "";
    $("#modalCharMeta").textContent = `Gracz: ${c.player || "—"} · Status: ${c.status || "Martwa"}`;
    $("#modalCharName").textContent = c.character || "";
    $("#modalCharRole").textContent = `${c.race || ""} · ${(c.classes || []).join(" / ")}`;

    const achBadges = (c.achievementIds || []).map((id) => {
      const ach = achMap.get(id);
      return `<span class="telemetry-chip telemetry-chip--amethyst">${escapeHtml(ach ? ach.name : id)}</span>`;
    });
    $("#modalCharBadges").innerHTML = achBadges.join("");

    const bio = c.history && c.history !== "Brak zapisków."
      ? c.history
      : "Postać odnotowana w rejestrze poległych bohaterów Drakkenheim bez zachowanych obszernych kronik osobistych.";
    $("#modalCharBio").innerHTML = `<p>${escapeHtml(bio)}</p>`;
    modal.showModal();
  }

  // Render #postaci
  function renderPostaci() {
    const meta = contentRes.charactersMeta || {};
    $("#charactersTitle").textContent = meta.title || "Bohaterowie ruin";
    $("#charactersDescription").textContent = meta.description || "";

    // Pure-CSS Full-Width Horizontal Hover Accordion for 4 Featured Fallen
    const featuredIds = contentRes.featuredFallen || ["char-0250", "char-0251", "char-0205", "char-0270"];
    const featured = featuredIds.map((id) => characters.find((c) => c.id === id)).filter(Boolean);
    const accHost = $("#fallenAccordion");
    if (accHost) {
      accHost.innerHTML = featured
        .map(
          (c) => `
        <button type="button" class="h-accordion__panel" data-cid="${escapeHtml(c.id)}" style="--panel-bg: url('${escapeHtml(c.portrait)}')">
          <h3 class="h-accordion__heading">${escapeHtml(c.character)}</h3>
        </button>`
        )
        .join("");

      $all("[data-cid]", accHost).forEach((panel) => {
        panel.addEventListener("click", () => {
          const hero = characters.find((c) => c.id === panel.dataset.cid);
          openCharacterModal(hero);
        });
      });
    }

    let filterMode = "all";
    const grid = $("#rosterGrid");
    const countChip = $("#rosterCountChip");

    function drawRoster() {
      const filtered = characters.filter((c) => {
        if (filterMode === "mutant") return (c.achievementIds || []).includes("mutant");
        if (filterMode === "notes") return Boolean(c.history && c.history !== "Brak zapisków.");
        return true;
      });
      if (countChip) countChip.textContent = `${filtered.length} / ${characters.length} postaci`;
      if (!grid) return;

      grid.innerHTML = filtered
        .map((c) => {
          const mut = (c.achievementIds || []).includes("mutant")
            ? `<span class="telemetry-chip telemetry-chip--amethyst">Mutant</span>`
            : "";
          return `
          <button type="button" class="chamfer-card hero-card tilt-card" data-char-open="${escapeHtml(c.id)}">
            <div class="hero-card__media">
              <img src="${escapeHtml(c.portrait)}" alt="${escapeHtml(c.character)}" loading="lazy" />
            </div>
            <div class="hero-card__body">
              <span class="hero-card__meta">${escapeHtml(c.race)} · ${escapeHtml((c.classes || []).join(" / "))}</span>
              <h3>${escapeHtml(c.character)}</h3>
              <span class="hero-card__meta">Gracz: ${escapeHtml(c.player)} · ${escapeHtml(c.status)}</span>
              <div class="hero-card__badges">${mut}</div>
            </div>
          </button>`;
        })
        .join("");

      $all("[data-char-open]", grid).forEach((card) => {
        attachPointerTilt(card);
        card.addEventListener("click", () => {
          const hero = characters.find((c) => c.id === card.dataset.charOpen);
          openCharacterModal(hero);
        });
      });
    }

    $all("[data-rfilter]", $("#rosterFilters")).forEach((btn) => {
      btn.addEventListener("click", () => {
        filterMode = btn.dataset.rfilter || "all";
        $all("[data-rfilter]", $("#rosterFilters")).forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        drawRoster();
      });
    });

    drawRoster();
  }

  // Render #kronika (developer-side tags infrastructure preserved, no browser editor)
  function renderKronika() {
    const chapters = chronicleRes.chapters || [];
    const sessions = chronicleRes.sessions || [];
    const tagCats = chronicleRes.tagCategories || [];

    const chapterHost = $("#chapterPills");
    const jumpHost = $("#sessionJumpStrip");
    const tagDock = $("#tagFilterDock");
    const tagCatHost = $("#tagCategoryTabs");
    const tagCloud = $("#tagCloud");
    const counter = $("#chronicleCounter");
    const searchEl = $("#chronicleSearch");
    const clearBtn = $("#clearChronicleFilters");
    const listEl = $("#chronicleList");

    let selectedChapter = "all";
    let selectedTagCat = "all";
    let selectedTag = "";
    let query = "";

    const allTags = [];
    sessions.forEach((s) => {
      (s.tags || []).forEach((t) => {
        const label = typeof t === "string" ? t : t.label;
        const cat = typeof t === "string" ? "hazard" : t.category || "hazard";
        if (label && !allTags.some((x) => x.label === label)) allTags.push({ label, category: cat });
      });
    });

    function draw() {
      const q = query.trim().toLowerCase();
      const filtered = sessions.filter((s) => {
        if (selectedChapter !== "all" && s.chapterId !== selectedChapter) return false;
        if (selectedTag && !(s.tags || []).some((t) => (typeof t === "string" ? t : t.label) === selectedTag)) {
          return false;
        }
        if (q && !`${s.number || ""} ${s.title || ""} ${s.summary || ""}`.toLowerCase().includes(q)) return false;
        return true;
      });

      if (counter) counter.textContent = `${filtered.length} / ${sessions.length} sesji`;
      if (clearBtn) clearBtn.hidden = !(selectedChapter !== "all" || selectedTag || q);

      if (chapterHost) {
        chapterHost.innerHTML = [
          `<button type="button" class="pill-btn ${selectedChapter === "all" ? "is-active" : ""}" data-ch="all">Wszystkie akty</button>`,
          ...chapters.map(
            (c) => `<button type="button" class="pill-btn ${selectedChapter === c.id ? "is-active" : ""}" data-ch="${escapeHtml(c.id)}">${escapeHtml(c.title)}</button>`
          )
        ].join("");
        $all("[data-ch]", chapterHost).forEach((b) => {
          b.addEventListener("click", () => {
            selectedChapter = b.dataset.ch;
            draw();
          });
        });
      }

      if (jumpHost) {
        jumpHost.innerHTML = filtered
          .map((s) => `<a class="pill-btn" href="#session-${escapeHtml(s.id)}">Odc. ${escapeHtml(s.number || "")}</a>`)
          .join("");
      }

      if (tagDock) {
        tagDock.hidden = allTags.length === 0;
        if (allTags.length > 0 && tagCatHost && tagCloud) {
          tagCatHost.innerHTML = [
            `<button type="button" class="pill-btn ${selectedTagCat === "all" ? "is-active" : ""}" data-tcat="all">Wszystkie</button>`,
            ...tagCats.map((tc) => `<button type="button" class="pill-btn ${selectedTagCat === tc.id ? "is-active" : ""}" data-tcat="${escapeHtml(tc.id)}">${escapeHtml(tc.label)}</button>`)
          ].join("");
          $all("[data-tcat]", tagCatHost).forEach((b) => {
            b.addEventListener("click", () => {
              selectedTagCat = b.dataset.tcat;
              draw();
            });
          });
          tagCloud.innerHTML = allTags
            .filter((t) => selectedTagCat === "all" || t.category === selectedTagCat)
            .map((t) => `<button type="button" class="pill-btn ${selectedTag === t.label ? "is-active" : ""}" data-tag="${escapeHtml(t.label)}">#${escapeHtml(t.label)}</button>`)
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
          <div class="chamfer-card chronicle-empty">
            <h3>${escapeHtml(ch ? ch.title : "Archiwum wideo kampanii")}</h3>
            <p class="section-copy">${escapeHtml(ch ? ch.description : "Wszystkie odcinki wyprawy zgromadzone są na playliście YouTube powyżej.")}</p>
          </div>`;
        return;
      }

      listEl.innerHTML = filtered
        .map((s) => {
          const videos = Array.isArray(s.videos) ? s.videos : s.videoUrl ? [{ label: "Nagranie YouTube", url: s.videoUrl }] : [];
          return `
          <article class="chamfer-card chronicle-empty" id="session-${escapeHtml(s.id)}">
            <h3>Odcinek ${escapeHtml(s.number || "")} — ${escapeHtml(s.title)}</h3>
            <p class="section-copy">${escapeHtml(s.summary || "")}</p>
            <div class="filter-pills">
              ${videos.map((v) => `<a class="btn btn--amethyst btn--sm" href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(v.label || "Oglądaj")} ↗</a>`).join("")}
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
      });
    }
    draw();
  }

  // Render #lore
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
        sheetEl.innerHTML = `<p class="section-copy">Brak pasujących zapisów w archiwum.</p>`;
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
          ${(entry.tags || []).map((t) => `<span class="telemetry-chip">#${escapeHtml(t)}</span>`).join("")}
        </div>`;
    }

    function drawList() {
      const q = query.trim().toLowerCase();
      const filtered = entries.filter((e) => {
        if (activeCat !== "all" && e.category !== activeCat) return false;
        if (q && !`${e.title} ${e.summary} ${(e.tags || []).join(" ")}`.toLowerCase().includes(q)) return false;
        return true;
      });
      if (countEl) countEl.textContent = String(filtered.length);
      if (!filtered.some((e) => e.id === activeId)) activeId = filtered[0] ? filtered[0].id : "";

      if (catHost) {
        catHost.innerHTML = [
          `<button type="button" class="pill-btn ${activeCat === "all" ? "is-active" : ""}" data-lcat="all">Wszystkie</button>`,
          ...cats.map((c) => `<button type="button" class="pill-btn ${activeCat === c ? "is-active" : ""}" data-lcat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
        ].join("");
        $all("[data-lcat]", catHost).forEach((b) => {
          b.addEventListener("click", () => {
            activeCat = b.dataset.lcat;
            drawList();
          });
        });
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

  // Render #status
  function renderStatus() {
    const st = contentRes.status || {};
    $("#statusBadgeText").textContent = st.badge || "";
    $("#statusHeadline").textContent = st.headline || "";
    $("#statusSummary").textContent = st.summary || "";

    $("#statusMetrics").innerHTML = (st.metrics || [])
      .map(
        (m) => `
      <div class="metric-box">
        <strong>${escapeHtml(m.value)}</strong>
        <span>${escapeHtml(m.label)}</span>
      </div>`
      )
      .join("");

    $("#tensionsList").innerHTML = (st.domainTensions || [])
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

    const doneSet = new Set((st.checklist || []).map((c) => c.id));
    const chkHost = $("#checklistHost");
    function drawChecklist() {
      chkHost.innerHTML = (st.checklist || [])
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
      $all("[data-chk]", chkHost).forEach((b) => {
        b.addEventListener("click", () => {
          if (doneSet.has(b.dataset.chk)) doneSet.delete(b.dataset.chk);
          else doneSet.add(b.dataset.chk);
          drawChecklist();
        });
      });
    }
    drawChecklist();

    $("#statusActs").innerHTML = (st.acts || [])
      .map(
        (a) => `
      <div class="act-card">
        <span class="telemetry-chip">${escapeHtml(a.number)}</span>
        <h4>${escapeHtml(a.title)}</h4>
        <p class="act-card__status">${escapeHtml(a.status)}</p>
        <p>${escapeHtml(a.summary)}</p>
      </div>`
      )
      .join("");
  }

  // Bind Section Navigation & Modal
  $all("[data-go]").forEach((btn) => {
    btn.addEventListener("click", () => activateSection(btn.dataset.go, true));
  });

  const modal = $("#characterModal");
  setupDialogLightDismiss(modal);
  $("#closeCharModal").addEventListener("click", () => closeTopLayer(modal));
  $("#modalCharToNotes").addEventListener("click", () => {
    closeTopLayer(modal);
    activateSection("notatki", true);
  });

  renderIntro();
  renderPostaci();
  renderKronika();
  renderLore();
  renderStatus();

  const initialHash = location.hash.replace(/^#/, "").trim();
  applySection(SECTIONS.includes(initialHash) ? initialHash : "intro", false);

  window.addEventListener("hashchange", () => {
    const next = location.hash.replace(/^#/, "").trim();
    if (SECTIONS.includes(next) && next !== activeSection) applySection(next, false);
  });
})();
