/* Theme-specific enhancement extracted from rich-art-deco.html. */
export function applyThemeEnhancements(){

/* Decorative layer adapted from "Aurelia: Ostatni Seans". Specimen code above is untouched. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const el = (t, cls) => { const e = document.createElement(t); e.className = cls; return e; };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      function rays(cx, cy, n, len, spread) {
        let out = "";
        for (let k = 0; k < n; k++) {
          const a = (-spread / 2 + (k + .5) * spread / n - 90) * Math.PI / 180, w = spread / n * .36 * Math.PI / 180;
          out += `<polygon points="${cx},${cy} ${cx + Math.cos(a - w) * len},${cy + Math.sin(a - w) * len} ${cx + Math.cos(a + w) * len},${cy + Math.sin(a + w) * len}"/>`;
        }
        return out;
      }
      function portal() {
        let arches = "";
        for (let i = 0; i < 6; i++) {
          const o = i * 20, r = 240 - o;
          arches += `<path d="M${60 + o} 700V330a${r} ${r} 0 0 1 ${2 * r} 0v370" fill="none" stroke="url(#pg)" stroke-width="${i ? 1.5 : 4}" opacity="${1 - i * .13}"/>`;
        }
        $("#portal").innerHTML = `<svg viewBox="0 0 600 700"><defs><clipPath id="pc"><path d="M60 700V330a240 240 0 0 1 480 0v370z"/></clipPath><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a6a2a"/><stop offset=".4" stop-color="#f6e3a1"/><stop offset=".6" stop-color="#d9b45a"/><stop offset="1" stop-color="#8a6a2a"/></linearGradient><radialGradient id="pr"><stop offset="0" stop-color="#f6e3a1" stop-opacity=".55"/><stop offset="1" stop-color="#d9b45a" stop-opacity="0"/></radialGradient></defs><g clip-path="url(#pc)"><rect width="600" height="700" fill="#0d0a08"/><circle cx="300" cy="330" r="300" fill="url(#pr)"/><g class="rays" fill="#d9b45a" opacity=".22">${rays(300, 330, 24, 700, 360)}</g></g>${arches}</svg>`;
      }
  portal();

  /* Fan navigation around the existing tabs */
  const nav = $("#lab-tabs"), needle = el("div", "fan-needle"), label = el("div", "fan-label"), tip = el("div", "fan-tip");
  const search = nav.querySelector(".archive-global-search");
  document.body.append(search);
  search.classList.add("deco-search");
  nav.prepend(el("div", "fan-bg"), needle, el("div", "fan-hub"), label);
  tip.hidden = true; tip.setAttribute("aria-hidden", "true"); document.body.append(tip);
  const radios = [...nav.querySelectorAll(".archive-tab-radio")];
  const nameOf = r => r.nextElementSibling.firstChild.textContent.trim();
  const point = () => {
    const i = radios.findIndex(r => r.checked);
    needle.style.rotate = (77 - i * 22) + "deg";
    label.textContent = nameOf(radios[i]) + " · " + radios[i].nextElementSibling.querySelector(".tab-count").textContent;
  };
  point();

  /* Gold shutters: close, switch the section, open */
  const sh = $("#shutters"); let busy = false;
  for (let i = 0; i < 9; i++) { const b = document.createElement("i"); b.style.setProperty("--i", i); sh.append(b); }
  const toTop = () => { const m = $("#lab-panels"); if (m.getBoundingClientRect().top < 0) m.scrollIntoView({ behavior: "instant" }); };
  radios.forEach(radio => {
    const lab = radio.nextElementSibling;
    radio.addEventListener("change", () => { point(); toTop(); });
    lab.addEventListener("click", e => {
      tip.hidden = true;
      if (still || radio.checked) return;
      e.preventDefault();
      if (busy) return;
      busy = true; sh.className = "shutters in";
      setTimeout(() => { radio.checked = true; radio.dispatchEvent(new Event("change", { bubbles: true })); sh.className = "shutters out"; }, 520);
      setTimeout(() => { sh.className = "shutters"; busy = false; }, 1040);
    });
    lab.addEventListener("pointerenter", e => {
      if (e.pointerType !== "mouse") return;
      const r = lab.getBoundingClientRect();
      tip.textContent = nameOf(radio); tip.hidden = false;
      tip.style.left = r.left + r.width / 2 + "px"; tip.style.top = r.bottom + 6 + "px";
    });
    lab.addEventListener("pointerleave", () => (tip.hidden = true));
  });

  /* Smaller fan once the hero scrolls away */
  let lastY = scrollY;
  const compact = () => {
    document.body.classList.toggle("compact", scrollY > 260);
    if (scrollY < 420) document.body.classList.remove("tucked");
    else if (Math.abs(scrollY - lastY) > 6) document.body.classList.toggle("tucked", scrollY > lastY);
    lastY = scrollY;
  };
  label.addEventListener("click", () => document.body.classList.remove("tucked"));
  addEventListener("scroll", compact, { passive: true }); compact();

  /* Hero: spotlight and parallax */
  const hero = $("#hero");
  hero.addEventListener("pointermove", e => {
    if (still) return;
    const r = hero.getBoundingClientRect();
    hero.style.setProperty("--mx", e.clientX - r.left + "px"); hero.style.setProperty("--my", e.clientY - r.top + "px");
    hero.style.setProperty("--px", (e.clientX / innerWidth - .5) * 2); hero.style.setProperty("--py", (e.clientY / innerHeight - .5) * 2);
  });

  const curtain = $("#curtain");
  if (still) curtain.remove();
  else { requestAnimationFrame(() => curtain.classList.add("open")); setTimeout(() => curtain.remove(), 3000); }
})();

}
