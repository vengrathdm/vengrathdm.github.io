/* Darkon: Korona Popiołu — Plated Tab Bar (Anodised Tray & Dual-Spring Chrome Plate).
   Adapted from uberdesigner plated-tab-bar v1.0.0:
   - Exact stage geometry (1080 artboard cropped to 640 × 200 window [x: 220..860, y: 456..656] around
     the 536 × 108 anodised tray centred at (540, 540)), preserving every spring constant (lead 260/0.78,
     trail 150..110/0.86, press 600/0.7, spec 40/1, icon 170/0.9, 4 Euler substeps), 22% stretch squash,
     11-px bevel normal, studio envL() reflection, chromatic rim dispersion, spectral halo, brushed grain,
     and 2D canvas 256px Phosphor SVG outline-to-fill crossfade (`over = cl(1 - |x - cx| / (hw + 20))`).
   - Alpha-composited WebGL2 output so the anodised tray sits seamlessly in Darkon's Compendium. */

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;

export const PLATED_BOX = { x0: 220, y0: 456, w: 640, h: 200 };
export const SLOT = 104;
export const PW = 96;
export const PH = 84;
export const PR = 30;
export const BH = 108;
export const BR = 42;
export const BW = 24 + PW + 4 * SLOT; // 536
export const BX = 540 - BW / 2;       // 272
export const BY = 540;
export const slotX = (i) => BX + 12 + PW / 2 + i * SLOT; // 332, 436, 540, 644, 748

/* Phosphor Icons (MIT, 256 × 256): regular outline + solid fill for the 5 Darkon Lore categories */
const ICONS = {
  'house': 'M219.31,108.68l-80-80a16,16,0,0,0-22.62,0l-80,80A15.87,15.87,0,0,0,32,120v96a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V160h32v56a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V120A15.87,15.87,0,0,0,219.31,108.68ZM208,208H160V152a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8v56H48V120l80-80,80,80Z',
  'house-fill': 'M224,120v96a8,8,0,0,1-8,8H160a8,8,0,0,1-8-8V164a4,4,0,0,0-4-4H108a4,4,0,0,0-4,4v52a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V120a16,16,0,0,1,4.69-11.31l80-80a16,16,0,0,1,22.62,0l80,80A16,16,0,0,1,224,120Z',
  'crown': 'M239.75,90.81c0,.11,0,.21-.07.32L217,195a16,16,0,0,1-15.72,13H54.72A16,16,0,0,1,39,195L16.32,91.13c0-.11-.05-.21-.07-.32A16,16,0,0,1,44,77.39l33.67,36.29,35.8-80.53a1,1,0,0,0,0-.1,16,16,0,0,1,29.06,0,1,1,0,0,0,0,.1l35.8,80.53L212,77.39a16,16,0,0,1,27.71,13.42ZM201.31,192l20.43-93.66-31.54,34a16,16,0,0,1-26.35-4.32L128,47.41,92.15,128a16,16,0,0,1-26.35,4.32l-31.54-34L54.69,192Z',
  'crown-fill': 'M239.75,90.81c0,.11,0,.21-.07.32L217,195a16,16,0,0,1-15.72,13H54.72A16,16,0,0,1,39,195L16.32,91.13c0-.11-.05-.21-.07-.32A16,16,0,0,1,44,77.39l33.67,36.29,35.8-80.53a1,1,0,0,0,0-.1,16,16,0,0,1,29.06,0,1,1,0,0,0,0,.1l35.8,80.53L212,77.39a16,16,0,0,1,27.71,13.42Z',
  'bell': 'M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z',
  'bell-fill': 'M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216Z',
  'compass': 'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216ZM172.42,72.84l-64,32a8.05,8.05,0,0,0-3.58,3.58l-32,64A8,8,0,0,0,80,184a8.1,8.1,0,0,0,3.58-.84l64-32a8.05,8.05,0,0,0,3.58-3.58l32-64a8,8,0,0,0-10.74-10.74ZM138,138,97.89,158.11,118,118l40.15-20.07Z',
  'compass-fill': 'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm51.58,57.79-32,64a4.08,4.08,0,0,1-1.79,1.79l-64,32a4,4,0,0,1-5.37-5.37l32-64a4.08,4.08,0,0,1,1.79-1.79l64-32A4,4,0,0,1,179.58,81.79Z',
  'chats-circle': 'M232.07,186.76a80,80,0,0,0-62.5-114.17A80,80,0,1,0,23.93,138.76l-7.27,24.71a16,16,0,0,0,19.87,19.87l24.71-7.27a80.39,80.39,0,0,0,25.18,7.35,80,80,0,0,0,108.34,40.65l24.71,7.27a16,16,0,0,0,19.87-19.86ZM62,159.5a8.28,8.28,0,0,0-2.26.32L32,168l8.17-27.76a8,8,0,0,0-.63-6,64,64,0,1,1,26.26,26.26A8,8,0,0,0,62,159.5Zm153.79,28.73L224,216l-27.76-8.17a8,8,0,0,0-6,.63,64.05,64.05,0,0,1-85.87-24.88A79.93,79.93,0,0,0,174.7,89.71a64,64,0,0,1,41.75,92.48A8,8,0,0,0,215.82,188.23Z',
  'chats-circle-fill': 'M232.07,186.76a80,80,0,0,0-62.5-114.17A80,80,0,1,0,23.93,138.76l-7.27,24.71a16,16,0,0,0,19.87,19.87l24.71-7.27a80.39,80.39,0,0,0,25.18,7.35,80,80,0,0,0,108.34,40.65l24.71,7.27a16,16,0,0,0,19.87-19.86Zm-16.25,1.47L224,216l-27.76-8.17a8,8,0,0,0-6,.63,64.05,64.05,0,0,1-85.87-24.88A79.93,79.93,0,0,0,174.7,89.71a64,64,0,0,1,41.75,92.48A8,8,0,0,0,215.82,188.23Z',
};

const spring = (x, k, z) => ({ x, v: 0, t: x, k, z });
function stepSpring(s, dt) {
  const n = 4;
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    const a = s.k * (s.t - s.x) - 2 * s.z * Math.sqrt(s.k) * s.v;
    s.v += a * h;
    s.x += s.v * h;
  }
}

function createClock() {
  let vt = 0;
  let nextId = 0;
  const q = new Map();
  return {
    now: () => vt,
    setTimeout(cb, ms) {
      q.set(++nextId, { at: vt + Math.max(0, ms), cb, rep: 0 });
      return nextId;
    },
    clear(id) { q.delete(id); },
    advance(to) {
      for (;;) {
        let bid = 0, bt = null;
        for (const [id, t] of q) {
          if (t.at <= to && (!bt || t.at < bt.at || (t.at === bt.at && id < bid))) {
            bid = id; bt = t;
          }
        }
        if (!bt) break;
        if (bt.rep) bt.at += bt.rep;
        else q.delete(bid);
        vt = Math.max(vt, bt.at);
        bt.cb();
      }
      vt = to;
    },
  };
}

function createSim(clock, tabCount) {
  const s = {
    L: spring(slotX(0) - PW / 2, 200, 0.82),
    R: spring(slotX(0) + PW / 2, 200, 0.82),
    press: spring(0, 600, 0.7),
    spec: spring(0, 40, 1),
    hov: spring(-1, 160, 0.9),
    hovA: spring(0, 120, 1),
    icon: Array.from({ length: tabCount }, (_, i) => spring(i === 0 ? 1 : 0, 170, 0.9)),
    active: 0,
    envOff: 0,
    flash: 0,
    clock: 0,
    hoverIdx: -1,
    go(i) {
      if (i === s.active) {
        s.press.t = 1;
        clock.setTimeout(() => { s.press.t = 0; }, 120);
        return;
      }
      const dir = Math.sign(i - s.active);
      const far = Math.abs(i - s.active);
      const lead = dir > 0 ? s.R : s.L;
      const trail = dir > 0 ? s.L : s.R;
      lead.k = 260;
      trail.k = lerp(150, 110, cl((far - 1) / 3));
      lead.z = 0.78;
      trail.z = 0.86;
      s.L.t = slotX(i) - PW / 2;
      s.R.t = slotX(i) + PW / 2;
      s.active = i;
      s.press.t = 1;
      clock.setTimeout(() => { s.press.t = 0; }, 110);
      s.spec.t = 1;
      clock.setTimeout(() => { s.spec.t = 0; }, 260);
      s.icon.forEach((k, j) => { k.t = j === i ? 1 : 0; });
    },
    step(dt) {
      s.clock += dt;
      [s.L, s.R, s.press, s.spec, s.hov, s.hovA, ...s.icon].forEach((k) => stepSpring(k, dt));
      const vx = (s.L.v + s.R.v) / 2;
      s.envOff += dt * 0.22 + vx * dt * 0.0065;
      s.flash = Math.max(0, s.flash - dt * 3);
    },
    setHover(x, y, on) {
      let idx = -1;
      if (on && Math.abs(y - BY) < BH / 2) {
        for (let i = 0; i < tabCount; i++) if (Math.abs(x - slotX(i)) < SLOT / 2) idx = i;
      }
      s.hoverIdx = idx;
      if (idx >= 0) {
        s.hov.t = x;
        if (s.hov.x < 0) s.hov.x = x;
        s.hovA.t = 1;
      } else s.hovA.t = 0;
    },
  };
  return s;
}

function plateOf(s) {
  const L = s.L.x, R = s.R.x;
  const cx = (L + R) / 2;
  const w = R - L;
  const st = Math.abs(w - PW) / PW;
  const pz = s.press.x;
  return {
    cx,
    hw: (w / 2) * (1 - pz * 0.035),
    hh: (PH / 2) * (1 - st * 0.22) * (1 - pz * 0.05),
    r: PR * (1 - st * 0.15),
    st,
    pz,
  };
}

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform float tm, env, spec, flash, hx, ha;
uniform vec4 P; uniform float pR; uniform vec4 BAR; uniform float bR;
out vec4 o;
float sdRB(vec2 p, vec2 c, vec2 hs, float r){ r=min(r,min(hs.x,hs.y)); vec2 q=abs(p-c)-hs+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float sq(float x){ return x*x; }
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float envL(vec3 r, float ph){
  float a=atan(r.y,r.x)+ph;
  float e=.42+.28*smoothstep(-.3,.9,-r.y);
  e+=1.1*pow(max(0.,sin(a*2.)),10.)+.6*pow(max(0.,sin(a*3.+1.3)),18.);
  e*=1.-.85*pow(max(0.,sin(a*4.+2.1)),40.)-.7*pow(max(0.,sin(a*7.+.6)),60.);
  e*=.6+.4*r.z;
  return e;
}
vec3 spectrum(float x){ return clamp(abs(fract(x+vec3(0.,.33,.67))*6.-3.)-1.,0.,1.); }
void main(){
  vec2 uv=vec2(gl_FragCoord.x/R.x, 1.0-gl_FragCoord.y/R.y);
  vec2 p=vec2(${PLATED_BOX.x0.toFixed(1)}+uv.x*${PLATED_BOX.w.toFixed(1)}, ${PLATED_BOX.y0.toFixed(1)}+uv.y*${PLATED_BOX.h.toFixed(1)});

  float db=sdRB(p,BAR.xy,BAR.zw,bR);
  float sh=sdRB(p-vec2(0.,24.),BAR.xy,BAR.zw-vec2(10.,0.),bR);
  float fadeX=smoothstep(0.0,0.08,uv.x)*smoothstep(1.0,0.92,uv.x);
  float fadeY=smoothstep(0.0,0.10,uv.y)*smoothstep(1.0,0.90,uv.y);
  float shA=.62*exp(-max(sh,0.)/26.)*fadeX*fadeY;

  float trayMask=smoothstep(1.,-1.,db);
  vec3 bc=vec3(.058,.056,.054)+vec3(.022,.020,.018)*smoothstep(BAR.y+BAR.w,BAR.y-BAR.w,p.y);
  if(db<1.5){
    bc+=(n1(p.y*1.7+floor(p.x*.02)*13.)-.5)*.006;
    float edge=smoothstep(1.5,0.,abs(db+.5));
    float top=smoothstep(BAR.y+BAR.w*.2,BAR.y-BAR.w,p.y);
    bc+=edge*vec3(1.0,0.95,0.88)*(.06+.17*top);
    bc*=1.-.35*smoothstep(-14.,0.,db)*(1.-top);
    float dp0=sdRB(p,P.xy,P.zw,pR);
    bc+=vec3(.88,.82,.72)*.055*exp(-max(dp0,0.)/16.);
  }

  // Chrome plate (warmed slightly toward Avernus silver-gold steel)
  float d=sdRB(p,P.xy,P.zw,pR);
  {
    vec2 q=(p-P.xy)/P.zw; float ang=atan(q.y,q.x)/6.2831;
    float halo=exp(-max(d,0.)/5.)*smoothstep(-2.,1.,d)*spec;
    bc+=mix(vec3(1.),spectrum(ang*2.+tm*.35+env*.6),.75)*halo*.34;
  }
  float dps=sdRB(p-vec2(0.,6.),P.xy,P.zw,pR);
  bc*=1.-.45*exp(-max(dps,0.)/7.)*step(0.,d);

  vec3 col=bc;
  if(d<1.5){
    vec2 e=vec2(.75,0.);
    vec2 g=normalize(vec2(sdRB(p+e.xy,P.xy,P.zw,pR)-sdRB(p-e.xy,P.xy,P.zw,pR), sdRB(p+e.yx,P.xy,P.zw,pR)-sdRB(p-e.yx,P.xy,P.zw,pR))+1e-5);
    float bw=11.; float x=clamp(-d/bw,0.,1.);
    float u=1.-x; float s=u/max(sqrt(1.-u*u),.08);
    vec3 n=normalize(vec3(g*s*.9,1.));
    vec2 fq=(p-P.xy)/P.zw; n=normalize(n+vec3(fq*.18*x,0.));
    vec3 r=reflect(vec3(0.,0.,-1.),n);
    float ph=env+hx*.6*ha;
    float disp=(.03+.07*spec)*(1.-x);
    vec3 c=vec3(envL(r,ph-disp),envL(r,ph),envL(r,ph+disp));
    float rimMask=smoothstep(.98,.55,x);
    vec3 face=vec3(.18,.175,.17)+vec3(.105,.102,.098)*(.5+.5*sin(fq.x*1.6+ph*1.4+fq.y*.8));
    face+=(n1(p.y*2.3+floor(p.x*.01)*7.)-.5)*.018;
    face+=vec3(.25,.24,.22)*exp(-sq((fq.x+.35*sin(ph*1.2))*1.6)-sq((fq.y+.55)*2.2));
    vec3 m=mix(face,c*vec3(1.0,.96,.88),rimMask);
    m+=vec3(1.)*smoothstep(1.6,0.,-d)*.35;
    m*=1.-.25*exp(-sq((-d-bw)/2.));
    m+=flash*.12*rimMask;
    col=mix(m,col,smoothstep(-.8,.8,d));
  }

  col=pow(max(col,0.),vec3(.97));
  col+=(fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*1.6;
  float plateMask=smoothstep(.8,-.8,d);
  float solidMask=max(trayMask,plateMask);
  float outA=clamp(solidMask+(1.-solidMask)*shA,0.,1.);
  vec3 outRgb=col*solidMask;
  o=vec4(clamp(outRgb,0.,1.),outA);
}`;

const loadSvgImage = (d) =>
  new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="#ffffff" width="256" height="256"><path d="${d}"/></svg>`;
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
  });

let cachedIconImages = null;
function loadAllIcons() {
  if (!cachedIconImages) {
    cachedIconImages = (async () => {
      const map = {};
      for (const k of Object.keys(ICONS)) {
        map[k] = await loadSvgImage(ICONS[k]);
      }
      return map;
    })();
  }
  return cachedIconImages;
}

export function initPlatedTabBar(host, { tabs, dotTab = 2, onSelect } = {}) {
  if (!host || !Array.isArray(tabs) || tabs.length !== 5) return null;

  host.innerHTML = `
    <div class="plated-bar__wrap">
      <div class="plated-bar__fit">
        <canvas class="plated-bar__gl" role="img" aria-label="Chromowany pasek kategorii Kompendium Darkonu"></canvas>
        <canvas class="plated-bar__ov" aria-hidden="true"></canvas>
        <div class="plated-bar__grain" aria-hidden="true"></div>
        <nav class="plated-bar__nav" aria-label="Kategorie akt Kompendium">
          ${tabs.map((t, i) => `
            <button
              type="button"
              class="plated-bar__tab"
              style="left:${slotX(i) - SLOT / 2 - PLATED_BOX.x0}px;top:${486 - PLATED_BOX.y0}px"
              aria-label="${t.fullLabel || t.label} (${t.count ?? 0})"
              aria-current="${i === 0 ? 'page' : 'false'}"
            ></button>
          `).join('')}
        </nav>
      </div>
      <div class="plated-bar__captions" aria-hidden="true">
        ${tabs.map((t, i) => `
          <button type="button" class="plated-bar__cap${i === 0 ? ' is-active' : ''}" data-cap-idx="${i}">
            <span class="plated-bar__cap-name">${t.label}</span>
            <span class="plated-bar__cap-count">${t.count ?? ''}</span>
          </button>
        `).join('')}
      </div>
    </div>
  `;

  const fitEl = host.querySelector('.plated-bar__fit');
  const glCanvas = host.querySelector('.plated-bar__gl');
  const ovCanvas = host.querySelector('.plated-bar__ov');
  const navEl = host.querySelector('.plated-bar__nav');
  const buttons = [...host.querySelectorAll('.plated-bar__tab')];
  const capBtns = [...host.querySelectorAll('.plated-bar__cap')];

  const gl = glCanvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
  const ox = ovCanvas.getContext('2d');

  const clock = createClock();
  const sim = createSim(clock, tabs.length);

  let pr = null, vb = null, vs = null, fs = null, u = null;
  if (gl) {
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'plated shader');
      return sh;
    };
    vs = compile(gl.VERTEX_SHADER, VS);
    fs = compile(gl.FRAGMENT_SHADER, FS);
    pr = gl.createProgram();
    gl.attachShader(pr, vs);
    gl.attachShader(pr, fs);
    gl.linkProgram(pr);
    gl.useProgram(pr);
    vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const al = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(al);
    gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pr, n);
    u = {
      R: U('R'), tm: U('tm'), env: U('env'), spec: U('spec'), flash: U('flash'), hx: U('hx'), ha: U('ha'),
      P: U('P'), pR: U('pR'), BAR: U('BAR'), bR: U('bR'),
    };
  }

  let scale = 0.72;
  let q = 1;
  const fit = () => {
    const availW = host.clientWidth || Math.min(640, window.innerWidth - 32);
    scale = Math.min(0.76, availW / 580);
    const cssW = Math.round(PLATED_BOX.w * scale);
    const cssH = Math.round(PLATED_BOX.h * scale);
    fitEl.style.width = `${cssW}px`;
    fitEl.style.height = `${cssH}px`;
    navEl.style.transform = `scale(${scale})`;
    const dpr = window.devicePixelRatio || 1;
    q = Math.min(2, scale * dpr);
    const pw = Math.max(2, Math.round(PLATED_BOX.w * q));
    const ph = Math.max(2, Math.round(PLATED_BOX.h * q));
    glCanvas.width = pw;
    glCanvas.height = ph;
    ovCanvas.width = pw;
    ovCanvas.height = ph;
  };
  fit();
  window.addEventListener('resize', fit);

  let iconImgs = {};
  const draw = () => {
    const p = plateOf(sim);
    if (gl && pr && u) {
      gl.useProgram(pr);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.R, glCanvas.width, glCanvas.height);
      gl.uniform1f(u.tm, sim.clock);
      gl.uniform1f(u.env, sim.envOff);
      gl.uniform1f(u.spec, cl(sim.spec.x + p.st * 2.2));
      gl.uniform1f(u.flash, sim.flash);
      gl.uniform1f(u.hx, sim.hov.x > 0 ? (sim.hov.x - p.cx) / 60 : 0);
      gl.uniform1f(u.ha, sim.hovA.x);
      gl.uniform4f(u.P, p.cx, BY, p.hw, p.hh);
      gl.uniform1f(u.pR, p.r);
      gl.uniform4f(u.BAR, 540, BY, BW / 2, BH / 2);
      gl.uniform1f(u.bR, BR);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    if (ox) {
      ox.setTransform(q, 0, 0, q, 0, 0);
      ox.clearRect(0, 0, PLATED_BOX.w, PLATED_BOX.h);
      tabs.forEach((tab, i) => {
        const x = slotX(i);
        const lx = x - PLATED_BOX.x0;
        const ly = BY - PLATED_BOX.y0;
        const k = cl(sim.icon[i].x);
        const over = cl(1 - Math.abs(x - p.cx) / (p.hw + 20));
        const hv = i === sim.hoverIdx && i !== sim.active ? 1 : 0;
        const size = 32 * (1 - p.pz * 0.06 * k);
        const regImg = iconImgs[tab.icon];
        const fillImg = iconImgs[`${tab.icon}-fill`];
        if (regImg) {
          ox.globalAlpha = (1 - over) * (0.44 + 0.3 * hv);
          ox.drawImage(regImg, lx - 16, ly - 16, 32, 32);
        }
        if (fillImg) {
          ox.globalAlpha = over * (0.55 + 0.45 * k);
          ox.drawImage(fillImg, lx - size / 2, ly - size / 2, size, size);
        }
        if (i === dotTab) {
          ox.globalAlpha = 1;
          ox.fillStyle = '#c9a468';
          ox.beginPath();
          ox.arc(lx + 12, ly - 12, 4, 0, Math.PI * 2);
          ox.fill();
        }
      });
      ox.globalAlpha = 1;
    }
  };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const settle = () => {
    for (const k of [sim.L, sim.R, sim.press, sim.spec, sim.hov, sim.hovA, ...sim.icon]) {
      k.x = k.t;
      k.v = 0;
    }
  };

  const syncUi = (idx) => {
    buttons.forEach((b, j) => b.setAttribute('aria-current', j === idx ? 'page' : 'false'));
    capBtns.forEach((c, j) => c.classList.toggle('is-active', j === idx));
  };

  const selectSlot = (i, notify = true) => {
    if (i < 0 || i >= tabs.length) return;
    sim.go(i);
    syncUi(i);
    if (reduced) {
      settle();
      draw();
    }
    if (notify) onSelect?.(tabs[i].id, i);
  };

  buttons.forEach((b, i) => b.addEventListener('click', () => selectSlot(i, true)));
  capBtns.forEach((c, i) => c.addEventListener('click', () => selectSlot(i, true)));

  const toStage = (e) => {
    const r = fitEl.getBoundingClientRect();
    const kx = r.width / PLATED_BOX.w;
    const ky = r.height / PLATED_BOX.h;
    return [PLATED_BOX.x0 + (e.clientX - r.left) / kx, PLATED_BOX.y0 + (e.clientY - r.top) / ky];
  };

  fitEl.addEventListener('pointermove', (e) => {
    const [x, y] = toStage(e);
    sim.setHover(x, y, true);
    capBtns.forEach((c, j) => c.classList.toggle('is-hover', j === sim.hoverIdx));
    if (reduced) { settle(); draw(); }
  });
  fitEl.addEventListener('pointerleave', () => {
    sim.setHover(0, 0, false);
    capBtns.forEach((c) => c.classList.remove('is-hover'));
    if (reduced) { settle(); draw(); }
  });

  let raf = 0;
  let last = 0;
  let disposed = false;

  loadAllIcons().then((imgs) => {
    if (disposed) return;
    iconImgs = imgs;
    fit();
    draw();
    if (reduced) return;
    const t0 = performance.now();
    const loop = (now) => {
      if (disposed) return;
      const to = Math.max(last, now - t0);
      clock.advance(to);
      const dt = Math.min(0.033, (to - last) / 1000);
      last = to;
      // Only step and draw WebGL/2D when visible inside #compendium!
      if (host.offsetParent !== null) {
        if (glCanvas.width < 10) fit();
        sim.step(dt);
        draw();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  });

  const api = {
    setCategory(id) {
      const idx = tabs.findIndex((t) => t.id === id);
      if (idx >= 0) selectSlot(idx, false);
    },
    refreshLayout() {
      fit();
      draw();
    },
    get state() {
      return { active: sim.active, plate: plateOf(sim), spec: sim.spec.x, hover: sim.hoverIdx };
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fit);
      if (gl && pr) {
        gl.deleteBuffer(vb);
        gl.deleteProgram(pr);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      }
    },
  };
  window.__platedBar = api;
  return api;
}
