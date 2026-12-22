/* Darkon: Korona Popiołu — Flow Tab Bar (Liquid-Glass Metaball Navigation Dock).
   Adapted from uberdesigner flow-tab-bar v1.0.0:
   - Exact stage coordinates (1080 artboard cropped to 960 × 280 window [x: 60..1020, y: 436..716]),
     preserving shape(p), smin(bar, bd, 38.0), 4-tap refraction, bead inner light, tap ripple,
     directional + rainbow iridescent rim, post-landing diagonal sweep, wave-dive + bounce physics,
     strokeDashoffset SVG erase/redraw, and Geist 500 blur-reveal labels.
   - Alpha-composited WebGL2 output so the 3D Avernus Hall and Compendium show seamlessly behind the dock. */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, u) => a + (b - a) * u;
const eOut = (u) => 1 - Math.pow(1 - clamp(u), 5);
const eIO = (u) => {
  const x = clamp(u);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/* Stage slice around the 808 × 124 bar at (540, 600) + bulging bead (top ~480) + under-glow */
export const FLOW_BOX = { x0: 60, y0: 436, w: 960, h: 280 };
export const XS = [240, 390, 540, 690, 840];
export const BY = 600;
export const LOOP = 8;

/* Five Darkon views: Galeria (Avernus Gold), Kompendium (Arcane Cyan), Frakcje (Kargat Crimson),
   Archetypy (Ravenloft Violet), Kampania (Necropolis Emerald) */
export const FLOW_TABS = [
  { id: 'galeria', label: 'Galeria' },
  { id: 'kompendium', label: 'Kompendium' },
  { id: 'frakcje', label: 'Frakcje' },
  { id: 'archetypy', label: 'Archetypy' },
  { id: 'status', label: 'Kampania' },
];

export const ACC = [
  [0.95, 0.66, 0.26], // Galeria — Avernus amber-gold
  [0.20, 0.76, 1.00], // Kompendium — Księga Imion cyan
  [1.00, 0.30, 0.48], // Frakcje — Kargat crimson-rose
  [0.58, 0.42, 1.00], // Archetypy — Ravenloft mist-violet
  [0.28, 0.96, 0.68], // Kampania — Całun Nekropolii emerald-mint
];

export const MOV = [
  { ts: 0.8, a: 0, b: 1, d: 0.7 },
  { ts: 2.3, a: 1, b: 3, d: 0.9 },
  { ts: 3.9, a: 3, b: 2, d: 0.7 },
  { ts: 5.3, a: 2, b: 4, d: 0.9 },
  { ts: 6.8, a: 4, b: 0, d: 1.0 },
];

export const moveLength = (n) => (n <= 1 ? 0.7 : n <= 3 ? 0.9 : 1.0);

export function state(t, moves = MOV) {
  let x = XS[0],
    rise = 1,
    sx = 1,
    acc = ACC[0],
    tap = [0, -1],
    sw = 0,
    cur = 0,
    draw = 1;
  for (const { ts, a, b, d } of moves) {
    if (t < ts) break;
    const u = eIO((t - ts) / d),
      k = clamp((t - ts) / d);
    x = lerp(XS[a], XS[b], u);
    const dive = Math.sin(Math.PI * Math.min(1, k * 1.08));
    rise = 1 - 0.9 * Math.pow(dive, 0.7);
    if (k >= 1) rise = 1 + 0.06 * Math.exp(-(t - ts - d) * 9) * Math.sin((t - ts - d) * 22);
    sx = 1 + 0.55 * Math.sin(Math.PI * k) * (Math.abs(b - a) > 1 ? 1.25 : 1);
    acc = ACC[a].map((v, i) => lerp(v, ACC[b][i], u));
    tap = [XS[b], t - ts];
    sw = clamp((t - ts - d * 0.9) / 0.9);
    cur = b;
    draw = k < 0.5 ? 1 - eIO((k - 0.25) / 0.25) : eOut((t - ts - d * 0.5) / 0.6);
  }
  return { x, rise, sx, acc, tap, sw, cur, draw };
}

const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform float uT;uniform vec3 uB,uAcc,uTap;uniform float uSw;
out vec4 o;
const float TAU=6.2831853;
float sq(float x){return x*x;}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
float sdBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 bead(){return vec2(uB.x,572.-uB.y*46.);}
float shape(vec2 p){
 float bar=sdBox(p-vec2(540.,600.),vec2(404.,62.),46.);
 vec2 q=p-bead();float sx=uB.z;q.x/=sx;q.y*=mix(1.,sx,.35);
 float bd=(length(q)-46.)*min(1.,1./mix(1.,sx,.35));
 return smin(bar,bd,38.);}
vec3 bg(vec2 p){
 float ph=TAU*uT/8.;
 vec3 c=vec3(.018,.014,.012);
 vec2 u=p/1080.;
 float n=fbm(u*2.2+vec2(cos(ph),sin(ph))*.18);
 c+=vec3(.06,.05,.08)*smoothstep(.35,.85,n)*.75;
 vec2 d=p-vec2(uB.x,650.);
 c+=uAcc*exp(-dot(d*vec2(1.,1.5),d*vec2(1.,1.5))/(2.*230.*230.))*.46;
 vec2 d2=p-vec2(1080.-uB.x,430.);
 c+=uAcc.zxy*exp(-dot(d2,d2)/(2.*300.*300.))*.12;
 return c;}
void main(){
 vec2 uv=vec2(gl_FragCoord.x/uRes.x, 1.0-gl_FragCoord.y/uRes.y);
 vec2 p=vec2(${FLOW_BOX.x0.toFixed(1)}+uv.x*${FLOW_BOX.w.toFixed(1)}, ${FLOW_BOX.y0.toFixed(1)}+uv.y*${FLOW_BOX.h.toFixed(1)});
 float d=shape(p);float e=1.5;
 vec2 g=vec2(shape(p+vec2(e,0.))-d,shape(p+vec2(0.,e))-d)/e;
 float inM=smoothstep(.8,-.8,d);

 // Smooth boundary fade so external shadow & coloured glow never touch the canvas border
 float fadeX=smoothstep(0.0,0.09,uv.x)*smoothstep(1.0,0.91,uv.x);
 float fadeY=smoothstep(0.0,0.12,uv.y)*smoothstep(1.0,0.86,uv.y);
 float edgeFade=fadeX*fadeY;

 float shA=.54*exp(-max(d,0.)/26.)*(1.-inM)*smoothstep(515.,640.,p.y+40.)*edgeFade;
 vec2 dg=p-vec2(uB.x,636.);
 float glw=exp(-dot(dg*vec2(0.85,1.6),dg*vec2(0.85,1.6))/(2.*115.*115.))*edgeFade*(1.-inM);
 vec3 extLight=(1.-exp(-uAcc*glw*.48*1.25));

 vec3 glassPremult=vec3(0.);
 float glassA=0.;
 if(inM>0.){
  float edge=exp(d/15.);
  vec2 off=-g*edge*46.;
  vec3 fr=vec3(0.);
  for(int i=0;i<4;i++){float an=float(i)*1.5708+.6;fr+=bg(p+off+vec2(cos(an),sin(an))*40.);}
  fr*=.25;
  vec3 glass=fr*.55+vec3(.032,.026,.024);
  glass+=fr*edge*.42;
  vec2 b=bead();vec2 q=p-vec2(b.x,b.y+10.);
  float l=length(q*vec2(1./uB.z,1.15));
  glass+=uAcc*(exp(-l/78.)*.5+exp(-l/26.)*.55*uB.y)+vec3(1.)*exp(-l/12.)*.12*uB.y;
  float r=length(p-vec2(uTap.x,600.));
  glass+=(uAcc*.6+.2)*exp(-sq((r-20.-uTap.y*90.)/3.))*max(0.,1.-uTap.y/.45)*.22*step(0.,uTap.y);
  float rim=exp(-sq((d+1.3)/1.1));
  float lit=.2+.8*pow(clamp(dot(normalize(g+1e-4),normalize(vec2(-.35,-.94))),0.,1.),1.4);
  vec3 specLight=(vec3(1.)*.55+uAcc*.35)*rim*lit;
  float ang=atan(g.y,g.x);
  specLight+=(.5+.5*cos(ang*2.+p.x*.006+vec3(0.,2.1,4.2)))*rim*.16;
  float sx=136.+808.*uSw+(p.y-600.)*.7;
  specLight+=vec3(1.)*exp(-sq((p.x-sx)/46.))*sin(3.14159*uSw)*.06;
  glass+=vec3(1.)*.05*smoothstep(-30.,-4.,d)*clamp((600.-p.y)/62.,0.,1.);
  vec2 s=p-(b+vec2(-14.,-20.)*uB.y);
  specLight+=vec3(1.)*exp(-dot(s*vec2(.6,1.4),s*vec2(.6,1.4))/60.)*.22*uB.y;
  glass+=(h21(p)-.5)*.012;
  vec3 mapped=1.-exp(-(glass+specLight)*1.25);
  mapped+=(h21(p+fract(uT*7.))-.5)/255.;
  float baseA=clamp(0.86+0.12*clamp(rim+uB.y*exp(-l/38.)*0.35,0.,1.),0.,0.98);
  glassA=inM*baseA;
  glassPremult=mapped*glassA;
 }

 float outA=clamp(glassA+shA+glw*0.22,0.,1.);
 vec3 outRgb=glassPremult+extLight*(1.-inM);
 o=vec4(clamp(outRgb,0.,1.),outA);
}`;

/* Five 44×44 line-art icons with pathLength="1" and stroke-dasharray="1" for stroke erase/redraw */
const ICON_SVGS = [
  // 0. Galeria — Gothic Arch & Framed Canvas Portal
  `<svg viewBox="0 0 44 44"><path d="M10 34V20a12 12 0 0 1 24 0v14" pathLength="1" style="stroke-dasharray:1"/><path d="M16 34V21a6 6 0 0 1 12 0v13" pathLength="1" style="stroke-dasharray:1"/><circle cx="22" cy="14" r="1.8" fill="currentColor" stroke="none"/></svg>`,
  // 1. Kompendium — Open Księga Imion Grimoire
  `<svg viewBox="0 0 44 44"><path d="M22 13c-3.8-2.4-8.8-2.4-13 0v19c4.2-2.4 9.2-2.4 13 0" pathLength="1" style="stroke-dasharray:1"/><path d="M22 13c3.8-2.4 8.8-2.4 13 0v19c-4.2-2.4-9.2-2.4-13 0" pathLength="1" style="stroke-dasharray:1"/><path d="M22 13v19" pathLength="1" style="stroke-dasharray:1"/></svg>`,
  // 2. Frakcje — Iron Crown of Azalin Rex
  `<svg viewBox="0 0 44 44"><path d="M9 32l3-15 10 8 10-8 3 15z" pathLength="1" style="stroke-dasharray:1"/><path d="M22 11v14" pathLength="1" style="stroke-dasharray:1"/><circle cx="22" cy="9.5" r="2" fill="currentColor" stroke="none"/></svg>`,
  // 3. Archetypy — Split Persona / Traveller Silhouette
  `<svg viewBox="0 0 44 44"><circle cx="22" cy="15" r="6" pathLength="1" style="stroke-dasharray:1"/><path d="M10 35a12 12 0 0 1 24 0" pathLength="1" style="stroke-dasharray:1"/></svg>`,
  // 4. Kampania — Doomsday Clock & Frozen King's Tear Star
  `<svg viewBox="0 0 44 44"><path d="M10 22a12 12 0 1 1 12 12" pathLength="1" style="stroke-dasharray:1"/><path d="M22 15v7l5 4" pathLength="1" style="stroke-dasharray:1"/><circle cx="12" cy="32" r="2" fill="currentColor" stroke="none"/></svg>`,
];

export function initFlowTabBar(host, { onSelect } = {}) {
  if (!host) return null;

  host.innerHTML = `
    <div class="flow-dock__fit">
      <canvas class="flow-dock__gl" role="img" aria-label="Płynny szklany pasek nawigacji kampanii Darkon"></canvas>
      <div class="flow-dock__stage">
        ${FLOW_TABS.map((t) => `<div class="flow-dock__label" aria-hidden="true">${t.label}</div>`).join('')}
        ${FLOW_TABS.map((_, i) => `<div class="flow-dock__icon" aria-hidden="true">${ICON_SVGS[i]}</div>`).join('')}
        <nav class="flow-dock__nav" aria-label="Widoki strony Darkon">
          ${FLOW_TABS.map((t, i) => `<button type="button" class="flow-dock__tab" style="left:${XS[i] - 75 - FLOW_BOX.x0}px;top:${538 - FLOW_BOX.y0}px" aria-label="${t.label}" aria-current="${i === 0 ? 'page' : 'false'}">${t.label}</button>`).join('')}
        </nav>
      </div>
    </div>
  `;

  const fitEl = host.querySelector('.flow-dock__fit');
  const canvas = host.querySelector('.flow-dock__gl');
  const stageEl = host.querySelector('.flow-dock__stage');
  const labels = [...host.querySelectorAll('.flow-dock__label')];
  const icons = [...host.querySelectorAll('.flow-dock__icon')];
  const buttons = [...host.querySelectorAll('.flow-dock__tab')];
  const strokes = icons.map((el) => [...el.querySelectorAll('[pathLength]')]);

  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
  if (!gl) {
    host.classList.add('is-fallback');
    buttons.forEach((b, i) => b.addEventListener('click', () => onSelect?.(FLOW_TABS[i].id, i)));
    return { setTab() {}, dispose() {} };
  }

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'flow shader');
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, VS);
  const fs = compile(gl.FRAGMENT_SHADER, FS);
  const pr = gl.createProgram();
  gl.attachShader(pr, vs);
  gl.attachShader(pr, fs);
  gl.linkProgram(pr);
  gl.useProgram(pr);

  const vb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(al);
  gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);

  const U = {
    uRes: gl.getUniformLocation(pr, 'uRes'),
    uT: gl.getUniformLocation(pr, 'uT'),
    uB: gl.getUniformLocation(pr, 'uB'),
    uAcc: gl.getUniformLocation(pr, 'uAcc'),
    uTap: gl.getUniformLocation(pr, 'uTap'),
    uSw: gl.getUniformLocation(pr, 'uSw'),
  };

  let scale = 0.5;
  const layout = () => {
    const vw = window.innerWidth;
    // Scale cleanly: ~0.50 on desktop (~480×140 px), shrinking smoothly on phones (390px -> ~0.43 -> 412px box, 347px bar)
    scale = Math.min(0.50, (vw - 12) / 860);
    const cssW = Math.round(FLOW_BOX.w * scale);
    const cssH = Math.round(FLOW_BOX.h * scale);
    fitEl.style.width = `${cssW}px`;
    fitEl.style.height = `${cssH}px`;
    stageEl.style.transform = `scale(${scale})`;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(2, Math.round(cssW * dpr));
    canvas.height = Math.max(2, Math.round(cssH * dpr));
  };
  layout();
  window.addEventListener('resize', layout);

  const drawScene = (s, t) => {
    gl.useProgram(pr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uT, t);
    gl.uniform3f(U.uB, s.x, s.rise, s.sx);
    gl.uniform3fv(U.uAcc, s.acc);
    gl.uniform3f(U.uTap, s.tap[0], s.tap[1], 0);
    gl.uniform1f(U.uSw, s.sw);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    icons.forEach((el, i) => {
      const w = Math.pow(clamp(1 - Math.abs(s.x - XS[i]) / 96), 1.5);
      const a = w * clamp(s.rise);
      el.style.transform = `translate(${(XS[i] - 22 - FLOW_BOX.x0).toFixed(2)}px,${(BY - 22 - 72 * a - FLOW_BOX.y0).toFixed(2)}px) scale(${(1 + 0.1 * a).toFixed(4)})`;
      el.style.opacity = String(lerp(0.38, 1, clamp(a * 1.3)));
      const dr = i === s.cur ? s.draw : 1;
      strokes[i].forEach((q) => { q.style.strokeDashoffset = String(1 - dr); });
      const lb = labels[i];
      const la = Math.pow(clamp((a - 0.55) / 0.45), 1.5);
      lb.style.opacity = String(la * 0.92);
      lb.style.transform = `translate(${(XS[i] - 60 - FLOW_BOX.x0).toFixed(2)}px,${(BY - 4 + 10 * (1 - la) - FLOW_BOX.y0).toFixed(2)}px)`;
      lb.style.filter = la > 0.99 ? 'none' : `blur(${((1 - la) * 5).toFixed(2)}px)`;
    });
  };

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now() / 1000;
  let cur = 0;
  let moves = [{ ts: -10, a: 0, b: 0, d: 0.7 }];
  let pending = null;
  let raf = 0;

  const updateAria = (idx) => {
    buttons.forEach((b, j) => b.setAttribute('aria-current', j === idx ? 'page' : 'false'));
  };

  const settle = (idx) => {
    cur = idx;
    moves = [{ ts: -10, a: idx, b: idx, d: 1 }];
    pending = null;
    updateAria(idx);
    drawScene(state(1000, moves), 0);
  };

  const goToIndex = (idx, notify = true) => {
    if (idx < 0 || idx >= FLOW_TABS.length) return;
    if (notify) onSelect?.(FLOW_TABS[idx].id, idx);
    if (reduce) {
      settle(idx);
      return;
    }
    pending = idx;
    updateAria(idx);
  };

  const frame = () => {
    const now = performance.now() / 1000;
    const tl = now - t0;
    const thaze = ((tl % LOOP) + LOOP) % LOOP;
    const last = moves[0];
    // Wait until current move finishes before launching pending move (settled bounce continues seamlessly)
    if (pending !== null && (!last || tl >= last.ts + last.d)) {
      if (pending !== cur) {
        moves = [{ ts: tl, a: cur, b: pending, d: moveLength(Math.abs(pending - cur)) }];
        cur = pending;
      }
      pending = null;
    }
    // Skip continuous redraws while hidden behind mid-film chapter rail (saves GPU while scrubbing film!)
    if (!host.classList.contains('is-hidden')) {
      drawScene(state(tl, moves), thaze);
    }
    raf = requestAnimationFrame(frame);
  };

  buttons.forEach((btn, i) => {
    btn.addEventListener('click', () => goToIndex(i, true));
  });

  // Wait briefly for Geist 500 font, then start loop
  Promise.race([
    document.fonts?.load("500 14px 'Geist'").catch(() => undefined) || Promise.resolve(),
    new Promise((r) => setTimeout(r, 1200)),
  ]).then(() => {
    if (reduce) settle(0);
    else {
      drawScene(state(1000, moves), 0);
      raf = requestAnimationFrame(frame);
    }
  });

  const api = {
    setTab(idOrIndex, notify = false) {
      const idx = typeof idOrIndex === 'number'
        ? idOrIndex
        : FLOW_TABS.findIndex((t) => t.id === idOrIndex);
      if (idx >= 0) goToIndex(idx, notify);
    },
    renderDemo(t) {
      const u = ((t % LOOP) + LOOP) % LOOP;
      const st = state(u, MOV);
      drawScene(st, u);
      return st;
    },
    get current() { return FLOW_TABS[cur]?.id; },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', layout);
      gl.deleteBuffer(vb);
      gl.deleteProgram(pr);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
  window.__flowBar = api;
  return api;
}
