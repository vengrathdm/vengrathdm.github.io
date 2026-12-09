/* Theme-specific enhancement extracted from blood-red-snow-white.html. */
export function applyThemeEnhancements(){

/* Decorative layer taken from Blood Red Snow White: shatter, low-poly night, falling leaves. Specimen code above is untouched. */
(() => {
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
function pts(c,r,j=.38){const P=[];for(let y=0;y<=r;y++){P[y]=[];for(let x=0;x<=c;x++){const e=x==0||x==c||y==0||y==r;P[y][x]=[x+(e?0:(Math.random()-.5)*j*2),y+(y==0||y==r?0:(Math.random()-.5)*j*2)]}}return P}
const mos=$('#mos');let MC=0,MR=0;
(function(){const c=14,r=8,P=pts(c,r),col=['#080c1d','#121a3a','#2a1633','#7a0c20','#1c2650'];mos.setAttribute('viewBox',`0 0 ${c} ${r}`);let h='';
 for(let y=0;y<r;y++)for(let x=0;x<c;x++){const a=P[y][x],b=P[y][x+1],d=P[y+1][x],e=P[y+1][x+1];[[a,b,d],[b,e,d]].forEach((t,k)=>{h+=`<polygon points="${t.map(p=>p.join(',')).join(' ')}" fill="${col[Math.random()*col.length|0]}" data-x="${x+.5}" data-y="${y+.5}"/>`})}
 mos.innerHTML=h;MC=c;MR=r})();
let busy=0;
function shatter(rev,cb){const cx=Math.random()*MC,cy=Math.random()*MR;$$('polygon',mos).forEach(p=>p.style.setProperty('--d',(Math.hypot(p.dataset.x-cx,p.dataset.y-cy)*.055)+'s'));
 mos.classList.remove('run','rev');void mos.getBoundingClientRect();mos.classList.add(rev?'rev':'run');if(cb)setTimeout(cb,560)}
(function(){const c=$('#bg'),x=c.getContext('2d');let W,H,T=[],mx=-999,my=-999;
 function build(){W=c.width=innerWidth;H=c.height=innerHeight;const s=Math.max(90,Math.min(W,H)/7),cols=Math.ceil(W/s)+1,rows=Math.ceil(H/s)+1,P=[];
  for(let j=0;j<=rows;j++){P[j]=[];for(let i=0;i<=cols;i++)P[j][i]=[i*s+(Math.random()-.5)*s*.7,j*s+(Math.random()-.5)*s*.7]}
  T=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){[[P[j][i],P[j][i+1],P[j+1][i]],[P[j][i+1],P[j+1][i+1],P[j+1][i]]].forEach(t=>{const cx=(t[0][0]+t[1][0]+t[2][0])/3,cy=(t[0][1]+t[1][1]+t[2][1])/3;T.push({t,cx,cy,l:Math.random(),p:Math.random()*6,r:Math.random()<.04})})}}
 build();addEventListener('resize',build);addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;const k=$('#hero');if(k){k.style.setProperty('--px',((e.clientX/innerWidth-.5)*-18)+'px');k.style.setProperty('--py',((e.clientY/innerHeight-.5)*-12)+'px')}});
 (function f(t){x.clearRect(0,0,W,H);T.forEach(q=>{const d=Math.hypot(q.cx-mx,q.cy-my),g=Math.max(0,1-d/260),sh=Math.sin(t/2500+q.p)*.5+.5,v=q.l*.5+sh*.18;
   const b=18+v*18+g*34,r=q.r?60+g*80:b*.8+g*30,gg=q.r?8:b*.9,bl=q.r?24:b*1.9+g*20;x.fillStyle=`rgb(${r|0},${gg|0},${Math.min(255,bl)|0})`;x.beginPath();x.moveTo(...q.t[0]);x.lineTo(...q.t[1]);x.lineTo(...q.t[2]);x.fill()});
  x.fillStyle='rgba(6,9,22,.38)';x.fillRect(0,0,W,H);requestAnimationFrame(f)})(0)})();
(function(){const c=$('#leaves'),x=c.getContext('2d');let W,H;const rs=()=>{W=c.width=innerWidth;H=c.height=innerHeight};rs();addEventListener('resize',rs);
 const L=[...Array(26)].map(()=>({x:Math.random()*W,y:Math.random()*H,s:Math.random()*10+7,v:Math.random()*.8+.4,w:Math.random()*6,r:Math.random()*6,a:Math.random()*.5+.35,c:Math.random()<.6?'#e3223f':'#7a0c20'}));
 (function f(){x.clearRect(0,0,W,H);L.forEach(l=>{l.y+=l.v;l.w+=.018;l.x+=Math.sin(l.w)*.9+.3;l.r+=.02;if(l.y>H+30){l.y=-30;l.x=Math.random()*W}
  x.save();x.translate(l.x,l.y);x.rotate(l.r);x.scale(1,.55+Math.abs(Math.sin(l.r*1.7))*.45);x.globalAlpha=l.a;x.fillStyle=l.c;x.beginPath();
  const s=l.s;[[0,-s],[s*.35,-s*.35],[s,-s*.4],[s*.55,s*.1],[s*.8,s*.7],[0,s*.35],[-s*.8,s*.7],[-s*.55,s*.1],[-s,-s*.4],[-s*.35,-s*.35]].forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.fill();x.restore()});requestAnimationFrame(f)})()})();

const nav=$('#lab-tabs');
nav.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 40 40"><circle cx="20" cy="18" r="13" fill="#f3e6c4"/><path d="M8 38V26l3-3v-5l2-4 2 4v5l2-2v-8l3-7 3 7v8l2 2v-5l2-4 2 4v5l3 3v12z" fill="#080c1d"/></svg>');
$('svg',nav).setAttribute('class','logo');$('svg',nav).setAttribute('aria-hidden','true');
const toTop=()=>{const m=$('#lab-panels');if(m.getBoundingClientRect().top<0)scrollTo({top:m.offsetTop-nav.offsetHeight,behavior:'instant'})};
$$('.archive-tab-radio').forEach(radio=>{
  radio.addEventListener('change',toTop);
  radio.nextElementSibling.addEventListener('click',e=>{
    if(still||radio.checked)return;
    e.preventDefault();
    if(busy)return;
    busy=1;shatter(false,()=>{radio.checked=true;radio.dispatchEvent(new Event('change',{bubbles:true}))});setTimeout(()=>busy=0,1300);
  });
});
if(!still)shatter(true);
const art=$('svg.art'),frame=()=>art.setAttribute('viewBox',innerWidth<600?'600 0 620 800':'0 0 1400 800');
addEventListener('resize',frame);frame();
})();

}
