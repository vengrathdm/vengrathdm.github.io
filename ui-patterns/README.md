# Vengrath Interface Kit

A modular, no-build UI specimen gallery. The production copy lives in this folder; the earlier source archive in `experiments/UIUX/` is intentionally left unchanged.

**Vengrath UI** is the short name of the **Vengrath Interface Kit**. The JavaScript package is `vengrath-ui`, with `vengrathUI.js` as its public ESM entry point and `VengrathUI` as its optional browser-global namespace.

For applications that prefer a browser global, load `vengrathUI.global.js` as a module after including the component stylesheet:

```html
<link rel="stylesheet" href="./ui-patterns/css/components.css">
<script type="module" src="./ui-patterns/vengrathUI.global.js"></script>
<script>
  const save = VengrathUI.createButton({ label: "Save changes", theme: "cyberpunk" });
  document.body.append(save);
</script>
```

Open `index.html` through an HTTP(S) server (GitHub Pages works). Native JavaScript modules are used, so direct `file://` opening is not a supported runtime.

## Layout

```text
ui-patterns/
├── index.html
├── index.js
├── component-demo.html
├── assets/
│   ├── compare-before.svg
│   └── compare-after.svg
├── scripts/
│   └── validate.mjs
├── README.md
├── API.md
├── THEME-MIGRATION.md
├── package.json
├── css/
│   ├── gallery.css
│   ├── components.css
│   └── themes/
│       └── _template.css
├── js/
│   ├── gallery.js
│   ├── theme-registry.js
│   ├── theme-loader.js
│   ├── theme-page.js
│   ├── specimen-engine.js
│   ├── specimen-bridge.js
│   ├── components.js
│   ├── advanced-components.js
│   ├── specimens/
│   ├── engines/
│   └── theme-enhancements/
└── themes/
    └── [one standalone HTML page per theme]
```

## Responsibilities

`index.html` is a small document shell. It loads `css/gallery.css` and the `js/gallery.js` entry module.

`gallery.js` builds the theme picker from `theme-registry.js`, creates and switches theme iframes, remembers the selected theme in the URL hash and local storage, and relays the selected specimen tab and search query between pages.

`theme-registry.js` is the single source of truth for theme IDs, display names, child-page paths, and fallback navbar colors. Each `file` path is relative to this folder.

`theme-loader.js` loads each theme's CSS in an isolated hidden iframe, inserts the exact Button specimen probe, reads its computed styles and interaction-state rules, and mirrors them onto the corresponding picker button. It applies the 1.5× picker scale after the specimen skin has been copied; keep this ordering intact.

`specimen-engine.js` dynamically imports only the source-compatible engine variant required by the selected theme. The variants in `js/engines/` remain separate because the source themes contain meaningful differences in specimen content or interaction implementations. They share the same mounting contract: each exports `mountSpecimens()`.

The `js/specimens/` directory contains reusable registrations for shared interactive specimens. Each module exports a `register…(add)` function and receives the engine's card-registration function. The Button and audio-control registrations are shared by every engine. Gooey tabs use a shared registration, with a separate Cyberpunk variant where the source implementation differs. Hold-to-confirm is split into base, Cyberpunk, Dwarven, and Złota variants so the existing progress indicators and completion behavior remain intact.

`specimen-bridge.js` owns the shared parent/iframe protocol. `theme-page.js` mounts the selected specimen engine, loads an optional theme enhancement module, then connects the bridge.

`js/theme-enhancements/` contains optional theme-specific behavior extracted from the extra inline scripts in selected source themes. These run after the specimen engine has rendered its DOM and before the parent bridge is connected.

Theme HTML files contain their theme-specific document metadata and visual CSS. Their root element declares the engine variant and, where needed, the theme enhancement key. Theme-specific appearance remains in CSS rather than being moved into JavaScript.

## Theme page contract

A theme page is a complete HTML document and can be opened directly on the site. It must keep the shared archive DOM hooks expected by the engine: `#lab-tabs` for category controls and `#lab-panels` for specimen cards. It must load the shared page bootstrap:

```html
<html lang="en" data-engine-variant="base">
...
<script type="module" src="../js/theme-page.js"></script>
</html>
```

The supported engine variants are `base`, `cursed`, `cyberpunk`, `dwarven`, and `zlota`. Select the variant matching the source behavior; do not choose one merely for its theme palette. If a theme has a supplemental enhancement module, add `data-theme-enhancement="theme-slug"` to the root element. The matching loader is explicitly registered in `theme-page.js`.

The existing Button specimen markup remains part of the specimen catalogue:

```html
<div class="everyday-button-demo">
  <button type="button" class="everyday-button">Save changes</button>
  <small class="everyday-button-status" role="status" aria-live="polite">Ready</small>
</div>
```

The `.everyday-button-demo .everyday-button` selector is a contract used by the theme-skin loader. Keep the wrapper, button class, and live status element stable. Theme CSS should define the actual default, hover, active, focus, and disabled states as appropriate. The gallery samples the actual specimen; do not create a separate approximation in the parent navbar.

## Parent/child synchronization

The child sends `archive:ready` with its selected tab and search query. The parent sends `archive:set` when it needs to synchronize a newly loaded child. The child sends `archive:state` after user changes. The shared bridge prevents parent-applied state from being echoed back as a user change.

Keep the message names and payload fields stable on both sides. Messages are restricted to the same origin. If this protocol changes, update the parent controller and child bridge together.

## Adding a theme

Add the theme's standalone HTML under `themes/`. Ensure it uses the correct engine variant, keeps the required DOM hooks, Button specimen contract, and bridge bootstrap, and has any theme-specific styles or enhancement module in place.

Then add one entry to the `THEMES` array in `js/theme-registry.js`:

```js
{
  id: "my-theme",
  name: "My Theme",
  file: "themes/my-theme.html",
  bar: "#111111",
  text: "#eeeeee",
  accent: "#d4af37",
  onAccent: "#111111"
}
```

Use a unique hash-safe ID and an exact relative path. The parent creates the picker button automatically and samples its visual skin from the child Button specimen. Do not manually add navbar button markup.

## Adding specimen behavior

Shared specimen markup, content, and initialization are in the selected engine module. When adding a shared specimen, update the engine variants deliberately and keep their catalogues aligned. For behavior needed by only one theme, prefer a small enhancement module under `js/theme-enhancements/` and register it in `theme-page.js`.

Preserve the interaction contract of established specimens, especially the Gooey segmented control and hold-to-confirm/delete progress indicator. Theme CSS may restyle them but should not remove their behavior or visible feedback.

## Verification

Use an HTTP(S) server, then check the gallery picker, all theme switches, hash/local-storage restoration, synchronized tabs and search, Button skin transfer, and representative specimen interactions. Source-level syntax checks do not replace browser testing.


## Public JavaScript component API

The folder is also an installable/no-build JavaScript component package. The public entry point is `vengrathUI.js`; it creates native DOM elements and does not depend on the gallery, an iframe, a framework, or a build step.

Load the component stylesheet once:

```html
<link rel="stylesheet" href="./ui-patterns/css/components.css">
<script type="module">
  import { createButton } from "./ui-patterns/vengrathUI.js";

  const button = createButton({
    variant: "primary",
    theme: "cyberpunk",
    label: "Save changes",
    onClick: () => console.log("Saved")
  });

  document.body.append(button);
</script>
```

For npm-style package use, the package metadata exposes the root module as `vengrath-ui`, and the stylesheet as `vengrath-ui/styles.css`. The package currently has no build step or runtime dependencies.

### createButton(options)

Returns an `HTMLButtonElement`. Supported options are:

| Option | Values / type | Default |
|---|---|---|
| `label` | non-empty string | required |
| `variant` | `primary`, `secondary`, `outline`, `ghost`, `danger` | `primary` |
| `theme` | registered theme ID or alias | `arcane-dark-academia` |
| `size` | `small`, `medium`, `large` | `medium` |
| `disabled` | boolean | `false` |
| `type` | `button`, `submit`, `reset` | `button` |
| `className` | additional CSS class string | empty |
| `id`, `title`, `ariaLabel` | strings | omitted |
| `onClick` | click event callback | omitted |
| `attributes` | object of additional HTML attributes | omitted |

The short alias `cyberpunk` resolves to the registered `cyberpunk-terminal` theme. Other aliases are declared in `vengrathUI.js`; every canonical theme ID is accepted directly. Unknown themes, variants, sizes and button types throw descriptive errors rather than silently falling back.

Theme styling is deliberately component-scoped. The library stylesheet supplies a consistent semantic variant system and per-theme tokens; it does not import the large theme-page stylesheets, which are designed for complete specimen pages and would leak unrelated page styling into consuming applications. This first public component API is therefore a stable, usable foundation, not a claim that every gallery specimen has already been extracted as an independent factory.

### Package development and limitations

The package is browser-DOM oriented: call factories after a document exists. It is not currently an SSR renderer. The gallery remains available through `index.html`, independently of the public component entry point. Keep the two responsibilities separate: gallery engines preserve the original demonstrations, while public factories expose stable, independently consumable components.

Before publishing to a package registry, replace the repository's `UNLICENSED` package license value with the intended license and decide whether the package should be published publicly.


### Additional component factories

The public entry point also exports `createSegmentedControl()`, `createHoldToConfirm()`, and `createAudioControl()`. They return native DOM elements and use the same registered theme names.

```js
import {
  createButton,
  createSegmentedControl,
  createHoldToConfirm,
  createAudioControl
} from "./ui-patterns/vengrathUI.js";

document.body.append(
  createButton({ label: "Save changes", theme: "cyberpunk" }),
  createSegmentedControl({
    options: ["Day", "Week", "Month"],
    value: "Week",
    onChange: value => console.log("View:", value)
  }),
  createHoldToConfirm({
    label: "Hold to delete",
    duration: 1200,
    onConfirm: () => console.log("Confirmed")
  }),
  createAudioControl({
    volume: 70,
    onVolumeChange: value => console.log("Volume:", value),
    onPlayChange: playing => console.log("Playing:", playing)
  })
);
```

`createSegmentedControl` supports arrow-key navigation, Home/End, focus management, and `aria-pressed` state. `createHoldToConfirm` requires a continuous pointer or Space/Enter hold and cancels its progress when the hold is released or interrupted. `createAudioControl` provides a native range slider and a separate play/pause state; it is a UI control only and does not create or play audio itself.


A structural validator is provided at `ui-patterns/scripts/validate.mjs`. Run it from the repository root with `node ui-patterns/scripts/validate.mjs`; it checks all 22 theme registry paths, required theme-page hooks, component theme-token coverage, the 59 factory declarations, API documentation, demo coverage, and package contents. `.github/workflows/ui-patterns-validation.yml` also runs JavaScript syntax checks and this validator in GitHub Actions. This is a structural check, not a substitute for browser interaction or visual regression testing.

## Public component catalogue

The public entry point exports 59 native-DOM factories from one import path. Include `css/components.css` once; pass the canonical theme ID in each factory's `theme` option. Full signatures, required and optional parameters, return types, callbacks, and accessibility behavior are documented in the [Public API reference](./API.md).

| Area | Factories |
|---|---|
| Actions and controls | `createButton`, `createMagneticButton`, `createToggleSwitch`, `createSegmentedControl`, `createHoldToConfirm`, `createAudioControl`, `createRating`, `createSlider`, `createCheckbox`, `createRadioGroup` |
| Navigation | `createTabs`, `createBreadcrumbs`, `createStepper`, `createPagination`, `createFileNavigation`, `createDockNavigation` |
| Menus and overlays | `createModal`, `createDrawer`, `createPopover`, `createTooltip`, `createCommandPalette`, `createMenu`, `createRadialMenu`, `createToolbar`, `createMegaMenu`, `createContextMenu` |
| Search and data entry | `createSearchInput`, `createAutocomplete`, `createTextInput`, `createTextarea`, `createDateInput`, `createSelect`, `createMultiSelect`, `createFileDropzone`, `createFilterChips`, `createPasswordStrength`, `createMultiStepForm`, `createWheelPicker`, `createInlineValidation` |
| Content and feedback | `createCard`, `createLink`, `createAccordion`, `createBadge`, `createProgress`, `createToast`, `createSkeleton`, `createEmptyState`, `createCarousel`, `createSortableTable`, `createMarquee`, `createUndoAction`, `createConnectionStatus`, `createLoadingState`, `createDynamicIsland`, `createTiltCard`, `createCitation`, `createNotificationCenter`, `createCompareSlider`, `createFlipCard` |

All factories return native DOM nodes. Form factories expose their underlying input as `.control` where applicable. Stateful controls expose callbacks or small imperative methods where documented in their JSDoc. The API does not include framework bindings, application data fetching, routing, or destructive side effects.

Example:

```js
import {
  createButton,
  createTabs,
  createAccordion,
  createToast,
  createProgress
} from "./ui-patterns/vengrathUI.js";

const save = createButton({
  label: "Save changes",
  variant: "primary",
  theme: "cyberpunk",
  onClick: () => console.log("Save requested")
});

const tabs = createTabs({
  theme: "cyberpunk",
  tabs: [
    { label: "Overview", content: "Overview content" },
    { label: "Details", content: "Details content" }
  ]
});

const faq = createAccordion({
  theme: "cyberpunk",
  items: [{ title: "How does it work?", content: "It uses native DOM." }]
});

const progress = createProgress({ label: "Upload", value: 45, theme: "cyberpunk" });
const notice = createToast({ message: "Saved", tone: "success", theme: "cyberpunk" });

document.body.append(save, tabs, faq, progress, notice);
```

The standalone [component demo](./component-demo.html) demonstrates the initial interaction patterns and representative catalogue factories. Keep it updated whenever new public factories are added. The advanced display factories are intentionally generic primitives; they do not attempt to reproduce every highly bespoke visual effect in the historical specimen HTML.

## Strict theme migration policy

**Do not migrate a theme by copying its full HTML into the library.** The source HTML is a visual and behavioral reference. Production theme HTML, theme token CSS, reusable component factories, and gallery registration are separate layers.

The mandatory, exact process is documented in [THEME-MIGRATION.md](./THEME-MIGRATION.md). Follow it for every new theme. In summary, preserve the original experiment, create `themes/<theme-id>.html`, retain the `#lab-tabs` and `#lab-panels` hooks, load `../js/theme-page.js`, create `css/themes/<theme-id>.css` with the required `--ui-theme-*` tokens, add a registry entry whose `file` begins with `themes/`, and add the theme's tokens to `css/components.css`. A theme is incomplete until the browser verification checklist in that document passes.

The registry's `file` paths are relative to the `ui-patterns/` directory, not relative to the theme HTML file. Example: `file: "themes/my-new-theme.html"`.

## Component extraction policy

When a specimen from a source theme is promoted into the public library, implement its DOM structure and interaction once as a public factory, export it from `vengrathUI.js`, style it using scoped `.ui-patterns-*` selectors, document it, and add it to the demo. Gallery engine code should demonstrate or register that shared implementation rather than becoming a second competing implementation. Theme-specific enhancement modules are an exception for behavior that genuinely cannot be expressed as theme tokens or factory options.
