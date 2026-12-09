# STRICT THEME MIGRATION AND CONTRIBUTION RULES

This document is normative. A theme is not considered migrated until every required step and verification check below is complete. Do not treat these instructions as optional suggestions.

## 0. Non-negotiable architecture

The repository has two separate responsibilities:

- `experiments/UIUX/` is the historical/source archive. Preserve it as the reference implementation. Do not delete, rename, or overwrite the original file when migrating.
- `ui-patterns/` is the maintained gallery and public component library. New production theme pages belong in `ui-patterns/themes/`. Public reusable component factories belong in `ui-patterns/js/components.js` (or a dedicated module exported from `ui-patterns/index.js`).

A theme supplies appearance and, only when genuinely necessary, theme-specific enhancement behavior. A theme must not fork a component's core behavior. Do not paste a full theme HTML document into a component factory. Do not copy a specimen's interaction code into a theme page just to make its colors or animation look different.

The public API is framework-independent native DOM. Factories return DOM nodes; they do not depend on the gallery, an iframe, global page IDs, or the original experiment's DOM structure.

## 1. Naming and source preservation

1. Give the theme a unique lowercase kebab-case ID. Use only letters, digits, and hyphens; do not include spaces, underscores, or a file extension in the ID.
2. Name the production page exactly `ui-patterns/themes/<theme-id>.html`.
3. Keep the original experiment file in `experiments/UIUX/` unchanged. If the original is elsewhere, copy it into the archive before editing the production copy.
4. Never reuse an existing theme ID or silently replace an existing theme page. Check `ui-patterns/js/theme-registry.js` and `ui-patterns/themes/` first.
5. The theme ID, HTML filename, CSS filename, registry entry, and optional enhancement key must use the same slug.

## 2. Create the production HTML page

Start from the new source HTML, not from an existing production theme with another theme's visual design. Copy it to `ui-patterns/themes/<theme-id>.html`, then migrate it to the shared page contract.

The production document MUST:

- Have a valid `<!doctype html>`, `<html lang="…">`, UTF-8 charset, and viewport metadata.
- Declare the engine variant on the root element using `data-engine-variant`. Use `base` unless the actual specimen interactions require one of the existing specialized variants: `cursed`, `cyberpunk`, `dwarven`, or `zlota`. Palette resemblance is not a reason to choose a specialized engine.
- Contain exactly one element with `id="lab-tabs"`, as a navigation/tablist container.
- Contain exactly one element with `id="lab-panels"`, as the specimen panel container.
- Load `../js/theme-page.js` once as a module, after the document's shared hooks exist.
- Load its theme CSS and fonts using paths relative to `ui-patterns/themes/<theme-id>.html`.
- Preserve the original theme's typography, colors, decorative assets, and responsive design where possible, but scope overrides so they do not unintentionally hide controls, break focus states, or disable specimen interactions.

Use this body structure; theme-specific header and footer content may be added around it:

```html
<body>
  <header>
    <div class="eyebrow">YOUR THEME LABEL</div>
    <h1>YOUR THEME TITLE</h1>
    <p>A short description of this specimen collection.</p>
  </header>

  <nav class="lab-tabs" id="lab-tabs"
       role="tablist" aria-label="Specimen collections"></nav>
  <main id="lab-panels"></main>

  <script type="module" src="../js/theme-page.js"></script>
</body>
```

Do not rename `lab-tabs` or `lab-panels`. Do not replace them with a framework component. Do not add a second gallery engine script. Do not keep the old monolithic specimen-rendering script from the source HTML: the shared engine owns specimen creation now.

The five supported engine variants are loaded by `js/specimen-engine.js`. If your page needs a genuinely new interaction variant, stop and document the behavior difference first; do not invent a new variant name in HTML without implementing and registering that engine.

## 3. Extract theme design tokens

Copy `ui-patterns/css/themes/_template.css` to `ui-patterns/css/themes/<theme-id>.css`. This file contains the page-level design tokens for the isolated gallery document. It MUST define the tokens consumed by the public components on `:root` as well as any page-only tokens needed by the theme HTML.

Use this exact token contract:

```css
:root {
  --ui-theme-accent: #d4af63;
  --ui-theme-on-accent: #071512;
  --ui-theme-text: #f2ead9;
  --ui-theme-surface: #18211e;
  --ui-theme-border: #6d6247;
  --ui-theme-focus: #f0d48e;
  --ui-theme-danger: #b3261e;
  --ui-theme-font: system-ui, sans-serif;
  --ui-button-radius: 4px;
  --ui-button-letter-spacing: .02em;
}
```

Replace the example values with colors, fonts, and geometry sampled from the source theme. Do not redefine the semantic meaning of the tokens. Accent is the main interactive accent; on-accent is the readable foreground placed on accent; text is the normal foreground; surface is the component surface; border is the component boundary; focus is the visible keyboard focus color; danger is destructive-action color.

The standalone gallery page may retain additional page-level variables such as `--bg`, `--card`, `--ink`, `--mut`, `--a`, `--b`, and `--l`. Those are page design variables, not substitutes for the public component tokens. Map them to the public token contract in the theme CSS. Link this stylesheet from the theme HTML using `../css/themes/<theme-id>.css`.

The theme CSS MUST NOT globally restyle every `button`, `input`, `article`, or `section` in a way that leaks into the host application. In the theme HTML page, global styling is acceptable only within that isolated page. In the shared component stylesheet, every rule MUST be scoped to a `.ui-patterns-…` component class.

## 4. Register the theme in the one canonical registry

Add exactly one object to `THEMES` in `ui-patterns/js/theme-registry.js`. Use this shape:

```js
{
  id: "my-new-theme",
  name: "My New Theme",
  file: "themes/my-new-theme.html",
  bar: "#111111",
  text: "#eeeeee",
  accent: "#d4af37",
  onAccent: "#111111"
}
```

Important: `file` is relative to the `ui-patterns/` directory, so it MUST begin with `themes/`. This path is used by `js/gallery.js` as the iframe source. Do not use `../`, an absolute URL, or a path relative to the HTML file.

The registry drives the gallery picker and theme enumeration. Do not hand-author a matching picker button. Do not maintain a second theme list in another JavaScript file. The component library validates canonical IDs against this registry, so a theme that is absent from it is not a supported public theme.

## 5. Register the public component theme tokens

Add a matching theme-token selector to `ui-patterns/css/components.css` for the new ID. Extend the existing shared theme-token rule set so every public component root that uses theme variables receives the same values. Do not add one-off color overrides to individual component selectors unless the component genuinely needs a semantic exception.

Use this selector shape (include every component root class listed below; keep the declaration values identical to the new theme's token file):

```css
:is(
  .ui-patterns-button, .ui-patterns-segmented, .ui-patterns-audio,
  .ui-patterns-badge, .ui-patterns-toggle, .ui-patterns-accordion,
  .ui-patterns-modal, .ui-patterns-toast, .ui-patterns-progress,
  .ui-patterns-rating, .ui-patterns-field, .ui-patterns-checkbox,
  .ui-patterns-tooltip, .ui-patterns-popover, .ui-patterns-skeleton,
  .ui-patterns-empty-state, .ui-patterns-filter-chips, .ui-patterns-pagination,
  .ui-patterns-tabs, .ui-patterns-breadcrumbs, .ui-patterns-stepper,
  .ui-patterns-card, .ui-patterns-link, .ui-patterns-search,
  .ui-patterns-radio-group, .ui-patterns-dropzone,
  .ui-patterns-drawer, .ui-patterns-command-palette, .ui-patterns-carousel,
  .ui-patterns-table, .ui-patterns-password, .ui-patterns-multistep,
  .ui-patterns-wheel, .ui-patterns-marquee, .ui-patterns-undo,
  .ui-patterns-connection, .ui-patterns-loading, .ui-patterns-menu,
  .ui-patterns-autocomplete, .ui-patterns-multiselect, .ui-patterns-dynamic-island,
  .ui-patterns-tilt-card, .ui-patterns-file-navigation, .ui-patterns-citation,
  .ui-patterns-notification-center, .ui-patterns-magnetic-button,
  .ui-patterns-dock, .ui-patterns-radial-menu, .ui-patterns-toolbar,
  .ui-patterns-mega-menu, .ui-patterns-context-menu, .ui-patterns-compare,
  .ui-patterns-flip-card, .ui-patterns-inline-validation
)[data-ui-theme="my-new-theme"] {
  --ui-theme-accent: #d4af63;
  --ui-theme-on-accent: #071512;
  --ui-theme-text: #f2ead9;
  --ui-theme-surface: #18211e;
  --ui-theme-border: #6d6247;
  --ui-theme-focus: #f0d48e;
  --ui-theme-danger: #b3261e;
  --ui-theme-font: system-ui, sans-serif;
  --ui-button-radius: 4px;
  --ui-button-letter-spacing: .02em;
}
```

The example values are placeholders. Replace them with the values from your new theme. This selector is required because the component roots carry `data-ui-theme`; page-level `:root` tokens alone do not override the built-in per-theme component token rules.

Then verify the theme stylesheet is loadable from the theme page:

```html
<link rel="stylesheet" href="../css/themes/my-new-theme.css">
```

For a consuming application, load the shared component stylesheet. The selected theme values are included in its matching `data-ui-theme` selector, so a separate page-level theme stylesheet is not required:

```html
<link rel="stylesheet" href="/ui-patterns/css/components.css">
```

The page-level theme stylesheet is loaded by the isolated theme HTML only; do not import its global page rules into an unrelated host application.

The theme ID on every created component still needs to match the registry ID:

```js
createButton({ label: "Save", theme: "my-new-theme" });
```

Do not add an alias unless there is a clear, stable shorthand worth supporting. Canonical IDs are preferred.

## 6. Migrate specimen markup and behavior correctly

When the source HTML contains a specimen that already corresponds to a public factory, use the factory in application code rather than copying the specimen's raw markup and event handlers. Current public factories include:

- Actions and controls: `createButton`, `createMagneticButton`, `createToggleSwitch`, `createSegmentedControl`, `createHoldToConfirm`, `createAudioControl`, `createRating`, `createSlider`, `createCheckbox`, `createRadioGroup`.
- Navigation: `createTabs`, `createBreadcrumbs`, `createStepper`, `createPagination`, `createFileNavigation`, `createDockNavigation`.
- Menus and overlays: `createModal`, `createDrawer`, `createPopover`, `createTooltip`, `createCommandPalette`, `createMenu`, `createRadialMenu`, `createToolbar`, `createMegaMenu`, `createContextMenu`.
- Search and data entry: `createSearchInput`, `createAutocomplete`, `createTextInput`, `createTextarea`, `createDateInput`, `createSelect`, `createMultiSelect`, `createFileDropzone`, `createFilterChips`, `createPasswordStrength`, `createMultiStepForm`, `createWheelPicker`, `createInlineValidation`.
- Content and feedback: `createCard`, `createLink`, `createAccordion`, `createBadge`, `createProgress`, `createToast`, `createSkeleton`, `createEmptyState`, `createCarousel`, `createSortableTable`, `createMarquee`, `createUndoAction`, `createConnectionStatus`, `createLoadingState`, `createDynamicIsland`, `createTiltCard`, `createCitation`, `createNotificationCenter`, `createCompareSlider`, `createFlipCard`.

Import factories from the public entry point, not from private gallery engine files:

```js
import {
  createButton,
  createAccordion,
  createToast
} from "../index.js";

const save = createButton({
  label: "Save changes",
  variant: "primary",
  theme: "my-new-theme"
});

const faq = createAccordion({
  theme: "my-new-theme",
  items: [
    { title: "What is this?", content: "A reusable component." },
    { title: "Can it be themed?", content: "Yes, through the theme tokens." }
  ]
});

document.querySelector("#app").append(save, faq);
```

For the gallery itself, the engine still owns specimen card registration and the theme page still owns the two shared mount points. If a specimen is not yet represented by a public factory, do not claim it has been migrated. Extract its structure and behavior into a reusable factory first, then add a gallery registration that demonstrates that same factory or the same shared implementation. The gallery and the public API must not become two competing implementations.

A specimen factory MUST:

1. Return a native DOM element (or a documented small group/container of elements) and expose a clear, stable options object.
2. Validate required options and reject unsupported variants instead of silently ignoring them.
3. Accept the canonical `theme` ID and apply it through `data-ui-theme` on its component root.
4. Use semantic native elements and accessible names, labels, states, and keyboard behavior.
5. Attach listeners only to elements it creates. Do not query global IDs or depend on the gallery's `$()`, `on()`, `clamp()`, or `add()` helpers.
6. Keep application actions outside the component. Expose callbacks such as `onChange`, `onConfirm`, or `onDismiss`; do not hardcode a real destructive operation or external side effect.
7. Respect `prefers-reduced-motion` and never make animation the only way to understand state.
8. Have styles scoped to its `.ui-patterns-<component>` class. Do not rely on the theme page's broad selectors such as `button { … }`.
9. Be documented in `API.md` with parameters, return type, callbacks, accessibility behavior, and a working example; link the reference from `README.md`.
10. Be included in the standalone component demo and tested in at least one light and one dark theme.

Additional public factories also include `createDrawer`, `createCommandPalette`, `createCarousel`, `createSortableTable`, `createPasswordStrength`, `createMultiStepForm`, `createWheelPicker`, `createMarquee`, `createUndoAction`, `createConnectionStatus`, `createLoadingState`, `createMenu`, `createAutocomplete`, `createMultiSelect`, `createDynamicIsland`, `createTiltCard`, `createFileNavigation`, `createCitation`, `createNotificationCenter`, `createMagneticButton`, `createDockNavigation`, `createRadialMenu`, `createToolbar`, `createMegaMenu`, `createContextMenu`, `createCompareSlider`, `createFlipCard`, and `createInlineValidation`. These are generic reusable controls, not exact reproductions of every bespoke animation or art-directed interaction in the source archive.\n\n## 7. Theme-specific enhancements: strict exception path

Use `js/theme-enhancements/<theme-id>.js` only when the theme needs behavior that cannot be expressed as appearance tokens or an existing public component option. This is an exception, not the default.

If needed:

1. Export exactly `applyThemeEnhancements()`.
2. Query only elements inside the current theme document.
3. Do not reimplement a shared factory's core interaction.
4. Do not add another specimen engine or mutate `THEMES`.
5. Add an explicit loader entry to the `enhancements` map in `js/theme-page.js`.
6. Set `data-theme-enhancement="<theme-id>"` on the root HTML element.
7. Explain why tokens or a component option were insufficient in the pull request.

If the enhancement is actually a generally reusable interaction, extract it as a factory instead of putting it in the theme enhancement directory.

## 8. Required validation before calling a theme complete

Run through every check below. A missing check means the migration is incomplete.

- [ ] The original source HTML remains unchanged in `experiments/UIUX/`.
- [ ] The production HTML exists at `ui-patterns/themes/<theme-id>.html`.
- [ ] The production HTML contains one `#lab-tabs` and one `#lab-panels`.
- [ ] The production HTML loads `../js/theme-page.js` exactly once as a module.
- [ ] The engine variant is valid and chosen for behavior, not palette.
- [ ] The theme CSS file exists and defines every required `--ui-theme-*` token.
- [ ] The registry entry uses `file: "themes/<theme-id>.html"`.
- [ ] The component stylesheet includes theme tokens for the new canonical ID.
- [ ] Every public component in the demo renders in this theme without leaking page styles.
- [ ] The gallery picker discovers the new theme without manually authored picker markup.
- [ ] Switching to the theme works on the gallery page; direct loading of its HTML also works.
- [ ] The Button specimen skin is read from the actual child page by the existing theme loader.
- [ ] Tabs and global search synchronize between parent and child.
- [ ] Keyboard focus is visible; controls can be used without a pointer.
- [ ] Reduced-motion preferences are respected.
- [ ] Mobile-width layout has no horizontal overflow or clipped controls.
- [ ] The browser console has no module, asset, or initializer errors.
- [ ] Representative interactions from every specimen category still work.
- [ ] README and component demo are updated if a new public factory was added.

## 9. Exact pull-request contents

A normal theme-only migration should change these files:

- `ui-patterns/themes/<theme-id>.html`
- `ui-patterns/css/themes/<theme-id>.css`
- `ui-patterns/js/theme-registry.js`
- `ui-patterns/css/components.css` (new theme token selector)

It may also change:

- `ui-patterns/js/theme-page.js` and `ui-patterns/js/theme-enhancements/<theme-id>.js`, but only when the strict exception path in section 7 is justified.
- `ui-patterns/README.md`, if the documented theme catalogue or usage examples need updating.

A component extraction should change:

- `ui-patterns/js/components.js` or a dedicated module under `ui-patterns/js/`
- `ui-patterns/index.js` to export the factory
- `ui-patterns/css/components.css` for scoped styles and theme token coverage
- `ui-patterns/README.md` for API documentation
- `ui-patterns/component-demo.html` for a working demonstration

Do not commit only the new HTML file and call the theme integrated. Do not update the registry without adding the matching page and tokens. Do not add a factory without exporting and documenting it.

## 10. Final rule

When uncertain whether code belongs in a theme, a specimen factory, or the gallery engine, choose the narrowest reusable layer:

- Appearance belongs in theme CSS and semantic tokens.
- Reusable interaction and DOM structure belong in a public factory.
- Theme-only behavior belongs in a registered enhancement module, only when unavoidable.
- Theme selection, iframe lifecycle, cross-frame synchronization, and specimen catalogue rendering belong in the gallery/engine.

This separation is mandatory. It is what prevents every new HTML theme from becoming another independent copy of the UI library.
