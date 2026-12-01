
    (async () => {
      
      const load=async p=>{const r=await fetch(p,{cache:"no-cache"});if(!r.ok)throw Error("Błąd "+r.status+": "+p);return r.json()};
      const [manifest,content,chronicle,registry]=await Promise.all([load("./manifest.json"),load("./content.json"),load("./chronicle.json"),load("/core/data/characters.json")]);
      const HERO=content.heroImage,SECTIONS=content.sections,ARCS=content.arcs,GROUPS=content.groups;
      const PEOPLE={
        party:registry.filter(c=>(c.campaigns||[]).includes("Shards of the Past")).map(c=>{
          const cls=(c.classes||[]).join(" / ")||"Nieustalona",history=c.history&&c.history!=="Brak zapisków."?c.history:"Brak zapisków biograficznych w rejestrze.";
          const color=c.status==="Martwa"?"#ff4a3d":c.status==="Porzucona"?"#8ea5bd":c.status==="Wycofana"?"#ffb02e":"#4dff9a";
          return {n:c.character,img:c.portrait,ep:cls+" · "+c.race,role:cls+" · "+c.race,q:"Gracz: "+c.player+" · "+c.status,d:history,imp:"Gracz: "+c.player+" · Status: "+c.status,ac:color,meta:[["Gracz",c.player],["Status",c.status],["Rasa",c.race],["Klasa",cls],["ID rejestru",c.id]],tags:[...(c.classes||[]),c.race,c.status],ties:(c.achievementIds||[]).map(x=>"Osiągnięcie: "+x)};
        }),
                allies: [
          { n: "ICCAI", role: "Sztuczna inteligencja Icarus Control Center", q: "Welcome to the Icarus Control Center. Kindly state the purpose of your visit.", meta: [["Lokacja", "Grobowiec Pradawnych"], ["Rozdział", "10"], ["Cel", "Samozachowawczy, chce zresetować Nexus"]], d: "Uszkodzona przez Szarego Człowieka. Aby przetrwać, potrzebuje sześciu części, a żądania maskuje jako misję ratowania świata." },
          { n: "Praras Obrońca", role: "Archimistrz Abjuracji · Krąg Ośmiu", q: "Rzadko pojawia się osobiście. Woli kierować cudzymi rękami.", meta: [["Lokacja", "Wieża na Placu Świątyń"], ["Rozdział", "2"]], d: "Stary, aktywny krasnolud, który unika polityki. Tylko on rozstrzyga o Pozwoleniu Arcymaga." },
          { n: "Augury", role: "Tiefling · Szefowa Gildii Złodziei", q: "Nagradza lojalność hojnie, a zdradę jeszcze chętniej.", meta: [["Lokacja", "Ragnarok’s End"], ["Rozdział", "2, 4"], ["Znak", "Gawron Fate"]], d: "Przejęła gildię przestępców i z cienia pomaga Grisseaux. Dotrzymuje słowa." },
          { n: "Lady Lydia Gloremar", role: "Elfka · Wdowa wpływowa w Radzie", q: "Reputacja domu Gloremar nie pozwala mi działać samej.", meta: [["Lokacja", "Rezydencja Gloremar"], ["Rozdział", "6"]], d: "Może załatwić audiencję w Radzie Miasta i zlecić pierwszą misję kampanii." },
          { n: "Andoriel", role: "Rycerka Złotej Róży", q: "Nie zdradzę misji ani zakonu, nawet pod torturą.", meta: [["Lokacja", "Jaskinie Czarnego Uśmiechu"], ["Rozdział", "9"]], d: "Uratowana z izby tortur. Po śmierci Blackfura wraca do klasztoru i zaprasza drużynę." },
          { n: "Jil Page", role: "Przemytnik · Statek Gray Squirrel", q: "Zrób minę pustą jak oni, albo skończysz tak samo!", meta: [["Lokacja", "Ukryta zatoka"], ["Rozdział", "11"]], d: "Jedyny na zatoce, który nie uległ Abolethowi. Prosi o pomoc w ucieczce statkiem." },
          { n: "Flamemaster Aranthir", role: "Przywódca Klasztoru Płomienia Arkanów", q: "Dajcie nam odzyskać feniksa, a klucz do piramidy będzie wasz.", meta: [["Lokacja", "Klasztor Płomienia"], ["Rozdział", "12"]], d: "Wymienia klucz do Piramidy Pradawnych na uratowanie opętanego feniksa." },
          { n: "Archimag Hasedoki", role: "Dawny najpotężniejszy ewokator", q: "Chory i niepewny, ściska Laskę Pradawnych.", meta: [["Lokacja", "Wieża, piętro 24"], ["Rozdział", "14"]], d: "Wyleczy go tylko skrzydło feniksa albo potężna magia." },
          { n: "Elder Kaveh", role: "Aarakokra · Szaman Shamani", q: "Wiedza ziggurata powinna należeć do ludu.", meta: [["Lokacja", "Louthesdon"], ["Rozdział", "17"]], d: "Szanowany starszy, mądry taktyk. Prowadzi bunt przeciw Seers." },
          { n: "High Seer Zareen", role: "Najwyższa Wieszczka Seers", q: "Stabilność i porządek ponad wszystko.", meta: [["Lokacja", "Ziggurat Louthesdon"], ["Rozdział", "17"]], d: "Strażniczka rytuałów i Starych Bogów. Gotowa negocjować, jeśli drużyna ją zaskoczy." }
        ],
        machines: [
          { n: "Flashound", role: "Mech zwiadowczy", q: "Poluje w watahach i oślepia światłem.", meta: [["CR", "4"], ["AC", "18"], ["HP", "76"], ["Słabość", "Zimno, kwas"]], d: "Najmniejsze i najszybsze dzieło Pradawnych. Jedno zachowuje się, jakby całe stado było przy nim.", bars: [4 / 13, 18 / 25, 76 / 455] },
          { n: "Thundershrimp", role: "Mech podwodny", q: "Jego działo burzy ściany, a wybuch rani wszystkich wokół.", meta: [["CR", "6"], ["AC", "18"], ["HP", "138"], ["Słabość", "Piorun, grzmot, kwas"]], d: "Pancerna krewetka strzegąca bram. Po zniszczeniu wybucha.", bars: [6 / 13, 18 / 25, 138 / 455] },
          { n: "FR 3323", role: "Mech gaśniczo-bojowy", q: "Zamraża wnętrza korytarzy i wzbudza dreszcze.", meta: [["CR", "10"], ["AC", "24"], ["HP", "350"], ["Słabość", "Ogień, kwas"]], d: "Dawny system przeciwpożarowy przekształcony w broń. Reaktywny pancerz kontratakuje.", bars: [10 / 13, 24 / 25, 350 / 455] },
          { n: "Helio Tank", role: "Czołg ciężki", q: "Rozbija linie wroga całym swoim ciężarem.", meta: [["CR", "13"], ["AC", "25"], ["HP", "455"], ["Słabość", "Kwas"]], d: "Największa z maszyn. Jego pancerz ma jedną wadę, której Pradawni nie naprawili.", bars: [1, 1, 1] },
          { n: "Precursor Armor", role: "Zbroja robotnicza", q: "Domyślnie strzela do najbliższego celu.", meta: [["CR", "3"], ["AC", "19"], ["HP", "90"], ["Słabość", "Kwas"]], d: "Prosta, tania i mobilna. Porusza się w grupach i słucha komend innych maszyn.", bars: [3 / 13, 19 / 25, 90 / 455] },
          { n: "Elite Precursor Armor", role: "Zbroja elitarna", q: "Wydaje rozkazy i chroni własne maszyny.", meta: [["CR", "5"], ["AC", "21"], ["HP", "90"], ["Słabość", "Kwas"]], d: "Wibroostrze i sensory najwyższej klasy. Nigdy nie rzuci granatu tam, gdzie zraniłby elitę.", bars: [5 / 13, 21 / 25, 90 / 455] }
        ]

      };
      const SESSIONS=chronicle.sessions.map(s=>[s.id,s.t,s.meta,s.summary,s.url||""]),NEXT=chronicle.next;
      const count=document.querySelector("#player-count");if(count)count.textContent=String(PEOPLE.party.length);
      if(!PEOPLE.party.length)throw Error("Brak postaci kampanii w characters.json.");


      const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
      const $ = (s, r = document) => r.querySelector(s);
      const el = (t, h, c) => { const e = document.createElement(t); if (h) e.innerHTML = h; if (c) e.className = c; return e; };
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let uid = 0;

      /* Intro: arcs */
      ARCS.forEach(([title, list]) => {
        $("#arcs").appendChild(el("p", title, "sub"));
        const wrap = el("div", "", "tiles");
        list.forEach(([no, t, place, d]) => {
          const b = el("button", `<span class="hud"><span class="no">${no}</span><h4>${t}</h4><small>${place}</small><p>${d}</p></span>`, "tile");
          b.setAttribute("aria-pressed", "false");
          b.addEventListener("click", () => b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")));
          wrap.appendChild(b);
        });
        $("#arcs").appendChild(wrap);
      });
      document.querySelectorAll(".rd").forEach(r => r.addEventListener("click", () => r.classList.toggle("open")));

      /* Postaci */
      function badge(kind,i,ch){
        const col=kind==="machines"?"#ffb02e":kind==="allies"?"#4dff9a":"#3fe0ff";
        if(ch.img)return `<img class="id-portrait" src="${esc(ch.img)}" alt="">`;
        const n=4+i%4;let inner="";for(let k=0;k<n;k++){const a=k/n*6.283;inner+=`<line x1="50" y1="50" x2="${50+Math.cos(a)*30}" y2="${50+Math.sin(a)*30}" stroke="${col}" stroke-opacity=".5"/>`;}
        return `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,2 94,26 94,74 50,98 6,74 6,26" fill="rgba(5,11,27,.9)" stroke="${col}" stroke-width="2"/>${inner}<text x="50" y="62" text-anchor="middle" font-family="Chakra Petch,sans-serif" font-weight="700" font-size="34" fill="#fff">${esc(ch.n[0])}</text></svg>`;
      }
      let cur = "party";
      const tabs = $("#tabs"), ids = $("#ids"), dos = $("#dos");
      function show(kind, idx) {
        cur = kind;
        [...tabs.children].forEach(b => b.setAttribute("aria-selected", String(b.dataset.k === kind)));
        ids.innerHTML = "";
        PEOPLE[kind].forEach((c, i) => { const b = el("button", `<span class="hud">${badge(kind, i, c)}<strong>${c.n}</strong><span>${c.role.split("·")[0]}</span></span>`, "idc"); b.setAttribute("role", "tab"); b.addEventListener("click", () => detail(i)); ids.appendChild(b); });
        detail(idx || 0);
      }
      function detail(i) {
        const c = PEOPLE[cur][i];
        [...ids.children].forEach((b, j) => b.setAttribute("aria-selected", String(i === j)));
        const right = c.s ? `<div class="scores">${["SIŁ", "ZRĘ", "KON", "INT", "MĄD", "CHA"].map((l, k) => `<div><b>${c.s[k]}</b><i>${l}</i></div>`).join("")}</div><dl class="kv" style="margin-top:16px">${c.meta.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`
          : `<dl class="kv">${c.meta.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>${c.bars ? ["CR", "AC", "HP"].map((l, k) => `<p class="hint" style="margin-top:14px">${l}</p><div class="bar"><i style="width:${Math.round(c.bars[k] * 100)}%"></i></div>`).join("") : ""}`;
        dos.innerHTML = `<div><p class="role">${c.role}</p><h3 style="font-size:2rem">${c.n}</h3>${c.d ? `<p style="margin-top:12px;color:#c5d6e8">${c.d}</p>` : ""}<p class="q">${c.q}</p></div><div>${right}</div>`;
      }
      Object.entries(GROUPS).forEach(([k, label]) => { const b = el("button", label); b.dataset.k = k; b.setAttribute("role", "tab"); b.addEventListener("click", () => show(k)); tabs.appendChild(b); });
      show("party");

      /* Kronika */
      SESSIONS.forEach(([id, t, meta, n, url], i) => {
        const last = i === SESSIONS.length - 1;
        const e = el("article", `<button aria-expanded="${last}"><span class="id">${id}</span><span class="ttl">${t}</span><span class="st">ZAKOŃCZONA</span></button><div class="body"><div><p class="meta">${meta}</p><p>${n}</p>${url ? `<a href="${url}">Odtwórz nagranie</a>` : "<em>Brak nagrania</em>"}</div></div>`, "entry" + (last ? " open" : ""));
        const b = $("button", e);
        b.addEventListener("click", () => { e.classList.toggle("open"); b.setAttribute("aria-expanded", String(e.classList.contains("open"))); });
        $("#log").appendChild(e);
      });

      /* Navigation, shard dissolve */
      const rail = $("#rail"), cells = $("#cells");
      for (let k = 0; k < 112; k++) cells.appendChild(el("i"));
      const rand = () => cells.querySelectorAll("i").forEach(c => c.style.setProperty("--d", Math.random() * 450 + "ms"));
      let current = "intro", busy = false;
      const btns = SECTIONS.map(([id, name], i) => { const b = el("button", `<i></i><b>0${i + 1}</b>${name}`); b.dataset.go = id; b.setAttribute("aria-label", name); b.addEventListener("click", () => go(id)); rail.insertBefore(b, $(".sys")); return b; });
      function apply(id) {
        document.querySelectorAll(".deck").forEach(d => (d.hidden = d.id !== id));
        btns.forEach(b => b.setAttribute("aria-current", String(b.dataset.go === id)));
        current = id; window.scrollTo(0, 0);
        try { history.replaceState(null, "", "#" + id); } catch (e) { /* file:// or sandbox */ }
        if (id === "intro") { build(); kick(); }
      }
      function go(id) {
        if (busy || id === current) return;
        if (still) return apply(id);
        busy = true; rand(); cells.classList.add("in");
        setTimeout(() => { apply(id); rand(); cells.classList.remove("in"); }, 760);
        setTimeout(() => { busy = false; }, 1500);
      }

      /* Hero: refracting shards */
      const hero = $("#hero"), cv = $("#shards"), g = cv.getContext("2d");
      let tris = [], W = 0, H = 0, img = null, mx = .5, my = .5, tx = .5, ty = .5, asm = 1, run = false, last = 0, px = -999, py = -999;
      img = new Image(); img.onload = () => { img.ok = true; kick(); }; img.src = HERO;
      function build() {
        const r = hero.getBoundingClientRect(); W = cv.width = Math.round(r.width); H = cv.height = Math.round(r.height); if (!W) return;
        const cs = Math.max(80, Math.round(W / 15)), cols = Math.ceil(W / cs) + 2, rows = Math.ceil(H / cs) + 2, P = [];
        for (let j = 0; j < rows; j++) { P[j] = []; for (let i = 0; i < cols; i++) P[j][i] = [(i - .5) * cs + (Math.random() - .5) * cs * .6, (j - .5) * cs + (Math.random() - .5) * cs * .6]; }
        tris = [];
        for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
          const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i + 1], d = P[j + 1][i], f = Math.random() < .5;
          (f ? [[a, b, d], [b, c, d]] : [[a, b, c], [a, c, d]]).forEach(p => tris.push({ p, z: Math.random(), ang: Math.random() * 6.283, cx: (p[0][0] + p[1][0] + p[2][0]) / 3, cy: (p[0][1] + p[1][1] + p[2][1]) / 3 }));
        }
      }
      const ease = t => 1 - Math.pow(1 - t, 3);
      function draw() {
        g.clearRect(0, 0, W, H);
        const ex = 1 - ease(asm); let cover = null;
        if (img.ok) { const s = Math.max(W / img.width, H / img.height); cover = [(W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s]; }
        tris.forEach(t => {
          const ox = (mx - .5) * 46 * (t.z - .35) + Math.cos(t.ang) * ex * (140 + 520 * t.z), oy = (my - .5) * 30 * (t.z - .35) + Math.sin(t.ang) * ex * (140 + 520 * t.z);
          const near = Math.hypot(t.cx + ox - px, t.cy + oy - py) < 200, al = 1 - ex;
          g.save(); g.beginPath(); g.moveTo(t.p[0][0] + ox, t.p[0][1] + oy); g.lineTo(t.p[1][0] + ox, t.p[1][1] + oy); g.lineTo(t.p[2][0] + ox, t.p[2][1] + oy); g.closePath();
          g.globalAlpha = al; g.save(); g.clip();
          if (cover) g.drawImage(img, cover[0] - ox * .4, cover[1] - oy * .4, cover[2], cover[3]); else { g.fillStyle = `hsl(${212 + t.z * 14},65%,${9 + t.z * 14}%)`; g.fillRect(0, 0, W, H); }
          g.fillStyle = near ? "rgba(63,224,255,.16)" : `rgba(5,11,27,${.52 - t.z * .18})`; g.fillRect(0, 0, W, H); g.restore();
          g.strokeStyle = near ? "rgba(63,224,255,.9)" : "rgba(63,224,255,.2)"; g.lineWidth = near ? 1.6 : 1; g.stroke(); g.restore();
        });
      }
      function frame(now) {
        asm = Math.min(1, asm + (now - last) / 2400); last = now;
        mx += (tx - mx) * .08; my += (ty - my) * .08;
        draw();
        if (asm < 1 || Math.abs(tx - mx) > .002 || Math.abs(ty - my) > .002) requestAnimationFrame(frame); else run = false;
      }
      function kick() { if (run || !W || current !== "intro") return; run = true; last = performance.now(); requestAnimationFrame(frame); }
      hero.addEventListener("pointermove", e => { const r = hero.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; tx = px / r.width; ty = py / r.height; hero.style.setProperty("--px", (tx - .5) * 2); hero.style.setProperty("--py", (ty - .5) * 2); kick(); });
      hero.addEventListener("pointerleave", () => { px = py = -999; tx = ty = .5; kick(); });
      addEventListener("resize", () => { build(); kick(); });
      $("#enter").addEventListener("click", e => { e.preventDefault(); $("#akta").scrollIntoView({ behavior: still ? "auto" : "smooth" }); });
      const t0 = Date.now();
      setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); $("#clock").textContent = [s / 3600, (s / 60) % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, "0")).join(":"); }, 1000);

      const audioButton=$("#audioToggle");if(audioButton&&manifest.audio?.src){const audio=new Audio(manifest.audio.src);audio.loop=true;audio.preload="none";audioButton.addEventListener("click",async()=>{if(audio.paused){try{await audio.play();audioButton.textContent="Ⅱ";audioButton.setAttribute("aria-label","Wstrzymaj muzykę")}catch{}}else{audio.pause();audioButton.textContent="▶";audioButton.setAttribute("aria-label","Odtwórz muzykę")}})}
      /* Boot sequence */
      const boot = $("#boot"), bt = $("#bootText");
      const LINES = [
        "ICARUS CONTROL CENTER // ICCAI", "> diagnostyka rdzenia pamięci ... <span class='bad'>USZKODZONY</span>", "> archiwum kampanii: Shards of the Past ... <span class='ok'>OK</span>",
        "> bariera Worldmantle ... <span class='amb'>NIESTABILNA</span>", "", "Welcome to the Icarus Control Center.", "Kindly state the purpose of your visit.", "> <span class='ok'>przyjęto: wizyta w archiwum</span>"
      ];
      const start = location.hash.slice(1);
      let booted = false;
      function finishBoot() {
        if (booted) return; booted = true; boot.classList.add("gone"); hero.classList.add("live"); setTimeout(() => boot.remove(), 800);
        asm = 0; build(); kick();
      }
      apply(SECTIONS.some(s => s[0] === start) ? start : "intro");
      if (still) { boot.remove(); hero.classList.add("live"); asm = 1; build(); draw(); }
      else {
        asm = 0; build(); draw();
        boot.addEventListener("click", finishBoot);
        let li = 0, ci = 0, out = "";
        (function type() {
          if (booted) return;
          if (li >= LINES.length) { setTimeout(finishBoot, 600); return; }
          const L = LINES[li];
          if (ci === 0) { out += ""; }
          const plain = L.replace(/<[^>]+>/g, "");
          if (L.includes("<") || ci >= plain.length) { out += L + "\n"; li++; ci = 0; bt.innerHTML = out + "<span class='cur'></span>"; setTimeout(type, L.includes("<") ? 340 : 200); return; }
          bt.innerHTML = out + L.slice(0, ++ci) + "<span class='cur'></span>"; setTimeout(type, 22);
        })();
      }
    })().catch(error=>{console.error('Shards of the Past:',error);const t=document.querySelector('#bootText');if(t)t.textContent='BŁĄD ARCHIWUM: '+(error?.message||String(error));const b=document.querySelector('#boot');if(b){b.style.cursor='default';b.removeAttribute('aria-hidden')}});
  