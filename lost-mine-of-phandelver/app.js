const CHARACTER_IDS = ["char-0066", "char-0142", "char-0144"];

const PANES = ["intro", "postaci", "kronika", "mapa", "status"];

const RACE_PL = {
  Human: "Człowiek",
  Genasi: "Genasi",
  Autognome: "Autognom",
};

const CLASS_PL = {
  Wizard: "Mag",
  Druid: "Druid",
  Sorcerer: "Zaklinacz",
};

const STATUS_KIND = {
  Zwycięska: "victorious",
  Aktywna: "active",
  Martwa: "fallen",
  Poległa: "fallen",
  Poległy: "fallen",
};

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

function translateList(value, dict) {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  if (!list.length) return "Nieznane";
  return list.map((item) => dict[item] || item).join(", ");
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Błąd wczytywania danych (${response.status}): ${url}`);
  }
  return response.json();
}

/* ==========================================================================
   FORGE-OF-SPELLS HEARTH AUDIO CONTROLLER
   ========================================================================== */

function createAudioController() {
  const audio = document.getElementById("phandelverAudio");
  const toggleBtn = document.getElementById("audioToggle");
  const volDown = document.getElementById("volDown");
  const volUp = document.getElementById("volUp");
  const volLevel = document.getElementById("volLevel");
  const STORAGE_KEY = "phandelverForge.volStep";
  const VOL_STEPS = [0.15, 0.32, 0.5, 0.72, 0.95];
  const VOL_ROMAN = ["I", "II", "III", "IV", "V"];

  let stepIdx = 2;
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const idx = Number(saved);
      if (Number.isInteger(idx) && idx >= 0 && idx < VOL_STEPS.length) {
        stepIdx = idx;
      }
    }
  } catch {
    stepIdx = 2;
  }

  let targetVolume = VOL_STEPS[stepIdx];
  audio.volume = targetVolume;

  let fadeRaf = null;

  function syncUi() {
    const playing = !audio.paused;
    toggleBtn.setAttribute("aria-pressed", String(playing));
    toggleBtn.setAttribute(
      "aria-label",
      playing ? "Wstrzymaj muzykę z Phandelver" : "Włącz muzykę z Phandelver"
    );
    volLevel.textContent = VOL_ROMAN[stepIdx];
    volDown.disabled = stepIdx === 0;
    volUp.disabled = stepIdx === VOL_STEPS.length - 1;
  }

  function fadeVolume(to, durationMs, onDone) {
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    if (reducedMotionQuery.matches || durationMs <= 0) {
      audio.volume = to;
      if (onDone) onDone();
      return;
    }
    const from = audio.volume;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / durationMs);
      audio.volume = from + (to - from) * t;
      if (t < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = null;
        if (onDone) onDone();
      }
    };
    fadeRaf = requestAnimationFrame(step);
  }

  async function play() {
    if (!audio.paused) return;
    audio.volume = 0;
    try {
      await audio.play();
      syncUi();
      fadeVolume(targetVolume, 600);
    } catch {
      audio.volume = targetVolume;
      syncUi();
    }
  }

  function pause() {
    if (audio.paused) return;
    fadeVolume(0, 300, () => {
      audio.pause();
      audio.volume = targetVolume;
      syncUi();
    });
  }

  function setStep(nextIdx) {
    stepIdx = Math.max(0, Math.min(VOL_STEPS.length - 1, nextIdx));
    targetVolume = VOL_STEPS[stepIdx];
    if (!audio.paused) {
      audio.volume = targetVolume;
    }
    try {
      sessionStorage.setItem(STORAGE_KEY, String(stepIdx));
    } catch {
      /* ignore storage errors */
    }
    syncUi();
  }

  toggleBtn.addEventListener("click", () => {
    if (audio.paused) play();
    else pause();
  });

  volDown.addEventListener("click", () => setStep(stepIdx - 1));
  volUp.addEventListener("click", () => setStep(stepIdx + 1));

  audio.addEventListener("play", syncUi);
  audio.addEventListener("pause", syncUi);
  syncUi();

  return { pauseIfPlaying: pause };
}

/* ==========================================================================
   HERO PARALLAX & FORGE-OF-SPELLS SPARKS CANVAS
   ========================================================================== */

function initHeroSparks(isIntroActive) {
  const heroCavern = document.querySelector(".hero-cavern");
  const canvas = document.getElementById("sparksCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  if (heroCavern && window.matchMedia("(pointer: fine)").matches) {
    heroCavern.addEventListener(
      "pointermove",
      (event) => {
        if (reducedMotionQuery.matches) return;
        const rect = heroCavern.getBoundingClientRect();
        const nx = (event.clientX - rect.left) / rect.width - 0.5;
        const ny = (event.clientY - rect.top) / rect.height - 0.5;
        heroCavern.style.setProperty("--px", `${(nx * 14).toFixed(1)}px`);
        heroCavern.style.setProperty("--py", `${(ny * 10).toFixed(1)}px`);
      },
      { passive: true }
    );
  }

  if (!canvas || !ctx) return { setRunning: () => {} };

  const SPARK_COUNT = 34;
  const sparks = [];
  let width = 0;
  let height = 0;
  let rafId = null;
  let active = isIntroActive();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedSparks() {
    sparks.length = 0;
    for (let i = 0; i < SPARK_COUNT; i++) {
      sparks.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.0 + Math.random() * 2.1,
        vx: (Math.random() - 0.45) * 0.34,
        vy: -(0.22 + Math.random() * 0.42),
        alpha: 0.18 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        emerald: i % 3 === 0,
      });
    }
  }

  function drawFrame(time) {
    if (!active || document.hidden || reducedMotionQuery.matches) {
      rafId = null;
      return;
    }
    ctx.clearRect(0, 0, width, height);
    for (const s of sparks) {
      s.x += s.vx + Math.sin(time * 0.0008 + s.phase) * 0.22;
      s.y += s.vy;

      if (s.y < -8) {
        s.y = height + 8;
        s.x = Math.random() * width;
      }
      if (s.x < -8) s.x = width + 8;
      if (s.x > width + 8) s.x = -8;

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.emerald
        ? `rgba(114, 190, 80, ${s.alpha * 0.85})`
        : `rgba(240, 196, 94, ${s.alpha})`;
      ctx.fill();
    }
    rafId = requestAnimationFrame(drawFrame);
  }

  function start() {
    if (rafId || !active || document.hidden || reducedMotionQuery.matches) return;
    rafId = requestAnimationFrame(drawFrame);
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  resize();
  seedSparks();
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  start();

  return {
    setRunning(shouldRun) {
      active = shouldRun;
      if (active) start();
      else stop();
    },
  };
}

/* ==========================================================================
   CHARACTER ACCORDION, VICTORY ROSTER & NATIVE <DIALOG> STELE
   ========================================================================== */

function setupCharacterDialog() {
  const dialog = document.getElementById("characterDialog");
  const closeBtn = document.getElementById("charDialogClose");

  closeBtn.addEventListener("click", () => dialog.close());

  // Modern Web Guidance Safari fallback for closedby="any"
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
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
    });
  }

  dialog.addEventListener("close", () => {
    dialog.returnValue = "";
  });

  return function openCharacter(charData, achievementMap) {
    document.getElementById("charDialogImg").src = charData.portrait;
    document.getElementById("charDialogImg").alt = `Portret bohatera ${charData.character}`;
    document.getElementById("charDialogStatus").textContent = charData.status || "Zwycięska";
    document.getElementById("charDialogId").textContent = `STELA BOHATERA · ${charData.id.toUpperCase()}`;
    document.getElementById("charDialogName").textContent = charData.character;
    document.getElementById("charDialogPlayer").textContent = charData.player || "Nie podano";
    document.getElementById("charDialogRace").textContent = translateList(charData.race, RACE_PL);
    document.getElementById("charDialogClass").textContent = translateList(
      charData.classes,
      CLASS_PL
    );
    document.getElementById("charDialogCampaigns").textContent = Array.isArray(charData.campaigns)
      ? charData.campaigns.join(" · ")
      : charData.campaigns || "Lost Mine of Phandelver";

    const rawHistory = (charData.history || "").trim();
    document.getElementById("charDialogHistory").textContent =
      rawHistory && rawHistory !== "Brak zapisków."
        ? rawHistory
        : "Bohater zwycięsko przeszedł szlak od zasadzki na Trakcie Triboar przez starcie z Zielonym Smokiem w Thundertree aż po Kuźnię Zaklęć w Wave Echo Cave.";

    const badgesList = document.getElementById("charDialogAchievements");
    badgesList.replaceChildren();
    const earned = (charData.achievementIds || [])
      .map((id) => achievementMap.get(id))
      .filter(Boolean);

    if (!earned.length) {
      badgesList.append(el("li", "", "Uczestnik wyprawy"));
    } else {
      earned.forEach((ach) => {
        const li = el("li", "", ach.name);
        if (ach.description) li.title = ach.description;
        badgesList.append(li);
      });
    }

    dialog.showModal();
  };
}

async function initCharacters(openCharacter) {
  const accordion = document.getElementById("rosterAccordion");
  const statusRoster = document.getElementById("statusRoster");

  try {
    const [catalog, achievements] = await Promise.all([
      fetchJson("/core/data/characters.json"),
      fetchJson("/core/data/achievements.json"),
    ]);

    const byId = new Map(catalog.map((item) => [item.id, item]));
    const achievementMap = new Map(achievements.map((item) => [item.id, item]));
    const party = CHARACTER_IDS.map((id) => byId.get(id)).filter(Boolean);

    accordion.replaceChildren();
    statusRoster.replaceChildren();

    party.forEach((charData) => {
      const racePl = translateList(charData.race, RACE_PL);
      const classPl = translateList(charData.classes, CLASS_PL);
      const statusKind = STATUS_KIND[charData.status] || "victorious";

      const panel = el("button", "roster-panel");
      panel.type = "button";
      panel.dataset.statusKind = statusKind;
      panel.setAttribute(
        "aria-label",
        `${charData.character} — ${racePl}, ${classPl} (${charData.status})`
      );

      const img = el("img", "roster-panel__img");
      img.src = charData.portrait;
      img.alt = "";
      img.loading = "lazy";

      const scrim = el("span", "roster-panel__scrim");
      scrim.setAttribute("aria-hidden", "true");

      const name = el("h2", "roster-panel__name", charData.character);

      const meta = el("div", "roster-panel__meta");
      meta.append(
        el("span", "roster-panel__role", `${racePl} · ${classPl} · Gracz: ${charData.player}`),
        el("span", "roster-panel__status", charData.status || "Zwycięska")
      );

      panel.append(img, scrim, name, meta);
      panel.addEventListener("click", () => openCharacter(charData, achievementMap));
      accordion.append(panel);

      const rowItem = el("li");
      const rowBtn = el("button", "fate-row");
      rowBtn.type = "button";

      const thumb = el("img");
      thumb.src = charData.portrait;
      thumb.alt = "";
      thumb.loading = "lazy";

      const info = el("div", "fate-row__info");
      info.append(
        el("strong", "", charData.character),
        el("small", "", `${racePl} · ${classPl} · ${charData.player}`)
      );

      const badge = el("span", "fate-row__status", charData.status || "Zwycięska");
      rowBtn.append(thumb, info, badge);
      rowBtn.addEventListener("click", () => openCharacter(charData, achievementMap));
      rowItem.append(rowBtn);
      statusRoster.append(rowItem);
    });
  } catch (error) {
    console.error("Nie udało się wczytać bohaterów:", error);
    accordion.replaceChildren(
      el("p", "loading-note", "Nie udało się otworzyć stel bohaterów.")
    );
  }
}

/* ==========================================================================
   CHRONICLE (4 ACTS + YOUTUBE PLAYLIST HEARTH + INLINE EMBED)
   ========================================================================== */

function parseYoutubeUrl(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      return { videoId: u.pathname.split("/").filter(Boolean)[0] };
    }
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const videoId =
        u.searchParams.get("v") ||
        u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
      const playlistId = u.searchParams.get("list");
      if (videoId) return { videoId, playlistId };
      if (playlistId) return { playlistId };
    }
  } catch {
    return null;
  }
  return null;
}

function buildYoutubeIframe(parsed, title) {
  const iframe = document.createElement("iframe");
  iframe.src = parsed.videoId
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(parsed.videoId)}${
        parsed.playlistId ? `?list=${encodeURIComponent(parsed.playlistId)}&rel=0` : "?rel=0"
      }`
    : `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(
        parsed.playlistId
      )}`;
  iframe.title = title;
  iframe.loading = "lazy";
  iframe.allow =
    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.allowFullscreen = true;
  return iframe;
}

async function initChronicle(audioCtrl) {
  const actNav = document.getElementById("chronicleActNav");
  const actsContainer = document.getElementById("chronicleActs");
  const introText = document.getElementById("chronicleIntro");
  const playlistBtn = document.getElementById("playlistToggle");
  const playlistExternal = document.getElementById("playlistExternal");
  const playlistWrap = document.getElementById("playlistEmbedWrap");

  const sessionDetailsMap = new Map();
  let closeActivePlayer = null;

  try {
    const data = await fetchJson("./chronicle.json");
    if (data.description) introText.textContent = data.description;

    const playlistParsed = parseYoutubeUrl(data.playlistUrl);
    if (data.playlistUrl) playlistExternal.href = data.playlistUrl;

    const closePlaylist = () => {
      playlistWrap.replaceChildren();
      playlistWrap.hidden = true;
      playlistBtn.setAttribute("aria-expanded", "false");
      playlistBtn.textContent = "Odtwórz playlistę nagrań";
      if (closeActivePlayer === closePlaylist) closeActivePlayer = null;
    };

    if (playlistParsed) {
      playlistBtn.addEventListener("click", () => {
        if (!playlistWrap.hidden) {
          closePlaylist();
          return;
        }
        if (closeActivePlayer) closeActivePlayer();
        audioCtrl.pauseIfPlaying();
        playlistWrap.replaceChildren(
          buildYoutubeIframe(playlistParsed, "Lost Mine of Phandelver — Playlista wyprawy")
        );
        playlistWrap.hidden = false;
        playlistBtn.setAttribute("aria-expanded", "true");
        playlistBtn.textContent = "Ukryj playlistę nagrań";
        closeActivePlayer = closePlaylist;
      });
    } else {
      playlistBtn.hidden = true;
    }

    const acts = Array.isArray(data.acts) ? data.acts : [];
    const sessions = Array.isArray(data.sessions) ? data.sessions : [];

    actNav.replaceChildren();
    actsContainer.replaceChildren();

    acts.forEach((act, idx) => {
      if (idx > 0) {
        const sep = el("span", "toc-lozenge", "❖");
        sep.setAttribute("aria-hidden", "true");
        actNav.append(sep);
      }
      const jumpBtn = el("button", "toc-act-link", `Akt ${act.roman}`);
      jumpBtn.type = "button";
      if (idx === 0) jumpBtn.classList.add("is-active");
      jumpBtn.addEventListener("click", () => {
        actNav.querySelectorAll(".toc-act-link").forEach((b) => b.classList.remove("is-active"));
        jumpBtn.classList.add("is-active");
        const target = document.getElementById(`chronicle-${act.id}`);
        if (target) {
          target.scrollIntoView({
            behavior: reducedMotionQuery.matches ? "auto" : "smooth",
            block: "start",
          });
        }
      });
      actNav.append(jumpBtn);

      const actSection = el("section", "chronicle-act");
      actSection.id = `chronicle-${act.id}`;

      const actHead = el("header", "chronicle-act__header");
      actHead.append(el("h2", "", act.title), el("p", "", act.subtitle || ""));

      const list = el("div", "chronicle-list");
      const actSessions = sessions.filter((s) => s.actId === act.id);

      actSessions.forEach((session) => {
        const details = el("details", "chronicle-item");
        details.dataset.sessionNumber = session.sessionNumber;
        sessionDetailsMap.set(session.sessionNumber, details);

        const summary = el("summary");
        summary.append(
          el("span", "chronicle-item__num", session.sessionNumber),
          el("span", "chronicle-item__title", session.title)
        );

        const body = el("div", "chronicle-item__body");
        const descP = el(
          "p",
          "chronicle-item__desc",
          (session.description || "").trim() || "Zapis tego rozdziału zachował się na playliście wyprawy."
        );

        const actions = el("div", "chronicle-item__actions");
        const playerMount = el("div", "inline-player-wrap");
        playerMount.hidden = true;
        const sessionCloseFns = [];

        const links = Array.isArray(session.recordings) ? session.recordings : [];
        links.forEach((rec, recIdx) => {
          const parsed = parseYoutubeUrl(rec.url);
          const partLabel =
            rec.label || (links.length > 1 ? `Nagranie · Część ${recIdx + 1}` : "Odtwórz nagranie");
          const closeLabel =
            links.length > 1 ? `Ukryj część ${recIdx + 1}` : "Ukryj odtwarzacz";

          if (parsed) {
            const toggleBtn = el("button", "rec-btn", partLabel);
            toggleBtn.type = "button";
            toggleBtn.setAttribute("aria-expanded", "false");

            const closeThis = () => {
              playerMount.replaceChildren();
              playerMount.hidden = true;
              toggleBtn.setAttribute("aria-expanded", "false");
              toggleBtn.textContent = partLabel;
              if (closeActivePlayer === closeThis) closeActivePlayer = null;
            };
            sessionCloseFns.push(closeThis);

            toggleBtn.addEventListener("click", () => {
              if (!playerMount.hidden && toggleBtn.getAttribute("aria-expanded") === "true") {
                closeThis();
                return;
              }
              if (closeActivePlayer) closeActivePlayer();
              audioCtrl.pauseIfPlaying();

              playerMount.replaceChildren(
                buildYoutubeIframe(parsed, `${session.sessionNumber} — ${session.title}`)
              );
              playerMount.hidden = false;
              toggleBtn.setAttribute("aria-expanded", "true");
              toggleBtn.textContent = closeLabel;
              closeActivePlayer = closeThis;
            });

            actions.append(toggleBtn);
          }

          if (rec.url) {
            const ext = el(
              "a",
              "rec-ext-link",
              links.length > 1 ? `YouTube (${recIdx + 1}) ↗` : "Otwórz w YouTube ↗"
            );
            ext.href = rec.url;
            ext.target = "_blank";
            ext.rel = "noopener noreferrer";
            actions.append(ext);
          }
        });

        details.addEventListener("toggle", () => {
          if (!details.open) {
            sessionCloseFns.forEach((fn) => fn());
          }
        });

        body.append(descP, actions, playerMount);
        details.append(summary, body);
        list.append(details);
      });

      actSection.append(actHead, list);
      actsContainer.append(actSection);
    });
  } catch (error) {
    console.error("Nie udało się wczytać kroniki:", error);
    actsContainer.replaceChildren(
      el("p", "loading-note", "Nie udało się otworzyć księgi wyprawy.")
    );
  }

  return function focusSession(sessionNumber) {
    const details = sessionDetailsMap.get(sessionNumber);
    if (!details) return;
    details.open = true;
    details.classList.add("is-highlighted");
    details.scrollIntoView({
      behavior: reducedMotionQuery.matches ? "auto" : "smooth",
      block: "center",
    });
    setTimeout(() => details.classList.remove("is-highlighted"), 2400);
  };
}

/* ==========================================================================
   INTERACTIVE SWORD COAST MAP (LAZY LEAFLET L.CRS.SIMPLE)
   ========================================================================== */

function createCoastMapController(onOpenSession) {
  let map = null;
  let bounds = null;
  let layers = null;
  let initialized = false;
  let initializing = null;
  let selectedPinEl = null;

  function updateInspector(loc) {
    document.getElementById("mapLocTitle").textContent = loc.name;
    document.getElementById("mapLocCategory").textContent = loc.category;
    document.getElementById("mapLocDesc").textContent = loc.description;

    const sessionsWrap = document.getElementById("mapLocSessions");
    sessionsWrap.replaceChildren();

    if (Array.isArray(loc.sessions) && loc.sessions.length) {
      loc.sessions.forEach((sessNum) => {
        const chip = el("button", "map-session-chip", `Rozdział ${sessNum} →`);
        chip.type = "button";
        chip.addEventListener("click", () => onOpenSession(sessNum));
        sessionsWrap.append(chip);
      });
    }
  }

  async function initMap() {
    if (initialized) return;
    if (initializing) return initializing;

    initializing = (async () => {
      const L = window.L;
      if (!L) throw new Error("Biblioteka mapy nie została załadowana.");

      const mapData = await fetchJson("./data/map-data.json");

      const imgDims = await new Promise((resolve) => {
        const probe = new Image();
        probe.onload = () =>
          resolve({
            width: probe.naturalWidth || mapData.bounds.width,
            height: probe.naturalHeight || mapData.bounds.height,
          });
        probe.onerror = () => resolve(mapData.bounds);
        probe.src = "./res/graphics/sword-coast-map.png";
      });

      bounds = [
        [0, 0],
        [imgDims.height, imgDims.width],
      ];

      map = L.map("swordCoastMap", {
        crs: L.CRS.Simple,
        minZoom: -1.5,
        maxZoom: 1.5,
        zoomSnap: 0.1,
        zoomDelta: 0.35,
        attributionControl: false,
        maxBounds: [
          [-160, -220],
          [imgDims.height + 160, imgDims.width + 220],
        ],
        maxBoundsViscosity: 0.85,
      });

      L.imageOverlay("./res/graphics/sword-coast-map.png", bounds).addTo(map);

      const regionsGroup = L.layerGroup();
      const trailGroup = L.layerGroup();
      const locationsGroup = L.layerGroup();

      (mapData.regions || []).forEach((region) => {
        const poly = L.polygon(region.coords, {
          color: region.color,
          weight: 1.5,
          opacity: 0.72,
          fillColor: region.color,
          fillOpacity: 0.14,
          dashArray: "6 5",
        });
        poly.bindTooltip(region.name, {
          sticky: true,
          className: "coast-tooltip",
          direction: "top",
        });
        poly.on("click", () => {
          updateInspector({
            name: region.name,
            category: "Kraina Wybrzeża Mieczy",
            description: region.description,
            sessions: [],
          });
        });
        poly.addTo(regionsGroup);
      });

      if (Array.isArray(mapData.trail) && mapData.trail.length > 1) {
        L.polyline(mapData.trail, {
          color: "#f0c45e",
          weight: 2.5,
          opacity: 0.88,
          dashArray: "8 8",
        }).addTo(trailGroup);
      }

      const locations = mapData.locations || [];
      locations.forEach((loc, idx) => {
        const tone = loc.tone || "gold";
        const icon = L.divIcon({
          className: `coast-pin coast-pin--${tone}`,
          html: '<span class="coast-pin__core"></span>',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });

        const marker = L.marker(loc.coords, { icon, title: loc.name });
        marker.bindTooltip(loc.name, {
          direction: "top",
          offset: [0, -10],
          className: "coast-tooltip",
        });

        marker.on("click", () => {
          if (selectedPinEl) selectedPinEl.classList.remove("is-selected");
          const elNode = marker.getElement();
          if (elNode) {
            elNode.classList.add("is-selected");
            selectedPinEl = elNode;
          }
          updateInspector(loc);
        });

        marker.addTo(locationsGroup);

        if (idx === 0) {
          updateInspector(loc);
        }
      });

      regionsGroup.addTo(map);
      trailGroup.addTo(map);
      locationsGroup.addTo(map);

      layers = {
        regions: regionsGroup,
        trail: trailGroup,
        locations: locationsGroup,
      };

      document.querySelectorAll(".bronze-plaque[data-layer]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.layer;
          const group = layers[key];
          if (!group) return;
          const active = map.hasLayer(group);
          if (active) {
            map.removeLayer(group);
            btn.classList.remove("is-active");
            btn.setAttribute("aria-pressed", "false");
          } else {
            map.addLayer(group);
            btn.classList.add("is-active");
            btn.setAttribute("aria-pressed", "true");
          }
        });
      });

      const fitMap = () => {
        if (map && bounds) map.fitBounds(bounds, { padding: [4, 4] });
      };

      document.getElementById("mapResetView").addEventListener("click", fitMap);
      fitMap();
      initialized = true;
    })();

    return initializing;
  }

  return {
    async reveal() {
      try {
        await initMap();
        requestAnimationFrame(() => {
          if (map && bounds) {
            map.invalidateSize();
            map.fitBounds(bounds, { padding: [4, 4] });
          }
        });
      } catch (error) {
        console.error("Nie udało się uruchomić mapy Wybrzeża Mieczy:", error);
      }
    },
  };
}

/* ==========================================================================
   PANE ROUTER & DWARVEN VAULT DOORS TRANSITION
   ========================================================================== */

function boot() {
  const audioCtrl = createAudioController();
  const openCharacter = setupCharacterDialog();

  let currentPane = "intro";
  let isTransitioning = false;
  let focusSessionFn = () => {};

  const doors = document.getElementById("vaultDoors");
  const navButtons = Array.from(document.querySelectorAll(".keystone-btn[data-pane]"));
  const paneEls = new Map(
    Array.from(document.querySelectorAll(".pane[data-pane]")).map((p) => [p.dataset.pane, p])
  );

  const sparksCtrl = initHeroSparks(() => currentPane === "intro");
  const mapCtrl = createCoastMapController((sessionNumber) => {
    switchPane("kronika", {
      pushHash: true,
      afterReveal: () => focusSessionFn(sessionNumber),
    });
  });

  function applyPaneDom(targetPane, afterReveal) {
    currentPane = targetPane;
    paneEls.forEach((section, key) => {
      section.hidden = key !== targetPane;
    });
    navButtons.forEach((btn) => {
      if (btn.dataset.pane === targetPane) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    sparksCtrl.setRunning(targetPane === "intro");

    if (targetPane === "mapa") {
      mapCtrl.reveal();
    }

    window.scrollTo({
      top: 0,
      behavior: reducedMotionQuery.matches ? "auto" : "instant",
    });

    if (afterReveal) {
      requestAnimationFrame(afterReveal);
    }
  }

  function switchPane(targetPane, { pushHash = true, instant = false, afterReveal = null } = {}) {
    if (!PANES.includes(targetPane)) targetPane = "intro";

    const syncHash = () => {
      if (!pushHash) return;
      const nextHash = `#${targetPane}`;
      if (window.location.hash !== nextHash) {
        history.pushState(null, "", nextHash);
      }
    };

    if (targetPane === currentPane && !instant) {
      syncHash();
      if (afterReveal) afterReveal();
      return;
    }

    if (instant || reducedMotionQuery.matches) {
      syncHash();
      applyPaneDom(targetPane, afterReveal);
      return;
    }

    if (isTransitioning) return;
    isTransitioning = true;
    syncHash();

    doors.classList.remove("is-active");
    void doors.offsetWidth;
    doors.classList.add("is-active");

    setTimeout(() => {
      applyPaneDom(targetPane, afterReveal);
    }, 330);

    setTimeout(() => {
      doors.classList.remove("is-active");
      isTransitioning = false;
    }, 780);
  }

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchPane(btn.dataset.pane));
  });

  document.querySelectorAll("[data-jump-pane]").forEach((btn) => {
    btn.addEventListener("click", () => switchPane(btn.dataset.jumpPane));
  });

  window.addEventListener("hashchange", () => {
    const hashPane = window.location.hash.replace(/^#/, "");
    if (PANES.includes(hashPane)) {
      switchPane(hashPane, { pushHash: false });
    }
  });

  const initialHash = window.location.hash.replace(/^#/, "");
  const initialPane = PANES.includes(initialHash) ? initialHash : "intro";
  applyPaneDom(initialPane);

  initCharacters(openCharacter);
  initChronicle(audioCtrl).then((fn) => {
    focusSessionFn = fn;
  });
}

boot();
