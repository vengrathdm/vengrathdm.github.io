# Vengrath Interface Kit — `vengrath-ui`

Vengrath UI contains **63 interactive component specimens and 25 themes**. The themes are independent design implementations: their markup, initializer scripts, page decoration, CSS, fonts and metadata can vary by theme.

## Quick start

Serve the package over HTTP(S):

```html
<script src="dist/vengrathUI.js"></script>
<vengrath-ui component="Button" theme="rich-art-deco"></vengrath-ui>
<vengrath-ui component="slider" theme="flowery-garden"></vengrath-ui>
```

The JavaScript API can mount components and galleries programmatically:

```js
VengrathUI.mount('#target', 'hold-to-confirm-button', { theme: 'cyberpunk-terminal' });
VengrathUI.setTheme('odyssey');
VengrathUI.mountAll('#grid', { group: 'navigation' });
VengrathUI.gallery(document.body, { theme: 'ghoul-hour' });
VengrathUI.archive(document.body);
```

## Source layout

```text
vengrath-ui/
├── themes/
│   ├── manifest.json
│   ├── arcane-dark-academia.js
│   ├── flowery-garden.js
│   └── ... 23 more single-file themes
├── src/
│   └── vengrathUI.src.js
├── build/
│   ├── build.mjs
│   ├── extract.mjs
│   ├── css.mjs
│   └── patches.mjs
├── dist/
├── demo/
├── test/
├── bare-library.html
└── package.json
```

### Themes

Each `themes/<theme-id>.js` file is the sole editable source for that theme. It exports one object containing its CSS, original theme scripts, page markup, fonts, descriptive metadata and palette values. Theme-specific component structure and behavior are preserved in those scripts; themes are not restricted to CSS-only variations.

`themes/manifest.json` is the theme catalogue used by the build and picker. It contains IDs, names, entry filenames and palette metadata. Add or remove themes by updating this manifest and supplying or removing the corresponding single-file theme module.

There are no theme CSS source files and no theme-specific HTML source files in this package. The build does not read `experiments/UIUX/`.

### Runtime and build

`src/vengrathUI.src.js` is the runtime template that preserves the public `VengrathUI` API and custom elements. `build/build.mjs` imports the theme modules, captures the shared specimen catalogue and theme-specific overrides, transforms CSS for Shadow DOM, and embeds all theme CSS in the generated runtime bundles.

`build/extract.mjs` contains the specimen-capture helper; it does not read external HTML files. `build/css.mjs` performs Shadow-DOM CSS transformations. `build/patches.mjs` contains exact-match fixes for known initializer defects.

Run the build from this directory:

```sh
npm install
npm run build
```

The generated `dist/` contains the runtime bundles and generated manifest. It does not contain a second copy of each theme stylesheet. The standard runtime and bundle builds both include the theme styles, so the theme source CSS remains stored only in the individual theme JavaScript files.

## Public API

- `<vengrath-ui component theme height page>` mounts one specimen. Await `el.ready` for initial rendering; `el.stage` returns the interactive specimen root.
- `<vengrath-gallery theme tab query chrome>` renders the full themed gallery and emits `vui-state`.
- `<vengrath-theme-picker>` and `<vengrath-archive>` provide theme selection and the full archive experience.
- `VengrathUI.config({ defaultTheme, fonts, hashLinks })` configures runtime defaults.
- `VengrathUI.load(themeId)` preloads a theme; `VengrathUI.setTheme(themeId)` changes the global default for elements that follow it.
- `VengrathUI.components`, `VengrathUI.themes`, and `VengrathUI.groups` expose the catalogues.

## Preservation requirements

Every theme must continue to support the complete shared 63-specimen catalogue. Theme-specific markup, interactions, scripts, fonts, CSS and page decoration must remain intact. Do not normalize distinct component implementations into a single visual-only skin. Changes to the theme contract or public API require corresponding compatibility tests.
