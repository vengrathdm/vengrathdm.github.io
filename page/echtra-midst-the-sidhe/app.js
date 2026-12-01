/* Echtra midst the Sidhe — campaign template runtime */
async function initialize(){
 const [content,chronicle,manifest]=await Promise.all([
  fetch('/page/echtra-midst-the-sidhe/content.json').then(r=>{if(!r.ok)throw Error('content.json');return r.json()}),
  fetch('/page/echtra-midst-the-sidhe/chronicle.json').then(r=>{if(!r.ok)throw Error('chronicle.json');return r.json()}),
  fetch('/page/echtra-midst-the-sidhe/manifest.json').then(r=>{if(!r.ok)throw Error('manifest.json');return r.json()})
 ]);
 const HERO_IMG=content.heroImage,CHARS=content.characters,CHAPTERS=chronicle.chapters,SESSIONS=chronicle.sessions,NEXT=chronicle.next;
 const campaign=content.campaign;
 if(!Array.isArray(CHARS)||CHARS.length!==6)throw Error('content.json: oczekiwano dokładnie 6 postaci');if(!Array.isArray(CHAPTERS)||!Array.isArray(SESSIONS))throw Error('chronicle.json: brak tablic rozdziałów lub sesji');
 const cc=document.querySelector('#character-count');if(cc)cc.textContent=String(CHARS.length);
 const ac=document.querySelector('#archive-copy');if(ac){const h=document.createElement('h3');h.textContent=campaign.introTitle||'O kampanii';ac.append(h,...(campaign.introParagraphs||[]).map(p=>{const el=document.createElement('p');el.textContent=p;return el}))}
 const ds=document.querySelector('#archive-dossier');if(ds)ds.replaceChildren(...(campaign.dossier||[]).map(([label,value])=>{const el=document.createElement('span'),b=document.createElement('b');b.textContent=label+':';el.append(b,document.createTextNode(' '+value));return el}));
/* ═════════════════ NARZĘDZIA ═════════════════ */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const REDUCE=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Ogham: [typ,ilość]  typ 0=nad kreską 1=pod 2=przez 3=kropki */
const OG={B:[0,1],L:[0,2],F:[0,3],V:[0,3],W:[0,3],S:[0,4],N:[0,5],H:[1,1],D:[1,2],T:[1,3],C:[1,4],K:[1,4],Q:[1,5],P:[1,5],M:[2,1],G:[2,2],Z:[2,4],R:[2,5],A:[3,1],O:[3,2],U:[3,3],E:[3,4],I:[3,5],Y:[3,5],J:[2,2]};
function ogham(word,color='currentColor'){let x=8,out='',cy=16;const w=word.toUpperCase().split('').filter(c=>OG[c]);
 w.forEach(c=>{const[t,n]=OG[c];for(let i=0;i<n;i++){const px=x+i*4.2;
  if(t==0)out+=`<line x1="${px}" y1="${cy}" x2="${px}" y2="${cy-11}"/>`;
  if(t==1)out+=`<line x1="${px}" y1="${cy}" x2="${px}" y2="${cy+11}"/>`;
  if(t==2)out+=`<line x1="${px-1.5}" y1="${cy+10}" x2="${px+2.5}" y2="${cy-10}"/>`;
  if(t==3)out+=`<line x1="${px}" y1="${cy-2.4}" x2="${px}" y2="${cy+2.4}" stroke-width="3.4"/>`}
  x+=n*4.2+6});
 return`<svg viewBox="0 0 ${x+2} 32" height="20" style="width:${(x+2)*20/32}px" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round"><line x1="0" y1="${cy}" x2="${x}" y2="${cy}" stroke-width="1.6"/>${out}</svg>`}

/* Splot (plait): dwie nitki z naprzemiennym przeplotem */
function plait(svg){const W=1400,P=44,A=6,cy=11,mk=(ph,a,b)=>{let d='';for(let x=a;x<=b;x+=2){const y=cy+Math.sin(x/P*Math.PI*2+ph)*A;d+=(d?'L':'M')+x+' '+y.toFixed(2)}return d};
 const st=(d,w,c)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const th=(ph,a,b)=>st(mk(ph,a,b),5.4,'#080e0b')+st(mk(ph,a,b),2.4,'currentColor');
 let s=th(0,0,W)+th(Math.PI,0,W);for(let k=0;k*P/2<=W;k+=2){const c=k*P/2;s+=th(0,Math.max(0,c-6),Math.min(W,c+6))}
 svg.setAttribute('viewBox',`0 0 ${W} 22`);svg.setAttribute('preserveAspectRatio','xMidYMid slice');svg.innerHTML=s;
 svg.style.maskImage=svg.style.webkitMaskImage='linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent)'}
$$('[data-plait]').forEach(plait);

/* Narożnik z węzłem */
function corner(svg){svg.setAttribute('viewBox','0 0 86 86');let s='';
 const line=(d,w,c)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
 const ds=['M4 82V30Q4 4 30 4H82','M16 82V36Q16 16 36 16H82','M28 82V44Q28 28 44 28H82'];
 ds.forEach(d=>{s+=line(d,4.8,'#080e0b')});ds.forEach(d=>{s+=line(d,1.8,'currentColor')});
 s+=`<circle cx="16" cy="16" r="7" fill="#080e0b" stroke="currentColor" stroke-width="1.6"/><circle cx="16" cy="16" r="2.4" fill="currentColor"/>`;svg.innerHTML=s}
$$('[data-knot]').forEach(corner);

/* eyebrow ogham */
$$('.eyebrow[data-og]').forEach(e=>{e.insertAdjacentHTML('afterbegin',ogham(e.dataset.og))});
$('#hog').innerHTML=ogham('sidhe');

/* ═════════════════ HERO ═════════════════ */
(function(){
 const t=$('#title'),txt=t.textContent;t.textContent='';
 [...txt].forEach((c,i)=>{const s=document.createElement('span');s.textContent=c;s.style.animationDelay=(.6+i*.13)+'s';t.appendChild(s)});
 const img=new Image();img.onload=()=>{const b=$('#hbg');b.style.backgroundImage=`url("${HERO_IMG}")`;b.classList.add('ok')};img.src=HERO_IMG;
 /* pierścień */
 let r='';const R=rng(4);r+='<g fill="none" stroke="#c9a24a" stroke-width=".8">';[190,178,150].forEach((rad,i)=>r+=`<circle r="${rad}" stroke-opacity="${[.6,.25,.35][i]}" ${i==2?'stroke-dasharray="1 7"':''}/>`);
 for(let i=0;i<120;i++){const a=i*Math.PI/60,l=i%10==0?12:i%5==0?7:3;r+=`<line x1="${Math.cos(a)*190}" y1="${Math.sin(a)*190}" x2="${Math.cos(a)*(190-l)}" y2="${Math.sin(a)*(190-l)}" stroke-opacity=".6"/>`}
 r+='</g>';$('#ringsvg').innerHTML=r;
 /* iskry */
 const cv=$('#embers'),g=cv.getContext('2d');let W,H,P=[];
 const rs=()=>{const d=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)};rs();addEventListener('resize',rs);
 const mk=(init)=>({x:Math.random()*W,y:init?Math.random()*H:H+10,r:.6+Math.random()*1.8,vy:14+Math.random()*34,vx:(Math.random()-.5)*14,ph:Math.random()*6,l:.4+Math.random()*.6,c:Math.random()<.25?'143,194,176':'236,160,70'});
 const N=Math.round(Math.min(110,W/12));for(let i=0;i<N;i++)P.push(mk(true));
 let last=performance.now(),vis=true;new IntersectionObserver(e=>vis=e[0].isIntersecting).observe($('#hero'));
 (function f(now){requestAnimationFrame(f);if(!vis)return;const dt=Math.min(.05,(now-last)/1000);last=now;g.clearRect(0,0,W,H);
  P.forEach((p,i)=>{p.y-=p.vy*dt;p.x+=(p.vx+Math.sin(now/1300+p.ph)*10)*dt;if(p.y<-10)P[i]=mk(false);
   const a=p.l*(.5+.5*Math.sin(now/260+p.ph))*Math.min(1,p.y/(H*.3)+.2);
   const gr=g.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*5);gr.addColorStop(0,`rgba(${p.c},${a})`);gr.addColorStop(1,`rgba(${p.c},0)`);g.fillStyle=gr;g.beginPath();g.arc(p.x,p.y,p.r*5,0,7);g.fill()})})(last);
 /* paralaksa */
 if(!REDUCE){const bg=$('#hbg'),fall=$('.h-fall'),hin=$('#hin');
  addEventListener('pointermove',e=>{const x=(e.clientX/innerWidth-.5),y=(e.clientY/innerHeight-.5);bg.style.transform=`translate(${x*-18}px,${y*-12}px) scale(1.04)`;fall.style.transform=`translate(${x*-10}px,${y*-6}px)`;hin.style.transform=`translate(${x*8}px,${y*5}px)`},{passive:true});
  addEventListener('scroll',()=>{const y=scrollY;if(y<innerHeight*1.2){$('.h-in').style.opacity=Math.max(0,1-y/(innerHeight*.7));$('.h-ring').style.transform=`translate(-50%,calc(-52% + ${y*.25}px))`}},{passive:true})}
})();

/* ═════════════════ NAV ═════════════════ */
const nav=$('#nav'),prog=$('#prog'),links=$$('.menu a[href^="#"]');
const sectionIds=['kampania','postaci','kronika','notatki','mapa'];
function showSection(id,updateHash=true){
 if(id==='hero')id='kampania';
 if(!sectionIds.includes(id))return;
 $('#hero').classList.toggle('active',id==='kampania');
 sectionIds.forEach(key=>$('#'+key).classList.toggle('active',key===id));
 links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+id));
 $('#menu').classList.remove('open');$('#burger').setAttribute('aria-expanded',false);
 $$('.rv',$('#'+id)).forEach(el=>el.classList.add('in'));
 window.scrollTo({top:0,behavior:REDUCE?'auto':'smooth'});
 if(updateHash)history.replaceState(null,'','#'+id);
 nav.classList.add('solid');prog.style.transform='scaleX(0)';
}
const initial=location.hash.slice(1);
showSection(sectionIds.includes(initial)?initial:'kampania',false);
const onScroll=()=>{nav.classList.toggle('solid',scrollY>60||!$('#hero').classList.contains('active'));prog.style.transform=`scaleX(${scrollY/(document.documentElement.scrollHeight-innerHeight)||0})`};
addEventListener('scroll',onScroll,{passive:true});onScroll();
$('#burger').onclick=e=>{const o=$('#menu').classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',o)};
links.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();showSection(a.getAttribute('href').slice(1))}));
$$('a.brand[href="#hero"],a.cue[href="#kampania"],a.up[href="#hero"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();showSection(a.getAttribute('href').slice(1))}));

/* reveal */
const rvo=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');rvo.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
$$('.rv').forEach(e=>rvo.observe(e));

/* ═════════════════ KOŁO ROKU ═════════════════ */
(function(){
 const F=[{n:'Samhain',a:0,hot:1,d:'Tu zaczyna się opowieść'},{n:'Yule',a:45,d:'Najdłuższa noc'},{n:'Imbolc',a:90,d:'Pierwsze światło'},{n:'Ostara',a:135,d:'Równowaga'},{n:'Beltane',a:180,d:'Ogień i życie'},{n:'Litha',a:225,d:'Szczyt słońca'},{n:'Lughnasadh',a:270,d:'Pierwsze żniwa'},{n:'Mabon',a:315,d:'Równowaga jesieni'}];
 let s='<defs><radialGradient id="wg"><stop offset="0" stop-color="#c9a24a" stop-opacity=".18"/><stop offset="1" stop-color="#c9a24a" stop-opacity="0"/></radialGradient></defs><circle r="236" fill="url(#wg)"/><g fill="none" stroke="#c9a24a">';
 s+='<circle r="200" stroke-opacity=".6"/><circle r="190" stroke-opacity=".25"/><circle r="120" stroke-opacity=".35" stroke-dasharray="2 6"/><circle r="84" stroke-opacity=".5"/></g>';
 s+='<g id="wrot" stroke="#c9a24a" stroke-width="1" stroke-opacity=".55">';for(let i=0;i<96;i++){const a=i*Math.PI/48,l=i%12==0?16:i%6==0?10:5;s+=`<line x1="${Math.cos(a)*200}" y1="${Math.sin(a)*200}" x2="${Math.cos(a)*(200-l)}" y2="${Math.sin(a)*(200-l)}"/>`}s+='</g>';
 s+='<g stroke="#c9a24a" stroke-opacity=".25">';F.forEach(f=>{const a=(f.a-90)*Math.PI/180;s+=`<line x1="${Math.cos(a)*84}" y1="${Math.sin(a)*84}" x2="${Math.cos(a)*200}" y2="${Math.sin(a)*200}"/>`});s+='</g>';
 F.forEach((f,i)=>{const a=(f.a-90)*Math.PI/180,x=Math.cos(a)*200,y=Math.sin(a)*200,lx=Math.cos(a)*(Math.abs(Math.cos(a))>.5?216:232),ly=Math.sin(a)*232;
  s+=`<g class="fest${f.hot?' hot':''}" data-i="${i}" tabindex="0"><circle class="halo" cx="${x}" cy="${y}" r="12" fill="#e0793a" opacity=".0"${f.hot?' opacity=".28"':''}/><circle class="dot" cx="${x}" cy="${y}" r="${i%2?5:8}"/><text x="${lx}" y="${ly+4}" style="text-anchor:${Math.cos(a)>.5?'start':Math.cos(a)<-.5?'end':'middle'}">${f.n.toUpperCase()}</text></g>`});
 s+='<g transform="scale(1.5)" style="color:#ecd08a"><use href="#triskele"/></g>';
 $('#wsvg').innerHTML=s;
 const t=$('#wc-t'),d=$('#wc-d');
 $$('.fest',$('#wsvg')).forEach(el=>{const f=F[+el.dataset.i],on=()=>{t.textContent=f.n;d.textContent=f.d},off=()=>{t.textContent='Samhain';d.textContent='Tu zaczyna się opowieść'};el.addEventListener('pointerenter',on);el.addEventListener('focus',on);el.addEventListener('pointerleave',off);el.addEventListener('blur',off)});
 if(!REDUCE){const r=$('#wrot');let a=0;(function f(){requestAnimationFrame(f);a+=.05;r.setAttribute('transform',`rotate(${a})`)})()}
})();

/* ═════════════════ SYGILE ═════════════════ */
function sigil(name,col){const R=rng(hash(name)),n=3+(hash(name)%3),sw=1.6;let s=`<svg viewBox="-100 -100 200 200" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" aria-hidden="true">`;
 s+=`<circle r="94" stroke-opacity=".7"/><circle r="88" stroke-opacity=".3" stroke-dasharray="1 5"/><circle r="30" stroke-opacity=".5"/>`;
 for(let i=0;i<72;i++){const a=i*Math.PI/36,l=i%6?2.5:6;s+=`<line x1="${Math.cos(a)*94}" y1="${Math.sin(a)*94}" x2="${Math.cos(a)*(94-l)}" y2="${Math.sin(a)*(94-l)}" stroke-opacity=".5"/>`}
 const a1=34+R()*10,a2=52+R()*10,c1=20+R()*28,c2=-26-R()*22,e=64+R()*14;
 let arm=`M0 -12C${c1} -22 ${a1} ${-a2*.5} ${a1*.7} ${-a2}C${a1*.3} ${-e-8} ${-c1} ${-e} ${-14} ${-e+18}`;
 const arm2=`M6 -30C${12+R()*20} -48 ${30+R()*16} ${-60-R()*10} ${8+R()*14} ${-80}`;
 for(let i=0;i<n;i++){const rot=i*360/n;s+=`<g transform="rotate(${rot})"><path d="${arm}" stroke="#080e0b" stroke-width="${sw*3.2}"/><path d="${arm}" stroke-width="${sw*1.2}"/><path d="${arm2}" stroke-opacity=".7"/><circle cx="${-14}" cy="${-e+18}" r="3.2" fill="${col}" stroke="none"/></g>`}
 s+=`<circle r="10" fill="${col}" fill-opacity=".25"/><circle r="3.6" fill="${col}" stroke="none"/></svg>`;return s}

/* ═════════════════ POSTACI ═════════════════ */
const cards=$('#cards'),dlg=$('#dlg');let cur=0;
CHARS.forEach((c,i)=>{const el=document.createElement('button');el.className='card rv';el.style.setProperty('--ac',c.ac);el.style.setProperty('--d',(i%3)*.1+'s');
 el.innerHTML=`<div class="art"><span class="no">${['I','II','III','IV','V','VI'][i]}</span>${c.img?`<img src="${esc(c.img)}" alt="${esc(c.n)}" loading="lazy">`:sigil(c.n,c.ac)}</div><div class="bd"><h3>${esc(c.n)}</h3><div class="ep">${esc(c.ep)}</div><p>${esc(c.imp)}</p><div class="tags">${c.tags.map(t=>`<i>${esc(t)}</i>`).join('')}</div><div class="more">Otwórz kartę</div></div>`;
 el.onclick=()=>openD(i);cards.appendChild(el);rvo.observe(el);
 if(!REDUCE&&matchMedia('(hover:hover)').matches){el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform=`perspective(900px) rotateY(${x*7}deg) rotateX(${-y*7}deg) translateY(-4px)`});el.addEventListener('pointerleave',()=>el.style.transform='')}});
function openD(i){cur=(i+CHARS.length)%CHARS.length;const c=CHARS[cur];
 dlg.innerHTML=`<div class="dl" style="--ac:${c.ac}"><button class="x" aria-label="Zamknij">×</button><div class="l"><div class="portrait-wrap">${c.img?`<img src="${esc(c.img)}" alt="${esc(c.n)}">`:sigil(c.n,c.ac)}</div></div><div class="r"><h3>${esc(c.n)}</h3><div class="ep">${esc(c.ep)}</div><p>${esc(c.d)}</p><h4>Pierwsze wrażenie</h4><p>${esc(c.imp)}</p><h4>Powiązania</h4><ul>${c.ties.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><div class="nav2"><button data-d="-1">← Poprzednia</button><button data-d="1">Następna →</button></div></div></div>`;
 if(!dlg.open)dlg.showModal();$('.x',dlg).onclick=()=>dlg.close();$$('.nav2 button',dlg).forEach(b=>b.onclick=()=>openD(cur+ +b.dataset.d));$('.dl',dlg).scrollTop=0}
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});

/* ═════════════════ KRONIKA ═════════════════ */
(function(){
 const list=$('#k-list'),idx=$('#k-idx');let h='',ix='';
 CHAPTERS.forEach((ch,ci)=>{
  ix+=`<a href="#chap-${ci}" data-c="${ci}"><b>${ch.r}</b>${esc(ch.t)}</a>`;
  h+=`<div class="chap" id="chap-${ci}"><div class="chap-h rv"><div class="rom">Rozdział ${ch.r} · sesje ${ch.from}–${ch.to}</div><h3>${esc(ch.t)}</h3><p>${esc(ch.d)}</p></div>`;
  SESSIONS.filter(s=>s.n>=ch.from&&s.n<=ch.to).forEach(s=>{
   const body=(s.body&&s.body.length?s.body.map(p=>`<p>${esc(p)}</p>`).join(''):`<p class="empty">Notatki z tej sesji zostaną tu dopisane.</p>`)+(s.bul?`<ul>${s.bul.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`:'');
   const yt=(s.recordings||[]).map(rec=>`<a class="yt" href="${esc(rec.url)}" target="_blank" rel="noopener noreferrer"><i></i>${esc(rec.label||'Obejrzyj nagranie')}</a>`).join('')||`<span class="yt soon"><i></i>Nagranie wkrótce</span>`;
   h+=`<div class="ses rv" id="s${s.n}"><button aria-expanded="false" aria-controls="p${s.n}"><span class="n">${s.n}</span><span class="t">${esc(s.t)}<small>Sesja ${s.n}${s.date?' · '+esc(s.date):''}</small></span><svg class="ses-symbol" viewBox="-50 -50 100 100" aria-hidden="true"><use href="#triskele"/></svg></button><div class="pan" id="p${s.n}"><div><div class="in">${body}${yt}</div></div></div></div>`});
  h+='</div>'});
 h+=`<div class="next rv"><i></i><div><b>${esc(NEXT.t)}</b><span>${esc(NEXT.d)}</span></div></div>`;
 list.innerHTML=h;idx.innerHTML=ix;$$('.rv',list).forEach(e=>rvo.observe(e));
 const tg=s=>{const o=s.classList.toggle('open');$('button',s).setAttribute('aria-expanded',o)};
 $$('.ses>button',list).forEach(b=>b.onclick=()=>tg(b.parentElement));
 $('#k-open').onclick=()=>$$('.ses',list).forEach(s=>{s.classList.add('open');$('button',s).setAttribute('aria-expanded',true)});
 $('#k-close').onclick=()=>$$('.ses',list).forEach(s=>{s.classList.remove('open');$('button',s).setAttribute('aria-expanded',false)});
 /* otwórz ostatnią */ const lastSession=$('#s28');if(lastSession)tg(lastSession);
 /* nić postępu */
 const upd=()=>{const r=list.getBoundingClientRect(),p=Math.min(1,Math.max(0,(innerHeight*.55-r.top)/r.height));list.style.setProperty('--p',p.toFixed(4))};addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();
 const cs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)$$('a',idx).forEach(a=>a.classList.toggle('on',a.dataset.c==e.target.id.slice(5)))}),{rootMargin:'-30% 0px -60% 0px'});$$('.chap',list).forEach(c=>cs.observe(c));
 if(location.hash.startsWith('#s')){const s=$(location.hash);if(s&&s.classList.contains('ses'))setTimeout(()=>{tg(s);s.scrollIntoView({block:'center'})},300)}
})();

/* Viewport helper: window.mountViewport('notatki','https://…') */
window.mountViewport=(which,url)=>{const v=$('#'+which+'-viewport');if(!v)return;$('.ph',v)?.remove();const f=document.createElement('iframe');f.src=url;f.title=which;f.loading='lazy';v.appendChild(f)};
const audioButton=document.querySelector('#audio-toggle');
 if(audioButton&&manifest.audio?.src){const audio=new Audio(manifest.audio.src);audio.loop=true;audio.preload='none';audio.volume=.5;const key=manifest.audio.continuationKey||'echtra-midst-the-sidhe-theme';const persist=()=>{try{localStorage.setItem(key,JSON.stringify({time:audio.currentTime||0,volume:audio.volume}))}catch{}};
 try{const state=JSON.parse(localStorage.getItem(key)||'{}');audio.volume=Math.max(0,Math.min(1,Number(state.volume??.5)));audio.addEventListener('loadedmetadata',()=>{if(Number(state.time)>0)audio.currentTime=Math.min(Number(state.time),audio.duration||Number(state.time))},{once:true})}catch{}
 audioButton.addEventListener('click',async()=>{if(audio.paused){try{await audio.play();audioButton.textContent='Ⅱ';audioButton.setAttribute('aria-label','Wstrzymaj muzykę')}catch{audioButton.textContent='▶'}}else{audio.pause();audioButton.textContent='▶';audioButton.setAttribute('aria-label','Odtwórz muzykę')}});
 audio.addEventListener('pause',persist);audio.addEventListener('timeupdate',persist);audio.addEventListener('volumechange',persist);window.addEventListener('pagehide',persist);
 }else if(audioButton)audioButton.hidden=true;

}
initialize().catch(error=>{console.error('Nie udało się uruchomić kampanii Echtra midst the Sidhe.',error);const m=document.createElement('p');m.className='load-error';m.setAttribute('role','alert');m.textContent='Nie udało się uruchomić kampanii: '+(error&&error.message?error.message:String(error));document.body.prepend(m)});
