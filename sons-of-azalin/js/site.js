(() => {
  'use strict';

const POSTACIE=[{"n":"Emrys Kled","k":"Viking · Druid · Human","img":"/sons-of-azalin/res/portraits_wide/Emrys.png","poleg":false,"status":"Wycofana","player":"Viking","classes":"Druid — Circle of the Shepherd","race":"Human","bio":["Brak zapisków."],"level":10,"hp":91,"ac":13,"speed":"30 ft","stats":[10,14,15,8,18,8],"items":[]},{"n":"Fauve Uoswiir","k":"wpoluwiatr · Paladin · Drow","img":"/sons-of-azalin/res/portraits_wide/Fauve.png","poleg":false,"status":"Porzucona","player":"wpoluwiatr","classes":"Paladin — Oath of Vengeance","race":"Drow","bio":["Brak zapisków."],"level":11,"hp":88,"ac":17,"speed":"30 ft","stats":[16,14,13,8,10,16],"items":[]},{"n":"Vivienne Lupus","k":"Persephone · Barbarian · Human","img":"/sons-of-azalin/res/portraits_wide/Vivienne.png","poleg":false,"status":"Wycofana","player":"Persephone","classes":"Barbarian — Path of the Totem Warrior","race":"Human","bio":["Brak zapisków."],"level":11,"hp":126,"ac":14,"speed":"40 ft","stats":[16,10,18,10,11,14],"items":[{"type":"Weapon","name":"Ruinrose","image":"Ruinrose.png","description":"Dwuręczny miecz finezyjny z premią +2. Trafienie krytyczne zadaje obrażenia przy wyrzuceniu 19–20. Przy trafieniu broń zadaje dodatkowo 1k6 obrażeń nekrotycznych. Cecha Cierniste Żniwa dodaje 4k6 obrażeń nekrotycznych przy trafieniu krytycznym i zapewnia tymczasowe punkty wytrzymałości zależne od zadanych obrażeń. Róża Śmierci to atak obszarowy, którego można użyć raz dziennie.","icon":"weapon"},{"type":"Weapon","name":"Varscona","image":"Varscona.png","description":"Rzadki miecz długi z premią +2, wymagający dostrojenia. Przy trafieniu zadaje dodatkowo 1k6 obrażeń od zimna, a podczas dzierżenia zapewnia odporność na zimno. Zimna Aura może ograniczyć szybkość poruszania się pobliskich istot, które nie zdadzą rzutu obronnego na Kondycję. Można jej użyć trzy razy na długi odpoczynek.","icon":"weapon"}]},{"n":"Kiara de la Rose","k":"Maria · Cleric · Human","img":"/sons-of-azalin/res/portraits_wide/Kiara.png","poleg":false,"status":"Porzucona","player":"Maria","classes":"Cleric — Light Domain","race":"Human","bio":["Brak zapisków."],"level":11,"hp":86,"ac":15,"speed":"30 ft","stats":[10,14,16,10,18,8],"items":[]},{"n":"Zenthyra Nyxis","k":"Diana · Wizard · Dragonborn","img":"/sons-of-azalin/res/portraits_wide/Zenthyra.png","poleg":false,"status":"Porzucona","player":"Diana","classes":"Wizard — Bladesinging","race":"Dragonborn","bio":["Brak zapisków."],"level":11,"hp":68,"ac":16,"speed":"30 ft","stats":[8,16,14,20,10,10],"items":[{"type":"Wondrous item","name":"Libellus Maledictionum","image":"LibellusMaledictionum.png","description":"Magiczna księga wymagająca dostrojenia. Podczas dostrojenia dodaje do listy zaklęć czarującego następujące czary: Bestow Curse, Contagion, Hex, Planar Binding, Blight, Geas i Symbol. Pozwala również raz dziennie rzucić Bestow Curse jako czar 3. poziomu bez zużywania komórki zaklęcia. Nałożenie w ten sposób utrudnienia w rzucie obronnym wiąże się z dodatkowym ryzykiem.","icon":"pack"}]},{"n":"Sappho Vita","k":"Monika · Bard · Half-Elf","img":"/sons-of-azalin/res/portraits_wide/Sappho.png","poleg":false,"status":"Wycofana","player":"Monika","classes":"Bard — College of Swords","race":"Half-Elf","bio":["Brak zapisków."],"level":11,"hp":82,"ac":14,"speed":"30 ft","stats":[8,16,14,12,10,18],"items":[]}];
const KRONIKA=[{"akt":"ARCHIWUM","tyt":"Nagrania zachowane","s":[{"t":"Droga do Sławy (prolog)","num":"S001","d":"","yt":["https://www.youtube.com/watch?v=EAdXA0oh2lo"],"txt":""},{"t":"Nieznajomy, Dwa Wampiry i Kurhan","num":"S002","d":"","yt":["https://www.youtube.com/watch?v=iHaFMZGi2pM"],"txt":""},{"t":"Dzwoniący o Północy","num":"S003","d":"","yt":["https://www.youtube.com/watch?v=8StWVaiEFns"],"txt":""},{"t":"Sala Patentowa","num":"S004","d":"","yt":["https://www.youtube.com/watch?v=yt3NGqtcf5o"],"txt":""},{"t":"Komu Bije Dzwon...?","num":"S005","d":"","yt":["https://www.youtube.com/watch?v=aH4xziAGAqs"],"txt":""},{"t":"Kargat w Mayvin!","num":"S006","d":"","yt":["https://www.youtube.com/watch?v=W0zEkWstmN0"],"txt":""},{"t":"Czerwony Las","num":"S007","d":"","yt":["https://www.youtube.com/watch?v=qLA6lFSeBuU"],"txt":""},{"t":"Posiadłość Hollowmere","num":"S008","d":"","yt":["https://www.youtube.com/watch?v=Py9LXwI5Ojg"],"txt":""},{"t":"Lord Hollowmere","num":"S009","d":"","yt":["https://www.youtube.com/watch?v=NmgX_dtYP5g"],"txt":""},{"t":"Corvia","num":"S010","d":"","yt":["https://www.youtube.com/watch?v=EU6M_0OHHmg"],"txt":""},{"t":"Bugbear i Hobgoblin","num":"S011","d":"","yt":["https://www.youtube.com/watch?v=zXmIJC5uMz8"],"txt":""}]}];
const MIEJSCA=[
{n:"Nartok",p:[58,52],t:"Stolica i tron Azalina. Wieże patrzą na ludzi tak samo jak ludzie na wieże."},
{n:"Il Aluk",p:[40,30],t:"Miasto masek, w którym wszyscy mają cudze nazwiska."},
{n:"Zatoka Martira",p:[30,75],t:"Mglisty port, z którego nie wypływają listy, tylko ludzie."},
{n:"Rivalis",p:[72,28],t:"Dawny ośrodek szlachty, dziś zbiórka informatorów."},
{n:"Góra Ghakis",p:[82,70],t:"Mówią, że pod nią trwa rytuał starszy niż królestwo."}];
const STATUS={w:[["Sprawa zaginionych ksiąg",70],["Maskarada w Il Aluk",45],["Rytuał pod Ghakis",20]],f:[["Kargat","Policja króla-lisza. Słucha wszędzie, widzi wszystko."],["Cenzorzy Nartoku","Urzędnicy, którzy karzą za słowa."],["Ruch Ocalałych","Szepczą w piwnicach i drukują po nocy."]],o:["Imię Kasimira Drosa wykreślono z rejestrów.","Wiktor zna lokalizację tajnej drukarni.","Anselm nie złożył jeszcze trzeciej ofiary."]};
const $=s=>document.querySelector(s),views=[...document.querySelectorAll(".view")],NAV=[["intro","Wstęp","I"],["postaci","Postacie","II"],["kronika","Kronika","III"],["mapa","Mapa","IV"],["status","Archiwum","V"]];
$("#nav").innerHTML=NAV.map(([id,l,r])=>'<button class="seal" data-id="'+id+'"><i>'+r+'</i>'+l+'</button>').join("");
$("#bars").innerHTML="<b></b>".repeat(7);const bars=[...document.querySelectorAll("#bars b")];let cur="intro",busy=false,mapInit=false;
function show(id){if(id!=="postaci"){const section=$("#postaci"),panel=$("#character-display");if(section&&section.classList.contains("is-dossier")){document.querySelectorAll("body>.dossier-roster").forEach(el=>el.remove());if(window.__dossierObserver)window.__dossierObserver.disconnect();if(window.__dossierRosterResize){removeEventListener("resize",window.__dossierRosterResize);window.__dossierRosterResize=null;}if(panel){panel.hidden=true;panel.replaceChildren();panel.style.opacity="";}section.classList.remove("is-dossier");document.querySelectorAll("#acc .p").forEach(el=>el.style.visibility="");}}const pg=$("#prog");if(pg)pg.style.display=id==="kronika"?"block":"none";views.forEach(v=>v.classList.toggle("on",v.id===id));document.querySelectorAll(".seal").forEach(s=>s.setAttribute("aria-current",s.dataset.id===id));$("#"+id).scrollTop=0;if(id==="mapa"&&typeof initDarkonMap==="function")initDarkonMap();}
function go(id,push=true){if(busy||id===cur)return;busy=true;const rm=matchMedia("(prefers-reduced-motion:reduce)").matches;if(rm){show(id);cur=id;busy=false;return}bars.forEach((b,i)=>{b.style.transformOrigin="left";b.animate([{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:450,delay:i*55,easing:"cubic-bezier(.65,0,.35,1)",fill:"forwards"})});setTimeout(()=>{show(id);cur=id;if(push)history.replaceState(null,"","#"+id);bars.forEach((b,i)=>{b.style.transformOrigin="right";b.animate([{transform:"scaleX(1)"},{transform:"scaleX(0)"}],{duration:450,delay:i*55,easing:"cubic-bezier(.65,0,.35,1)",fill:"forwards"})});setTimeout(()=>busy=false,450+7*55)},450+6*55+80)}
$("#nav").onclick=e=>{const b=e.target.closest(".seal");if(b)go(b.dataset.id)};addEventListener("hashchange",()=>{const h=location.hash.slice(1);if(NAV.some(n=>n[0]===h))go(h,false)});
$("#acc").innerHTML=POSTACIE.map((p,i)=>'<div class="p'+(p.poleg?' fallen':'')+'" style="--c:'+p.c+'" data-i="'+i+'" tabindex="0" role="button"><img src="'+p.img+'" alt="" onerror="this.remove()"><h3>'+p.n+'</h3><small class="meta">'+p.k+(p.poleg?' · poległ':'')+'</small></div>').join("");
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
  const section=$("#postaci"),card=$("#acc .p[data-i='"+i+"']");
  if(!card)return;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  card.style.visibility="hidden";
  section.classList.add("is-dossier");
  renderDossier(i);
  const panel=$("#character-display");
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
 if(cur!=="postaci"){go("postaci");setTimeout(activate,1100);return;}
 activate();
}
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&$("#postaci").classList.contains("is-dossier")&&typeof window.__closeDossier==="function"){
  e.preventDefault();e.stopPropagation();window.__closeDossier();
 }
});
function renderDossier(i){
 const p=POSTACIE[i];if(!p)return;
 const panel=$("#character-display"),portrait=p.img||"";
 panel.style.backgroundImage=portrait?'url("'+portrait.replace(/["\\]/g,"")+'")':"none";
 const stats=["Siła","Zręczność","Kondycja","Inteligencja","Mądrość","Charyzma"];
 const itemButton=(item,idx)=>'<button class="dossier-slot" type="button" data-item="'+idx+'" aria-label="'+dossierEscape(item.name)+'" aria-expanded="false" style="--slot-tint:var(--sheet-gold)" title="'+dossierEscape(item.type)+'">'+(item.image?'<img class="dossier-item-icon" src="/sons-of-azalin/res/icons/'+encodeURIComponent(item.image)+'" alt="" aria-hidden="true">' : dossierIcon(item.icon))+'</button>';
 const rosterOrder=POSTACIE.map((other,j)=>({other,j})).sort((a,b)=>(a.j===i?-1:b.j===i?1:a.j-b.j));
 panel.innerHTML=`
 <div class="dossier-inner">
  <div class="dossier-top">
   <div class="dossier-brand">
    <span class="dossier-kicker">Sons of Azalin</span>
    <header class="dossier-heading"><h2>${dossierEscape(p.n)}</h2></header>
    <span class="dossier-level">Poziom ${p.level}</span>
    <span class="dossier-subtitle">${dossierEscape(p.classes)} · ${dossierEscape(p.race)} · ${dossierEscape(p.status)}</span>
   </div>
  </div>
  <nav class="dossier-equipment-dock${p.items.length>5?" dossier-equipment-dock--two":""}" aria-label="Wyposażenie postaci">
   ${p.items.map(itemButton).join("")}
  </nav>
  <div class="dossier-stage">
   <section class="dossier-info">
    
    <div class="dossier-vitals">
     <div class="dossier-vital"><b>${p.hp}</b><span>HP</span></div>
     <div class="dossier-vital"><b>${p.ac}</b><span>KP</span></div>
     <div class="dossier-vital"><b>${dossierEscape(p.speed)}</b><span>Szybkość</span></div>
    </div>
    <div class="dossier-info-title">Cechy</div>
    <div class="dossier-abilities">${stats.map((label,index)=>'<div class="dossier-ability"><span>'+label+'</span><b>'+p.stats[index]+'</b></div>').join("")}</div>
   </section>
   <nav class="dossier-roster" aria-label="Wszyscy bohaterowie">
    ${rosterOrder.map(({other,j})=>'<button class="dossier-roster-item" type="button" data-character="'+j+'" aria-label="Pokaż '+dossierEscape(other.n)+'"><img src="'+dossierEscape(other.img)+'" alt=""><span>'+dossierEscape(other.n)+'</span></button>').join("")}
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
  const section=$("#postaci"),panel=$("#character-display"),reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const selected=$("#acc .p[data-i='"+i+"']");
  const restore=()=>{
   document.querySelectorAll("body>.dossier-roster").forEach(el=>el.remove());
   if(window.__dossierObserver)window.__dossierObserver.disconnect();
   if(window.__dossierRosterResize){removeEventListener("resize",window.__dossierRosterResize);window.__dossierRosterResize=null;}
   panel.hidden=true;panel.replaceChildren();panel.style.opacity="";panel.style.transform="";panel.style.backgroundImage="";
   section.classList.remove("is-dossier");
   document.querySelectorAll("#acc .p").forEach(el=>el.style.visibility="");
   section.scrollTop=0;
   $("#acc").scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});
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
  pop.querySelector(".dossier-popover-type").textContent="Wyposażenie · "+item.type;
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
$("#acc").onclick=e=>{const p=e.target.closest(".p");if(p)open_(p.dataset.i)};$("#statusRoster").onclick=e=>{const b=e.target.closest(".fate-row");if(b)open_(b.dataset.i)};$("#acc").onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target.dataset.i){e.preventDefault();open_(e.target.dataset.i)}};$("#close").onclick=()=>$("#dlg").close();$("#dlg").onclick=e=>{if(e.target===$("#dlg"))$("#dlg").close()};
let n=0;const ROM=["I","II","III","IV","V","VI","VII","VIII"],fmt=t=>t.split("\n\n").map(p=>"<p>"+p.replace(/\|\|(.+?)\|\|/g,'<span class="rd" tabindex="0" title="Odtajnij">$1</span>')+"</p>").join("");
$("#chron").innerHTML='<div class="tools rv"><span class="meta">Oryginalne wpisy sesji: '+KRONIKA.reduce((a,x)=>a+x.s.length,0)+'</span><button id="all">ROZWIŃ WSZYSTKO</button></div>'+KRONIKA.map((a,i)=>'<div class="act rv"><b>'+ROM[i]+'</b><div>'+a.akt+'<em>'+a.tyt+'</em></div></div>'+a.s.map(s=>{n++;return '<details class="rv"><summary><strong>'+s.t+'</strong><span class="meta">Sesja '+s.num+'</span><i class="sl"></i></summary><div class="body">'+(s.txt?fmt(s.txt):"") + s.yt.map((u,k)=>'<a class="yt" href="'+u+'" target="_blank" rel="noopener">NAGRANIE →</a>').join("")+'</div></details>'}).join("")).join("");
$("#chron").onclick=e=>{const r=e.target.closest(".rd");if(r)r.classList.toggle("open")};$("#chron").onkeydown=e=>{if(e.key==="Enter"&&e.target.classList.contains("rd"))e.target.classList.toggle("open")};let allOn=false;$("#all").onclick=e=>{allOn=!allOn;document.querySelectorAll("#chron details").forEach(d=>d.open=allOn);document.querySelectorAll(".rd").forEach(r=>r.classList.toggle("open",allOn));e.target.textContent=allOn?"ZWIŃ WSZYSTKO":"ROZWIŃ WSZYSTKO"};
const kv=$("#kronika"),io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}}),{root:kv,threshold:.1});document.querySelectorAll(".rv").forEach(el=>io.observe(el));document.body.insertAdjacentHTML("beforeend",'<div id="prog"></div>');kv.addEventListener("scroll",()=>{$("#prog").style.transform="scaleX("+(kv.scrollTop/Math.max(1,kv.scrollHeight-kv.clientHeight))+")"},{passive:true});
$("#statusRoster").innerHTML=POSTACIE.map(p=>'<li><button class="fate-row" type="button" data-i="'+POSTACIE.indexOf(p)+'"><img src="'+p.img+'" alt="" loading="lazy"><span class="fate-row__info"><strong>'+p.n+'</strong><small>'+p.race+' · '+p.classes+' · Gracz: '+p.player+'</small></span><span class="fate-row__status">'+p.status+'</span></button></li>').join("");
const aud=$("#aud"),snd=$("#snd");snd.onclick=()=>{const on=snd.getAttribute("aria-pressed")!=="true";if(on)aud.play().then(()=>snd.setAttribute("aria-pressed","true")).catch(()=>{});else{aud.pause();snd.setAttribute("aria-pressed","false")}};
const art=$("#art");addEventListener("pointermove",e=>{if(art&&cur==="intro")art.style.transform="translate3d("+((e.clientX/innerWidth-.5)*-18)+"px,"+((e.clientY/innerHeight-.5)*-12)+"px,0) scale(1.04)"});
const cv=$("#embers"),cx=cv.getContext("2d");let W,H;function rs(){W=cv.width=innerWidth;H=cv.height=innerHeight}rs();addEventListener("resize",rs);const P=Array.from({length:45},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.6+.4,v:Math.random()*.4+.15,s:Math.random()*6}));if(!matchMedia("(prefers-reduced-motion:reduce)").matches)(function f(t){cx.clearRect(0,0,W,H);P.forEach(p=>{p.y-=p.v;p.x+=Math.sin(t/2000+p.s)*.3;if(p.y<-5){p.y=H+5;p.x=Math.random()*W}cx.fillStyle="rgba("+(p.r>1.4?"190,60,50":"170,150,130")+","+(p.r>1.4?.55:.3)+")";cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.3);cx.fill()});requestAnimationFrame(f)})(0);

/* INTERACTIVE DARKON MAP — Leaflet CRS.Simple */
let darkonMapInstance=null, darkonMapPromise=null;
function initDarkonMap(){
  if(darkonMapInstance){requestAnimationFrame(()=>darkonMapInstance.invalidateSize());return Promise.resolve();}
  if(darkonMapPromise)return darkonMapPromise;
  darkonMapPromise=(async()=>{
    if(!window.L)throw new Error("Leaflet nie został załadowany.");
    const dataUrl="../sons-of-azalin2/data/map-data.json";
    const imageUrl="../sons-of-azalin2/res/graphics/darkon-map.png";
    const response=await fetch(dataUrl);
    if(!response.ok)throw new Error("Nie udało się pobrać danych mapy: "+response.status);
    const data=await response.json();
    const imageSize=await new Promise(resolve=>{
      const img=new Image();
      img.onload=()=>resolve([img.naturalHeight||data.bounds.height,img.naturalWidth||data.bounds.width]);
      img.onerror=()=>resolve([data.bounds.height,data.bounds.width]);
      img.src=imageUrl;
    });
    const bounds=[[0,0],imageSize];
    const map=L.map("darkonMap",{crs:L.CRS.Simple,minZoom:-1.5,maxZoom:1.5,zoomSnap:.1,zoomDelta:.35,attributionControl:false,maxBounds:[[-160,-220],[imageSize[0]+160,imageSize[1]+220]],maxBoundsViscosity:.85});
    darkonMapInstance=map;
    L.imageOverlay(imageUrl,bounds).addTo(map);
    const regions=L.layerGroup(),trail=L.layerGroup(),locations=L.layerGroup();
    (data.regions||[]).forEach(region=>{
      L.polygon(region.coords,{color:region.color,weight:1.5,opacity:.72,fillColor:region.color,fillOpacity:.14,dashArray:"6 5"})
       .bindTooltip(region.name,{sticky:true,className:"darkon-tooltip",direction:"top"})
       .on("click",()=>updateMapInspector({name:region.name,category:"Terytorium Darkonu",description:region.description,sessions:[]}))
       .addTo(regions);
    });
    if(Array.isArray(data.trail)&&data.trail.length>1)L.polyline(data.trail,{color:"#e3bc6e",weight:2.5,opacity:.85,dashArray:"8 8"}).addTo(trail);
    let selectedPin=null;
    (data.locations||[]).forEach((loc,index)=>{
      const icon=L.divIcon({className:"darkon-pin darkon-pin--"+(loc.tone||"gold"),html:'<span class="darkon-pin__core"></span>',iconSize:[22,22],iconAnchor:[11,11]});
      const pin=L.marker(loc.coords,{icon,title:loc.name}).bindTooltip(loc.name,{direction:"top",offset:[0,-10],className:"darkon-tooltip"});
      pin.on("click",()=>{
        if(selectedPin)selectedPin.classList.remove("is-selected");
        const node=pin.getElement();if(node){node.classList.add("is-selected");selectedPin=node;}
        updateMapInspector(loc);
      }).addTo(locations);
      if(index===0)updateMapInspector(loc);
    });
    regions.addTo(map);trail.addTo(map);locations.addTo(map);
    const layerGroups={regions,trail,locations};
    document.querySelectorAll(".brass-plaque[data-layer]").forEach(button=>{
      button.addEventListener("click",()=>{
        const group=layerGroups[button.dataset.layer];if(!group)return;
        if(map.hasLayer(group)){map.removeLayer(group);button.classList.remove("is-active");button.setAttribute("aria-pressed","false");}
        else{group.addTo(map);button.classList.add("is-active");button.setAttribute("aria-pressed","true");}
      });
    });
    document.getElementById("mapResetView").addEventListener("click",()=>map.fitBounds(bounds,{padding:[4,4]}));
    map.fitBounds(bounds,{padding:[4,4]});
    requestAnimationFrame(()=>map.invalidateSize());
  })().catch(error=>{darkonMapPromise=null;console.error("Nie udało się uruchomić mapy Darkonu:",error);});
  return darkonMapPromise;
}
function updateMapInspector(loc){
  document.getElementById("mapLocTitle").textContent=loc.name;
  document.getElementById("mapLocCategory").textContent=loc.category;
  document.getElementById("mapLocDesc").textContent=loc.description;
  const wrap=document.getElementById("mapLocSessions");wrap.replaceChildren();
  (loc.sessions||[]).forEach(number=>{
    const button=document.createElement("button");button.type="button";button.className="map-session-chip";button.textContent="Sesja "+number+" →";
    button.addEventListener("click",()=>{go("kronika");setTimeout(()=>{const entry=[...document.querySelectorAll("#chron details")].find(item=>item.textContent.includes("Sesja "+number));if(entry){entry.open=true;entry.scrollIntoView({behavior:"smooth",block:"center"});}},950);});
    wrap.append(button);
  });
}

show(NAV.some(n=>n[0]===location.hash.slice(1))?location.hash.slice(1):"intro");cur=document.querySelector(".view.on").id;
if(cur==='mapa')initDarkonMap();
})();
