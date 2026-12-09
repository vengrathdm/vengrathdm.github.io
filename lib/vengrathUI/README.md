# Vengrath Interface Kit

**Vengrath UI** is a framework-independent, themeable JavaScript component library. It exposes 70 native-DOM factories for controls, navigation, menus, forms, content, and feedback patterns.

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

All 70 factories are exported from `vengrathUI.js`. The `theme` option accepts any canonical ID in `themes/registry.js`; aliases include `cyberpunk`, `dwarven`, `editorial`, `art-deco`, `dark-academia`, `vice-city`, `snow-white`, `belle-epoque`, and `zlota`.

| Area | Factories |
|---|---|
| Actions and controls | `createButton`, `createMagneticButton`, `createToggleSwitch`, `createSegmentedControl`, `createGooeySegmentedControl`, `createHoldToConfirm`, `createAudioControl`, `createRating`, `createSlider`, `createCheckbox`, `createRadioGroup` |
| Navigation | `createTabs`, `createBreadcrumbs`, `createStepper`, `createPagination`, `createFileNavigation`, `createDockNavigation`, `createSidebarNavigation`, `createHamburgerNavigation`, `createSpatialCarousel` |
| Menus and overlays | `createModal`, `createDrawer`, `createPopover`, `createAnchoredPopover`, `createConfirmationDialog`, `createTooltip`, `createCommandPalette`, `createMenu`, `createRadialMenu`, `createToolbar`, `createMegaMenu`, `createContextMenu` |
| Search and data entry | `createSearchInput`, `createMorphingSearch`, `createAutocomplete`, `createTextInput`, `createTextarea`, `createButtonForm`, `createDateInput`, `createCalendar`, `createSelect`, `createMultiSelect`, `createFileDropzone`, `createFilterChips`, `createPasswordStrength`, `createMultiStepForm`, `createWheelPicker`, `createInlineValidation` |
| Content and feedback | `createCard`, `createLink`, `createAccordion`, `createBadge`, `createProgress`, `createToast`, `createSkeleton`, `createEmptyState`, `createCarousel`, `createSortableTable`, `createMarquee`, `createUndoAction`, `createConnectionStatus`, `createLoadingState`, `createDynamicIsland`, `createTiltCard`, `createCitation`, `createNotificationCenter`, `createCompareSlider`, `createFlipCard`, `createColumnFadeTransition`, `createProximityType` |

See [API reference](./docs/API.md), [63-specimen parity matrix](./docs/SPECIMEN-PARITY.md), [theme contribution guide](./docs/THEME-MIGRATION.md), and the [interactive component demo](./examples/component-demo.html).

## Package structure

```text
lib/vengrathUI/
├── components/       # Native-DOM factories and source-faithful reference specimens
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

The password-strength meter is a simple client-side heuristic, not a security assessment. The multi-step form does not replace application-level validation. The audio control is a UI state control and does not play audio. The library is not an SSR renderer. The 63 Flowery Garden reference specimens are available through `createFloweryGardenSpecimen()` and `createFloweryGardenSpecimenArchive()`, which preserve the source markup, specimen CSS, and interaction initializers. The general-purpose factories are separate reusable components and are not represented as pixel-identical replacements. See the [specimen parity matrix](./docs/SPECIMEN-PARITY.md). The gallery loads the reference fonts automatically. Applications that need the same typography should load Google Fonts Italiana and Cormorant Garamond; the component stylesheet supplies the corresponding font stacks and visual tokens. Pixel-level sign-off still requires browser screenshot review across the reference and responsive viewport sizes.

## Development

Run the static API/theme checks:

```sh
npm run validate
```

For source parity, install the browser-test dependencies and run the Chromium comparison against the checked-in original HTML fixture:

```sh
npm install --no-save playwright@1.56.1 pixelmatch@6.0.0 pngjs@7.0.0
npx playwright install chromium
npm run test:reference
```

The browser test checks all 63 specimens across eight categories, compares their initialized DOM and computed styles, performs screenshot diffs, and exercises representative interactions. The same test runs in the GitHub Actions workflow `.github/workflows/vengrath-ui-reference-parity.yml`. Static validation and browser parity checks do not replace manual accessibility and responsive review.