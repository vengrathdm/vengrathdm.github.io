const THEME_BY_ID = Object.fromEntries(THEMES.map(t => [t.id, t]));
const listeners = new Set(); // elements following the global default theme

/* ───────────────────────── slugs / lookup ───────────────────────── */
const slug = s => String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const COMPONENTS = SPEC.map(s => ({ id: s.id, name: s.name, group: s.group, groupLabel: (GROUPS.find(g => g[0] === s.group) || [])[1], how: s.how, why: s.why }));
const LOOKUP = new Map();
SPEC.forEach(s => { LOOKUP.set(slug(s.name), s); LOOKUP.set(s.id, s); });
Object.entries(ALT).forEach(([base, list]) => list.forEach(a => { if (a.name) LOOKUP.set(slug(a.name), SPEC.find(s => s.name === base)); }));
const findSpec = n => { const s = LOOKUP.get(slug(n)) || LOOKUP.get(n); if (!s) throw new Error('VengrathUI: unknown component "' + n + '". See VengrathUI.components.'); return s; };
const getTheme = id => { const t = THEME_BY_ID[id || cfg.defaultTheme]; if (!t) throw new Error('VengrathUI: unknown theme "' + id + '". See VengrathUI.themes.'); return t; };

function specFor(theme, base) {
  const k = theme.ov && theme.ov[base.name], a = k != null ? ALT[base.name][k] : null;
  const pick = (f) => (a && a[f] != null ? a[f] : base[f]);
  return { id: base.id, name: pick('name'), group: base.group, how: pick('how'), why: pick('why'), html: pick('html'), init: a && a.init != null ? ALT_INIT[a.init] : INIT[base.id] };
}
const specsFor = theme => SPEC.map(b => specFor(theme, b));

/* ───────────────────────── theme CSS / fonts ───────────────────────── */
