const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
// ---- settings ----
const CONFIG = {
  data: "characters.json",
  core: "/core/",          // holds portraits/, portraits_wide/, chibi/
  thumbs: true,            // generated into /core/thumbs/
  emptyHistory: "Brak zapisków.",
  achievements: {}         // optional display names: { "pogromca-smokow": "Pogromca Smoków" }
};
const fold = s => String(s).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ł", "l");
const CHARACTERS = await fetch(CONFIG.data)
  .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
  .then(d => d.map(c => ({
    ...c,
    name: c.character,
    nameFold: fold(c.character),
    no: c.id.replace(/\D/g, ""),
    classes: c.classes || [],
    campaigns: c.campaigns || [],
    modules: c.modules || [],
    achievementIds: c.achievementIds || [],
    history: c.history || CONFIG.emptyHistory
  })))
  .catch(e => { document.querySelector("#count").textContent = `Nie udało się otworzyć rejestru (${CONFIG.data}: ${e.message}).`; throw e; });

const art = (dir, c) => (dir === "portraits" && c.portrait) || `${CONFIG.core}${dir}/${c.id}.webp`;
const thumb = (dir, c) => {
  if (!CONFIG.thumbs) return art(dir, c);
  if (dir === "portraits" && c.portrait) {
    return c.portrait.replace(`${CONFIG.core}portraits/`, `${CONFIG.core}thumbs/portraits/`);
  }
  return `${CONFIG.core}thumbs/${dir}/${c.id}.webp`;
};
const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
const MISSING = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150" fill="none" stroke="#d4af37"><path d="M60 25 100 75 60 125 20 75ZM60 45 84 75 60 105 36 75Z"/></svg>');
addEventListener("error", e => {
  const img = e.target;
  if (img.tagName !== "IMG" || img.src === MISSING) return;
  img.parentElement?.querySelectorAll("source").forEach(s => s.remove());
  const alt = img.dataset.alt;
  delete img.dataset.alt;
  img.src = alt || MISSING;
}, true);
const rnd = n => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;
const T = { race: c => [c.race], class: c => c.classes, player: c => [c.player], campaign: c => c.campaigns, module: c => c.modules, status: c => [c.status] };
const LABELS = { race: "Rasa", class: "Klasa", player: "Gracz", campaign: "Kampania", module: "Moduł", status: "Status" };
const F = Object.fromEntries([...Object.keys(T), "name", "id"].map(k => [k, ""]));
const sky = $("#sky"), world = $("#world"), vision = $("#vision");
let view = "crowd", list = CHARACTERS, cam = { x: 0, y: 0, s: 1 }, size = [1, 1], current, moved = 0, lastFocus = null, skyRect = sky.getBoundingClientRect(), filterTimer = 0, upgradeTimer = 0, moveRaf = 0, resizeRaf = 0, pendingPointer = null;

for (const k in T) [...new Set(CHARACTERS.flatMap(T[k]))].sort((a, b) => String(a).localeCompare(b, "pl")).forEach(v => $(`[data-f=${k}]`).add(new Option(v, v)));
$$("[data-f]").forEach(el => {
  const isText = el.tagName === "INPUT";
  el.oninput = () => {
    F[el.dataset.f] = el.value;
    if (!isText) { update(); return; }
    clearTimeout(filterTimer);
    filterTimer = setTimeout(update, 120);
  };
});

const nodes = new Map(CHARACTERS.map(c => {
  const b = document.createElement("button");
  b.className = "soul";
  b.setAttribute("aria-label", c.name);
  b.innerHTML = `<img class="fig" loading="lazy" decoding="async" draggable="false" src="${esc(thumb("chibi", c))}" data-alt="${CONFIG.thumbs ? esc(art("chibi", c)) : ""}" alt=""><i></i><span>${esc(c.name)}<small>${esc(c.race + " · " + c.classes.join(", "))}</small></span>`;
  b.style.setProperty("--flip", 1);
  b.onclick = e => (moved < 8 || !e.detail) && show(c, b);
  world.append(b);
  return [c, b];
}));

function ensureOrbs() {
  nodes.forEach((b, c) => {
    if (b.querySelector(".orb")) return;
    const img = document.createElement("img");
    img.className = "orb";
    img.loading = "lazy";
    img.decoding = "async";
    img.draggable = false;
    img.alt = "";
    img.src = thumb("portraits", c);
    if (CONFIG.thumbs) img.dataset.alt = art("portraits", c);
    b.insertBefore(img, b.querySelector("i"));
  });
}

function place(c, x, y, s, z, target = nodes.get(c)) {
  const b = target;
  b.classList.remove("gone");
  b.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  b.style.zIndex = z;
  b.style.setProperty("--dim", .35 + .65 * s);
}
function crowd() {
  // Choose the column count whose resulting layout is closest to a 16:9 world.
  // Evaluate the actual dimensions (including margins and the final partial row),
  // rather than estimating from the viewport's current aspect ratio.
  const targetRatio = 16 / 9;
  let cols = 1, rows = list.length, bestError = Infinity;
  for (let candidate = 1; candidate <= Math.max(1, list.length); candidate++) {
    const candidateRows = Math.ceil(list.length / candidate);
    const candidateW = candidate * 90 + 140;
    const candidateH = candidateRows * 78 + 250;
    const error = Math.abs(Math.log((candidateW / candidateH) / targetRatio));
    if (error < bestError) {
      bestError = error;
      cols = candidate;
      rows = candidateRows;
    }
  }
  const W = cols * 90 + 140, H = rows * 78 + 250;
  list.forEach((c, i) => {
    const r = Math.floor(i / cols), n = Math.min(cols, list.length - r * cols);
    const x = (W - n * 90) / 2 + (i % cols + .5) * 90 + (rnd(i) - .5) * 30 + (r % 2 ? 22 : -22), u = x / W * 2 - 1;
    place(c, x, 230 + r * 78 - u * u * 70 + rnd(i + 9) * 14, .72 + .28 * (rows < 2 ? 1 : r / (rows - 1)), r);
  });
  return [W, H];
}
function atlas() {
  if (view === "atlas") ensureOrbs();
  const by = $("#group").value, groups = {};
  list.forEach(c => {
    const values = [...new Set(T[by](c))];
    (values.length ? values : ["Nieznane"]).forEach(value => (groups[value] ||= []).push(c));
  });
  const all = Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
  const cell = Math.sqrt(all[0]?.[1].length || 1) * 68 + 180, cols = Math.ceil(Math.sqrt(all.length * 1.7)) || 1;
  const placed = new Set();
  all.forEach(([name, members], j) => {
    const x = (j % cols + .5) * cell, y = (Math.floor(j / cols) + .5) * cell, baseD = Math.sqrt(members.length) * 68 + 70, d = baseD * (view === "bonefires" ? 1.2 : 1);
    const ring = document.createElement("div");
    ring.className = "ring";
    ring.textContent = `${name}, ${members.length}`;
    ring.style.cssText = `left:${x - d / 2}px;top:${y - d / 2}px;width:${d}px;height:${d}px`;
    world.prepend(ring);
    members.forEach((c, i) => {
      // Golden-angle spacing with square-root radius distributes members evenly by area.
      const a = i * 2.39996, q = Math.max(0, d / 2 - 45) * Math.sqrt((i + .5) / members.length);
      let node = nodes.get(c);
      if (placed.has(c)) {
        node = node.cloneNode(true);
        node.classList.add("atlas-copy");
        node.onclick = e => (moved < 8 || !e.detail) && show(c);
        world.append(node);
      }
      placed.add(c);
      node.style.setProperty("--label-bottom", `${d / 2 + 50}px`);
      // Bonefires depth follows vertical position: characters higher on the page sit behind lower ones.
      place(c, x + q * Math.cos(a), y + q * Math.sin(a), 1, view === "bonefires" ? Math.round(y + q * Math.sin(a)) : 2, node);
    });
  });
  return [cols * cell, Math.ceil(all.length / cols) * cell || 1];
}

const apply = () => { world.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`; scheduleUpgrade(); };
function scheduleUpgrade() {
  if (!CONFIG.thumbs || (view !== "crowd" && view !== "bonefires")) return;
  clearTimeout(upgradeTimer);
  upgradeTimer = setTimeout(upgradeVisibleChibis, 150);
}
function upgradeVisibleChibis() {
  if (!CONFIG.thumbs || (view !== "crowd" && view !== "bonefires")) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (170 * cam.s * dpr <= 360) return;
  const pad = 120;
  world.querySelectorAll(".soul:not(.gone)").forEach(b => {
    const img = b.querySelector(".fig");
    const full = img?.dataset.alt;
    if (!full || img.dataset.hiRes) return;
    const r = img.getBoundingClientRect();
    if (r.right < skyRect.left - pad || r.left > skyRect.right + pad || r.bottom < skyRect.top - pad || r.top > skyRect.bottom + pad) return;
    img.dataset.hiRes = "1";
    const probe = new Image();
    probe.decoding = "async";
    probe.onload = () => {
      img.src = full;
      delete img.dataset.alt;
    };
    probe.src = full;
  });
}
function fit() {
  const w = sky.clientWidth, h = sky.clientHeight, [W, H] = size;
  cam.s = Math.min(w / W, h / H, 1.6);
  cam.x = (w - W * cam.s) / 2; cam.y = (h - H * cam.s) / 2; apply();
}
function zoom(f, px = sky.clientWidth / 2, py = sky.clientHeight / 2) {
  const s = Math.min(4, Math.max(.06, cam.s * f)), k = s / cam.s;
  cam = { s, x: px - (px - cam.x) * k, y: py - (py - cam.y) * k }; apply();
}
const local = (x, y) => [x - skyRect.left, y - skyRect.top];
sky.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), ...local(e.clientX, e.clientY)); }, { passive: false });
const fingers = new Map();
sky.onpointerdown = e => { if (e.target.closest("#zoom")) return; fingers.set(e.pointerId, e); moved = fingers.size > 1 ? 99 : 0; };
addEventListener("pointermove", e => {
  const old = fingers.get(e.pointerId);
  if (old) {
    const other = [...fingers.values()].find(p => p.pointerId !== e.pointerId);
    const dx = e.clientX - old.clientX, dy = e.clientY - old.clientY;
    if (other) {
      const dist = p => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
      zoom(dist(e) / (dist(old) || 1), ...local((e.clientX + other.clientX) / 2, (e.clientY + other.clientY) / 2));
    } else { cam.x += dx; cam.y += dy; apply(); }
    moved += Math.abs(dx) + Math.abs(dy);
    fingers.set(e.pointerId, e);
  }
  if (view === "deck" || !vision.hidden) return;
  pendingPointer = [e.clientX, e.clientY];
  if (moveRaf) return;
  moveRaf = requestAnimationFrame(() => {
    moveRaf = 0;
    if (!pendingPointer) return;
    const [mx, my] = local(pendingPointer[0], pendingPointer[1]);
    sky.style.setProperty("--mx", mx + "px");
    sky.style.setProperty("--my", my + "px");
  });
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
    b.innerHTML = `<em>${roman(+c.no)}</em><img loading="lazy" decoding="async" src="${esc(thumb("portraits", c))}" data-alt="${esc(art("portraits", c))}" alt=""><strong>${esc(c.name)}</strong><small>${esc(c.race + " · " + c.classes.join(", "))}</small><small>${esc(c.status)}</small>`;
    b.onclick = () => show(c, b);
    b.onpointermove = e => {
      const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      b.style.transform = `perspective(700px) rotateY(${(x - .5) * 18}deg) rotateX(${(.5 - y) * 14}deg) scale(1.05)`;
      b.style.setProperty("--gx", x * 100 + "%"); b.style.setProperty("--gy", y * 100 + "%");
    };
    b.onpointerleave = () => b.style.transform = "";
    return b;
  }));
}

function show(c, trigger = null) {
  if (trigger) lastFocus = trigger;
  current = c;
  const facts = Object.keys(T).map(k => `<dt>${LABELS[k]}</dt><dd>${T[k](c).map(v => `<button data-k="${k}">${esc(v)}</button>`).join(" ")}</dd>`).join("");
  const seals = c.achievementIds.map(a => `<li>${esc(CONFIG.achievements[a] || a.replaceAll("-", " "))}</li>`).join("");
  const story = c.history && c.history !== CONFIG.emptyHistory ? `<p class="story">${esc(c.history)}</p>` : "";
  vision.innerHTML = `<picture><source media="(max-aspect-ratio:1/1)" srcset="${esc(art("portraits", c))}"><img class="scene" src="${art("portraits_wide", c)}" data-alt="${esc(art("portraits", c))}" alt="Portret: ${esc(c.name)}"></picture>
  <article class="lore"><em>${roman(+c.no)}</em><h2>${esc(c.name)}</h2><dl>${facts}</dl>${seals && `<ul>${seals}</ul>`}${story}</article>
  <figure class="relic"><img src="${art("chibi", c)}" alt="${esc(c.name)}, cała postać"></figure>
  <nav><button data-go="-1" aria-label="Poprzednia">‹</button><button data-go="0" aria-label="Zamknij">✕</button><button data-go="1" aria-label="Następna">›</button></nav>`;
  vision.hidden = false;
  vision.querySelector('[data-go="0"]').focus();
  history.replaceState(null, "", "#" + c.no);
}
const close = (restoreFocus = true) => {
  vision.hidden = true;
  history.replaceState(null, "", location.pathname);
  if (restoreFocus && lastFocus?.isConnected) lastFocus.focus();
  lastFocus = null;
};
function step(d) {
  const pool = list.length ? list : CHARACTERS;
  show(pool[(pool.indexOf(current) + d + pool.length) % pool.length]);
}
vision.onclick = e => {
  const { k, go } = e.target.dataset;
  if (k) { F[k] = $(`[data-f=${k}]`).value = e.target.textContent; close(false); update(); }
  else if (go !== undefined) +go ? step(+go) : close();
};
addEventListener("keydown", e => {
  if (vision.hidden) return;
  if (e.key === "Escape") close();
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
});

function draw() {
  document.body.dataset.view = view;
  $$(".ring").forEach(r => r.remove());
  if (view === "deck") return deal();
  $("#deck").replaceChildren();
  world.querySelectorAll(".atlas-copy").forEach(b => b.remove());
  nodes.forEach(b => b.classList.add("gone"));
  size = view === "crowd" ? crowd() : atlas();
  skyRect = sky.getBoundingClientRect();
  fit();
}
function update() {
  const nameQuery = fold(F.name);
  list = CHARACTERS.filter(c => Object.keys(T).every(k => !F[k] || T[k](c).includes(F[k]))
    && (!nameQuery || c.nameFold.includes(nameQuery)) && (!F.id || c.no.includes(F.id)));
  $("#count").textContent = list.length ? `Odpowiada ${list.length} z ${CHARACTERS.length} dusz.` : "Żadna dusza nie odpowiada. Poluzuj zaklęcie.";
  draw();
}
$$("#views [data-view]").forEach(b => b.onclick = () => { view = b.dataset.view; draw(); });
$("#group").onchange = draw;
$("#clear").onclick = () => { clearTimeout(filterTimer); for (const k in F) F[k] = $(`[data-f=${k}]`).value = ""; update(); };

addEventListener("resize", () => {
  if (resizeRaf) return;
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = 0;
    skyRect = sky.getBoundingClientRect();
    if (view !== "deck") fit();
  });
});
update();
const linked = CHARACTERS.find(c => "#" + c.no === location.hash);
if (linked) show(linked);
