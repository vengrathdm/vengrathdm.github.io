# Vengrath UI

Vengrath UI is a browser-native component library with **63 interactive specimens and 25 complete themes**. Themes are full implementations, not merely palettes: their component structure, interactions, initialization scripts, layout, CSS, fonts and page chrome can differ.

## Quick start

```html
<script src="dist/vengrathUI.js"></script>
<vengrath-ui component="Button" theme="rich-art-deco"></vengrath-ui>
<vengrath-gallery theme="flowery-garden"></vengrath-gallery>
```

## Source architecture

```text
vengrath-ui/
├── core/
│   ├── library.js       # Runtime assembly template and custom elements
│   ├── config.js        # Runtime configuration defaults
│   ├── registry.js      # Theme/component lookup and theme-specific overrides
│   ├── lifecycle.js     # Theme CSS/font loading, shadow DOM lifecycle and scoped resources
│   └── utils/
│       └── dom.js       # Shared DOM helpers
├── themes/
│   ├── manifest.json    # Theme catalogue and metadata
│   ├── flowery-garden.js
│   ├── rich-art-deco.js
│   └── ... 23 more themes
├── build/
│   ├── build.mjs        # Assembles modules and generates distribution bundles
│   ├── extract.mjs      # Captures the component catalogue from the baseline theme
│   ├── css.mjs          # Shadow DOM CSS transformation
│   └── patches.mjs      # Small, explicit compatibility fixes
├── dist/                # Generated runtime bundles and generated manifest only
└── package.json
```

### Theme contract

Each `themes/<id>.js` is the only editable source file for that theme. It contains its own CSS, JavaScript initializers, theme-specific markup/page chrome, font references and metadata. This deliberately allows one theme's tabs to be vertical and another's horizontal, or their components to have different DOM structures and behavior.

`themes/manifest.json` is the catalogue. It declares the theme ID, display name, entry file and picker palette metadata. The build imports these theme modules directly; it does not read or depend on `experiments/UIUX/`.

### Runtime modules

`core/library.js` is the assembly template for the custom elements and public library object. The build inserts the focused source fragments from the adjacent modules into that template, then generates self-contained browser bundles. `config.js` owns runtime defaults, `registry.js` owns theme and specimen resolution, and `lifecycle.js` owns style/font loading and mount-scoped resource cleanup. DOM primitives live in `core/utils/`.

### Build and output

Run from this directory:

```sh
npm ci
npm run build
```

The build embeds all theme CSS into the generated JavaScript runtime. It does not emit a second `dist/themes/*.css` copy. The `dist/` directory is generated output and should not be edited manually.

## Theme development

To add a theme, create one self-contained `themes/<id>.js` module and add its metadata to `themes/manifest.json`. Its first script provides the component catalogue and its remaining scripts are retained as theme page behavior. Keep the component catalogue aligned with the baseline theme; theme-specific component overrides are captured automatically.

To change a theme, edit only its theme module. To change runtime behavior, edit the appropriate file in `core/`. To change CSS transformation or bundle generation, edit `build/`.

## Design principle

The shared library provides the mounting, isolation, loading and lifecycle infrastructure. A theme owns the actual component experience. Avoid reducing theme differences to CSS overrides when the underlying interaction or structure is different.
