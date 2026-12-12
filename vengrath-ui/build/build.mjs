// Builds distribution bundles from the self-contained theme modules in ../themes/.
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { minify } from 'terser';
import { captureSpecimens } from './extract.mjs';
import { transformCss, remizeHtml } from './css.mjs';
import { applyPatches } from './patches.mjs';
const patchLog = [];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const DIST = path.join(ROOT, 'dist');
// Keep the checked-in public TypeScript declarations; this generator owns runtime assets, not the API typings.
const declarationPath = path.join(DIST, 'vengrathUI.d.ts');
const declarations = fs.existsSync(declarationPath) ? fs.readFileSync(declarationPath, 'utf8') : null;
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
if (declarations !== null) fs.writeFileSync(declarationPath, declarations);

/* 1. Theme catalogue and implementations live entirely in ../themes/. */
const THEMES_DIR = path.join(ROOT, 'themes');
const catalogue = JSON.parse(fs.readFileSync(path.join(THEMES_DIR, 'manifest.json'), 'utf8'));
const meta = catalogue.themes;
const themeData = new Map();
for (const item of meta) {
  const file = path.join(THEMES_DIR, item.entry);
  if (!fs.existsSync(file)) throw new Error('Missing theme module: ' + item.entry);
  const loaded = await import(pathToFileURL(file).href);
  themeData.set(item.id, loaded.default);
}
const present = meta;
const missing = [];

/* 2. Capture specimens for every theme; the first theme is the shared baseline. */
const BASE_FILE = 'rich-art-deco';
const baseT = themeData.get(BASE_FILE), base = captureSpecimens(baseT.scripts[0]);
applyPatches(base.captured, BASE_FILE, patchLog);

const slug = s => String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const WRAP8 = '(window,document,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval)=>(';
const WRAP10 = '(window,document,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addEventListener,removeEventListener)=>{';
const SPEC = base.captured.map(c => ({ id: slug(c.name), name: c.name, group: base.groupFor[c.name], how: c.how, why: c.why, html: remizeHtml(c.html) }));
const INIT = {}; base.captured.forEach(c => { if (c.init) INIT[slug(c.name)] = c.init; });

const ALT = {}, ALT_INIT = [], altInitIdx = new Map();
const altKey = new Map();
const themes = [], chromeOut = {}, inline = {}, inlineDoc = {};
for (const m of present) {
  const t = themeData.get(m.id), cap = captureSpecimens(t.scripts[0]);
  applyPatches(cap.captured, m.id, patchLog);
  if (cap.captured.length !== base.captured.length) throw new Error(m.id + ': specimen count differs');
  if (JSON.stringify(cap.groupMeta) !== JSON.stringify(base.groupMeta)) throw new Error(m.id + ': group meta differs');
  const ov = {};
  cap.captured.forEach((c, i) => {
    const b = base.captured[i];
    if (cap.groupFor[c.name] !== base.groupFor[b.name]) throw new Error(m.id + ': group changed for ' + c.name);
    const a = {};
    if (c.name !== b.name) a.name = c.name;
    if (c.how !== b.how) a.how = c.how;
    if (c.why !== b.why) a.why = c.why;
    if (remizeHtml(c.html) !== remizeHtml(b.html)) a.html = remizeHtml(c.html);
    if (c.init !== b.init) {
      if (!altInitIdx.has(c.init)) { altInitIdx.set(c.init, ALT_INIT.length); ALT_INIT.push(c.init); }
      a.init = altInitIdx.get(c.init);
    }
    if (!Object.keys(a).length) return;
    const list = (ALT[b.name] ||= []);
    const k = b.name + JSON.stringify(a);
    if (!altKey.has(k)) { altKey.set(k, list.length); list.push(a); }
    ov[b.name] = altKey.get(k);
  });
  const quiet = [...(cap.initNoteRule.matchAll(/name!=='([^']+)'/g))].map(x => x[1]);

  // CSS
  const css = transformCss(t.styles.join('\n'));
  inline[m.id] = css.shadow;
  const hasDoc = css.doc.trim().length > 0;
  if (hasDoc) inlineDoc[m.id] = css.doc;

  // page chrome: markup + decoration scripts (everything except the theme-switcher bridge)
  const chromeScripts = t.scripts.slice(1).filter(s => !/Theme-switcher bridge/.test(s));
  const ids = [...t.chromeHtml.matchAll(/\sid="([A-Za-z_$][\w$]*)"/g)].map(x => x[1]);
  chromeOut[m.id] = chromeScripts.map(src => {
    const pre = [];
    for (const id of new Set(ids)) {
      if (id === 'lab-tabs' || id === 'lab-panels') continue;
      const used = new RegExp("(?<![\\w$.'\"#\\-])" + id + "(?![\\w$'\"\\-:])").test(src.replace(/`[^`]*`/gs, '').replace(/'[^'\n]*'|"[^"\n]*"/g, ''));
      const declared = new RegExp('\\b(const|let|var|function|class)\\s+' + id + '\\b|[,{(]\\s*' + id + '\\s*[,)=]').test(src);
      if (used && !declared) pre.push(`const ${id}=document.getElementById(${JSON.stringify(id)});`);
    }
    if (pre.length) console.log('  [chrome ids]', m.id, pre.join(' '));
    return WRAP10 + pre.join('') + '\n' + src + '\n}';
  });

  // site-relative <img> assets (e.g. /core/graphics/…) only exist on the author's site; the originals remove them on error anyway
  const chromeHtml = t.chromeHtml.replace(/<img\b[^>]*\bsrc="\/[^"]*"[^>]*>/g, '');
  themes.push({ id: m.id, name: m.name, bar: m.bar, text: m.text, accent: m.accent, onAccent: m.onAccent, fonts: t.fonts, title: t.title, description: t.description, themeColor: t.themeColor, ov, quiet, doc: hasDoc, chrome: { html: chromeHtml } });
}

/* 3. emit the data section */
const J = JSON.stringify;
const fn = src => WRAP8 + src + ')';
const dataParts = [
  'const GROUPS = ' + J(base.groupMeta) + ';',
  'const SPEC = ' + J(SPEC) + ';',
  'const INIT = {\n' + Object.entries(INIT).map(([k, v]) => J(k) + ': ' + fn(v)).join(',\n') + '\n};',
  'const ALT = ' + J(ALT) + ';',
  'const ALT_INIT = [\n' + ALT_INIT.map(fn).join(',\n') + '\n];',
  'const THEMES = ' + J(themes) + ';',
  'const CHROME = {\n' + Object.entries(chromeOut).map(([k, v]) => J(k) + ': [' + v.join(',\n') + ']').join(',\n') + '\n};',
];
const dataLean = dataParts.concat(['const INLINE_CSS = ' + J(inline) + ';', 'const INLINE_DOC_CSS = ' + J(inlineDoc) + ';']).join('\n');
const dataBundle = dataParts.concat(['const INLINE_CSS = ' + J(inline) + ';', 'const INLINE_DOC_CSS = ' + J(inlineDoc) + ';']).join('\n');

/* 4. assemble the runtime in each flavour */
const helpers = base.helpers;
const core = path.join(ROOT, 'core');
const readModule = name => fs.readFileSync(path.join(core, name), 'utf8');
const tpl = readModule('library.js')
  .replace('@@UTILS@@', () => readModule('utils/dom.js'))
  .replace('@@CONFIG@@', () => readModule('config.js'))
  .replace('@@REGISTRY@@', () => readModule('registry.js'))
  .replace('@@LIFECYCLE@@', () => readModule('lifecycle.js'));
const fill = (data, scriptUrl, exportBlock) => tpl
  .replace(/@@VERSION@@/g, pkg.version).replace('@@THEME_COUNT@@', String(themes.length))
  .replace('@@SCRIPT_URL@@', () => scriptUrl).replace('@@HELPERS@@', () => helpers).replace('@@DATA@@', () => data).replace('@@EXPORT@@', () => exportBlock);

const UMD_URL = "(typeof document !== 'undefined' && document.currentScript && document.currentScript.src) || ''";
const umd = body => `(function (root, factory) {
  if (typeof define === 'function' && define.amd) define([], factory);
  else if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VengrathUI = factory();
}(typeof self !== 'undefined' ? self : this, function () {
${body}
return VengrathUI;
}));
`;
const esm = body => body + '\nexport default VengrathUI;\nexport { VengrathUI, define };\n';

const outputs = {
  'vengrathUI.js': umd(fill(dataLean, UMD_URL, '')),
  'vengrathUI.esm.js': esm(fill(dataLean, 'import.meta.url', '')),
  'vengrathUI.bundle.js': umd(fill(dataBundle, UMD_URL, '')),
  'vengrathUI.bundle.esm.js': esm(fill(dataBundle, 'import.meta.url', '')),
};
for (const [f, code] of Object.entries(outputs)) {
  fs.writeFileSync(path.join(DIST, f), code);
  const isEsm = f.includes('.esm.');
  const min = await minify(code, { module: isEsm, compress: { passes: 1 }, mangle: true, format: { comments: /^!/ } });
  if (min.error) throw min.error;
  fs.writeFileSync(path.join(DIST, f.replace(/\.js$/, '.min.js')), min.code);
}
fs.writeFileSync(path.join(DIST, 'manifest.json'), J({ name: pkg.name, version: pkg.version, themes: themes.map(t => ({ id: t.id, name: t.name })), missingThemes: missing.map(m => m.id), components: SPEC.map(s => ({ id: s.id, name: s.name, group: s.group })) }, null, 2));
console.log('patched:', patchLog.length, 'initializers');
console.log(`built ${themes.length} themes, ${SPEC.length} specimens, ${ALT_INIT.length} alt inits; missing source files: ${missing.map(m => m.id).join(', ') || 'none'}`);
for (const f of fs.readdirSync(DIST).filter(f => f.endsWith('.js'))) console.log(f.padEnd(28), (fs.statSync(path.join(DIST, f)).size / 1024).toFixed(0) + ' KB');
