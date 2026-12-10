# Vengrath Interface Kit — `vengrath-ui`

| | |
|---|---|
| Full name | **Vengrath Interface Kit** |
| Short name | **Vengrath UI** |
| JavaScript entry point | `vengrathUI.js` |
| Package name | `vengrath-ui` |
| Global browser namespace | `VengrathUI` |

63 interactive UI specimens × 19 themes, extracted 1:1 from your theme pages and packaged as Shadow-DOM web components, so they can be dropped onto any page without style leakage in either direction.

## Quick start

```html
<script src="dist/vengrathUI.js"></script>            <!-- themes load lazily from dist/themes/ -->
<vengrath-ui component="Button" theme="rich-art-deco"></vengrath-ui>
<vengrath-ui component="slider"  theme="flowery-garden" mode="stage"></vengrath-ui>
```

```js
VengrathUI.mount('#target', 'hold-to-confirm-button', { theme: 'cyberpunk-terminal' });
VengrathUI.setTheme('odyssey');            // re-themes every element that doesn't pin its own theme
VengrathUI.mountAll('#grid', { group: 'navigation' });
VengrathUI.gallery(document.body, { theme: 'ghoul-hour' });   // the full themed page (hero, tabs, search, all 63)
VengrathUI.archive(document.body);                            // replacement for index.html (picker + gallery)
```

Components are addressed by name, slug or id (`"Hold-to-confirm button"`, `hold-to-confirm-button`). `VengrathUI.components`, `.themes`, `.groups` list everything.

## Files

| File | Use |
|---|---|
| `dist/vengrathUI.js` (+ `.min.js`) | UMD/global/CommonJS/AMD core (~210 KB). Fetches `dist/themes/<id>.css` on demand (needs http/https; falls back to `<link>` on `file://`). |
| `dist/vengrathUI.esm.js` | Same, as an ES module. |
| `dist/vengrathUI.bundle.js` (+ `.min`, `.esm`) | Self-contained single file with all 19 themes inlined (~2.5 MB). |
| `dist/themes/*.css` | Shadow-ready theme stylesheets (`odyssey.doc.css` holds its `@font-face` rules). |
| `dist/vengrathUI.d.ts` | TypeScript types. |
| `demo/` | `index.html` (archive), `components.html` (all 63, live theme switch), `embed.html` (hostile host page). |
| `build/`, `src/` | Generator: re-reads the original theme HTML and rebuilds `dist/` (`npm i && node build/build.mjs`, source dir via `VUI_SRC=/path/`). |

## Elements & API

* `<vengrath-ui component theme mode height page>` — one specimen. `mode`: `card` (default, exact original card), `stage` (just the demo stage), `bare` (stage without chrome; best-effort). `el.ready`, `el.stage`, `el.card`. Width: set CSS `width`, or `--vui-max-width` (default 420px).
* `<vengrath-gallery theme tab query chrome>` — full page. Events: `vui-state` `{tab, query}`.
* `<vengrath-theme-picker>` / `<vengrath-archive>` — the index.html switcher; each button is rendered by that theme's own Button CSS.
* `VengrathUI.config({ themeBase, defaultTheme, fonts, hashLinks, defaultMode })`.
* Timers, `rAF` and `window` listeners created by a specimen are scoped to it and cleaned up when the element is removed.

## How 1:1 parity is achieved (and verified)

* The specimen markup and initialisers are the original code, captured by executing each page's script (4 engine variants → 1 base + per-theme overrides).
* Theme CSS is the original CSS: `html/:root → :host`, a real `<body>` element is kept inside the shadow root (so selectors and specificity are unchanged), and `rem` units are pinned (`--vui-rem`) so a host page's root font-size cannot change the design.
* `test/parity.py` screenshots every card of every theme in the original page vs. the library: identical or sub-pixel text anti-aliasing differences only.

## Deliberate differences from the originals

1. **Two latent bugs fixed** (they exist in your source pages and the pages hide the failure): *Pagination* (every theme) called `$$()` without its scope, so it never became interactive; *Star rating* in `cyberpunk-terminal` used `$` where `$$` was needed. See `build/patches.mjs`.
2. The pages' final "integrity pass" crashes on a bad `$$('#lab-tabs …')` call, so panels were never marked `hidden`/`aria-*`; the library runs it (visually identical, better a11y).
3. `href="#…"` links inside specimens never change the host page URL (`config({hashLinks:'allow'})` to disable).
4. Embed modes (`card/stage/bare`) drop the theme's page background/overlays unless `page` is set.
5. Site-relative hero images (`/core/graphics/...`) are omitted.

## Not included

`orient-express`, `curse-of-strahd` and `zlota-herezja` are listed in your index.html but their HTML files were not provided. Put them next to the others and run `node build/build.mjs` — they are picked up automatically.


## Bare library (without gallery case wrappers)

Open `bare-library.html` through a local HTTP server to browse all 63 components in `mode="bare"`. This uses the library's own chrome-free rendering mode and does not rewrite the component markup or theme CSS. The gallery's labels and grid are host-page layout only; the original specimens are mounted directly inside each item.

```bash
python -m http.server 8000
```

Open `http://localhost:8000/bare-library.html`. The page starts with Flowery Garden and lets you switch among the 19 included themes, search components, and filter by category.

Note: the library documents `bare` as a best-effort mode. It removes the outer specimen/card chrome; it does not promise to remove decorative elements that are part of an individual component's own design.
