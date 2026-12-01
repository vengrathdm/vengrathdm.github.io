/* Vengrath unified cursor engine. */
(() => {
  "use strict";
  const ROOT = document.documentElement;
  const LEGACY_NODES = ".vengrath-cursor, .heartwell-cursor, .hw-cursor";
  const INTERACTIVE = "a, button, [role='button'], input[type='button'], input[type='submit'], summary, label, .map-pin, .cell";
  const TEXT_ENTRY = "input:not([type='button']):not([type='submit']):not([type='checkbox']):not([type='radio']):not([type='range']), textarea, [contenteditable='true'], [contenteditable='']";
  const STATES = ["pointer", "grab", "grabbing", "crosshair", "resize", "hidden"];
  function themeForPage() {
    const body = document.body;
    if (body.dataset.cursorTheme) return body.dataset.cursorTheme;
    if (body.classList.contains("ksiazeta-heartwell-page")) return "heartwell";
    if (body.classList.contains("red-hand-page") || body.classList.contains("red-hand-of-doom-page")) return "red-hand";
    return "vengrath";
  }
  function start() {
    if (!document.querySelector("link[data-vengrath-cursor-styles]")) {
      const stylesheet = document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = "/core/cursor/cursor.css";
      stylesheet.dataset.vengrathCursorStyles = "";
      document.head.append(stylesheet);
    }
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches || !document.body || ROOT.dataset.vengrathCursorActive === "true") return;
    document.querySelectorAll(LEGACY_NODES).forEach((node) => node.remove());
    ROOT.dataset.cursorTheme = themeForPage();
    ROOT.dataset.vengrathCursorActive = "true";
    const cursor = document.createElement("span");
    cursor.className = "vengrath-cursor";
    cursor.setAttribute("aria-hidden", "true");
    document.body.append(cursor);
    let frame = 0, x = -100, y = -100, lastTarget = null;
    function setState(target) {
      if (!(target instanceof Element)) target = null;
      lastTarget = target;
      const textEntry = target?.closest(TEXT_ENTRY);
      cursor.classList.toggle("is-native", Boolean(textEntry));
      let state = target?.closest("[data-cursor]")?.getAttribute("data-cursor") || "";
      if (!STATES.includes(state)) state = "";
      if (!state && target?.closest(".track.drag, .leaflet-dragging, [data-dragging='true']")) state = "grabbing";
      if (!state && target?.closest(".track, .leaflet-grab, [draggable='true'], [data-draggable='true']")) state = "grab";
      if (!state && target?.closest(".audio-player-ring, [data-cursor-resize='true']")) state = "resize";
      if (!state && target?.closest(".map-placement, .placement-mode, .pin-placement, .entity-placement, .drawing-mode, .leaflet-crosshair, [data-cursor-mode='crosshair']")) state = "crosshair";
      if (!state && target?.closest(INTERACTIVE)) state = "pointer";
      cursor.classList.remove("is-pointer", "is-grab", "is-grabbing", "is-crosshair", "is-resize", "is-hidden");
      if (state) cursor.classList.add("is-" + state);
      cursor.classList.toggle("is-hovering", state === "pointer");
      cursor.classList.toggle("is-hidden", state === "hidden" || Boolean(textEntry));
    }
    function move(event) {
      if (event.pointerType === "touch") return;
      x = event.clientX; y = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        cursor.style.transform = "translate3d(" + x + "px, " + y + "px, 0) translate(-50%, -50%)";
        cursor.classList.add("is-visible");
        frame = 0;
      });
    }
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", (event) => setState(event.target), { passive: true });
    document.addEventListener("pointerout", (event) => { if (event.relatedTarget instanceof Element) setState(event.relatedTarget); }, { passive: true });
    document.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "touch") return;
      cursor.classList.add("is-pressed");
      if (cursor.classList.contains("is-grab")) { cursor.classList.remove("is-grab"); cursor.classList.add("is-grabbing"); }
    });
    const release = () => { cursor.classList.remove("is-pressed", "is-grabbing"); if (lastTarget) setState(lastTarget); };
    document.addEventListener("pointerup", release);
    document.addEventListener("pointercancel", release);
    document.addEventListener("pointerleave", () => cursor.classList.remove("is-visible"));
    document.addEventListener("pointerenter", () => { if (x >= 0 && y >= 0) cursor.classList.add("is-visible"); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) cursor.classList.remove("is-visible", "is-pressed"); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
