/*!
 * Vengrath Interface Kit — "Vengrath UI" (package: vengrath-ui, global: VengrathUI)
 * v@@VERSION@@ — 63 interactive UI specimens × @@THEME_COUNT@@ themes, 1:1 with the original theme pages.
 * Source template assembled from core modules and self-contained theme modules. Do not edit generated bundles by hand.
 */
/* NOTE: intentionally not "use strict": the specimen initialisers are verbatim copies of the originals. */
const VERSION = '@@VERSION@@';
const SCRIPT_URL = @@SCRIPT_URL@@;

/* ───────────────────────── helpers shared by every specimen initialiser (verbatim from the originals) ───────────────────────── */
@@UTILS@@
@@HELPERS@@

/* ───────────────────────── generated data ───────────────────────── */
@@DATA@@

/* ───────────────────────── configuration ───────────────────────── */
@@CONFIG@@
@@REGISTRY@@
@@LIFECYCLE@@
const cardHtml = sp => `<section class="spec-name"><h2>${sp.name}</h2></section><section class="spec-try"><p><b>Try:</b> ${sp.how}</p></section><section class="spec-display"><div class="s">${sp.html}</div></section><section class="spec-use"><p><b>Use it:</b> ${sp.why}</p></section>`;
function makeCard(sp) { const a = document.createElement('article'); a.innerHTML = cardHtml(sp); return a; }
function initCard(a, sp, scope, theme) {
  if (!sp.init) return;
  try { sp.init(...scope.args)($(a, '.s')); }
  catch (error) {
    console.error('Specimen initializer failed:', sp.name, error);
    a.dataset.initError = 'true';
    if (!(theme.quiet || ['Pagination']).includes(sp.name)) {
      const note = document.createElement('p'); note.className = 'spec-init-note';
      note.textContent = 'Static specimen shown; its interactive behavior could not initialize.';
      $(a, '.spec-display').append(note);
    }
  }
}
function wireHashLinks(shadow) {
  shadow.addEventListener('click', e => {
    if (cfg.hashLinks === 'allow') return;
    const a = e.composedPath().find(n => n && n.tagName === 'A');
    if (!a) return;
    const h = a.getAttribute('href');
    if (h && h[0] === '#') { e.preventDefault(); const t = h.length > 1 && shadow.getElementById(h.slice(1)); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start' }); }
  });
}
const makeBody = cls => { const b = document.createElement('body'); if (cls) b.className = cls; return b; };

/* ───────────────────────── <vengrath-ui> — one specimen ───────────────────────── */
const BaseEl = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
let uid = 0;

class VengrathElement extends BaseEl {
  static get observedAttributes() { return ['component', 'theme', 'height', 'page']; }
  constructor() { super(); this._shadow = this.attachShadow({ mode: 'open' }); this._token = 0; this._scope = null; this.ready = Promise.resolve(this); }
  connectedCallback() { if (!this.hasAttribute('theme')) listeners.add(this); wireOnce(this); this._render(); }
  disconnectedCallback() { listeners.delete(this); this._teardown(); }
  attributeChangedCallback(n, o, v) { if (this.isConnected && o !== v) this._render(); }
  get theme() { return this.getAttribute('theme') || cfg.defaultTheme; } set theme(v) { v == null ? this.removeAttribute('theme') : this.setAttribute('theme', v); }
  get component() { return this.getAttribute('component'); } set component(v) { this.setAttribute('component', v); }
  /** The specimen's interactive stage (`.s`) — query inside it to read state or attach your own listeners. */
  get stage() { return this._shadow.querySelector('.s'); }
  _teardown() { if (this._scope) { this._scope.destroy(); this._scope = null; } }
  _render() {
    const token = ++this._token;
    this._teardown();
    this.ready = (async () => {
      const name = this.getAttribute('component');
      if (!name) { this._shadow.replaceChildren(); return this; }
      const theme = getTheme(this.theme), base = findSpec(name), sp = specFor(theme, base);
      const loaded = await loadTheme(theme.id);
      await fontsReady();
      if (token !== this._token) return this;
      const shadow = this._shadow;
      shadow.replaceChildren();
      await applyStyles(shadow, loaded);
      if (token !== this._token) return this;
      const body = makeBody('vui-embed vui-bare' + (this.hasAttribute('page') ? ' vui-page' : ''));
      const gid = sp.group;
      body.innerHTML = `<div hidden aria-hidden="true"><input type="radio" class="archive-tab-radio" name="archive-section" id="tab-${gid}" value="${gid}" checked></div><main id="lab-panels"><section class="tab-panel" id="panel-${gid}" aria-label="${(GROUPS.find(g => g[0] === gid) || [])[1] || ''}"></section></main>`;
      shadow.append(body);
      const card = makeCard(sp);
      $(body, '.tab-panel').append(card);
      const h = this.getAttribute('height'); if (h) $(card, '.s').style.height = /^\d+$/.test(h) ? h + 'px' : h;
      const scope = this._scope = makeScope(shadow, () => body, this);
      initCard(card, sp, scope, theme);
      this.dispatchEvent(new CustomEvent('vui-ready', { detail: { component: sp.name, theme: theme.id }, bubbles: true, composed: true }));
      return this;
    })();
    this.ready.catch(e => console.error(e));
  }
}
const wired = new WeakSet();
function wireOnce(el) { if (wired.has(el)) return; wired.add(el); wireHashLinks(el._shadow); }

/* ───────────────────────── <vengrath-gallery> — the full themed page (hero, tabs, search, all specimens) ───────────────────────── */
class VengrathGallery extends BaseEl {
  static get observedAttributes() { return ['theme', 'tab', 'query', 'chrome']; }
  constructor() { super(); this._shadow = this.attachShadow({ mode: 'open' }); this._token = 0; this._scope = null; this._api = null; this.ready = Promise.resolve(this); }
  connectedCallback() { if (!this.hasAttribute('theme')) listeners.add(this); wireOnce(this); this._render(); }
  disconnectedCallback() { listeners.delete(this); this._teardown(); }
  attributeChangedCallback(n, o, v) {
    if (!this.isConnected || o === v) return;
    if (n === 'theme' || n === 'chrome') this._render();
    else if (this._api) { if (n === 'tab') this._api.setTab(v); else this._api.setQuery(v || ''); }
  }
  get theme() { return this.getAttribute('theme') || cfg.defaultTheme; } set theme(v) { v == null ? this.removeAttribute('theme') : this.setAttribute('theme', v); }
  get tab() { return this._api ? this._api.getTab() : this.getAttribute('tab'); } set tab(v) { this.setAttribute('tab', v); }
  get query() { return this._api ? this._api.getQuery() : (this.getAttribute('query') || ''); } set query(v) { this.setAttribute('query', v || ''); }
  _teardown() { if (this._scope) { this._scope.destroy(); this._scope = null; } this._api = null; }
  _render() {
    const token = ++this._token;
    const keep = this._api ? { tab: this._api.getTab(), query: this._api.getQuery() } : { tab: this.getAttribute('tab'), query: this.getAttribute('query') || '' };
    this._teardown();
    this.ready = (async () => {
      const theme = getTheme(this.theme);
      const loaded = await loadTheme(theme.id);
      await fontsReady();
      if (token !== this._token) return this;
      const shadow = this._shadow;
      shadow.replaceChildren();
      await applyStyles(shadow, loaded);
      if (token !== this._token) return this;
      const body = makeBody(this.getAttribute('chrome') === 'none' ? 'vui-gallery vui-nochrome' : 'vui-gallery');
      body.innerHTML = this.getAttribute('chrome') === 'none' ? '<nav class="lab-tabs" id="lab-tabs" role="tablist" aria-label="Specimen collections"></nav><main id="lab-panels"></main>' : theme.chrome.html;
      shadow.append(body);
      const scope = this._scope = makeScope(shadow, () => body, this);
      this._api = buildGallery(shadow, body, theme, scope, this, keep);
      if (this.getAttribute('chrome') !== 'none') runChrome(theme, scope, body);
      this.dispatchEvent(new CustomEvent('vui-ready', { detail: { theme: theme.id }, bubbles: true, composed: true }));
      return this;
    })();
    this.ready.catch(e => console.error(e));
  }
}

function runChrome(theme, scope, body) {
  (CHROME[theme.id] || []).forEach(fn => { try { fn(...scope.args); } catch (e) { console.error('Theme decoration failed (' + theme.id + '):', e); } });
}

/** Faithful port of the original page script: tabs, panels, global search, specimen registration, integrity pass. */
function buildGallery(shadow, body, theme, scope, host, keep) {
  const tabList = $(body, '#lab-tabs'), M = $(body, '#lab-panels'), panels = {};
  const specs = specsFor(theme);
  GROUPS.forEach(([id, label, description], index) => {
    const input = document.createElement('input');
    input.type = 'radio'; input.name = 'archive-section'; input.id = 'tab-' + id;
    input.value = id; input.checked = index === 0;
    input.className = 'archive-tab-radio';
    const labelEl = document.createElement('label');
    labelEl.htmlFor = input.id; labelEl.className = 'archive-tab-label';
    const n = specs.filter(s => s.group === id).length;
    labelEl.innerHTML = label + ' <span class="tab-count">' + n + '</span>';
    tabList.append(input, labelEl);
    const panel = document.createElement('section');
    panel.className = 'tab-panel'; panel.id = 'panel-' + id; panel.setAttribute('aria-label', label);
    const intro = document.createElement('p'); intro.className = 'tab-intro';
    intro.innerHTML = '<strong>' + label + '</strong> · ' + description + ' <span>(' + n + ' specimens)</span>';
    panel.append(intro); M.append(panel); panels[id] = panel;
  });
  // One global search control sits alongside the category tabs.
  const searchDock = document.createElement('div');
  searchDock.className = 'archive-global-search';
  searchDock.innerHTML = '<div class="morph-search" data-open="false"><button type="button" class="archive-search-open" aria-label="Open global search">⌕</button><input type="search" aria-label="Search all UI elements" placeholder="Search every element…" autocomplete="off"><button type="button" class="close" aria-label="Clear search and close" style="display:none">×</button></div><span class="archive-search-status" role="status" aria-live="polite"></span>';
  tabList.append(searchDock);
  const globalSearch = $(searchDock, '.morph-search'), globalSearchInput = $(searchDock, 'input'), globalSearchButtons = $$(globalSearch, 'button'), globalSearchStatus = $(searchDock, '.archive-search-status');
  const allSpecimenCards = () => $$(M, 'article');
  const runGlobalSearch = () => {
    const query = globalSearchInput.value.trim().toLocaleLowerCase();
    const active = !!query;
    body.classList.toggle('archive-searching', active);
    searchDock.dataset.active = String(active);
    let count = 0;
    GROUPS.forEach(([id]) => {
      const panel = panels[id];
      $$(panel, 'article').forEach(card => {
        const match = card.textContent.toLocaleLowerCase().includes(query);
        card.classList.toggle('archive-search-match', active && match);
        if (active && match) count++;
      });
      panel.classList.toggle('archive-search-visible', active && count > 0 && $$(panel, 'article.archive-search-match').length > 0);
    });
    let empty = $(M, '.archive-search-empty');
    if (active) {
      if (!empty) { empty = document.createElement('div'); empty.className = 'archive-search-empty'; empty.textContent = 'No elements found. Try another search term.'; M.append(empty); }
      empty.hidden = count > 0;
      globalSearchStatus.textContent = count + ' element' + (count === 1 ? '' : 's') + ' found';
    } else {
      if (empty) empty.remove();
      globalSearchStatus.textContent = '';
      allSpecimenCards().forEach(card => card.classList.remove('archive-search-match'));
      $$(M, '.tab-panel').forEach(panel => panel.classList.remove('archive-search-visible'));
    }
  };
  const openGlobalSearch = () => { globalSearch.dataset.open = 'true'; globalSearchButtons[1].style.display = 'block'; globalSearchInput.focus(); };
  const closeGlobalSearch = () => { globalSearchInput.value = ''; runGlobalSearch(); globalSearch.dataset.open = 'false'; globalSearchButtons[1].style.display = 'none'; globalSearchButtons[0].focus(); };
  on(globalSearchButtons[0], 'click', openGlobalSearch);
  on(globalSearchButtons[1], 'click', closeGlobalSearch);
  on(globalSearchInput, 'input', runGlobalSearch);
  on(globalSearchInput, 'keydown', event => { if (event.key === 'Escape') { event.preventDefault(); closeGlobalSearch(); } });

  // Attach before registering specimens: several initialisers measure layout.
  specs.forEach(sp => { const a = makeCard(sp); panels[sp.group].append(a); initCard(a, sp, scope, theme); });

  // Final archive integrity pass: tab visibility and counts derive from rendered cards.
  const tabInputs = $$(body, '#lab-tabs input[type="radio"]');
  const syncArchivePanels = () => {
    GROUPS.forEach(([id, label]) => {
      const panel = panels[id], input = body.querySelector('#tab-' + id), selected = !!input && input.checked;
      panel.hidden = !selected;
      if (input) { input.setAttribute('aria-controls', panel.id); input.setAttribute('aria-checked', String(selected)); }
      panel.setAttribute('aria-hidden', String(!selected));
      const actual = panel.querySelectorAll(':scope > article').length;
      const tabLabel = tabList.querySelector('label[for="tab-' + id + '"]'), count = tabLabel && tabLabel.querySelector('.tab-count');
      if (count) count.textContent = String(actual);
      const intro = panel.querySelector('.tab-intro span'); if (intro) intro.textContent = '(' + actual + ' specimens)';
    });
  };
  const emit = () => host.dispatchEvent(new CustomEvent('vui-state', { detail: { tab: api.getTab(), query: api.getQuery() }, bubbles: true, composed: true }));
  tabInputs.forEach(input => input.addEventListener('change', () => { syncArchivePanels(); emit(); }));
  on(globalSearchInput, 'input', emit);
  syncArchivePanels();

  const api = {
    getTab: () => (tabInputs.find(r => r.checked) || {}).value,
    getQuery: () => globalSearchInput.value,
    setTab(id) { const r = tabInputs.find(x => x.value === id); if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } },
    setQuery(q) {
      if (globalSearchInput.value === q) return;
      globalSearchInput.value = q; globalSearch.dataset.open = String(!!q);
      globalSearchButtons[1].style.display = q ? 'block' : 'none';
      globalSearchInput.dispatchEvent(new Event('input'));
    },
  };
  if (keep && keep.tab) api.setTab(keep.tab);
  if (keep && keep.query) api.setQuery(keep.query);
  return api;
}

/* ───────────────────────── <vengrath-theme-chip> / <vengrath-theme-picker> — the index.html switcher ───────────────────────── */
class VengrathChip extends BaseEl {
  static get observedAttributes() { return ['theme', 'label', 'pressed']; }
  constructor() { super(); this._shadow = this.attachShadow({ mode: 'open' }); this._token = 0; }
  connectedCallback() { this._render(); }
  attributeChangedCallback(n, o, v) { if (this.isConnected && o !== v) { if (n === 'pressed') this._press(); else this._render(); } }
  _press() { const b = this._shadow.querySelector('button'); if (b) b.setAttribute('aria-pressed', String(this.hasAttribute('pressed') && this.getAttribute('pressed') !== 'false')); }
  _render() {
    const token = ++this._token;
    this.ready = (async () => {
      const theme = getTheme(this.getAttribute('theme')), loaded = await loadTheme(theme.id);
      await fontsReady();
      if (token !== this._token) return this;
      this._shadow.replaceChildren(); await applyStyles(this._shadow, loaded);
      const body = makeBody('vui-embed vui-chip'); body.id = 'vui-chip';
      body.innerHTML = '<div hidden aria-hidden="true"><input type="radio" class="archive-tab-radio" name="archive-section" id="tab-actions-controls" value="actions-controls" checked></div><main id="lab-panels"><section class="tab-panel" id="panel-actions-controls"><article><section class="spec-display"><div class="s"><div class="everyday-button-demo"><button type="button" class="everyday-button"></button><small class="everyday-button-status" role="status" aria-live="polite">Ready</small></div></div></section></article></section></main>';
      const b = $(body, 'button'); b.textContent = this.getAttribute('label') || theme.name;
      this._shadow.append(body); this._press();
      return this;
    })();
  }
}

class VengrathPicker extends BaseEl {
  static get observedAttributes() { return ['value']; }
  constructor() { super(); this._shadow = this.attachShadow({ mode: 'open' }); }
  connectedCallback() {
    const st = document.createElement('style');
    st.textContent = ':host{display:block}nav{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;padding:10px 14px;background:#10131d;color:#e8eaf0;border-bottom:1px solid #343b4b;font:15px/1.2 system-ui,sans-serif}strong{flex:0 0 auto;font-size:11px;letter-spacing:.18em;text-transform:uppercase;margin:0 8px 0 2px;color:#c4cad7;opacity:.8}vengrath-theme-chip{flex:0 0 auto;cursor:pointer;transition:transform .18s ease,filter .18s ease}@media(max-width:520px){nav{justify-content:flex-start;gap:6px;padding:8px 9px}strong{flex-basis:100%;margin:0 0 2px 2px}}';
    const nav = document.createElement('nav'); nav.setAttribute('aria-label', 'Motywy');
    nav.innerHTML = '<strong>Motyw</strong>';
    THEMES.forEach(t => {
      const c = document.createElement('vengrath-theme-chip'); c.setAttribute('theme', t.id); c.dataset.themeId = t.id;       c.addEventListener('click', () => this.select(t.id));
      nav.append(c);
    });
    this._shadow.replaceChildren(st, nav); this._mark();
  }
  attributeChangedCallback() { this._mark(); }
  get value() { return this.getAttribute('value') || cfg.defaultTheme; } set value(v) { this.setAttribute('value', v); }
  select(id) { if (id === this.value) return; this.value = id; this.dispatchEvent(new CustomEvent('vui-theme', { detail: { theme: id }, bubbles: true, composed: true })); }
  _mark() { this._shadow.querySelectorAll('vengrath-theme-chip').forEach(c => c.toggleAttribute('pressed', c.dataset.themeId === this.value)); }
}

/** <vengrath-archive>: theme picker + gallery, with the category/search state carried across theme switches (the index.html experience). */
class VengrathArchive extends BaseEl {
  static get observedAttributes() { return ['theme']; }
  constructor() { super(); this._shadow = this.attachShadow({ mode: 'open' }); }
  connectedCallback() {
    const st = document.createElement('style');
    st.textContent = ':host{display:block}vengrath-theme-picker{position:sticky;top:0;z-index:2147483000;display:block}';
    this._picker = document.createElement('vengrath-theme-picker');
    this._gal = document.createElement('vengrath-gallery');
    this._shadow.replaceChildren(st, this._picker, this._gal);
    const id = this.getAttribute('theme') || (() => { try { return localStorage.getItem('vui-theme'); } catch (e) { return null; } })() || cfg.defaultTheme;
    this.theme = THEME_BY_ID[id] ? id : cfg.defaultTheme;
    this._picker.addEventListener('vui-theme', e => { this.theme = e.detail.theme; });
    this._gal.addEventListener('vui-state', e => { this._state = e.detail; });
  }
  attributeChangedCallback(n, o, v) { if (this._gal && v && THEME_BY_ID[v]) this.theme = v; }
  get theme() { return this._gal && this._gal.getAttribute('theme'); }
  set theme(id) {
    if (!this._gal || !THEME_BY_ID[id]) return;
    this._picker.setAttribute('value', id); this._gal.setAttribute('theme', id);
    document.title = THEME_BY_ID[id].name + ' — Vengrath UI';
    try { localStorage.setItem('vui-theme', id); } catch (e) {}
    this.dispatchEvent(new CustomEvent('vui-theme', { detail: { theme: id }, bubbles: true, composed: true }));
  }
}

/* ───────────────────────── public API ───────────────────────── */
function define() {
  if (typeof customElements === 'undefined') return;
  [['vengrath-ui', VengrathElement], ['vengrath-gallery', VengrathGallery], ['vengrath-theme-chip', VengrathChip], ['vengrath-theme-picker', VengrathPicker], ['vengrath-archive', VengrathArchive]]
    .forEach(([n, c]) => { if (!customElements.get(n)) customElements.define(n, c); });
}
const resolveTarget = t => (typeof t === 'string' ? document.querySelector(t) : t) || document.body;

const VengrathUI = {
  name: 'Vengrath Interface Kit', shortName: 'Vengrath UI', packageName: 'vengrath-ui', version: VERSION,
  themes: THEMES.map(t => ({ id: t.id, name: t.name, bar: t.bar, text: t.text, accent: t.accent, onAccent: t.onAccent, fonts: (t.fonts || []).slice(), title: t.title, description: t.description })),
  groups: GROUPS.map(([id, label, description]) => ({ id, label, description, components: COMPONENTS.filter(c => c.group === id).map(c => c.id) })),
  components: COMPONENTS,
  /** Change global options: themeBase, defaultTheme, fonts, hashLinks ('block'|'allow'). */
  config(opts) {
    if (!opts) return Object.assign({}, cfg);
    if (opts.defaultTheme) getTheme(opts.defaultTheme);
    const prev = cfg.defaultTheme;
    ['themeBase', 'defaultTheme', 'fonts', 'hashLinks'].forEach(key => { if (key in opts) cfg[key] = opts[key]; });
    if (cfg.themeBase && !/\/$/.test(cfg.themeBase)) cfg.themeBase += '/';
    if (cfg.defaultTheme !== prev) listeners.forEach(el => el._render());
    return Object.assign({}, cfg);
  },
  /** Set the default theme for every element that doesn't pin its own `theme` attribute (instantly re-themes them). */
  setTheme(id) { this.config({ defaultTheme: getTheme(id).id }); return id; },
  getTheme: () => cfg.defaultTheme,
  /** Preload a theme's CSS (and fonts) so later mounts are instant. */
  load: id => loadTheme(id).then(() => id),
  preloadAll: () => Promise.all(THEMES.map(t => loadTheme(t.id))),
  find: name => COMPONENTS.find(c => c.id === findSpec(name).id),
  /** Create a <vengrath-ui> element for a component. `await el.ready` for the rendered, initialised specimen. */
  create(name, opts = {}) {
    define();
    const el = document.createElement('vengrath-ui');
    el.setAttribute('component', findSpec(name).id);
    if (opts.theme) el.setAttribute('theme', opts.theme);
    if (opts.height != null) el.setAttribute('height', opts.height);
    if (opts.page) el.setAttribute('page', '');
    if (opts.className) el.className = opts.className;
    if (opts.style) el.style.cssText = opts.style;
    return el;
  },
  /** create() + append. Returns the element. */
  mount(target, name, opts) { const el = this.create(name, opts); resolveTarget(target).append(el); return el; },
  /** Mount every specimen (optionally one group) into `target`; returns the elements. */
  mountAll(target, opts = {}) {
    const t = resolveTarget(target);
    return COMPONENTS.filter(c => !opts.group || c.group === opts.group).map(c => { const el = this.create(c.id, opts); t.append(el); return el; });
  },
  /** The complete themed page (hero decoration, category tabs, global search, all 63 specimens). Designed to fill the viewport like the original page. */
  gallery(target, opts = {}) {
    define();
    const el = document.createElement('vengrath-gallery');
    if (opts.theme) el.setAttribute('theme', opts.theme);
    if (opts.tab) el.setAttribute('tab', opts.tab);
    if (opts.query) el.setAttribute('query', opts.query);
    if (opts.chrome === false || opts.chrome === 'none') el.setAttribute('chrome', 'none');
    resolveTarget(target).append(el); return el;
  },
  /** The theme-switcher bar (index.html parity): every button is rendered by that theme's own Button specimen CSS. */
  themePicker(target, opts = {}) { define(); const el = document.createElement('vengrath-theme-picker'); if (opts.value) el.setAttribute('value', opts.value); resolveTarget(target).append(el); return el; },
  /** Picker + gallery in one element (a full replacement for index.html). */
  archive(target, opts = {}) { define(); const el = document.createElement('vengrath-archive'); if (opts.theme) el.setAttribute('theme', opts.theme); resolveTarget(target).append(el); return el; },
  define, slug,
};

if (typeof window !== 'undefined' && typeof document !== 'undefined') define();
@@EXPORT@@
