const SECTIONS = ["intro", "postaci", "kronika"];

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

function closeTopLayer(dialogEl, onClosed) {
  if (!dialogEl || !dialogEl.open) return;
  if (prefersReducedMotion() || !CSS.supports("transition-behavior: allow-discrete")) {
    dialogEl.close();
    if (onClosed) onClosed();
    return;
  }
  dialogEl.setAttribute("data-closing", "");
  const finish = () => {
    dialogEl.removeAttribute("data-closing");
    if (dialogEl.open) dialogEl.close();
    if (onClosed) onClosed();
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

function setupDialogLightDismiss(dialogEl, onClosed) {
  if (!dialogEl) return;
  dialogEl.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeTopLayer(dialogEl, onClosed);
  });
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    dialogEl.addEventListener("click", (e) => {
      if (e.target === dialogEl) closeTopLayer(dialogEl, onClosed);
    });
  } else {
    dialogEl.addEventListener("close", () => {
      if (onClosed) onClosed();
    });
  }
}

function extractYoutubeId(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return u.pathname.replace(/^\//, "").split("/")[0];
    if (u.searchParams.has("v")) return u.searchParams.get("v");
  } catch (_) {}
  return "";
}

(async function init() {
  const [{ anime }, contentRes, chronicleRes, coreCharsRes, achRes] = await Promise.all([
    loadMotionEngines(),
    fetchJson("./content.json"),
    fetchJson("./chronicle.json"),
    fetchJson("/core/data/characters.json").catch(() => []),
    fetchJson("/core/data/achievements.json").catch(() => [])
  ]);

  // Characters merge (core registry + fallback)
  const rawCoreList = Array.isArray(coreCharsRes)
    ? coreCharsRes
    : coreCharsRes?.characters || Object.values(coreCharsRes || {});
  const coreMap = new Map(rawCoreList.map((c) => [c.id, c]));
  const fallbackList = contentRes.characters?.fallbackCharacters || [];
  const fallbackMap = new Map(fallbackList.map((c) => [c.id, c]));
  const charIds = contentRes.characters?.characterIds || fallbackList.map((c) => c.id);
  const characters = charIds
    .map((id) => ({ ...(fallbackMap.get(id) || {}), ...(coreMap.get(id) || {}) }))
    .filter((c) => c.id);

  const rawAchList = Array.isArray(achRes) ? achRes : achRes?.achievements || Object.values(achRes || {});
  const achMap = new Map(rawAchList.map((a) => [a.id, a]));

  // Drifting Winter Snow & Samhain Hearth Sparks Canvas
  const canvas = $("#winterCanvas");
  const snowToggleBtn = $("#snowToggleBtn");
  const storm = {
    paused: prefersReducedMotion(),
    windX: 0.00025,
    rafId: 0
  };

  function startWinterCanvas() {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const flakes = Array.from({ length: 68 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.1 + (i % 4) * 0.85,
      vy: 0.00045 + Math.random() * 0.00065,
      sway: Math.random() * Math.PI * 2,
      ember: i % 11 === 0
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
      const t = now * 0.001;

      for (const f of flakes) {
        if (!storm.paused) {
          f.x += storm.windX + Math.sin(t + f.sway) * 0.00022;
          f.y += f.ember ? -f.vy * 0.6 : f.vy;
          if (f.y > 1.03) {
            f.y = -0.03;
            f.x = Math.random();
          }
          if (f.y < -0.03) {
            f.y = 1.02;
            f.x = Math.random();
          }
          if (f.x > 1.03) f.x = -0.03;
          if (f.x < -0.03) f.x = 1.03;
        }
        ctx.beginPath();
        ctx.arc(f.x * width, f.y * height, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.ember
          ? "rgba(217, 140, 58, 0.42)"
          : f.r > 2.4
            ? "rgba(228, 240, 248, 0.34)"
            : "rgba(180, 221, 242, 0.24)";
        ctx.fill();
      }

      if (!storm.paused) {
        storm.rafId = requestAnimationFrame(drawFrame);
      }
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", (e) => {
      storm.windX = ((e.clientX / Math.max(1, width)) - 0.5) * 0.00085;
    });

    if (snowToggleBtn) {
      snowToggleBtn.textContent = storm.paused ? "Zbudź zamieć" : "Uspokój zamieć";
      snowToggleBtn.addEventListener("click", () => {
        storm.paused = !storm.paused;
        snowToggleBtn.textContent = storm.paused ? "Zbudź zamieć" : "Uspokój zamieć";
        cancelAnimationFrame(storm.rafId);
        drawFrame(performance.now());
      });
    }

    drawFrame(0);
  }
  startWinterCanvas();

  // Pieśń Morrigan Audio Clasp
  const audioBtn = $("#audioToggleBtn");
  const audioLabel = $("#audioBtnLabel");
  let bgAudio = null;
  let audioPlaying = false;
  if (audioBtn) {
    audioBtn.addEventListener("click", () => {
      if (!bgAudio) {
        bgAudio = new Audio("./res/audio/Morrigan.mp3");
        bgAudio.loop = true;
      }
      if (audioPlaying) {
        bgAudio.pause();
        audioPlaying = false;
        audioBtn.classList.remove("is-playing");
        if (audioLabel) audioLabel.textContent = "Pieśń Morrigan";
      } else {
        bgAudio.play().catch(() => {});
        audioPlaying = true;
        audioBtn.classList.add("is-playing");
        if (audioLabel) audioLabel.textContent = "Uciszyć pieśń";
      }
    });
  }

  // Section Navigation (3 sections only: intro, postaci, kronika)
  let activeSection = "intro";

  function applySection(sectionId, pushHash = true) {
    const target = SECTIONS.includes(sectionId) ? sectionId : "intro";
    activeSection = target;

    $all("[data-page-section]").forEach((sec) => {
      const match = sec.id === target;
      sec.hidden = !match;
      sec.classList.toggle("is-active", match);
    });

    $all("#navTabs [data-go]").forEach((btn) => {
      if (btn.dataset.go === target) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    if (pushHash && location.hash !== `#${target}`) {
      history.replaceState(null, "", `#${target}`);
    }

    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });

    if (anime && typeof anime.animate === "function" && !prefersReducedMotion()) {
      const activeEl = document.getElementById(target);
      if (activeEl) {
        anime.animate(activeEl.querySelectorAll(".vellum-slab, .session-plaque, .omen-stone-btn"), {
          opacity: [0.85, 1],
          translateY: [10, 0],
          duration: 360,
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

  // Render #intro
  function renderIntro() {
    const camp = contentRes.campaign || {};
    $("#heroKicker").textContent = camp.kicker || "";
    $("#heroLead").textContent = camp.lead || "";
    $("#introTitle").textContent = camp.introTitle || "";
    $("#introParagraphs").innerHTML = (camp.introParagraphs || [])
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join("");

    $("#dossierList").innerHTML = (camp.dossier || [])
      .map(
        (d) => `
      <div class="dossier-stone">
        <dt>${escapeHtml(d.label)}</dt>
        <dd>${escapeHtml(d.value)}</dd>
      </div>`
      )
      .join("");

    const treeImg = $("#treeImage");
    if (treeImg) treeImg.src = camp.treeImage || "./res/graphics/archive-illustration.jpg";
    $("#treeTitle").textContent = camp.treeTitle || "Kamienne Drzewo Irgaelii";
    $("#treeCaption").textContent = camp.treeCaption || "";

    // Interactive Ogham Standing-Stone Circle
    const omens = contentRes.winterOmens || [];
    let omenIdx = 0;

    function drawOmen(idx) {
      const o = omens[idx];
      if (!o) return;
      omenIdx = idx;
      $all("[data-omen-i]", $("#omenStones")).forEach((b, i) => b.classList.toggle("is-active", i === idx));
      $("#omenTablet").innerHTML = `
        <div class="omen-tablet__ogham" aria-hidden="true">${escapeHtml(o.ogham)}</div>
        <h3>${escapeHtml(o.title)}</h3>
        <p class="omen-tablet__place">${escapeHtml(o.place)}</p>
        <p>${escapeHtml(o.body)}</p>`;
    }

    $("#omenStones").innerHTML = omens
      .map(
        (o, i) => `
      <button type="button" class="omen-stone-btn ${i === omenIdx ? "is-active" : ""}" data-omen-i="${i}">
        <span class="omen-stone-btn__ogham" aria-hidden="true">${escapeHtml(o.ogham)}</span>
        <span class="omen-stone-btn__title">${escapeHtml(o.title)}</span>
      </button>`
      )
      .join("");

    $all("[data-omen-i]", $("#omenStones")).forEach((btn) => {
      btn.addEventListener("click", () => drawOmen(Number(btn.dataset.omenI)));
    });
    drawOmen(omenIdx);
  }

  // Modal Character Stone
  function openCharacterModal(c) {
    const modal = $("#characterModal");
    if (!modal || !c) return;
    $("#modalCharImg").src = c.portrait || "./res/graphics/archive-illustration.jpg";
    $("#modalCharImg").alt = c.character || "";
    $("#modalCharMeta").textContent = `Gracz: ${c.player || "—"} · Los: ${c.status || "—"}`;
    $("#modalCharName").textContent = c.character || "";
    $("#modalCharRole").textContent = `${c.race || ""} · ${(c.classes || []).join(" / ")}`;

    const achs = (c.achievementIds || []).map((id) => {
      const a = achMap.get(id);
      return `<span class="carved-count">${escapeHtml(a ? a.name : id)}</span>`;
    });
    $("#modalCharAch").innerHTML = achs.join("");

    const bio = c.history && c.history !== "Brak zapisków."
      ? c.history
      : "Imię zachowane w kamiennym rejestrze Irgaelii pośród zimy Samhain i wypraw do Krain Wiecznej Zimy.";
    $("#modalCharBio").innerHTML = `<p>${escapeHtml(bio)}</p>`;
    modal.showModal();
  }

  // Render #postaci: 7 Towering Weathered Standing Stones Accordion
  function renderPostaci() {
    const meta = contentRes.characters || {};
    $("#charactersTitle").textContent = meta.title || "Siedem Kamieni Drużyny";
    $("#charactersDescription").textContent = meta.description || "";

    const host = $("#heroMenhirs");
    if (!host) return;
    host.innerHTML = characters
      .map(
        (c) => `
      <button type="button" class="h-accordion__panel" data-cid="${escapeHtml(c.id)}" style="--panel-bg: url('${escapeHtml(c.portrait)}')">
        <h3 class="h-accordion__heading">${escapeHtml(c.character)}</h3>
      </button>`
      )
      .join("");

    $all("[data-cid]", host).forEach((panel) => {
      panel.addEventListener("click", () => {
        const hero = characters.find((c) => c.id === panel.dataset.cid);
        openCharacterModal(hero);
      });
    });
  }

  // Hearthside Video Modal
  const videoModal = $("#videoModal");
  setupDialogLightDismiss(videoModal, () => {
    const host = $("#videoModalPlayerHost");
    if (host) host.innerHTML = "";
  });
  $("#closeVideoModal").addEventListener("click", () => {
    closeTopLayer(videoModal, () => {
      const host = $("#videoModalPlayerHost");
      if (host) host.innerHTML = "";
    });
  });

  function openSessionVideo(session) {
    const recUrl = session.recordings?.[0]?.url || "";
    const ytId = extractYoutubeId(recUrl);
    $("#videoModalNum").textContent = session.sessionNumber || "";
    $("#videoModalTitle").textContent = session.title || "";
    $("#videoModalDirect").href = recUrl || "#";

    const host = $("#videoModalPlayerHost");
    if (host) {
      host.innerHTML = ytId
        ? `<iframe src="https://www.youtube-nocookie.com/embed/${escapeHtml(ytId)}?autoplay=1" title="${escapeHtml(session.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`
        : `<p class="carved-copy">Otwórz nagranie bezpośrednio w YouTube.</p>`;
    }
    videoModal.showModal();
  }

  // Render #kronika: 4 Bog-Oak Books + Search + 20 Carved Plaques (ZERO tag system)
  function renderKronika() {
    $("#chronicleTitle").textContent = chronicleRes.title || "Dwudziestka zimy";
    $("#chronicleDesc").textContent = chronicleRes.description || "";

    const books = chronicleRes.books || [];
    const sessions = chronicleRes.sessions || [];
    const bookMap = new Map(books.map((b) => [b.id, b]));

    const stavesHost = $("#bookStaves");
    const searchEl = $("#chronicleSearch");
    const countEl = $("#chronicleCounter");
    const clearBtn = $("#clearChronicleFilters");
    const listEl = $("#chronicleList");

    let activeBook = "all";
    let query = "";

    function draw() {
      const q = query.trim().toLowerCase();
      const filtered = sessions.filter((s) => {
        if (activeBook !== "all" && s.bookId !== activeBook) return false;
        if (q) {
          const hay = `${s.sessionNumber || ""} ${s.title || ""} ${s.description || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (countEl) countEl.textContent = `${filtered.length} z ${sessions.length} wypraw`;
      if (clearBtn) clearBtn.hidden = !(activeBook !== "all" || q);

      if (stavesHost) {
        stavesHost.innerHTML = [
          `<button type="button" class="stave-btn ${activeBook === "all" ? "is-active" : ""}" data-book="all">
            <span>Wszystkie Księgi (20)</span>
            <span class="stave-btn__ogham" aria-hidden="true">᚛᚜</span>
          </button>`,
          ...books.map(
            (b) => `
            <button type="button" class="stave-btn ${activeBook === b.id ? "is-active" : ""}" data-book="${escapeHtml(b.id)}">
              <span>${escapeHtml(b.title)}</span>
              <span class="stave-btn__ogham" aria-hidden="true">${escapeHtml(b.ogham)}</span>
            </button>`
          )
        ].join("");

        $all("[data-book]", stavesHost).forEach((btn) => {
          btn.addEventListener("click", () => {
            activeBook = btn.dataset.book;
            draw();
          });
        });
      }

      if (!listEl) return;
      if (filtered.length === 0) {
        listEl.innerHTML = `
          <div class="vellum-slab">
            <h3>Cisza pośród śniegu</h3>
            <p class="carved-copy">Żadna zapisana pieśń nie odpowiada wybranemu poszukiwaniu.</p>
          </div>`;
        return;
      }

      listEl.innerHTML = filtered
        .map((s) => {
          const book = bookMap.get(s.bookId);
          const recUrl = s.recordings?.[0]?.url || "";
          return `
          <article class="session-plaque" data-session="${escapeHtml(s.sessionNumber)}">
            <div class="session-plaque__top">
              <span class="session-plaque__num">${escapeHtml(s.sessionNumber)}</span>
              <span class="session-plaque__book">${escapeHtml(book ? book.title : "")}</span>
            </div>
            <h3>${escapeHtml(s.title)}</h3>
            <p>${escapeHtml(s.description || "")}</p>
            <div class="session-plaque__actions">
              <button type="button" class="carved-btn carved-btn--bronze carved-btn--sm" data-watch="${escapeHtml(s.sessionNumber)}">Obejrzyj przy ognisku</button>
              ${recUrl ? `<a class="carved-btn carved-btn--frost carved-btn--sm" href="${escapeHtml(recUrl)}" target="_blank" rel="noopener noreferrer">YouTube ↗</a>` : ""}
            </div>
          </article>`;
        })
        .join("");

      $all("[data-watch]", listEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          const s = sessions.find((x) => x.sessionNumber === btn.dataset.watch);
          if (s) openSessionVideo(s);
        });
      });
    }

    if (searchEl) {
      searchEl.addEventListener("input", () => {
        query = searchEl.value;
        draw();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        activeBook = "all";
        query = "";
        if (searchEl) searchEl.value = "";
        draw();
      });
    }
    draw();
  }

  // Bind Section Navigation & Character Modal
  $all("[data-go]").forEach((btn) => {
    btn.addEventListener("click", () => activateSection(btn.dataset.go, true));
  });

  const charModal = $("#characterModal");
  setupDialogLightDismiss(charModal);
  $("#closeCharModal").addEventListener("click", () => closeTopLayer(charModal));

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
