# Theme contribution guide

This document defines the required process for adding a supported theme to Vengrath Interface Kit. A theme is incomplete until its registry metadata, component tokens, documentation, demo coverage, and validation are updated together.

## Architecture

The package is framework-free and browser-DOM oriented. Public factories live in `components/`, the public entry point is `vengrathUI.js`, theme metadata lives in `themes/registry.js`, and component-scoped theme tokens live in `styles/vengrathUI.css`.

Do not copy gallery HTML, iframe controllers, specimen engines, or experiment-only scripts into this package. The separate gallery may consume the library, but it is not part of this package's runtime.

## Required procedure

1. **Choose a stable ID.** Use lowercase kebab-case, unique across `themes/registry.js`. Do not rename an existing ID without a major-version migration.
2. **Register the theme.** Add one frozen `{ id, name }` record to `THEMES` in `themes/registry.js`. The ID is the value callers pass as `theme`.
3. **Define component tokens.** In `styles/vengrathUI.css`, add the new ID to every theme-token group. Keep selectors scoped to existing `.ui-patterns-*` component roots; never style generic elements or `:root` for a consuming application.
4. **Supply the complete token contract.** Define `--ui-theme-accent`, `--ui-theme-on-accent`, `--ui-theme-text`, `--ui-theme-surface`, `--ui-theme-border`, and `--ui-theme-focus`. Add `--ui-theme-danger`, `--ui-theme-font`, and geometry tokens where used. Check contrast.
5. **Update documentation.** Add the canonical ID and display name to `README.md` and note aliases in `docs/API.md`. Aliases are optional; canonical IDs are preferred.
6. **Update the demo.** Add a representative factory instance using the new theme to `examples/component-demo.html`.
7. **Validate.** Run `npm run validate`; then serve the package over HTTP(S) and check default, hover, active, focus-visible, disabled, and reduced-motion behavior.

## CSS token implementation

The stylesheet groups component roots into token selectors. Add the new theme ID to every corresponding group, preserving component-root coverage and identical semantic token values across groups. Do not add a one-off rule for only `.ui-patterns-button`; all components carrying the same `data-ui-theme` must resolve the same tokens.

```css
.ui-patterns-button[data-ui-theme="my-theme"],
.ui-patterns-segmented[data-ui-theme="my-theme"],
.ui-patterns-audio[data-ui-theme="my-theme"] {
  --ui-theme-accent: #d4af63;
  --ui-theme-on-accent: #071512;
  --ui-theme-text: #f2ead9;
  --ui-theme-surface: #18211e;
  --ui-theme-border: #6d6247;
  --ui-theme-focus: #f0d48e;
}
```

This snippet illustrates token names only. Add the ID to every existing token group rather than creating a partial isolated group.

## Gallery integration (separate repository layer)

If a theme should also appear in the Vengrath specimen gallery, follow the exact HTML migration procedure in [the gallery theme migration guide](../../../ui-patterns/THEME-MIGRATION.md), then register the gallery page in the gallery's own registry. Keep gallery HTML, iframe bridges, page bootstraps, and specimen engines outside `lib/vengrathUI/`. The gallery may load this package's stylesheet, but the package must not depend on the gallery.

## Non-negotiable review checks

- Existing theme IDs and aliases continue to resolve.
- All public component root classes receive the new theme tokens.
- No global selectors or unscoped host-page styling are introduced.
- All 59 public factories remain exported and documented.
- The demo includes the new theme.
- The validator passes and browser interaction checks are recorded before release.