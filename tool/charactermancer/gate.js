(() => {
const full = { races: DATA.races, classes: DATA.classes, backgrounds: DATA.backgrounds };
const src = DATA.sources, baseRender = window.render;
const current = () => RULESETS.find(r => r.id === S.ruleset);
function apply(rs) {
  const ok = (kind, map, n) => (rs.books === "*" || n === "Custom" || rs.books.includes(map[n] || "PHB")) && !(rs.hide[kind] || []).includes(n);
  DATA.races = Object.fromEntries(Object.entries(full.races)
    .filter(([n, r]) => ok("races", src.race, n) && (rs.tasha || !r.flex))
    .map(([n, r]) => [n, { ...r, subs: Object.fromEntries(Object.entries(r.subs).filter(([s]) => ok("subraces", { [s]: src.sub[s] || src.race[n] }, s))) }]));
  DATA.classes = Object.fromEntries(Object.entries(full.classes)
    .filter(([n]) => ok("classes", { Artificer: "TCE" }, n))
    .map(([n, c]) => [n, { ...c, subs: c.subs.filter(s => ok("subclasses", src.sub, s)) }]));
  DATA.backgrounds = full.backgrounds.filter(n => ok("backgrounds", src.bg, n));
  if (S.race && !DATA.races[S.race]) { S.race = S.subrace = ""; S.racialSkills = []; S.racialLanguages = []; S.tasha = {}; }
  else if (S.subrace && !(S.subrace in DATA.races[S.race].subs)) S.subrace = "";
  if (S.className && !DATA.classes[S.className]) { S.className = S.subclass = ""; S.classSkills = []; S.expertise = []; }
  else if (S.subclass && !DATA.classes[S.className].subs.includes(S.subclass)) S.subclass = "";
  if (S.background && !DATA.backgrounds.includes(S.background)) { S.background = ""; S.backgroundSkills = []; S.backgroundLanguages = []; }
  if (!rs.tasha) { S.racialMode = "2014"; S.tasha = {}; }
  else if (DATA.races[S.race]?.flex) S.racialMode = "tasha";
}
const dlg = document.body.appendChild(document.createElement("dialog"));
dlg.className = "ruleset-dialog";
dlg.addEventListener("cancel", e => { if (!current()) e.preventDefault(); });
dlg.addEventListener("click", e => {
  const b = e.target.closest("[data-ruleset]");
  if (!b) return;
  S.ruleset = b.dataset.ruleset; dlg.close(); render();
});
function pick() {
  dlg.innerHTML = `<h2>Which rules is this table using?</h2><p>Changing later clears any choice the new rules don’t allow.</p>` +
    RULESETS.map(r => `<button data-ruleset="${r.id}"><b>${escapeHtml(r.name)}</b><span>${escapeHtml(r.note)}</span></button>`).join("");
  if (!dlg.open) dlg.showModal();
}
window.render = () => {
  const rs = current();
  if (rs) apply(rs);
  baseRender();
  const btn = document.createElement("button");
  btn.textContent = rs ? `Rules: ${rs.name}` : "Choose rules";
  btn.onclick = pick;
  $(".header-controls").prepend(btn);
  if (rs && !rs.tasha) document.querySelectorAll('[data-value^="tasha"]').forEach(x => x.remove());
  if (DATA.races[S.race]?.flex) document.querySelector('[data-type="racialMode"][data-value="2014"]')?.remove();
  document.querySelectorAll(".specimen[data-type]").forEach(el => {
    const map = { race: src.race, subrace: src.sub, subclass: src.sub, background: src.bg }[el.dataset.type];
    if (map) el.dataset.book = map[el.dataset.value] || (el.dataset.type === "subrace" && src.race[S.race]) || "PHB";
  });
  document.querySelectorAll(".specimen-rack, .discipline-grid").forEach(rack => {
    if (rack.children.length < 15) return;
    const q = document.createElement("input");
    q.type = "search"; q.className = "rack-search";
    q.placeholder = `Search ${rack.children.length} options`;
    q.setAttribute("aria-label", q.placeholder);
    q.oninput = () => [...rack.children].forEach(c => c.hidden = !c.textContent.toLowerCase().includes(q.value.toLowerCase()));
    rack.before(q);
  });
  if (!rs) pick();
};
})();
