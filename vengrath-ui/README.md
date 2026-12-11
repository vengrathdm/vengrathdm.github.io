# Vengrath Interface Kit — `vengrath-ui`

| | |
|---|---|
| Full name | **Vengrath Interface Kit** |
| Short name | **Vengrath UI** |
| Package name | `vengrath-ui` |
| Browser namespace | `VengrathUI` |
| Custom element | `<vengrath-ui>` |
| Gallery element | `<vengrath-gallery>` |

Vengrath UI contains **63 interactive component specimens and 25 visual themes**. Each specimen is packaged as a Shadow-DOM web component. Themes share the same component catalogue and change the visual language, not the available component set.

## Quick start

Serve the files over HTTP(S), then include the runtime and a component:

```html
<script src="dist/vengrathUI.js"></script>
<vengrath-ui component="Button" theme="rich-art-deco"></vengrath-ui>
<vengrath-ui component="slider" theme="flowery-garden"></vengrath-ui>
```

The standard runtime loads theme CSS lazily from `dist/themes/<theme-id>.css`. The self-contained bundle has all theme CSS inlined:

```html
<script src="dist/vengrathUI.bundle.js"></script>
```

The JavaScript API can mount components and galleries programmatically:

```js
VengrathUI.mount('#target', 'hold-to-confirm-button', { theme: 'cyberpunk-terminal' });
VengrathUI.setTheme('odyssey'); // changes elements that do not pin their own theme
VengrathUI.mountAll('#grid', { group: 'navigation' });
VengrathUI.gallery(document.body, { theme: 'ghoul-hour' });
VengrathUI.archive(document.body);
```

Components can be addressed by display name, slug, or id. The catalogues are exposed as `VengrathUI.components`, `VengrathUI.themes`, and `VengrathUI.groups`.

## Repository layout and generated files

| Path | Purpose |
|---|---|
| `src/vengrathUI.src.js` | Runtime source template. Shared rendering, Shadow DOM isolation, theme loading, and bare-mode rules live here. |
| `build/build.mjs` | Generator. Reads original theme HTML inputs, captures specimens, transforms CSS, and emits the distribution files. |
| `build/extract.mjs` | Reads the original theme HTML, extracts scripts/styles/metadata, and captures specimen definitions from the engine script. |
| `build/css.mjs` | Converts page CSS for Shadow DOM: `html`/`:root` become `:host`, `body` remains a real shadow-root body, rem units are pinned, and document-only at-rules are separated. |
| `build/patches.mjs` | Small, exact-match repairs for known bugs in the original specimen initialisers. |
| `dist/vengrathUI.js` | Standard UMD runtime; loads theme CSS on demand. |
| `dist/vengrathUI.esm.js` | ES module runtime. |
| `dist/vengrathUI.bundle.js` | Self-contained UMD runtime with theme CSS embedded. |
| `dist/vengrathUI.bundle.esm.js` | Self-contained ES module runtime. |
| `dist/themes/<id>.css` | Generated Shadow-DOM stylesheet for each theme. |
| `dist/manifest.json` | Generated theme and component catalogue. |
| `dist/vengrathUI.d.ts` | TypeScript declarations. |
| `demo/components.html` | All 63 components with a live selector for all themes. |
| `demo/index.html`, `demo/embed.html`, `bare-library.html` | Archive, embed, and bare-library demonstrations. |
| `test/parity.py` | Screenshot comparison of original theme pages against the generated gallery. |

The original theme HTML inputs are build inputs, not the generated CSS in `dist/`. The generator reads them from `VUI_SRC`, which defaults to `../experiments/UIUX/` relative to this package. That directory contains `index.html` and the original theme HTML files, including Orient Express and Hyborian Metal. Override `VUI_SRC` only when intentionally building from a different complete source collection. The repository's `dist/` is generated output; do not treat an edited generated CSS file as the source of truth.

## Elements and API

- `<vengrath-ui component theme height page>` mounts one specimen. Single-component embeds use the **bare presentation** by default. `el.ready` resolves when rendering is complete; `el.stage` returns the interactive specimen root. Set CSS `width` or `--vui-max-width` (default 420px) to control width. The `page` attribute opts into page-level theme decoration where supported.
- `<vengrath-gallery theme tab query chrome>` renders the full themed page. It emits `vui-state` with `{tab, query}`.
- `<vengrath-theme-picker>` and `<vengrath-archive>` provide the theme/index experience.
- `VengrathUI.config({ themeBase, defaultTheme, fonts, hashLinks })` configures theme asset loading, default theme, font loading, and in-specimen hash links.
- `VengrathUI.load(themeId)` loads a theme's assets. `VengrathUI.setTheme(themeId)` changes the global default for elements that follow it.
- Timers, animation frames, and window listeners created by specimen initialisers are scoped to the mounted element and cleaned up when it is removed.

## Adding a new theme — instructions for an AI developer

**A theme is not complete unless it supports every component in the shared 63-component catalogue.** Do not create a theme that styles only a landing page, a handful of showcase elements, or a subset of the components. The same 63 specimens must remain available and usable under every theme. A new theme changes their appearance and may provide theme-specific markup/initialiser overrides, but it must not silently omit components.

### 1. Locate the authoritative inputs

The build reads the original theme source directory specified by `VUI_SRC` (default: `../experiments/UIUX/`, relative to this package). It expects:

- `index.html`: the source theme catalogue. Its `const THEMES = [...]` array defines theme ids, display names, and palette metadata.
- One standalone HTML file per theme, named to match the catalogue entry's `file` field (normally `<theme-id>.html`).

The complete original HTML source collection is maintained in `experiments/UIUX/` at the repository root. Its `index.html` is the authoritative catalogue, and each theme page is a standalone source input. Before implementing a theme, inspect that catalogue and a representative source page. Do not invent a replacement catalogue or treat generated files in `dist/` as source.

### 2. Add the theme source page and catalogue entry

Create a new source page, for example `my-new-theme.html`, and add a corresponding entry to the `THEMES` array in the source `index.html`. Use a stable lowercase kebab-case id, such as `my-new-theme`; the HTML filename must match the catalogue's `file` value. Supply the theme's display name and palette metadata (`bar`, `text`, `accent`, `onAccent`) in the same shape as existing entries.

The generator also discovers extra HTML files in the source directory, but relying on that fallback gives the theme generic metadata. Add the catalogue entry explicitly so the theme is named and represented consistently.

### 3. Implement all 63 specimens in the new source page

Use an existing complete theme page as the structural template. Preserve the engine script's specimen catalogue and ordering. The base capture is currently taken from `rich-art-deco.html`; other themes are compared against that base by specimen position and name. The new page must therefore define the **same 63 specimens**, in the same order, with compatible group metadata.

The current catalogue is:

1. Button
2. Rotating infocard
3. Audio-control button
4. ColumnFade section transition
5. Marquee ticker
6. Hold-to-confirm button
7. Magnetic button
8. Radial menu
9. Folding toolbar
10. Dynamic island
11. Button that becomes a form
12. Tilt and glare card
13. Compare wipe
14. Fisheye dock
15. Wheel picker
16. Anchored popover
17. Gooey segmented control
18. Proximity type
19. Hamburger navigation
20. Morphing search bar
21. Search bar with live suggestions
22. Toast notification
23. Modal dialog
24. Tabbed content
25. Toggle switch
26. Progress indicator
27. Skeleton loading state
28. Filter chips
29. Accordion
30. Star rating
31. Command palette
32. Breadcrumb navigation
33. Content carousel
34. Stepper / multi-step flow
35. Tooltip
36. Password strength meter
37. Spatial category carousel
38. Date picker / calendar
39. File upload dropzone
40. Inline form validation
41. Empty and error states
42. Sortable data table
43. Notification center
44. Application sidebar navigation
45. Mega menu
46. Right-side drawer
47. Multi-select dropdown
48. Autocomplete field
49. Multi-step form
50. Pagination
51. Context menu
52. Confirmation dialog
53. Full-screen loading state
54. Connection / offline status
55. Undoable action
56. Radio group
57. Text input
58. Textarea
59. Slider
60. Popover
61. Link
62. Cite
63. File navigation list

Each specimen must have its corresponding `add(name, how, why, html, init)` definition: a meaningful preview, concise usage guidance, a description, and a working initializer wherever the specimen is interactive. Do not copy only the CSS or page chrome and assume that creates the components. Preserve the specimen names and group assignments; the generator uses these to build the shared catalogue and to compare theme overrides.

A theme may intentionally change a specimen's HTML or initializer, but those changes must be deliberate and complete. Keep the same underlying component purpose, interaction contract, accessibility behavior, and component identity. Avoid changing the catalogue order, names, or group metadata just to make the new theme fit.

### 4. Design the theme CSS for the full catalogue

Style the entire set of 63 specimens, not just the page shell. Inspect the class names and markup in the existing source pages and make sure every component has a coherent treatment in the new theme. Include the common primitives as well as each component-specific structure: typography, surfaces, borders, controls, focus states, selected/disabled states, feedback states, overlays, responsive behavior, and reduced-motion behavior.

Theme CSS is transformed by `build/css.mjs` and inserted into each component's Shadow DOM. Follow the existing CSS conventions:

- Use `:root` or `html` for theme tokens; the build converts these to `:host`.
- `body` is a real element inside the shadow root. Its styles are scoped to that shadow tree, not the host page.
- Keep reusable design tokens on `:host` (for example background, foreground, muted text, accent, border, and surface variables).
- Use the existing specimen class names and selectors. Do not rename classes unless you also update the corresponding specimen markup and initialiser consistently.
- Keep component-specific surfaces intentional. A card, modal, menu, tooltip, input, or carousel may need its own visible surface even though the single-component embed is bare.
- Do not let page-level backgrounds, fixed overlays, decorative rails, or page frames appear behind every individual bare component. Bare mode suppresses page chrome; use component-scoped elements for decoration that belongs to a specimen.
- Provide visible keyboard focus, readable contrast, usable disabled/selected states, and reduced-motion handling.
- Avoid global selectors or fixed-position decorations that escape the specimen's intended surface. Remember that theme CSS is applied separately inside each mounted component's shadow root.

The generator writes the transformed CSS to `dist/themes/my-new-theme.css`. Do not hand-edit that generated file as the permanent implementation; edit the source theme HTML's stylesheet and rebuild.

### 5. Build and verify

From the package directory, install the build dependencies and run the generator with the source directory set:

```bash
npm install
VUI_SRC=/path/to/original-theme-sources node build/build.mjs  # optional; defaults to ../experiments/UIUX/
```

The build should emit the new theme in `dist/manifest.json`, a CSS file at `dist/themes/my-new-theme.css`, and updated runtime variants. The standard runtime loads the separate CSS file; the bundle variants inline all theme CSS. Publish the updated runtime **and** the complete `dist/themes/` directory together. Publishing only the JavaScript or only the new CSS is insufficient.

Then verify all of the following:

1. `dist/manifest.json` lists the new theme and still lists all 63 components.
2. The new theme renders all 63 components in `demo/components.html`; switch to it using the visual-style selector.
3. Exercise every interactive specimen, including keyboard interaction, validation, open/close states, selected states, and responsive layouts where applicable.
4. Check single-component bare embeds as well as the full gallery. Bare embeds must not inherit page backgrounds or page-frame decorations, while intentional component surfaces remain.
5. Run the screenshot parity suite against the original source pages where available: `python test/parity.py my-new-theme`. Review visual differences rather than accepting a successful build alone.
6. Check browser console/network errors and verify the theme CSS, fonts, and any required assets load from the published paths.

A theme should not be considered finished until all 63 specimens have been reviewed in the new theme. A successful build only proves that the generator could parse and emit the files; it does not prove complete visual coverage or working interactions.

### 6. Keep the source and generated runtime in sync

The generator assembles the runtime from `src/vengrathUI.src.js`. Shared runtime behavior and bare-mode fixes belong in that source template. If you change the runtime source, rebuild the distribution rather than making an isolated edit to `dist/vengrathUI.js`. Commit the source changes, the generated runtime files, the new theme CSS, and the updated manifest together.

## How visual parity works

The specimen markup and initialisers are captured from the original theme engine scripts. The first theme (`rich-art-deco.html`) is the base catalogue; the other themes store differences as per-theme overrides. Theme CSS is transformed for Shadow DOM: `html`/`:root` become `:host`, a real `body` element remains inside the shadow root, and `rem` units are pinned so the host page's root font size cannot change the design.

`test/parity.py` compares screenshots of the original pages against the generated gallery. This is a visual regression check, not a substitute for testing component behavior.

## Deliberate differences from the original pages

1. Two latent initializer bugs are repaired: Pagination used `$$()` without its scope, and Star rating in Cyberpunk Terminal used `$` where `$$` was required. See `build/patches.mjs`.
2. The original pages' final integrity pass contains a bad `$$('#lab-tabs …')` call. The library handles the panel state itself.
3. In-specimen `href="#…"` links do not change the host page URL by default; configure `hashLinks: 'allow'` to permit them.
4. Single-component embeds use the bare presentation and suppress page-level theme backgrounds/overlays unless the `page` attribute is set. Component-level surfaces remain part of the component design.
5. Site-relative hero images (for example `/core/graphics/...`) are omitted.

## Themes currently included

The generated manifest contains these 22 themes:

- Arcane Dark Academia (`arcane-dark-academia`)
- Flowery Garden (`flowery-garden`)
- Rich Art Deco (`rich-art-deco`)
- Blood Red Snow White (`blood-red-snow-white`)
- Vengrath Editorial (`vengrath-editorial`)
- Vice City After Dark (`vice-city-after-dark`)
- Cyberpunk Terminal (`cyberpunk-terminal`)
- Odyssey (`odyssey`)
- Opéra des Ombres (`opera-des-ombres`)
- Ghoul Hour (`ghoul-hour`)
- Bal Szeptanych Masek (`bal-szeptanych-masek`)
- Lost Mine of Phandelver (`lost-mine-of-phandelver`)
- Dwarven Runes (`dwarven-runes`)
- Icespire Peak (`icespire-peak`)
- Masks of Nyarlathotep (`masks-of-nyarlathotep`)
- Belle Époque Romana (`belle-epoque-romana`)
- Orbital Wall (`orbital-wall`)
- Modular Rack (`modular-rack`)
- Rise of the Drow (`rise-of-the-drow`)
- Orient Express (`orient-express`)
- Curse of Strahd (`curse-of-strahd`)
- Złota Herezja (`zlota-herezja`)

The source catalogue and original HTML inputs are maintained together in `experiments/UIUX/`; all 22 catalogue entries are available to the build.

## Demos

Run a local HTTP server from the package directory:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/demo/components.html` for the all-component theme explorer, `http://localhost:8000/demo/index.html` for the archive, or `http://localhost:8000/bare-library.html` for the bare component catalogue. The component explorer starts with Flowery Garden and allows switching among the themes in the runtime catalogue.


## Chronicle / Kronika — session archive

Chronicle is an optional standalone custom element, separate from the 63-specimen gallery catalogue:

```html
<script src="src/chronicle.js"></script>
<vengrath-chronicle campaign="my-campaign" theme="ghoul-hour"
  title="Kronika" subtitle="Session archive · notes · recordings"></vengrath-chronicle>
```

The five campaign renderers are `legends-of-barovia`, `ghoul-hour`, `ksiazeta-heartwell`, `odyssey`, and `blood-red-snow-white`. They are intentionally different compositions, not recolors of one card grid: Barovia uses act divisions and a stitched session index; Ghoul Hour uses a vertical watch-thread and clock-face markers; Heartwell uses dated case reports with archival images and YouTube evidence links; Odyssey uses a numbered narrative voyage log with recap links; Blood Red Snow White uses selectable shards in a broken-mirror SVG.

Each `campaign` identifier owns an independent browser-local archive. Chronicle supports session creation, editing and deletion; number, title, date, chapter, location, summary, full notes, archival thumbnail, tags and recording URLs; live search and tag filters; and JSON import/export. The `entries` attribute accepts a JSON array used only to seed a campaign that has no saved archive yet; each entry may include a `thumbnail` URL for an archival image. The optional `base` attribute sets the root path used by Odyssey recap actions (for example, `base="/odyssey/"` in a multi-campaign showcase). Existing browser data takes precedence over seed data, so refreshing the demo does not overwrite edits. The element exposes `archive`, `addSession(data)`, `updateSession(id, data)`, `deleteSession(id)`, `exportJSON()`, and `importJSON(value)`, and emits `chronicle-ready`. Storage is local to the current browser and does not synchronize between devices.

Open `demo/chronicle.html` to compare all five renderers at once. The demo loads session records from the campaign source archives in this repository, including the Odyssey narrative records and Heartwell report markup; it does not substitute invented sample entries. The component is intentionally standalone and does not alter the shared 63-component catalogue or its 25-theme build parity requirements.
