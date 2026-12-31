const BASE_CSS = ':host{all:initial;display:block;--vui-rem:16px;-webkit-text-size-adjust:100%}:host([hidden]){display:none}'
  + ':host([component]){max-width:var(--vui-max-width,420px)}';
/* Inherited properties that would otherwise leak in from the host page (host rules like `*{letter-spacing:…}` beat :host rules).
   Declared on <body> first, so any theme `body{…}` rule (later in the cascade, same specificity) still wins — 1:1 with the original page. */
const ISOLATE_CSS = 'body{letter-spacing:initial;word-spacing:initial;text-transform:initial;text-indent:initial;text-align:initial;text-align-last:initial;text-shadow:initial;white-space:initial;line-height:initial;font:initial;color:initial;direction:initial;cursor:initial;visibility:initial;hyphens:initial;word-break:initial;overflow-wrap:initial;list-style:initial;quotes:initial;tab-size:initial;font-kerning:initial;text-rendering:initial;font-feature-settings:initial;font-variation-settings:initial;writing-mode:initial;text-orientation:initial;-webkit-text-size-adjust:100%;-webkit-font-smoothing:initial;-webkit-text-fill-color:initial;caret-color:initial;accent-color:initial;color-scheme:initial}';
const FIX_CSS = [
  'body{overflow-x:clip!important;overflow-y:visible!important}',
  'body.vui-embed{min-height:0!important;height:auto!important;margin:0!important}',
  'body.vui-embed:not(.vui-page){background:transparent!important;background-image:none!important}',
  'body.vui-embed:not(.vui-page)::before,body.vui-embed:not(.vui-page)::after{display:none!important}',
  'body.vui-embed #lab-panels>.tab-panel{grid-auto-rows:auto!important;align-items:start!important}',
  'body.vui-embed #lab-panels>.tab-panel>article{min-height:0!important;height:auto!important}',
  'body.vui-embed main#lab-panels{padding:0!important;margin:0!important;max-width:none!important;min-height:0!important;width:auto!important}',
  'body.vui-embed #lab-panels>.tab-panel{gap:0!important;padding:0!important;margin:0!important;grid-template-columns:minmax(0,1fr)!important;column-count:1!important;columns:auto!important}',
  'body.vui-embed #lab-panels>.tab-panel>article{grid-column:1/-1!important;width:auto!important;max-width:none!important;margin:0!important}',
  ':host([component]:not([page])){background:transparent!important}',
  'body.vui-bare .spec-name,body.vui-bare .spec-try,body.vui-bare .spec-use{display:none!important}',
  'body.vui-bare article{background:none!important;border:0!important;padding:0!important;box-shadow:none!important;outline:0!important;clip-path:none!important;filter:none!important;min-height:0!important}',
  'body.vui-bare article::before,body.vui-bare article::after{display:none!important}',
  /* High-specificity theme selectors can otherwise reintroduce page chrome on the bare specimen surface. */
  ':host body.vui-bare:not(.vui-page){background:transparent!important;background-image:none!important}',
  ':host body.vui-bare:not(.vui-page)::before,:host body.vui-bare:not(.vui-page)::after{content:none!important;display:none!important}',
  ':host body.vui-bare main{background:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important}',
  ':host body.vui-bare main article{background:transparent!important;background-image:none!important;border:0!important;padding:0!important;box-shadow:none!important;outline:0!important;clip-path:none!important;filter:none!important;min-height:0!important}',
  ':host body.vui-bare main article::before,:host body.vui-bare main article::after{content:none!important;display:none!important}',
  ':host body.vui-bare main .s{background:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important;outline:0!important;border-radius:0!important;padding:0!important;margin:0!important}',
  'body.vui-bare article{display:block!important;grid-template-rows:none!important;grid-template-areas:none!important}',
  'body.vui-bare .spec-display{grid-area:auto!important;grid-row:auto!important;grid-column:auto!important}',
  'body.vui-bare .spec-display{padding:0!important;margin:0!important}',
  'body.vui-bare .s{border:0!important;background:none!important;box-shadow:none!important;margin:0!important}',
  /* theme-picker chips: keep every ancestor selector matching, but remove all of the page's boxes (id repeated to out-rank any theme rule) */
  'body#vui-chip#vui-chip#vui-chip *:not(button):not(style){all:unset!important;display:contents!important}',
  'body#vui-chip#vui-chip#vui-chip *:not(button)::before,body#vui-chip#vui-chip#vui-chip *:not(button)::after{content:none!important;display:none!important}',
  'body#vui-chip#vui-chip#vui-chip small:not(button):not(style),body#vui-chip#vui-chip#vui-chip [hidden]:not(button):not(style){display:none!important}',
  'body#vui-chip{display:block!important;background:transparent!important;margin:0!important}',
  'body.vui-chip::before,body.vui-chip::after{display:none!important}',
  'body.vui-chip button{zoom:1.5}',
].join('\n');

const hasConstructable = typeof CSSStyleSheet !== 'undefined' && 'replaceSync' in CSSStyleSheet.prototype && 'adoptedStyleSheets' in Document.prototype;
const sheetCache = new Map();
function makeSheet(text) { if (!hasConstructable) return null; const s = new CSSStyleSheet(); s.replaceSync(text); return s; }
const BASE_SHEET = makeSheet(BASE_CSS + '\n' + ISOLATE_CSS), FIX_SHEET = makeSheet(FIX_CSS);

const themeLoads = new Map();
function loadTheme(id) {
  const theme = getTheme(id);
  if (themeLoads.has(theme.id)) return themeLoads.get(theme.id);
  const p = (async () => {
    ensureFonts(theme);
    let text = INLINE_CSS[theme.id];
    let href = null;
    if (text == null) {
      href = cfg.themeBase + theme.id + '.css';
      try { const r = await fetch(href); if (!r.ok) throw new Error(r.status); text = await r.text(); } catch (e) { text = null; }
    }
    if (theme.doc) await ensureDocCss(theme);
    return { theme, text, href, sheet: text != null ? makeSheet(text) : null };
  })();
  themeLoads.set(theme.id, p);
  p.catch(() => themeLoads.delete(theme.id));
  return p;
}
const fontLinks = new Set();
function ensureFonts(theme) {
  if (!cfg.fonts || typeof document === 'undefined') return;
  (theme.fonts || []).forEach(h => {
    if (fontLinks.has(h)) return; fontLinks.add(h);
    if (!document.querySelector('link[href="' + h + '"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; l.dataset.vui = 'font'; document.head.append(l); }
  });
}
const docCss = new Map();
function ensureDocCss(theme) {
  if (docCss.has(theme.id)) return docCss.get(theme.id);
  const p = (async () => {
    let text = INLINE_DOC_CSS[theme.id];
    if (text == null) { try { const r = await fetch(cfg.themeBase + theme.id + '.doc.css'); text = r.ok ? await r.text() : ''; } catch (e) { text = ''; } }
    if (text) { const st = document.createElement('style'); st.dataset.vui = 'doc:' + theme.id; st.textContent = text; document.head.append(st); }
  })();
  docCss.set(theme.id, p); return p;
}
const fontsReady = () => (document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve());

/** Attach theme styles to a shadow root. Resolves once everything (incl. <link> fallbacks) has been applied. */
async function applyStyles(shadow, loaded) {
  shadow.querySelectorAll('[data-vui-style]').forEach(n => n.remove());
  if (loaded.sheet && BASE_SHEET) { shadow.adoptedStyleSheets = [BASE_SHEET, loaded.sheet, FIX_SHEET]; return; }
  const mk = txt => { const s = document.createElement('style'); s.dataset.vuiStyle = ''; s.textContent = txt; return s; };
  const frag = document.createDocumentFragment();
  frag.append(mk(BASE_CSS + '\n' + ISOLATE_CSS));
  let pending = null;
  if (loaded.text != null) frag.append(mk(loaded.text));
  else { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = loaded.href; l.dataset.vuiStyle = ''; pending = new Promise(r => { l.onload = l.onerror = r; }); frag.append(l); }
  frag.append(mk(FIX_CSS));
  shadow.prepend(frag);
  if (pending) await pending;
}

/* ───────────────────────── per-mount scope: scoped timers / listeners / document ───────────────────────── */
function makeScope(shadow, getBody, host) {
  const raf = new Set(), tmo = new Set(), itv = new Set(), wl = [];
  const W = window;
  const rAF = cb => { const id = W.requestAnimationFrame(t => { raf.delete(id); cb(t); }); raf.add(id); return id; };
  const cAF = id => { raf.delete(id); W.cancelAnimationFrame(id); };
  const sT = (cb, ms, ...a) => { const id = W.setTimeout(() => { tmo.delete(id); cb(...a); }, ms); tmo.add(id); return id; };
  const cT = id => { tmo.delete(id); W.clearTimeout(id); };
  const sI = (cb, ms, ...a) => { const id = W.setInterval(cb, ms, ...a); itv.add(id); return id; };
  const cI = id => { itv.delete(id); W.clearInterval(id); };
  const aL = (t, f, o) => { W.addEventListener(t, f, o); wl.push([t, f, o]); };
  const rL = (t, f, o) => { W.removeEventListener(t, f, o); };
  const win = new Proxy(W, {
    get(t, k) {
      switch (k) { case 'addEventListener': return aL; case 'removeEventListener': return rL; case 'requestAnimationFrame': return rAF; case 'cancelAnimationFrame': return cAF;
        case 'setTimeout': return sT; case 'clearTimeout': return cT; case 'setInterval': return sI; case 'clearInterval': return cI; }
      const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    },
  });
  const doc = new Proxy(document, {
    get(t, k) {
      switch (k) {
        case 'getElementById': return id => shadow.getElementById(id);
        case 'querySelector': case 'querySelectorAll': return s => shadow[k](s);
        case 'body': return getBody();
        case 'documentElement': return host;
        case 'activeElement': return shadow.activeElement;
        case 'addEventListener': case 'removeEventListener': return (...a) => shadow[k](...a);
      }
      const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    },
  });
  return {
    args: [win, doc, rAF, cAF, sT, cT, sI, cI, aL, rL],
    destroy() { raf.forEach(id => W.cancelAnimationFrame(id)); tmo.forEach(id => W.clearTimeout(id)); itv.forEach(id => W.clearInterval(id)); wl.forEach(([t, f, o]) => W.removeEventListener(t, f, o)); raf.clear(); tmo.clear(); itv.clear(); wl.length = 0; },
  };
}

/* ───────────────────────── specimen rendering (card markup is verbatim from the original `add()`) ───────────────────────── */
