# Sons of Azalin

The campaign page is a static, vanilla-JavaScript application. It does not require a framework or a build step.

## Active entry point

`index.html` is the published page entry point. Its dependencies are loaded in this order:

1. `css/site.css` — styles extracted from the former inline style blocks, preserving their cascade order.
2. `intro.css` — hero and cartography presentation styles.
3. `/core/vendor/leaflet/leaflet.css` — Leaflet map styles.
4. `/core/vendor/leaflet/leaflet.js` — Leaflet runtime.
5. `js/campaign-data.js` — canonical character and chronicle data, validated and deeply frozen at startup.
6. `js/map.js` — isolated Darkon map controller, exposed as `window.SoaDarkonMap`.
7. `js/site.js` — page navigation, character dossiers, chronicle interactions, audio and ambient effects.

The JavaScript files are classic scripts rather than ES modules so the page can continue to be served directly from GitHub Pages without a bundler. The main runtime is wrapped in a strict-mode closure; only the small map and campaign-data interfaces are exposed globally.

## Content

Character dossiers and chronicle entries live in `js/campaign-data.js`. Validate character stat arrays and equipment when editing this data. Portraits and custom equipment icons live under `res/portraits_wide/` and `res/icons/`.

Map geometry and map artwork are currently loaded from the sibling `sons-of-azalin2` asset directory. Those paths are intentional dependencies and should be migrated only after confirming the source assets and deployment URLs.

## Styling

`css/site.css` contains the original inline CSS blocks concatenated in their original order. Keep component and breakpoint rules grouped, and avoid appending duplicate overrides at the end of the file. `intro.css` remains at the campaign root because its relative image URLs are resolved from that location.

## Legacy template files

`app.js`, `styles.css`, `manifest.json`, `theme.json`, `content.json` and `chronicle.json` are not loaded by the current `index.html` entry point. They are retained for now because their provenance and any external consumers have not yet been established. Do not edit them as though they were the live runtime without first tracing those consumers.

## Quality constraints

- Preserve the current desktop and mobile dossier composition when changing layout or styles.
- Keep campaign data separate from rendering and interaction logic.
- Respect `prefers-reduced-motion`.
- Do not add smoke tests to this repository. Do not add browser-based smoke tests, Playwright checks, or smoke-test scripts to the publishing workflow.
