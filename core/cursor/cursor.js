/* One shared cursor runtime for every published Vengrath page. */
(() => {
  "use strict";

  const root = document.documentElement;
  const interactive =
    "a, button, [role='button'], input[type='button'], input[type='submit'], summary, label, .map-pin, .cell";
  const textEntry =
    "input:not([type='button']):not([type='submit']):not([type='checkbox']):not([type='radio']):not([type='range']), textarea, [contenteditable='true'], [contenteditable='']";
  const states = new Set([
    "pointer",
    "grab",
    "grabbing",
    "crosshair",
    "resize",
    "hidden",
  ]);

  function themeForPage() {
    return document.body.dataset.cursorTheme === "red-hand"
      ? "red-hand"
      : "heartwell";
  }

  function start() {
    const body = document.body;
    if (
      !body ||
      body.dataset.cursorMode === "native" ||
      root.dataset.siteCursorActive === "true"
    ) {
      return;
    }

    const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    if (!document.querySelector("link[data-site-cursor-styles]")) {
      const stylesheet = document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = "/core/cursor/cursor.css";
      stylesheet.dataset.siteCursorStyles = "";
      document.head.append(stylesheet);
    }

    root.dataset.siteCursorTheme = themeForPage();
    root.dataset.siteCursorActive = "true";

    const cursor = document.createElement("span");
    cursor.className = "site-cursor";
    cursor.setAttribute("aria-hidden", "true");
    body.append(cursor);

    let frame = 0;
    let x = -100;
    let y = -100;
    let lastTarget = null;

    function setState(target) {
      if (!(target instanceof Element)) target = null;
      lastTarget = target;

      const nativeText = target?.closest(textEntry);
      let state = target?.closest("[data-cursor]")?.getAttribute("data-cursor") || "";

      if (!states.has(state)) state = "";
      if (
        !state &&
        target?.closest(
          ".pin-placement-active .leaflet-container, .placing-entity, .map-placement, .placement-mode, .pin-placement, .entity-placement, .drawing-mode, .leaflet-crosshair, [data-cursor-mode='crosshair']",
        )
      ) {
        state = "crosshair";
      }
      if (
        !state &&
        target?.closest(
          ".track.drag, .leaflet-dragging, [data-dragging='true']",
        )
      ) {
        state = "grabbing";
      }
      if (
        !state &&
        target?.closest(
          ".track, .leaflet-grab, [draggable='true'], [data-draggable='true']",
        )
      ) {
        state = "grab";
      }
      if (
        !state &&
        target?.closest(".audio-player-ring, [data-cursor-resize='true']")
      ) {
        state = "resize";
      }
      if (!state && target?.closest(interactive)) state = "pointer";

      cursor.classList.remove(
        "is-pointer",
        "is-grab",
        "is-grabbing",
        "is-crosshair",
        "is-resize",
        "is-hidden",
      );
      if (state) cursor.classList.add(`is-${state}`);
      cursor.classList.toggle("is-hovering", state === "pointer");
      cursor.classList.toggle(
        "is-hidden",
        state === "hidden" || Boolean(nativeText),
      );
    }

    function move(event) {
      if (event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
      if (frame) return;

      frame = requestAnimationFrame(() => {
        cursor.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
        cursor.classList.add("is-visible");
        frame = 0;
      });
    }

    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener(
      "pointerover",
      (event) => setState(event.target),
      { passive: true },
    );
    document.addEventListener(
      "pointerout",
      (event) => {
        if (event.relatedTarget instanceof Element) setState(event.relatedTarget);
      },
      { passive: true },
    );
    document.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "touch") return;
      cursor.classList.add("is-pressed");
      if (cursor.classList.contains("is-grab")) {
        cursor.classList.remove("is-grab");
        cursor.classList.add("is-grabbing");
      }
    });

    const release = () => {
      cursor.classList.remove("is-pressed", "is-grabbing");
      if (lastTarget) setState(lastTarget);
    };

    document.addEventListener("pointerup", release);
    document.addEventListener("pointercancel", release);
    document.addEventListener("pointerleave", () => {
      cursor.classList.remove("is-visible");
    });
    document.addEventListener("pointerenter", () => {
      if (x >= 0 && y >= 0) cursor.classList.add("is-visible");
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cursor.classList.remove("is-visible", "is-pressed");
    });

    document.addEventListener("cursorstatechange", () => {
      setState(lastTarget);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
