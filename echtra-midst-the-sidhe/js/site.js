(() => {
  'use strict';

const { characters: POSTACIE, chronicle: KRONIKA } = window.SOA_CAMPAIGN_DATA;
const $=s=>document.querySelector(s),views=[...document.querySelectorAll(".view")],NAV=[["intro","Wstęp","I"],["postaci","Postacie","II"],["kronika","Kronika","III"],["mapa","Mapa","IV"],["status","Archiwum","V"]];
$("#nav").innerHTML=NAV.map(([id,l,r])=>'<button class="seal" data-id="'+id+'"><i>'+r+'</i>'+l+'</button>').join("");
$("#bars").innerHTML="<b></b>".repeat(7);const bars=[...document.querySelectorAll("#bars b")];let cur="intro",busy=false;
function show(id){if(id!=="postaci"){const section=$("#postaci"),panel=$("#character-display");if(section&&section.classList.contains("is-dossier")){document.querySelectorAll("body>.dossier-roster").forEach(el=>el.remove());if(window.__dossierObserver)window.__dossierObserver.disconnect();if(window.__dossierRosterResize){removeEventListener("resize",window.__dossierRosterResize);window.__dossierRosterResize=null;}if(panel){panel.hidden=true;panel.replaceChildren();panel.style.opacity="";}section.classList.remove("is-dossier");document.querySelectorAll("#acc .p").forEach(el=>el.style.visibility="");}}const pg=$("#prog");if(pg)pg.style.display=id==="kronika"?"block":"none";views.forEach(v=>v.classList.toggle("on",v.id===id));document.querySelectorAll(".seal").forEach(s=>s.setAttribute("aria-current",s.dataset.id===id));$("#"+id).scrollTop=0;if(id==="mapa");}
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
    <span class="dossier-kicker">Echtra midst the Sidhe</span>
    <header class="dossier-heading"><h2>${dossierEscape(p.n)}</h2></header>
    <span class="dossier-level">${p.level==null?"Poziom nieustalony":"Poziom "+p.level}</span>
    <span class="dossier-subtitle">${dossierEscape(p.classes)} · ${dossierEscape(p.race)} · ${dossierEscape(p.status)}</span>
   </div>
  </div>
  <nav class="dossier-equipment-dock${p.items.length>5?" dossier-equipment-dock--two":""}" aria-label="Wyposażenie postaci">
   ${p.items.map(itemButton).join("")}
  </nav>
  <div class="dossier-stage">
   <section class="dossier-info">
    
    <div class="dossier-vitals">
     <div class="dossier-vital"><b>${p.hp??"—"}</b><span>HP</span></div>
     <div class="dossier-vital"><b>${p.ac??"—"}</b><span>KP</span></div>
     <div class="dossier-vital"><b>${p.speed?dossierEscape(p.speed):"—"}</b><span>Szybkość</span></div>
    </div>
    <div class="dossier-info-title">Cechy</div>
    <div class="dossier-abilities">${stats.map((label,index)=>'<div class="dossier-ability"><span>'+label+'</span><b>'+(p.stats[index]??"—")+'</b></div>').join("")}</div>
    <div class="dossier-lore"><div class="dossier-info-title">Opis</div><p>${dossierEscape(p.description||"Brak opisu.")}</p><div class="dossier-info-title">Pierwsze wrażenie</div><p>${dossierEscape(p.impression||"—")}</p>${p.ties?.length?'<div class="dossier-info-title">Powiązania</div><ul>'+p.ties.map(t=>'<li>'+dossierEscape(t)+'</li>').join("")+'</ul>':""}</div>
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
$("#statusRoster").innerHTML=POSTACIE.map((p,i)=>'<li><button class="fate-row" type="button" data-i="'+i+'"><img src="'+p.img+'" alt="" loading="lazy"><span class="fate-row__info"><strong>'+p.n+'</strong><small>'+p.k+'</small></span><span class="fate-row__status">'+p.status+'</span></button></li>').join("");
const aud=$("#aud"),snd=$("#snd");snd.onclick=()=>{const on=snd.getAttribute("aria-pressed")!=="true";if(on)aud.play().then(()=>snd.setAttribute("aria-pressed","true")).catch(()=>{});else{aud.pause();snd.setAttribute("aria-pressed","false")}};
const art=$("#art");addEventListener("pointermove",e=>{if(art&&cur==="intro")art.style.transform="translate3d("+((e.clientX/innerWidth-.5)*-18)+"px,"+((e.clientY/innerHeight-.5)*-12)+"px,0) scale(1.04)"});
const cv=$("#embers"),cx=cv.getContext("2d");let W,H;function rs(){W=cv.width=innerWidth;H=cv.height=innerHeight}rs();addEventListener("resize",rs);const P=Array.from({length:45},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.6+.4,v:Math.random()*.4+.15,s:Math.random()*6}));if(!matchMedia("(prefers-reduced-motion:reduce)").matches)(function f(t){cx.clearRect(0,0,W,H);P.forEach(p=>{p.y-=p.v;p.x+=Math.sin(t/2000+p.s)*.3;if(p.y<-5){p.y=H+5;p.x=Math.random()*W}cx.fillStyle="rgba("+(p.r>1.4?"190,60,50":"170,150,130")+","+(p.r>1.4?.55:.3)+")";cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.3);cx.fill()});requestAnimationFrame(f)})(0);


show(NAV.some(n=>n[0]===location.hash.slice(1))?location.hash.slice(1):"intro");cur=document.querySelector(".view.on").id;

})();
