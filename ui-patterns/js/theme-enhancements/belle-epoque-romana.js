/* Theme-specific enhancement extracted from belle-epoque-romana.html. */
export function applyThemeEnhancements(){

/* Decorative layer: laurel medallion; the specimen count is written in Roman numerals. */
(() => {
  const roman = n => { let r = ""; [[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]].forEach(([v,s]) => { while (n >= v) { r += s; n -= v; } }); return r; };
  const n = document.querySelectorAll("article").length;
  let leaves = "";
  for (let side = 0; side < 2; side++) for (let i = 0; i < 11; i++) {
    const t = (i / 10) * 150 + 20, a = (side ? 1 : -1) * ((t - 90) * Math.PI / 180) + (side ? 0 : Math.PI);
    const ang = side ? 90 + t : 90 - t, x = 100 + 84 * Math.cos(ang * Math.PI / 180), y = 100 + 84 * Math.sin(ang * Math.PI / 180);
    leaves += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="12" ry="5.5" transform="rotate(${(ang + 90 + (side ? -35 : 35)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i % 2 ? '#55703c' : '#6b8a4a'}" stroke="#3c5428" stroke-width="1"/>`;
  }
  document.getElementById("medal").innerHTML = `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="66" fill="#f9f3e2" stroke="#b08a2e" stroke-width="3"/><circle cx="100" cy="100" r="58" fill="none" stroke="#b08a2e" stroke-width="1" stroke-dasharray="2 4"/>${leaves}
  <text x="100" y="108" text-anchor="middle" fill="#8f2a20" style="font:700 ${n > 60 ? 26 : 30}px Cinzel,serif;letter-spacing:2px">${roman(n)}</text>
  <text x="100" y="128" text-anchor="middle" fill="#5a4d42" style="font:600 9px Cinzel,serif;letter-spacing:3px">SPECIMINA</text>
  <path d="M70 84h60" stroke="#b08a2e" stroke-width="1.5"/></svg>`;
})();

}
