/* Theme-specific enhancement extracted from vice-city-after-dark.html. */
export function applyThemeEnhancements(){

/* Decorative layer: the cassette label shows the active category and the reels fast-forward on every change. */
(() => {
  const tape = document.getElementById("trk"), box = document.getElementById("tape");
  const radios = [...document.querySelectorAll(".archive-tab-radio")];
  const fit = () => { tape.removeAttribute("textLength"); if (tape.getComputedTextLength() > 262) { tape.setAttribute("textLength", "262"); tape.setAttribute("lengthAdjust", "spacingAndGlyphs"); } };
  const show = () => {
    const i = radios.findIndex(r => r.checked); if (i < 0) return;
    const name = radios[i].nextElementSibling.firstChild.textContent.trim().toUpperCase();
    tape.textContent = "A" + (i + 1) + " " + name; fit();
    box.classList.add("ff"); clearTimeout(show.t); show.t = setTimeout(() => box.classList.remove("ff"), 900);
  };
  radios.forEach(r => r.addEventListener("change", show));
  const first = radios.findIndex(r => r.checked);
  if (first >= 0) tape.textContent = "A" + (first + 1) + " " + radios[first].nextElementSibling.firstChild.textContent.trim().toUpperCase(), fit();
})();

}
