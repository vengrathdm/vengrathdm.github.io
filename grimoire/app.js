const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
// ---- settings ----
const CONFIG = {
  data: "characters.json",
  core: "/core/",          // holds portraits/, portraits_wide/, chibi/
  thumbs: false,           // true after running make_thumbs.py
  emptyHistory: "Brak zapisków.",
  achievements: {}         // optional display names: { "pogromca-smokow": "Pogromca Smoków" }
};
const CHARACTERS = await fetch(CONFIG.data)
  .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
  .then(d => d.map(c => ({ ...c, name: c.character, no: c.id.replace(/\D/g, ""), classes: c.classes || [], campaigns: c.campaigns || [], modules: c.modules || [], achievementIds: c.achievementIds || [] })))
  .catch(e => { document.querySelector("#count").textContent = `The register could not be opened (${CONFIG.data}: ${e.message}).`; throw e; });

const art = (dir, c) => (dir === "portraits" && c.portrait) || `${CONFIG.core}${dir}/${c.id}.webp`;
const thumb = (dir, c) => CONFIG.thumbs ? `${CONFIG.core}thumbs/${dir}/${c.id}.webp` : art(dir, c);
const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
const fold = s => String(s).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ł", "l");
const MISSING = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150" fill="none" stroke="#d4af37"><path d="M60 25 100 75 60 125 20 75ZM60 45 84 75 60 105 36 75Z"/></svg>');
addEventListener("error", e => {
  const img = e.target;
  if (img.tagName !== "IMG" || img.src === MISSING) return;
  img.parentElement.querySelectorAll("source").forEach(s => s.remove());
  const alt = img.dataset.alt;
  delete img.dataset.alt;
  img.src = alt || MISSING;
}, true);
const rnd = n => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;
const T = { race: c => [c.race], class: c => c.classes, player: c => [c.player], campaign: c => c.campaigns, module: c => c.modules, status: c => [c.status] };
const F = Object.fromEntries([...Object.keys(T), "name", "id"].map(k => [k, ""]));
const sky = $("#sky"), world = $("#world"), vision = $("#vision");
let view = "crowd", list = CHARACTERS, cam = { x: 0, y: 0, s: 1 }, size = [1, 1], current, moved = 0;

for (const k in T) [...new Set(CHARACTERS.flatMap(T[k]))].sort((a, b) => String(a).localeCompare(b, "pl")).forEach(v => $(`[data-f=${k}]`).add(new Option(v, v)));
$$("[data-f]").forEach(el => el.oninput = () => { F[el.dataset.f] = el.value; update(); });

const nodes = new Map(CHARACTERS.map((c, i) => {
  const b = document.createElement("button");
  b.className = "soul";
  b.setAttribute("aria-label", c.name);
  b.innerHTML = `<img class="fig" loading="lazy" decoding="async" draggable="false" src="${thumb("chibi", c)}" data-alt="${CONFIG.thumbs ? art("chibi", c) : ""}" alt=""><img class="orb" loading="lazy" draggable="false" src="${esc(thumb("portraits", c))}" alt=""><i></i><span>${esc(c.name)}<small>${esc(c.race + " " + c.classes.join(" and "))}</small></span>`;
  b.style.setProperty("--flip", 1);
  b.onclick = e => (moved < 8 || !e.detail) && show(c);
  world.append(b);
  return [c, b];
}));

function place(c, x, y, s, z) {
  const b = nodes.get(c);
  b.classList.remove("gone");
  b.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  b.style.zIndex = z;
  b.style.setProperty("--dim", .35 + .65 * s);
}
function crowd() {
  const cols = Math.max(1, Math.ceil(Math.sqrt(list.length * 1.1 * sky.clientWidth / sky.clientHeight))), rows = Math.ceil(list.length / cols);
  const W = cols * 90 + 140, H = rows * 78 + 250;
  list.forEach((c, i) => {
    const r = Math.floor(i / cols), n = Math.min(cols, list.length - r * cols);
    const x = (W - n * 90) / 2 + (i % cols + .5) * 90 + (rnd(i) - .5) * 30 + (r % 2 ? 22 : -22), u = x / W * 2 - 1;
    place(c, x, 230 + r * 78 - u * u * 70 + rnd(i + 9) * 14, .72 + .28 * (rows < 2 ? 1 : r / (rows - 1)), r);
  });
  return [W, H];
}
function atlas() {
  const by = $("#group").value, groups = {};
  list.forEach(c => (groups[T[by](c)[0] ?? "Unknown"] ||= []).push(c));
  const all = Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
  const cell = Math.sqrt(all[0]?.[1].length || 1) * 68 + 180, cols = Math.ceil(Math.sqrt(all.length * 1.7)) || 1;
  all.forEach(([name, members], j) => {
    const x = (j % cols + .5) * cell, y = (Math.floor(j / cols) + .5) * cell, d = Math.sqrt(members.length) * 68 + 70;
    const ring = document.createElement("div");
    ring.className = "ring";
    ring.textContent = `${name}, ${members.length}`;
    ring.style.cssText = `left:${x - d / 2}px;top:${y - d / 2}px;width:${d}px;height:${d}px`;
    world.prepend(ring);
    members.forEach((c, i) => {
      const a = i * 2.39996, q = 34 * Math.sqrt(i);
      place(c, x + q * Math.cos(a), y + q * Math.sin(a), 1, 2);
    });
  });
  return [cols * cell, Math.ceil(all.length / cols) * cell || 1];
}

const apply = () => world.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;
function fit() {
  const w = sky.clientWidth, h = sky.clientHeight, [W, H] = size;
  cam.s = Math.min(w / W, h / H, 1.6);
  cam.x = (w - W * cam.s) / 2; cam.y = (h - H * cam.s) / 2; apply();
}
function zoom(f, px = sky.clientWidth / 2, py = sky.clientHeight / 2) {
  const s = Math.min(4, Math.max(.06, cam.s * f)), k = s / cam.s;
  cam = { s, x: px - (px - cam.x) * k, y: py - (py - cam.y) * k }; apply();
}
const local = (x, y) => { const r = sky.getBoundingClientRect(); return [x - r.left, y - r.top]; };
sky.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), ...local(e.clientX, e.clientY)); }, { passive: false });
const fingers = new Map();
sky.onpointerdown = e => { if (e.target.closest("#zoom")) return; fingers.set(e.pointerId, e); moved = fingers.size > 1 ? 99 : 0; };
addEventListener("pointermove", e => {
  const [mx, my] = local(e.clientX, e.clientY);
  sky.style.setProperty("--mx", mx + "px"); sky.style.setProperty("--my", my + "px");
  const old = fingers.get(e.pointerId);
  if (!old) return;
  const other = [...fingers.values()].find(p => p.pointerId !== e.pointerId);
  const dx = e.clientX - old.clientX, dy = e.clientY - old.clientY;
  if (other) {
    const dist = p => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
    zoom(dist(e) / (dist(old) || 1), ...local((e.clientX + other.clientX) / 2, (e.clientY + other.clientY) / 2));
  } else { cam.x += dx; cam.y += dy; apply(); }
  moved += Math.abs(dx) + Math.abs(dy);
  fingers.set(e.pointerId, e);
});
["pointerup", "pointercancel"].forEach(t => addEventListener(t, e => fingers.delete(e.pointerId)));
$$("[data-z]").forEach(b => b.onclick = () => +b.dataset.z ? zoom(+b.dataset.z) : fit());

const roman = n => [[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]]
  .reduce((s, [v, l]) => { while (n >= v) { s += l; n -= v; } return s; }, "");
function deal() {
  $("#deck").replaceChildren(...list.map((c, i) => {
    const b = document.createElement("button");
    b.className = "card";
    b.style.setProperty("--r", (rnd(i) - .5) * 5 + "deg");
    b.innerHTML = `<em>${roman(+c.no)}</em><img loading="lazy" decoding="async" src="${esc(thumb("portraits", c))}" data-alt="${esc(art("portraits", c))}" alt=""><strong>${esc(c.name)}</strong><small>${esc(c.race + " " + c.classes.join(" and "))}</small><small>${esc(c.status)}</small>`;
    b.onclick = () => show(c);
    b.onpointermove = e => {
      const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      b.style.transform = `perspective(700px) rotateY(${(x - .5) * 18}deg) rotateX(${(.5 - y) * 14}deg) scale(1.05)`;
      b.style.setProperty("--gx", x * 100 + "%"); b.style.setProperty("--gy", y * 100 + "%");
    };
    b.onpointerleave = () => b.style.transform = "";
    return b;
  }));
}

function show(c) {
  current = c;
  const facts = Object.keys(T).map(k => `<dt>${k[0].toUpperCase() + k.slice(1)}</dt><dd>${T[k](c).map(v => `<button data-k="${k}">${esc(v)}</button>`).join(" ")}</dd>`).join("");
  const seals = c.achievementIds.map(a => `<li>${esc(CONFIG.achievements[a] || a.replaceAll("-", " "))}</li>`).join("");
  const story = c.history && c.history !== CONFIG.emptyHistory ? `<p class="story">${esc(c.history)}</p>` : "";
  vision.innerHTML = `<picture><source media="(max-aspect-ratio:1/1)" srcset="${esc(art("portraits", c))}"><img class="scene" src="${art("portraits_wide", c)}" data-alt="${esc(art("portraits", c))}" alt="Portrait of ${esc(c.name)}"></picture>
  <article class="lore"><em>${roman(+c.no)}</em><h2>${esc(c.name)}</h2><dl>${facts}</dl>${seals && `<ul>${seals}</ul>`}${story}</article>
  <figure class="relic"><img src="${art("chibi", c)}" alt="${esc(c.name)}, full figure"></figure>
  <nav><button data-go="-1" aria-label="Previous">‹</button><button data-go="0" aria-label="Close">✕</button><button data-go="1" aria-label="Next">›</button></nav>`;
  vision.hidden = false;
  vision.querySelector('[data-go="0"]').focus();
  history.replaceState(null, "", "#" + c.no);
}
const close = () => { vision.hidden = true; history.replaceState(null, "", location.pathname); };
function step(d) {
  const pool = list.length ? list : CHARACTERS;
  show(pool[(pool.indexOf(current) + d + pool.length) % pool.length]);
}
vision.onclick = e => {
  const { k, go } = e.target.dataset;
  if (k) { F[k] = $(`[data-f=${k}]`).value = e.target.textContent; close(); update(); }
  else if (go !== undefined) +go ? step(+go) : close();
};
addEventListener("keydown", e => {
  if (vision.hidden) return;
  if (e.key === "Escape") close();
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
});


/* Animated liquid highlight for the three section tabs. */
const navStage=$("#nav-stage"), navBlobs=$("#nav-blobs"), navFill=$("#nav-fill");
if(navStage&&navBlobs&&navFill){
 const navX=[120,300,480], navColors=[[157,69,88],[150,104,28],[72,58,110]];
 const navButtons=[...navStage.querySelectorAll("button")];
 const navCalm=matchMedia("(prefers-reduced-motion: reduce)");
 const navEllipses=Array.from({length:13},()=>navBlobs.appendChild(document.createElementNS("http://www.w3.org/2000/svg","ellipse")));
 const navLead={x:120,v:0},navTrail={x:120,v:0};
 let navSelected=0,navGoal=120,navDrag=false,navLast=performance.now(),navStartX=0;
 const navSpring=(s,k,c,dt)=>{s.v+=(k*(navGoal-s.x)-c*s.v)*dt;s.x+=s.v*dt};
 const navSet=(el,x,y,rx,ry)=>{el.setAttribute("cx",x);el.setAttribute("cy",y);el.setAttribute("rx",Math.max(0,rx));el.setAttribute("ry",Math.max(0,ry))};
 function navSelect(i,focus=false){
  navSelected=Math.max(0,Math.min(2,i));navGoal=navX[navSelected];
  navButtons.forEach((b,j)=>{b.setAttribute("aria-pressed",j===navSelected);b.tabIndex=j===navSelected?0:-1});
  if(focus)navButtons[navSelected].focus();
 }
 function navFrame(now){
  const dt=Math.min(.05,(now-navLast)/1000);navLast=now;
  if(navCalm.matches){navLead.x=navTrail.x=navGoal;navLead.v=navTrail.v=0}
  else for(let i=0;i<4;i++){navSpring(navLead,230,21,dt/4);navSpring(navTrail,85,15,dt/4)}
  const t=navCalm.matches?0:now/1000,d=Math.abs(navLead.x-navTrail.x),thin=Math.min(1,d/220),sq=Math.min(.22,Math.abs(navLead.v)/3500);
  navSet(navEllipses[0],navLead.x,100,(70-30*thin)*(1+sq),(43-9*thin)*(1-sq));
  navSet(navEllipses[1],navTrail.x,100,70-42*thin,43-17*thin);
  for(let i=0;i<11;i++){
   const u=(i+.5)/11,x=navTrail.x+(navLead.x-navTrail.x)*u;
   const r=(40-thin*13)*(1-.4*thin*Math.sin(Math.PI*u));
   const y=100+Math.sin(u*9+t*9)*7*thin+Math.sin(t*1.7+i)*1.5;
   const spread=(u-.5)*64*(1-thin);
   navSet(navEllipses[i+2],x+spread,y,r*.9,r+Math.sin(t*2.3+i*1.3)*1.4);
  }
  const p=Math.max(0,Math.min(2,(navLead.x+navTrail.x-240)/360)),a0=Math.min(1,Math.floor(p)),f=p-a0;
  navFill.setAttribute("flood-color",`rgb(${navColors[a0].map((v,k)=>Math.round(v+(navColors[a0+1][k]-v)*f))})`);
  const lo=Math.min(navLead.x,navTrail.x)-48,hi=Math.max(navLead.x,navTrail.x)+48;
  navButtons.forEach((b,j)=>b.style.color=navX[j]>lo&&navX[j]<hi?"#fbf0cf":"#2d3b2c");
  requestAnimationFrame(navFrame);
 }
 const navCoord=e=>{const r=navStage.getBoundingClientRect();return (e.clientX-r.left)/r.width*660-30};
 const navNearest=x=>Math.max(0,Math.min(2,Math.round((x-120)/180)));
 navStage.addEventListener("pointerdown",e=>{
  if(e.target.closest("button"))return;
  navDrag=true;navStartX=e.clientX;navStage.setPointerCapture(e.pointerId);navSelect(navNearest(navCoord(e)));
 });
 navStage.addEventListener("pointermove",e=>{
  if(!navDrag||Math.abs(e.clientX-navStartX)<6)return;
  navGoal=Math.max(120,Math.min(480,navCoord(e)));navSelect(navNearest(navGoal));navGoal=Math.max(120,Math.min(480,navCoord(e)));
 });
 const navRelease=()=>{if(navDrag){navDrag=false;navGoal=navX[navSelected]}};
 navStage.addEventListener("pointerup",navRelease);navStage.addEventListener("pointercancel",navRelease);
 navButtons.forEach((b,i)=>b.addEventListener("click",()=>navSelect(i)));
 navStage.addEventListener("keydown",e=>{
  const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
  if(step){e.preventDefault();navSelect((navSelected+step+3)%3,true)}
 });
 window.setNavGoo=navSelect;
 navSelect(document.body.dataset.view==="deck"?1:document.body.dataset.view==="atlas"?2:0);
 requestAnimationFrame(navFrame);
}

function draw() {
  document.body.dataset.view = view;
  if (window.setNavGoo) window.setNavGoo(view === "deck" ? 1 : view === "atlas" ? 2 : 0);
  $$(".ring").forEach(r => r.remove());
  if (view === "deck") return deal();
  $("#deck").replaceChildren();
  nodes.forEach(b => b.classList.add("gone"));
  size = view === "crowd" ? crowd() : atlas();
  fit();
}
function update() {
  list = CHARACTERS.filter(c => Object.keys(T).every(k => !F[k] || T[k](c).includes(F[k]))
    && fold(c.name).includes(fold(F.name)) && c.no.includes(F.id));
  $("#count").textContent = list.length ? `${list.length} of ${CHARACTERS.length} souls answer.` : "No soul answers. Loosen the spell.";
  draw();
}
$$("#views [data-view]").forEach(b => b.onclick = () => { view = b.dataset.view; draw(); });
$("#group").onchange = draw;
$("#clear").onclick = () => { for (const k in F) F[k] = $(`[data-f=${k}]`).value = ""; update(); };

addEventListener("resize", () => view !== "deck" && fit());
update();
const linked = CHARACTERS.find(c => "#" + c.no === location.hash);
if (linked) show(linked);
