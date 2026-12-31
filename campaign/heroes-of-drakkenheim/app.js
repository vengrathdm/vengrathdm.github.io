const SECTIONS = ["intro", "postaci", "kronika", "mapa"];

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
  const [{ motion, anime }, contentRes, chronicleRes, coreCharsRes] = await Promise.all([
    loadMotionEngines(),
    fetchJson("./content.json"),
    fetchJson("./chronicle.json"),
    fetchJson("/core/data/characters.json").catch(() => [])
  ]);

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

  // Dark Mode Octarine Delerium Crystal Spores Canvas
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
    const crystals = Array.from({ length: 58 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      size: 1.6 + (i % 5) * 1.15,
      vx: (Math.random() - 0.5) * 0.00038,
      vy: -0.00018 - Math.random() * 0.00036,
      phase: Math.random() * Math.PI * 2,
      facet: i % 4
    }));

    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFrame(now = 0) {
      ctx.clearRect(0, 0, width, height);
      const t = now * 0.0012;
      const count = Math.max(14, Math.round(crystals.length * hazeState.intensity));

      for (let i = 0; i < count; i++) {
        const c = crystals[i];
        if (!hazeState.paused) {
          c.x += c.vx + hazeState.pointerX * 0.0001;
          c.y += c.vy * (0.7 + hazeState.intensity * 0.85);
          if (c.y < -0.04) c.y = 1.04;
          if (c.x < -0.04) c.x = 1.04;
          if (c.x > 1.04) c.x = -0.04;
        }
        const cx = c.x * width;
        const cy = c.y * height;
        const shift = Math.sin(t + c.phase);
        const alpha = (0.28 + hazeState.intensity * 0.34 + shift * 0.08).toFixed(2);

        let color;
        if (c.facet === 0) color = `rgba(181, 107, 255, ${alpha})`;
        else if (c.facet === 1) color = `rgba(213, 143, 255, ${alpha})`;
        else if (c.facet === 2) color = `rgba(198, 242, 92, ${alpha})`;
        else color = `rgba(120, 245, 194, ${alpha})`;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(c.phase + (hazeState.paused ? 0 : t * 0.35));
        ctx.beginPath();
        ctx.moveTo(0, -c.size * 1.45);
        ctx.lineTo(c.size * 0.85, 0);
        ctx.lineTo(0, c.size * 1.45);
        ctx.lineTo(-c.size * 0.85, 0);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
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
        drawFrame(performance.now());
      });
    }

    drawFrame(0);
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

    if (pushHash && location.hash !== `#${target}`) {
      history.replaceState(null, "", `#${target}`);
    }

    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    requestAnimationFrame(updateScrollProgress);

    if (anime && typeof anime.animate === "function" && !prefersReducedMotion()) {
      const activeEl = document.getElementById(target);
      if (activeEl) {
        anime.animate(activeEl.querySelectorAll(".crystal-card"), {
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
    if (partyImg) partyImg.src = camp.partyImage || "/campaign/heroes-of-drakkenheim/res/graphics/archive-image.jpg";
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
          <span class="telemetry-chip telemetry-chip--octarine">Napięcie: ${escapeHtml(f.tension)}%</span>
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

  // Modal Character Card (uniform across all 9 heroes)
  function openCharacterModal(c) {
    const modal = $("#characterModal");
    if (!modal || !c) return;
    $("#modalCharImg").src = c.portrait || "/campaign/heroes-of-drakkenheim/res/graphics/archive-image.jpg";
    $("#modalCharImg").alt = c.character || "";
    $("#modalCharMeta").textContent = `Gracz: ${c.player || "—"} · Status: ${c.status || "Martwa"}`;
    $("#modalCharName").textContent = c.character || "";
    $("#modalCharRole").textContent = `${c.race || ""} · ${(c.classes || []).join(" / ")}`;

    const bio = c.history && c.history !== "Brak zapisków."
      ? c.history
      : "Postać odnotowana w rejestrze poległych bohaterów Drakkenheim.";
    $("#modalCharBio").innerHTML = `<p>${escapeHtml(bio)}</p>`;
    modal.showModal();
  }

  // Render #postaci: ONLY the taller Full-Width Accordion for ALL 9 heroes
  function renderPostaci() {
    const meta = contentRes.charactersMeta || {};
    $("#charactersTitle").textContent = meta.title || "Dziewięciu poległych w mgle";
    $("#charactersDescription").textContent = meta.description || "";

    const accHost = $("#fallenAccordion");
    if (accHost) {
      accHost.innerHTML = characters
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
  }

  // Render #kronika (Playlist, search, chapters only — NO tag system)
  function renderKronika() {
    const chapters = chronicleRes.chapters || [];
    const sessions = chronicleRes.sessions || [];

    const chapterHost = $("#chapterPills");
    const jumpHost = $("#sessionJumpStrip");
    const counter = $("#chronicleCounter");
    const searchEl = $("#chronicleSearch");
    const clearBtn = $("#clearChronicleFilters");
    const listEl = $("#chronicleList");

    let selectedChapter = "all";
    let query = "";

    function draw() {
      const q = query.trim().toLowerCase();
      const filtered = sessions.filter((s) => {
        if (selectedChapter !== "all" && s.chapterId !== selectedChapter) return false;
        if (q && !`${s.number || ""} ${s.title || ""} ${s.summary || ""}`.toLowerCase().includes(q)) return false;
        return true;
      });

      if (counter) counter.textContent = `${filtered.length} / ${sessions.length} sesji`;
      if (clearBtn) clearBtn.hidden = !(selectedChapter !== "all" || q);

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

      if (!listEl) return;
      if (sessions.length === 0) {
        const ch = selectedChapter === "all" ? chapters[0] : chapters.find((c) => c.id === selectedChapter);
        listEl.innerHTML = `
          <div class="crystal-card chronicle-empty">
            <h3>${escapeHtml(ch ? ch.title : "Archiwum wideo kampanii")}</h3>
            <p class="section-copy">${escapeHtml(ch ? ch.description : "Wszystkie odcinki wyprawy zgromadzone są na playliście YouTube powyżej.")}</p>
          </div>`;
        return;
      }

      listEl.innerHTML = filtered
        .map((s) => {
          const videos = Array.isArray(s.videos) ? s.videos : s.videoUrl ? [{ label: "Nagranie YouTube", url: s.videoUrl }] : [];
          return `
          <article class="crystal-card chronicle-empty" id="session-${escapeHtml(s.id)}">
            <h3>Odcinek ${escapeHtml(s.number || "")} — ${escapeHtml(s.title)}</h3>
            <p class="section-copy">${escapeHtml(s.summary || "")}</p>
            <div class="filter-pills">
              ${videos.map((v) => `<a class="btn btn--octarine btn--sm" href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(v.label || "Oglądaj")} ↗</a>`).join("")}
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
        query = "";
        if (searchEl) searchEl.value = "";
        draw();
      });
    }
    draw();
  }

  // Bind Section Navigation & Modal
  $all("[data-go]").forEach((btn) => {
    btn.addEventListener("click", () => activateSection(btn.dataset.go, true));
  });

  const modal = $("#characterModal");
  setupDialogLightDismiss(modal);
  $("#closeCharModal").addEventListener("click", () => closeTopLayer(modal));

  renderIntro();
  renderPostaci();
  renderKronika();

  const initialHash = location.hash.replace(/^#/, "").trim();
  applySection(SECTIONS.includes(initialHash) ? initialHash : "intro", false);

  window.addEventListener("hashchange", () => {
    const next = location.hash.replace(/^#/, "").trim();
    if (SECTIONS.includes(next) && next !== activeSection) applySection(next, false);
  });
})();
