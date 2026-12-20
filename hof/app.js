import { loadCharacterCatalog } from "/core/templates/CharacterGallery/CharacterRepository.js";
import { createCharacterCard } from "/core/templates/CharacterCard/CharacterCard.js";

const $ = (selector, root = document) => root.querySelector(selector);
const fields = {
  player: $("#player-filter"), campaign: $("#campaign-filter"), module: $("#module-filter"),
  className: $("#class-filter"), race: $("#race-filter"), achievement: $("#achievement-filter"),
  status: $("#status-filter")
};
let characters = [], achievements = new Map();

const asArray = (value) => Array.isArray(value) ? value : value ? [value] : [];
const normalize = (value) => String(value ?? "").trim().toLocaleLowerCase("pl-PL")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "");


let portraitFrameSequence = 0;

function appendSvgFrame(portrait, statusKey) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "status-frame-svg");
  svg.setAttribute("viewBox", "0 0 220 310");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");
  const uid = "hof-frame-" + (++portraitFrameSequence);
  const markup = {
    zwycieska: `
      <defs>
        <linearGradient id="${uid}-gold" x1="0" y1="0" x2="220" y2="310" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#f7dc81"/><stop offset="45%" stop-color="#b88928"/><stop offset="75%" stop-color="#6e4f12"/><stop offset="100%" stop-color="#e3be5b"/>
        </linearGradient>
        <linearGradient id="${uid}-inner" x1="220" y1="0" x2="0" y2="310" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#5c400d"/><stop offset="50%" stop-color="#d4a843"/><stop offset="100%" stop-color="#473008"/>
        </linearGradient>
      </defs>
      <polygon points="24,6 196,6 214,24 214,286 196,304 24,304 6,286 6,24" stroke="url(#${uid}-gold)" stroke-width="2.5"/>
      <polygon points="27,12 193,12 208,27 208,283 193,298 27,298 12,283 12,27" stroke="url(#${uid}-inner)" stroke-width="1.2"/>
      <g class="sanctuary-filigree" stroke="#d4a843" stroke-width="1.4">
        <path d="M6,38 L22,38 L38,22 L38,6"/><polygon points="15,15 23,15 23,23 15,23" fill="#16130c"/>
        <path d="M214,38 L198,38 L182,22 L182,6"/><polygon points="197,15 205,15 205,23 197,23" fill="#16130c"/>
        <path d="M6,272 L22,272 L38,288 L38,304"/><polygon points="15,287 23,287 23,295 15,295" fill="#16130c"/>
        <path d="M214,272 L198,272 L182,288 L182,304"/><polygon points="197,287 205,287 205,295 197,295" fill="#16130c"/>
        <polygon points="110,2 117,9 110,16 103,9" fill="#1c160b"/><polygon points="110,294 117,301 110,308 103,301" fill="#1c160b"/>
      </g>`,
    aktywna: `
      <defs>
        <linearGradient id="${uid}-iron" x1="0" y1="0" x2="0" y2="310" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#5c4d42"/><stop offset="50%" stop-color="#362c25"/><stop offset="100%" stop-color="#8c4a1c"/>
        </linearGradient>
        <linearGradient id="${uid}-ember" x1="110" y1="310" x2="110" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ff9d3b"/><stop offset="60%" stop-color="#b84d0e"/><stop offset="100%" stop-color="transparent"/>
        </linearGradient>
      </defs>
      <rect x="10" y="10" width="200" height="290" stroke="url(#${uid}-iron)" stroke-width="2.5"/>
      <rect x="14" y="14" width="192" height="282" stroke="url(#${uid}-ember)" stroke-width="1.2"/>
      <path class="torch-flame-tip" d="M84,300 L92,291 L128,291 L136,300 Z" fill="#21140b" stroke="#ff9d3b" stroke-width="1.3"/>
      <polygon points="110,283 115,291 110,297 105,291" fill="#ff9d3b"/>`,
    martywa: `
      <defs><linearGradient id="${uid}-fault" x1="0" y1="0" x2="220" y2="310" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#4a3b3e"/><stop offset="50%" stop-color="#261d1f"/><stop offset="100%" stop-color="#5c1922"/>
      </linearGradient></defs>
      <path d="M105,10 L10,10 L10,300 L103,300" stroke="url(#${uid}-fault)" stroke-width="2.5"/>
      <path d="M115,10 L210,10 L210,300 L117,300" stroke="url(#${uid}-fault)" stroke-width="2.5"/>
      <g class="fault-crack-glow" stroke="#d92638" stroke-width="1.6" stroke-linecap="round">
        <polyline points="105,6 110,16 107,26 113,35"/><polyline points="115,6 110,16"/>
        <polyline points="103,304 110,292 106,281 112,272"/><polyline points="117,304 110,292"/>
        <polyline points="10,118 22,123 30,120"/><polyline points="210,186 197,181 190,185"/>
      </g>
      <path d="M6,26 L6,6 L26,6 M194,6 L214,6 L214,26 M6,284 L6,304 L26,304 M194,304 L214,304 L214,284" stroke="#8f111e" stroke-width="2"/>`,
    wycofana: `
      <defs><linearGradient id="${uid}-silver" x1="0" y1="0" x2="220" y2="310" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#9aa7b5"/><stop offset="50%" stop-color="#4b5663"/><stop offset="100%" stop-color="#7f8c99"/>
      </linearGradient></defs>
      <rect x="8" y="8" width="204" height="294" rx="2" stroke="#363e47" stroke-width="1.5"/>
      <path class="curator-trim" d="M12,298 L12,110 A98,98 0 0,1 208,110 L208,298 Z" stroke="url(#${uid}-silver)" stroke-width="2.2"/>
      <circle cx="110" cy="12" r="4" fill="#181c21" stroke="#a8b5c2" stroke-width="1.3"/>
      <line x1="65" y1="298" x2="155" y2="298" stroke="#a8b5c2" stroke-width="3"/>
      <rect x="92" y="294" width="36" height="8" fill="#181c21" stroke="#6c7987" stroke-width="1.2"/>`,
    porzucona: `
      <g class="unwritten-sketch-lines" stroke="#786f64" stroke-linecap="square">
        <path d="M12,155 L12,12 L208,12 L208,130" stroke-width="1.8"/>
        <line x1="6" y1="12" x2="20" y2="12" stroke-width="1"/><line x1="12" y1="6" x2="12" y2="20" stroke-width="1"/>
        <line x1="200" y1="12" x2="214" y2="12" stroke-width="1"/><line x1="208" y1="6" x2="208" y2="20" stroke-width="1"/>
        <path d="M12,165 L12,298 L208,298 L208,142" stroke-width="1.3" stroke-dasharray="6 6 2 6" stroke="#575048"/>
        <line x1="18" y1="18" x2="18" y2="210" stroke-width=".75" stroke-dasharray="3 5" stroke="#4d4740"/>
        <line x1="202" y1="18" x2="202" y2="185" stroke-width=".75" stroke-dasharray="3 5" stroke="#4d4740"/>
      </g>`
  };
  svg.innerHTML = markup[statusKey];
  portrait.append(svg);
}

function spawnStatusParticles(container, count, className, options) {
  for (let i = 0; i < count; i++) {
    const particle = document.createElement("span");
    particle.className = className;
    const left = Math.random() * 92 + 4;
    const size = Math.random() * (options.maxSize - options.minSize) + options.minSize;
    const duration = Math.random() * (options.maxDur - options.minDur) + options.minDur;
    const delay = -Math.random() * options.maxDur;
    const drift = (Math.random() - 0.5) * options.driftRange;
    particle.style.left = left + "%";
    particle.style.width = size.toFixed(1) + "px";
    particle.style.height = size.toFixed(1) + "px";
    particle.style.setProperty("--dur", duration.toFixed(2) + "s");
    particle.style.setProperty("--delay", delay.toFixed(2) + "s");
    particle.style.setProperty("--drift", drift.toFixed(1) + "px");
    container.append(particle);
  }
}

function applyStatusPortraitDesign(card, character) {
  const statusKey = ({
    "zwycieska": "zwycieska",
    "aktywna": "aktywna",
    "martwa": "martywa",
    "wycofana": "wycofana",
    "porzucona": "porzucona"
  })[normalize(character.status)];
  if (!statusKey) return;
  card.classList.add("status-" + statusKey);
  const portrait = card.querySelector(".character-card__portrait");
  if (!portrait) return;
  const image = portrait.querySelector("img");
  const viewport = document.createElement("div");
  viewport.className = "portrait-frame-viewport";
  if (image) {
    portrait.insertBefore(viewport, image);
    viewport.append(image);
  } else {
    portrait.append(viewport);
  }
  const vignette = document.createElement("div"); vignette.className = "vignette-overlay";
  viewport.append(vignette);

  if (statusKey === "zwycieska") {
    const glow = document.createElement("div"); glow.className = "sanctuary-glow"; viewport.append(glow);
    const particles = document.createElement("div"); particles.className = "particle-layer gold-particles"; portrait.append(particles);
    spawnStatusParticles(particles, 22, "gold-dust", {minSize:2,maxSize:4.5,minDur:2.8,maxDur:4.8,driftRange:28});
  } else if (statusKey === "aktywna") {
    const aura = document.createElement("div"); aura.className = "torch-aura"; viewport.append(aura);
    const particles = document.createElement("div"); particles.className = "particle-layer ember-particles"; portrait.append(particles);
    spawnStatusParticles(particles, 16, "ember-spark", {minSize:2,maxSize:3.5,minDur:2.2,maxDur:3.8,driftRange:30});
  } else if (statusKey === "martywa") {
    const particles = document.createElement("div"); particles.className = "particle-layer crimson-particles"; portrait.append(particles);
    spawnStatusParticles(particles, 18, "crimson-ash", {minSize:2,maxSize:3.8,minDur:3.2,maxDur:5.0,driftRange:20});
  } else if (statusKey === "wycofana") {
    const veil = document.createElement("div"); veil.className = "curator-veil"; viewport.insertBefore(veil, vignette);
  }
}

function fillSelect(select, values, placeholder) {
  const current = select.value;
  select.replaceChildren(new Option(placeholder, ""));
  [...new Set(values.filter(Boolean).map(String))]
    .sort((a, b) => a.localeCompare(b, "pl"))
    .forEach((value) => select.add(new Option(value, value)));
  if ([...select.options].some((option) => option.value === current)) select.value = current;
}

const searchableText = new WeakMap();

function selectedRows() {
  const query = normalize($("#search").value);
  const rows = characters.filter((character) => {
    let indexedText = searchableText.get(character);
    if (indexedText === undefined) {
      const earned = asArray(character.achievementIds).map((id) => achievements.get(id)).filter(Boolean);
      indexedText = normalize([
        character.character, character.player, character.status, character.race,
        ...asArray(character.campaigns), ...asArray(character.classes), ...asArray(character.modules),
        ...earned.flatMap((item) => [item.name, item.description])
      ].join(" "));
      searchableText.set(character, indexedText);
    }
    return (!query || indexedText.includes(query))
      && (!fields.player.value || character.player === fields.player.value)
      && (!fields.campaign.value || asArray(character.campaigns).includes(fields.campaign.value))
      && (!fields.module.value || asArray(character.modules).includes(fields.module.value))
      && (!fields.className.value || asArray(character.classes).includes(fields.className.value))
      && (!fields.race.value || character.race === fields.race.value)
      && (!fields.achievement.value || asArray(character.achievementIds).includes(fields.achievement.value))
      && (!fields.status.value || character.status === fields.status.value);
  });
  const sortBy = $("#sort").value;
  if (sortBy === "chronology-desc" || sortBy === "chronology-asc") {
    const dir = sortBy === "chronology-desc" ? -1 : 1;
    const idNum = (character) => {
      const m = String(character.id || "").match(/(\d+)/);
      return m ? Number(m[1]) : 0;
    };
    rows.sort((a, b) => (idNum(a) - idNum(b)) * dir
      || String(a.character || "").localeCompare(String(b.character || ""), "pl", { sensitivity: "base" }));
    return rows;
  }
  const sortValue = (character) => {
    if (sortBy === "player") return String(character.player || "");
    if (sortBy === "module") return asArray(character.modules).join(", ");
    if (sortBy === "campaign") return asArray(character.campaigns).join(", ");
    if (sortBy === "race") return String(character.race || "");
    if (sortBy === "class") return asArray(character.classes).join(", ");
    if (sortBy === "status") return String(character.status || "");
    return String(character.character || "");
  };
  rows.sort((a, b) => sortValue(a).localeCompare(sortValue(b), "pl", { sensitivity: "base" })
    || String(a.character || "").localeCompare(String(b.character || ""), "pl", { sensitivity: "base" }));
  return rows;
}

function updateStats(rows) {
  $("#stat-heroes").textContent = rows.length;
  $("#stat-players").textContent = new Set(rows.map((item) => item.player).filter(Boolean)).size;
  $("#stat-campaigns").textContent = new Set(rows.flatMap((item) => asArray(item.campaigns))).size;
  $("#stat-active").textContent = rows.filter((item) => item.status === "Aktywna").length;
  $("#stat-victorious").textContent = rows.filter((item) => item.status === "Zwycięska").length;
}

let POSTACIE=[];
function setDossierCharacters(rows, achievementMap){
  POSTACIE=rows.map(character=>({
    ...character,
    n:character.character,
    img:character.portrait,
    ep:(Array.isArray(character.classes)?character.classes.join(" / "):character.classes||"")+(character.race?" · "+character.race:""),
    level:null, background:(character.campaigns||[]).join(", "),
    hp:(character.achievementIds||[]).length,ac:(character.campaigns||[]).length,speed:character.status,
    stats:[character.player||"Nie podano",(character.classes||[]).join(", "),character.race||"—",(character.modules||[]).join(", "),(character.campaigns||[]).join(", "),character.status||"—"],items:[],
    earned:(character.achievementIds||[]).map(id=>achievementMap.get(id)).filter(Boolean)
  }));
}
function dossierEscape(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
function dossierIcon(kind){
 const paths={
 weapon:'<path d="M5 19 19 5M14 5h5v5M4 20l4-1-3-3-1 4Z"/>',
 armor:'<path d="M8 4 12 6 16 4 20 8 17 12 16 20H8L7 12 4 8 8 4Z"/><path d="m8 4 4 5 4-5M12 9v11"/>',
 shield:'<path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/>',
 helm:'<path d="M4 14a8 8 0 0 1 16 0v3H4v-3Z"/><path d="M12 6v7m-5 4 1 3h8l1-3"/>',
 amulet:'<path d="M7 4 12 2l5 2-1 7-4 8-4-8-1-7Z"/><circle cx="12" cy="9" r="2"/>',
 ring:'<circle cx="12" cy="14" r="6"/><path d="m9 6 3-4 3 4-3 2-3-2Z"/>',
 pack:'<path d="M8 6V4h8v2M6 7h12l1 13H5L6 7Z"/><path d="M9 7v5h6V7M9 16h6"/>'
 };
 return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[kind]||paths.pack)+'</svg>';
}
function open_(i){
 const activate=async()=>{
  const section=$("#character-dialog"),card=$("#grid .character-card[data-character-index='"+i+"']");
  if(!card)return;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  card.style.visibility="hidden";
  section.classList.add("is-dossier");
  renderDossier(i);
  if(!section.open) section.showModal();
  const siteCursor=document.querySelector(".site-cursor");
  if(siteCursor&&siteCursor.parentElement!==section)section.appendChild(siteCursor);
  const panel=$("#dialog-content");
  panel.hidden=false;
  section.scrollTop=0;
  panel.style.opacity="0";
  panel.style.transform="translateY(12px)";
  if(reduce){panel.style.opacity="1";panel.style.transform="none";card.style.visibility="";return;}
  try{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   await panel.animate([
    {opacity:0,transform:"translateY(12px)",filter:"blur(2px)"},
    {opacity:1,transform:"translateY(0)",filter:"blur(0px)"}
   ],{duration:1360,easing:"cubic-bezier(.22,.7,.25,1)",fill:"forwards"}).finished;
  }catch(_){}
  panel.style.opacity="1";panel.style.transform="none";
  card.style.visibility="";
 };
 activate();
}
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&$("#character-dialog")?.open&&$("#character-dialog").classList.contains("is-dossier")&&typeof window.__closeDossier==="function"){
  e.preventDefault();e.stopPropagation();window.__closeDossier();
 }
});
function dossierPortraitPath(path){return String(path||"").replace("/core/portraits/","/core/portraits_wide/");}
function renderDossier(i){
 const p=POSTACIE[i];if(!p)return;
 const panel=$("#dialog-content"),portrait=dossierPortraitPath(p.img||"");
 panel.style.backgroundImage=portrait?'url("'+portrait.replace(/["\\]/g,"")+'")':"none";
 const stats=["Gracz","Klasa","Rasa","Moduły","Kampanie","Status"];
 const itemButton=(item,idx)=>'<button class="dossier-slot" type="button" data-item="'+idx+'" aria-label="'+dossierEscape(item.name)+'" aria-expanded="false" style="--slot-tint:var(--sheet-gold)" title="'+dossierEscape(item.type)+'">'+(item.image?'<img class="dossier-item-icon" src="/echtra-midst-the-sidhe/res/icons/'+encodeURIComponent(item.image)+'" alt="" aria-hidden="true">' : dossierIcon(item.icon))+'</button>';
 const rosterOrder=POSTACIE.map((other,j)=>({other,j})).sort((a,b)=>(a.j===i?-1:b.j===i?1:a.j-b.j));
 panel.innerHTML=`
 <button class="dossier-close" type="button" aria-label="Zamknij dossier">×</button>
 <div class="dossier-inner">
  <div class="dossier-top">
   <div class="dossier-brand">
    <span class="dossier-kicker">Vengrath · Archiwum postaci</span>
    <header class="dossier-heading"><h2>${dossierEscape(p.n)}</h2></header>
    <span class="dossier-level">Rekord ${dossierEscape(p.id||"")}</span>
    <span class="dossier-subtitle">${dossierEscape(p.race)} · ${dossierEscape(p.classes)} · ${dossierEscape(p.background)} · ${dossierEscape(p.status)}</span>
   </div>
  </div>
  <nav class="dossier-equipment-dock${p.items.length>5?" dossier-equipment-dock--two":""}" aria-label="Wyposażenie postaci">
   ${p.items.map(itemButton).join("")}
  </nav>
  <div class="dossier-stage">
   <section class="dossier-info">
    
    <div class="dossier-vitals">
     <div class="dossier-vital"><b>${p.hp??"—"}</b><span>Odznaczenia</span></div>
     <div class="dossier-vital"><b>${p.ac??"—"}</b><span>Kampanie</span></div>
     <div class="dossier-vital"><b>${p.speed?dossierEscape(p.speed):"—"}</b><span>Status</span></div>
    </div>
    <div class="dossier-info-title">Cechy</div>
    <div class="dossier-abilities">${stats.map((label,index)=>'<div class="dossier-ability"><span>'+label+'</span><b>'+(p.stats[index]??"—")+'</b></div>').join("")}</div>
   </section>

   <section class="dossier-archive-history"><div class="dossier-info-title">Zapis kronikarski</div><p>${dossierEscape(p.history&&p.history!=="Brak zapisków."?p.history:"Nie zachowały się jeszcze zapiski z historii tej postaci.")}</p></section>
   <nav class="dossier-roster" aria-label="Wszyscy bohaterowie">
    ${rosterOrder.map(({other,j})=>'<button class="dossier-roster-item" type="button" data-character="'+j+'" aria-label="Pokaż '+dossierEscape(other.n)+'"><img src="'+dossierEscape(dossierPortraitPath(other.img))+'" alt=""><span>'+dossierEscape(other.n)+'</span></button>').join("")}
   </nav>
  </div>
  <section class="dossier-item-popover" id="dossier-item-popover" hidden role="dialog" aria-modal="false" aria-labelledby="dossier-item-title">
   <div class="sheet-pin" aria-hidden="true"></div>
   <button class="dossier-popover-close" type="button" aria-label="Zamknij">×</button>
   <div class="dossier-popover-type">Wyposażenie · Szczegóły przedmiotu</div>
   <h3 id="dossier-item-title"></h3><p id="dossier-item-description"></p>
  </section>
 </div>`;
 panel.hidden=false;
 const closeButton=panel.querySelector(".dossier-close");
 if(closeButton) closeButton.addEventListener("click",()=>window.__closeDossier?.());
 if(window.__dossierObserver)window.__dossierObserver.disconnect();
 const roster=panel.querySelector(".dossier-roster");
 document.querySelectorAll("body>.dossier-roster").forEach(el=>el.remove());
 document.body.appendChild(roster);
 const layoutRoster=()=>{
  const items=[...roster.querySelectorAll(".dossier-roster-item")],count=items.length;
  const viewportHeight=window.innerHeight,overlap=Math.min(window.innerWidth*.0214,viewportHeight*.08);
  const step=count>0?viewportHeight/count:viewportHeight;
  const tileHeight=count>1?step+overlap:viewportHeight;
  items.forEach((item,index)=>{
   item.style.top=(index*step)+"px";
   item.style.height=(index===count-1?step:tileHeight)+"px";
   item.style.zIndex=String(count-index);
  });
 };
 layoutRoster();
 if(window.__dossierRosterResize)window.removeEventListener("resize",window.__dossierRosterResize);
 window.__dossierRosterResize=layoutRoster;
 window.addEventListener("resize",window.__dossierRosterResize,{passive:true});
 roster.classList.remove("dossier-roster--visible");
 window.__dossierObserver=new IntersectionObserver(entries=>{
  const mobileRoster=window.matchMedia("(max-width:650px)").matches;const visible=entries.some(entry=>entry.isIntersecting&&(mobileRoster||entry.intersectionRatio>.25));
  roster.classList.toggle("dossier-roster--visible",visible);
 },{threshold:[0,.25,.5]});
 window.__dossierObserver.observe(panel);
 window.__closeDossier=async()=>{
  const section=$("#character-dialog"),panel=$("#dialog-content"),reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const selected=$("#grid .character-card[data-character-index='"+i+"']");
  const restore=()=>{
   document.querySelectorAll("body>.dossier-roster").forEach(el=>el.remove());
   if(window.__dossierObserver)window.__dossierObserver.disconnect();
   if(window.__dossierRosterResize){removeEventListener("resize",window.__dossierRosterResize);window.__dossierRosterResize=null;}
   panel.hidden=true;panel.replaceChildren();panel.style.opacity="";panel.style.transform="";panel.style.backgroundImage="";
   section.classList.remove("is-dossier");
   document.querySelectorAll("#grid .character-card").forEach(el=>el.style.visibility="");
   const siteCursor=section.querySelector(".site-cursor");
   if(siteCursor)document.body.appendChild(siteCursor);
   section.close();
   section.scrollTop=0;
   $("#grid").scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});
   window.__closeDossier=null;
  };
  if(reduce||!selected){restore();return;}
  try{
   await panel.animate([
    {opacity:1,transform:"translateY(0)",filter:"blur(0px)"},
    {opacity:0,transform:"translateY(10px)",filter:"blur(2px)"}
   ],{duration:520,easing:"cubic-bezier(.4,0,.8,.4)",fill:"forwards"}).finished;
  }catch(_){}
  restore();
 };
 let rosterSwitching=false;
 roster.querySelectorAll("[data-character]").forEach(btn=>btn.addEventListener("click",async()=>{
  const next=Number(btn.dataset.character);
  if(rosterSwitching||next===i)return;
  rosterSwitching=true;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduce){renderDossier(next);rosterSwitching=false;return;}
  const previousPositions=new Map([...roster.querySelectorAll("[data-character]")].map(item=>[item.dataset.character,item.getBoundingClientRect()]));
  try{
   await panel.animate([
    {opacity:1,transform:"translateX(0)",filter:"blur(0px)"},
    {opacity:0,transform:"translateX(-8px)",filter:"blur(1.5px)"}
   ],{duration:220,easing:"ease-in",fill:"forwards"}).finished;
   renderDossier(next);
   panel.style.opacity="0";
   panel.style.transform="translateX(8px)";
   const nextRoster=document.body.querySelector(":scope > .dossier-roster");
   const nextItems=[...nextRoster.querySelectorAll("[data-character]")];
   nextItems.forEach(item=>{
    const previous=previousPositions.get(item.dataset.character);
    const target=item.getBoundingClientRect();
    if(previous){
     const dx=previous.left-target.left,dy=previous.top-target.top;
     item.animate([
      {transform:"translate("+dx+"px,"+dy+"px)",opacity:1},
      {transform:"translate(0,0)",opacity:1}
     ],{duration:620,easing:"cubic-bezier(.2,.75,.25,1)"});
    }else{
     item.animate([
      {transform:"translateY(-"+Math.max(28,target.height*.35)+"px)",opacity:0},
      {transform:"translateY(0)",opacity:1}
     ],{duration:620,easing:"cubic-bezier(.2,.75,.25,1)"});
    }
   });
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   await panel.animate([
    {opacity:0,transform:"translateX(8px)",filter:"blur(1.5px)"},
    {opacity:1,transform:"translateX(0)",filter:"blur(0px)"}
   ],{duration:360,easing:"cubic-bezier(.22,.7,.25,1)",fill:"forwards"}).finished;
  }catch(_){}
  panel.style.opacity="1";panel.style.transform="none";
  rosterSwitching=false;
 }));
 const dock=panel.querySelector(".dossier-equipment-dock");
 const dockButtons=[...dock.querySelectorAll(".dossier-slot")];
 const resetDock=()=>dockButtons.forEach(btn=>{btn.style.setProperty("--dock-scale","1");btn.style.setProperty("--dock-shift","0px");});
 dock.addEventListener("pointermove",event=>{
  const rect=dock.getBoundingClientRect(),pointerX=event.clientX-rect.left,pointerY=event.clientY-rect.top;
  dockButtons.forEach(btn=>{
   /* Use untransformed layout coordinates so magnification cannot feed back into the next distance calculation. */
   const centerX=btn.offsetLeft+btn.offsetWidth/2,centerY=btn.offsetTop+btn.offsetHeight/2;
   const distance=Math.hypot(pointerX-centerX,pointerY-centerY);
   const influence=Math.max(0,1-distance/125),scale=1+influence*.72;
   const direction=centerX<rect.width/2?-1:1;
   btn.style.setProperty("--dock-scale",scale.toFixed(3));
   btn.style.setProperty("--dock-shift",(direction*influence*5).toFixed(1)+"px");
  });
 });
 dock.addEventListener("pointerleave",resetDock);
 const pop=panel.querySelector("#dossier-item-popover");
 const close=()=>{pop.hidden=true;panel.querySelectorAll(".dossier-slot").forEach(btn=>btn.setAttribute("aria-expanded","false"));};
 pop.querySelector(".dossier-popover-close").onclick=close;
 panel.querySelectorAll("[data-item]").forEach(btn=>btn.addEventListener("click",()=>{
  const idx=Number(btn.dataset.item),item=p.items[idx];
  if(!item)return;
  panel.querySelectorAll(".dossier-slot").forEach(el=>el.setAttribute("aria-expanded","false"));
  btn.setAttribute("aria-expanded","true");
  pop.querySelector("#dossier-item-title").textContent=item.name;
  pop.querySelector("#dossier-item-description").textContent=item.description;
  pop.querySelector(".dossier-popover-type").textContent="Wyposażenie · "+item.type+(item.equipped?" · "+item.equipped:"");
  pop.hidden=false;
  const anchor=btn.getBoundingClientRect(),cardWidth=Math.min(390,window.innerWidth-32),cardHeight=pop.getBoundingClientRect().height;
  const gap=18,spaceRight=window.innerWidth-anchor.right,spaceLeft=anchor.left;
  let left=spaceRight>=cardWidth+gap?anchor.right+gap:spaceLeft>=cardWidth+gap?anchor.left-cardWidth-gap:
   (spaceRight>=spaceLeft?window.innerWidth-cardWidth-16:16);
  left=Math.max(16,Math.min(left,window.innerWidth-cardWidth-16));
  let top=anchor.top+anchor.height/2-cardHeight/2;
  top=Math.max(16,Math.min(top,window.innerHeight-cardHeight-16));
  pop.style.left=left+"px";pop.style.top=top+"px";
 }));
 panel.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
}
function openCharacter(character) {
  const index=characters.indexOf(character);
  if(index>=0) open_(index);
}

const characterIndex = new Map();

function render() {
  const rows = selectedRows();
  $("#result-count").textContent = "WYŚWIETLANE: " + rows.length + " Z " + characters.length + " POSTACI";
  $("#empty-state").hidden = rows.length !== 0;
  const grid = $("#grid"); grid.replaceChildren();
  const fragment = document.createDocumentFragment();
  rows.forEach((character) => { const card = createCharacterCard(character, achievements); card.dataset.characterIndex=String(characterIndex.get(character)); applyStatusPortraitDesign(card, character); fragment.append(card); });
  grid.append(fragment);
  updateStats(rows);
}

function resetFilters() {
  $("#search").value = "";
  Object.values(fields).forEach((select) => { select.value = ""; });
  $("#sort").value = "chronology-desc";
  render();
}

$("#search").addEventListener("input", render);
Object.values(fields).forEach((select) => select.addEventListener("change", render));
$("#sort").addEventListener("change", render);
$("#reset").addEventListener("click", resetFilters);
$("#grid").addEventListener("characterselect", (event) => openCharacter(event.detail.character));
$("#character-dialog").addEventListener("click", (event) => { if (event.target === $("#character-dialog")) window.__closeDossier?.(); });

try {
  const catalog = await loadCharacterCatalog();
  characters = catalog.characters;
  characters.forEach((character, index) => characterIndex.set(character, index));
  achievements = catalog.achievements;
  setDossierCharacters(characters, achievements);
  fillSelect(fields.player, characters.map((item) => item.player), "Wszyscy gracze");
  fillSelect(fields.campaign, characters.flatMap((item) => asArray(item.campaigns)), "Wszystkie kampanie");
  fillSelect(fields.module, characters.flatMap((item) => asArray(item.modules)), "Wszystkie moduły");
  fillSelect(fields.className, characters.flatMap((item) => asArray(item.classes)), "Wszystkie klasy");
  fillSelect(fields.race, characters.map((item) => item.race), "Wszystkie rasy");
  fillSelect(fields.achievement, characters.flatMap((item) => asArray(item.achievementIds)), "Wszystkie odznaczenia");
  fillSelect(fields.status, characters.map((item) => item.status), "Wszystkie statusy");
  // Uczyń nazwy odznaczeń czytelnymi, zachowując ich identyfikatory jako wartości filtra.
  [...fields.achievement.options].slice(1).forEach((option) => { const item = achievements.get(option.value); if (item?.name) option.textContent = item.name; });
  render();
} catch (error) {
  console.error("Nie udało się wczytać archiwum Hall of Fame:", error);
  $("#load-error").hidden = false;
  $("#result-count").textContent = "BŁĄD WCZYTYWANIA DANYCH";
}