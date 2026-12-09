/* Theme-specific enhancement extracted from orbital-wall.html. */
export function applyThemeEnhancements(){

/* Decorative layer: the patch ribbon shows the active category. */
(() => {
  const rib = document.getElementById("rib");
  const radios = [...document.querySelectorAll(".archive-tab-radio")];
  const show = () => {
    const i = radios.findIndex(r => r.checked); if (i < 0) return;
    rib.textContent = "A" + (i + 1) + " " + radios[i].nextElementSibling.firstChild.textContent.trim().toUpperCase();
    rib.removeAttribute("textLength");
    if (rib.getComputedTextLength() > 180) { rib.setAttribute("textLength", "180"); rib.setAttribute("lengthAdjust", "spacingAndGlyphs"); }
  };
  radios.forEach(r => r.addEventListener("change", show));
  show();
})();

}
