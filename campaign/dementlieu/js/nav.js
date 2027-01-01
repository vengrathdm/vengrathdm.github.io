// Curtain-wipe section router and bottom royal medallion navigation
export const NAV_ITEMS = [
  { id: "intro", label: "Wstęp", numeral: "I" },
  { id: "postaci", label: "Bohaterowie", numeral: "II" },
  { id: "kronika", label: "Kronika", numeral: "III" },
  { id: "mapa", label: "Mapa", numeral: "IV" },
  { id: "status", label: "Archiwum", numeral: "V" },
  { id: "arkana", label: "Arkana", numeral: "VI" },
];

export function createRouter({ onActivate }) {
  const navEl = document.getElementById("nav");
  const curtainEl = document.getElementById("curtain");
  const views = [...document.querySelectorAll(".view")];

  navEl.innerHTML = NAV_ITEMS.map(
    ({ id, label, numeral }) =>
      `<button type="button" class="seal" data-id="${id}"><i>${numeral}</i>${label}</button>`
  ).join("");

  curtainEl.innerHTML = "<b></b>".repeat(7);
  const bars = [...curtainEl.querySelectorAll("b")];

  let currentId = "intro";
  let busy = false;

  function applyView(id) {
    views.forEach((v) => v.classList.toggle("on", v.id === id));
    navEl.querySelectorAll(".seal").forEach((btn) => {
      btn.setAttribute("aria-current", btn.dataset.id === id ? "true" : "false");
    });
    const activeView = document.getElementById(id);
    if (activeView) activeView.scrollTop = 0;
    currentId = id;
    onActivate?.(id);
  }

  function go(id, push = true) {
    if (busy || id === currentId || !NAV_ITEMS.some((item) => item.id === id)) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      applyView(id);
      if (push) history.replaceState(null, "", `#${id}`);
      return;
    }

    busy = true;
    bars.forEach((bar, i) => {
      bar.style.transformOrigin = "left";
      bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
        duration: 420,
        delay: i * 50,
        easing: "cubic-bezier(.65,0,.35,1)",
        fill: "forwards",
      });
    });

    setTimeout(() => {
      applyView(id);
      if (push) history.replaceState(null, "", `#${id}`);
      bars.forEach((bar, i) => {
        bar.style.transformOrigin = "right";
        bar.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], {
          duration: 420,
          delay: i * 50,
          easing: "cubic-bezier(.65,0,.35,1)",
          fill: "forwards",
        });
      });
      setTimeout(() => {
        busy = false;
      }, 420 + 7 * 50);
    }, 420 + 6 * 50 + 70);
  }

  navEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".seal");
    if (btn) go(btn.dataset.id);
  });

  window.addEventListener("hashchange", () => {
    const hash = location.hash.slice(1);
    if (NAV_ITEMS.some((n) => n.id === hash)) go(hash, false);
  });

  const initial = NAV_ITEMS.some((n) => n.id === location.hash.slice(1))
    ? location.hash.slice(1)
    : "intro";
  applyView(initial);

  return {
    go,
    getCurrent: () => currentId,
  };
}
