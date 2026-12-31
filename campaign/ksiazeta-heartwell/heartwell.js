import { createInlineYouTubePlayer } from "/core/templates/YouTubeInlinePlayer/YouTubeInlinePlayer.js";

/* HEARTWELL SECTION NAVIGATION */
const pageSections = [...document.querySelectorAll(".pages > .page")];
const pageTabs = [...document.querySelectorAll(".tab-btn[href^='#page-']")];
const pageTitles = {
  "page-overview": "Akta miasta",
  "page-factions": "Miasto",
  "page-case": "Drużyna",
  "page-sessions": "Zapiski z kampanii",
  "page-map": "Mapa Heartwell",
  "page-relationships": "Mapa Relacji",
  "page-tarokka": "Tarokka",
};

function showPageFromHash() {
  const requestedId = window.location.hash.slice(1);
  const activeSection = pageSections.find((section) => section.id === requestedId)
    || pageSections[0];

  if (!activeSection) return;

  pageSections.forEach((section) => {
    const active = section === activeSection;
    section.classList.toggle("active", active);
    section.setAttribute("aria-hidden", String(!active));
  });

  pageTabs.forEach((tab) => {
    const active = tab.hash === `#${activeSection.id}`;
    tab.classList.toggle("active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });

  document.title = `${pageTitles[activeSection.id]} — Książęta Heartwell`;

  if (requestedId && requestedId !== activeSection.id) {
    window.history.replaceState(null, "", `#${activeSection.id}`);
  }
}

showPageFromHash();
window.addEventListener("hashchange", showPageFromHash);

/* INLINE SESSION RECORDINGS */
document.querySelectorAll(".report-entry").forEach((entry) => {
  const source = entry.querySelector(".session-youtube");
  const slot = entry.querySelector(".session-youtube-slot");
  const header = entry.querySelector(".report-head");
  if (!source || !slot || !header) return;

  const player = createInlineYouTubePlayer({
    url: source.href,
    title: header.querySelector("h3")?.textContent.trim() || "Nagranie sesji",
    sessionNumber: header.querySelector(".num")?.textContent.trim() || "",
    label: "YOUTUBE",
    accent: "#c94a4a",
  });

  if (!player) return;

  // Keep the control in the original date / YouTube slot in the session header.
  player.button.classList.add("session-youtube");
  slot.replaceChildren(player.button);

  // The expandable player panel sits directly below the header, not in the row.
  header.after(player.panel);
});

/* ============================================================
   KSIĄŻĘTA HEARTWELL — CAMPAIGN INTERACTIONS
   ============================================================ */

/* CASE LOG ACCORDION */
document.querySelectorAll(".report-head").forEach((button) => {
  button.addEventListener("click", (event) => {
    if (event.target.closest(".session-youtube")) return;

    const entry = button.closest(".report-entry");
    if (!entry) return;
    entry.classList.toggle("open");
    button.setAttribute(
      "aria-expanded",
      String(entry.classList.contains("open")),
    );
  });
});

/* HEARTWELL THEME AUDIO */
(function () {
  const audio = document.getElementById("heartwellTheme");
  const toggle = document.getElementById("heartwellAudioToggle");
  if (!audio || !toggle) return;

  const TIME_KEY = "heartwellThemeTime";
  const MUTED_KEY = "heartwellThemeMuted";
  const PLAYING_KEY = "heartwellThemePlaying";

  let userMuted = sessionStorage.getItem(MUTED_KEY) === "true";
  let restored = false;
  let restoring = true;
  audio.volume = 0.55;

  function getSavedTime() {
    const saved = parseFloat(sessionStorage.getItem(TIME_KEY));
    return Number.isFinite(saved) && saved >= 0 ? saved : 0;
  }

  function saveState() {
    if (!restored) return;
    try {
      sessionStorage.setItem(TIME_KEY, String(audio.currentTime || 0));
      sessionStorage.setItem(MUTED_KEY, String(audio.muted || userMuted));
      sessionStorage.setItem(
        PLAYING_KEY,
        String(!audio.paused && !audio.muted),
      );
    } catch (_) {}
  }

  function syncButton() {
    const playing = !audio.muted && !audio.paused;
    toggle.classList.toggle("is-playing", playing);
    toggle.setAttribute("aria-pressed", String(playing));
    toggle.setAttribute(
      "aria-label",
      playing ? "Wycisz muzykę" : "Włącz dźwięk",
    );
    toggle.title = playing ? "Wycisz muzykę" : "Włącz dźwięk";
  }

  function restorePosition() {
    if (restored) return;
    const saved = getSavedTime();

    if (audio.duration && saved >= audio.duration) {
      audio.currentTime = saved % audio.duration;
    } else {
      audio.currentTime = saved;
    }

    restored = true;
    restoring = false;
  }

  async function startAudio() {
    if (!restored) restorePosition();

    try {
      audio.muted = userMuted;
      await audio.play();
      syncButton();
      saveState();
      return true;
    } catch (error) {
      /* Browser autoplay policy: keep the saved position while muted. */
      audio.muted = true;
      try {
        await audio.play();
      } catch (_) {}
      syncButton();
      if (restored) saveState();
      return false;
    }
  }

  /*
   * Save before normal navigation so the next HTML document gets
   * the exact position at which the user changed tabs.
   */
  document.querySelectorAll(".tab-btn").forEach((link) => {
    link.addEventListener("click", () => {
      saveState();
    });
  });

  audio.addEventListener("loadedmetadata", () => {
    restorePosition();

    const shouldPlay =
      sessionStorage.getItem(PLAYING_KEY) !== "false" && !userMuted;
    if (shouldPlay) startAudio();
    else syncButton();
  });

  toggle.addEventListener("click", async () => {
    if (audio.paused || audio.muted) {
      userMuted = false;
      try {
        sessionStorage.setItem(MUTED_KEY, "false");
      } catch (_) {}
      await startAudio();
    } else {
      userMuted = true;
      audio.muted = true;
      saveState();
      syncButton();
    }
  });

  audio.addEventListener("play", syncButton);
  audio.addEventListener("pause", saveState);
  audio.addEventListener("volumechange", () => {
    syncButton();
    saveState();
  });

  window.addEventListener("pagehide", saveState);
  window.addEventListener("beforeunload", saveState);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveState();
  });

  document.addEventListener(
    "pointerdown",
    async () => {
      if (userMuted || (!audio.muted && !audio.paused)) return;
      await startAudio();
    },
    { once: false, passive: true },
  );

  /* Metadata may already be available from cache. */
  if (audio.readyState >= 1) {
    restorePosition();
    const shouldPlay =
      sessionStorage.getItem(PLAYING_KEY) !== "false" && !userMuted;
    if (shouldPlay) startAudio();
    else syncButton();
  }
})();
