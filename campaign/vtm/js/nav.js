// Horizontal shutter router and modern XXI-century bottom dock navigation
export const NAV_ITEMS = [
  { id: "intro", label: "Briefing", code: "01" },
  { id: "postaci", label: "Koteria", code: "02" },
  { id: "kronika", label: "Kronika", code: "03" },
  { id: "mapa", label: "Mapa", code: "04" },
  { id: "status", label: "Archiwum", code: "05" },
  { id: "arkana", label: "Arkana", code: "06" },
];

export function createRouter({ onActivate }) {
  const navEl = document.getElementById("nav");
  const curtainEl = document.getElementById("curtain");
  const views = [...document.querySelectorAll(".view")];

  navEl.innerHTML = NAV_ITEMS.map(
    ({ id, label, code }) =>
      `<button type="button" class="dock-item" data-id="${id}"><i>${code}</i><span>${label}</span></button>`
  ).join("");

  curtainEl.innerHTML = "<b></b>".repeat(6);
  const bars = [...curtainEl.querySelectorAll("b")];

  let currentId = "intro";
  let busy = false;

  function applyView(id) {
    views.forEach((v) => v.classList.toggle("on", v.id === id));
    navEl.querySelectorAll(".dock-item").forEach((btn) => {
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
        duration: 360,
        delay: i * 42,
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
          duration: 360,
          delay: i * 42,
          easing: "cubic-bezier(.65,0,.35,1)",
          fill: "forwards",
        });
      });
      setTimeout(() => {
        busy = false;
      }, 360 + 6 * 42);
    }, 360 + 5 * 42 + 60);
  }

  navEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".dock-item");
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
