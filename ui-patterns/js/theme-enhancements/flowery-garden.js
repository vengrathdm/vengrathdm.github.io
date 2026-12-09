/* Theme-specific enhancement extracted from flowery-garden.html. */
export function applyThemeEnhancements(){

/* Decorative layer from Ogród Lutecji: medallion, pollen and bloom. Specimen code is untouched. */
(() => {
      const $ = (s, r = document) => r.querySelector(s);
      const COLORS = ["#4f7d78", "#d9988a", "#c79a3f", "#8a9a6b", "#5a3347"];
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      function petals(n, rx, ry, fill, off, d0) {
        let o = "";
        for (let i = 0; i < n; i++) o += `<ellipse class="pt" cx="0" cy="${-ry}" rx="${rx}" ry="${ry}" fill="${fill}" fill-opacity=".92" stroke="#2c3b2e" stroke-width="1.5" style="--r:${(off + i * 360 / n).toFixed(1)}deg;--d:${d0 + i}"/>`;
        return o;
      }
      function medallion() {
        const tend = ["M20 560C120 540 170 440 240 380", "M580 560C480 530 430 450 370 390", "M30 40C110 70 180 150 230 230", "M575 55C500 90 430 150 380 230", "M300 600C290 540 310 480 300 420"]
          .map(d => `<path class="tend" pathLength="1" d="${d}"/>`).join("");
        const leaves = [[240, 380, 40], [370, 390, -40], [230, 230, 60], [380, 230, -60]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="9" transform="rotate(${a} ${x} ${y})" fill="#8a9a6b" stroke="#2c3b2e" stroke-width="1.5"/>`).join("");
        $("#medal").innerHTML = `<svg viewBox="0 0 600 600"><defs><path id="tarc" d="M62 300A238 238 0 0 1 538 300"/></defs>
          <g class="halo"><circle cx="300" cy="300" r="280" fill="none" stroke="#2c3b2e" stroke-width="2"/><circle cx="300" cy="300" r="262" fill="none" stroke="#c79a3f" stroke-width="5" stroke-dasharray="1 11" stroke-linecap="round"/></g>
          <circle cx="300" cy="300" r="226" fill="#f8f1de" stroke="#2c3b2e" stroke-width="2"/><circle cx="300" cy="300" r="216" fill="none" stroke="#c79a3f" stroke-width="1.2"/>
          <text font-family="Italiana,serif" font-size="27" letter-spacing="9" fill="#5a3347"><textPath href="#tarc" startOffset="50%" text-anchor="middle">WZORCE ELEMENTÓW UI</textPath></text>
          ${tend}${leaves}
          <g transform="translate(300 312)">${petals(8, 38, 112, "#4f7d78", 0, 0)}${petals(8, 32, 88, "#d9988a", 22.5, 8)}${petals(5, 28, 58, "#c79a3f", 0, 16)}<circle r="17" fill="#5a3347" stroke="#2c3b2e" stroke-width="2"/></g></svg>`;
      }
      medallion();

      /* Pollen */
      const cv = $("#pollen"), cx = cv.getContext("2d"); let P = [], mx = -999, my = -999;
      const seed = () => { cv.width = innerWidth; cv.height = innerHeight; P = Array.from({ length: 46 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 2.6 + .8, s: Math.random() * .5 + .15, p: Math.random() * 7, c: COLORS[Math.floor(Math.random() * 5)] })); };
      addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; });
      function tick(t) {
        cx.clearRect(0, 0, cv.width, cv.height);
        P.forEach(q => {
          q.y -= q.s; q.x += Math.sin(t / 1400 + q.p) * .4;
          const dx = q.x - mx, dy = q.y - my, d = Math.hypot(dx, dy); if (d < 90) { q.x += dx / d * 2.2; q.y += dy / d * 2.2; }
          if (q.y < -10) { q.y = cv.height + 10; q.x = Math.random() * cv.width; }
          cx.globalAlpha = .55; cx.fillStyle = q.c; cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 7); cx.fill();
        });
        requestAnimationFrame(tick);
      }
      addEventListener("resize", seed); seed(); if (!still) requestAnimationFrame(tick);


      const bloom = $("#bloom");
      document.querySelectorAll(".archive-tab-radio").forEach(input => input.addEventListener("change", () => {
        if (still) return;
        const r = input.nextElementSibling.getBoundingClientRect();
        bloom.style.setProperty("--x", r.left + r.width / 2 + "px");
        bloom.style.setProperty("--y", r.top + r.height / 2 + "px");
        bloom.classList.remove("go"); void bloom.offsetWidth; bloom.classList.add("go");
      }));
})();

}
