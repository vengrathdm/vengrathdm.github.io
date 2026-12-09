# Vengrath Interface Kit

**Vengrath UI** is a framework-independent, themeable JavaScript component library. It exposes 59 native-DOM factories for controls, navigation, menus, forms, content, and feedback patterns.

- Package: `vengrath-ui`
- ESM entry: `vengrathUI.js`
- Optional browser global: `VengrathUI`
- Runtime dependencies: none
- Rendering target: browser DOM (not SSR)

## Installation

```sh
npm install vengrath-ui
```

Load the stylesheet once:

```js
import "vengrath-ui/styles.css";
import { createButton } from "vengrath-ui";

const save = createButton({ label: "Save changes", variant: "primary", theme: "cyberpunk", onClick: () => console.log("Saved") });
document.body.append(save);
```

For direct browser ESM use without a bundler:

```html
<link rel="stylesheet" href="./styles/vengrathUI.css">
<script type="module">
  import { createButton } from "./vengrathUI.js";
  document.body.append(createButton({ label: "Save changes", variant: "primary", theme: "cyberpunk" }));
</script>
```

To expose the optional global namespace, import `vengrathUI.global.js` as a module. It assigns the frozen API namespace to `globalThis.VengrathUI`; the normal ESM entry does not pollute globals.

## Public API

All 59 factories are exported from `vengrathUI.js`. The `theme` option accepts any canonical ID in `themes/registry.js`; aliases include `cyberpunk`, `dwarven`, `editorial`, `art-deco`, `dark-academia`, `vice-city`, `snow-white`, `belle-epoque`, and `zlota`.

| Area | Factories |
|---|---|
| Actions and controls | `createButton`, `createMagneticButton`, `createToggleSwitch`, `createSegmentedControl`, `createHoldToConfirm`, `createAudioControl`, `createRating`, `createSlider`, `createCheckbox`, `createRadioGroup` |
| Navigation | `createTabs`, `createBreadcrumbs`, `createStepper`, `createPagination`, `createFileNavigation`, `createDockNavigation` |
| Menus and overlays | `createModal`, `createDrawer`, `createPopover`, `createTooltip`, `createCommandPalette`, `createMenu`, `createRadialMenu`, `createToolbar`, `createMegaMenu`, `createContextMenu` |
| Search and data entry | `createSearchInput`, `createAutocomplete`, `createTextInput`, `createTextarea`, `createDateInput`, `createSelect`, `createMultiSelect`, `createFileDropzone`, `createFilterChips`, `createPasswordStrength`, `createMultiStepForm`, `createWheelPicker`, `createInlineValidation` |
| Content and feedback | `createCard`, `createLink`, `createAccordion`, `createBadge`, `createProgress`, `createToast`, `createSkeleton`, `createEmptyState`, `createCarousel`, `createSortableTable`, `createMarquee`, `createUndoAction`, `createConnectionStatus`, `createLoadingState`, `createDynamicIsland`, `createTiltCard`, `createCitation`, `createNotificationCenter`, `createCompareSlider`, `createFlipCard` |

See [API reference](./docs/API.md), [theme contribution guide](./docs/THEME-MIGRATION.md), and the [interactive component demo](./examples/component-demo.html).

## Package structure

```text
lib/vengrathUI/
├── components/       # Native-DOM component factories
├── docs/             # API and theme contribution documentation
├── examples/         # Standalone interactive demo and local assets
├── scripts/          # Package validation
├── styles/           # Scoped component stylesheet and theme tokens
├── themes/           # Canonical theme metadata
├── vengrathUI.js     # Public ESM entry point
├── vengrathUI.global.js
├── package.json
└── README.md
```

## Important behavior and limitations

Factories return native DOM nodes and must be called in a browser document. Load `styles/vengrathUI.css` once. The package does not provide framework bindings, routing, application data fetching, or destructive side effects. Connect application behavior through callbacks.

The password-strength meter is a simple client-side heuristic, not a security assessment. The multi-step form does not replace application-level validation. The audio control is a UI state control and does not play audio. The library is not an SSR renderer and does not claim exact visual parity with every art-directed gallery specimen.

## Development

```sh
npm run validate
```

Then serve the package over HTTP(S) and manually test the demo. Static validation does not replace browser, accessibility, responsive, or visual-regression testing.