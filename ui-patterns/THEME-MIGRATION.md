# STRICT GALLERY THEME HTML MIGRATION

This document is normative. A gallery theme is not complete until its source preservation, production HTML, theme CSS, gallery registry, Vengrath UI theme tokens, and browser checks are all complete.

## 0. Repository boundaries

- `experiments/UIUX/` is the historical source archive. Preserve original experiment files unchanged.
- `ui-patterns/` contains the specimen gallery: standalone theme HTML, page-level theme CSS, gallery registry, iframe lifecycle, specimen engines, and theme-only enhancements.
- `lib/vengrathUI/` contains the reusable component library. Do not copy gallery HTML, iframe controllers, specimen engines, or gallery enhancements into it.
- A theme that is supported by both systems must be registered in both registries and have matching component token coverage.

## 1. Naming and source preservation

1. Assign a unique lowercase kebab-case theme ID using only letters, digits, and hyphens.
2. Name the production page exactly `ui-patterns/themes/<theme-id>.html`.
3. Preserve the original experiment file in `experiments/UIUX/` unchanged. If it is elsewhere, archive a copy before editing the production version.
4. Check `ui-patterns/js/theme-registry.js`, `ui-patterns/themes/`, and `lib/vengrathUI/themes/registry.js` before choosing an ID. Never overwrite or silently rename an existing theme.
5. Use the same ID in the HTML filename, page CSS filename, both registries, component token selectors, and optional enhancement key.

## 2. Exact HTML migration procedure

Start from the new source HTML, not from an existing production theme with another theme's visual design. Copy it to `ui-patterns/themes/<theme-id>.html`, then perform each step below.

### 2.1 Normalize the document shell

The production document MUST include a valid doctype, an `html` element with a correct `lang`, UTF-8 charset metadata, and viewport metadata. Keep theme-specific title, description, fonts, decorative assets, and responsive layout, but remove source-only paths and dead dependencies.

### 2.2 Declare the engine variant

Set `data-engine-variant` on the root `html` element. Use `base` unless the specimen interactions require one of the existing specialized variants: `cursed`, `cyberpunk`, `dwarven`, or `zlota`. Choose based on interaction behavior, never on visual palette. Do not invent a new variant in HTML; implement and register it in the gallery engine first.

Example:

```html
<!doctype html>
<html lang="en" data-engine-variant="base">
```

### 2.3 Preserve the two required mount points

The page MUST contain exactly one `id="lab-tabs"` element and exactly one `id="lab-panels"` element. The first is the shared category navigation mount point; the second is the specimen panel mount point. Do not rename them, duplicate them, or replace them with framework-owned mount points.

### 2.4 Replace the old specimen renderer

Remove the source theme's monolithic specimen-rendering script and any duplicate gallery engine bootstrap. The shared gallery engine owns specimen creation. Load `../js/theme-page.js` exactly once as an ES module, after the shared mount points exist.

### 2.5 Use the mandatory body structure

Theme-specific header, footer, and decorative sections may be added around this structure. The two IDs and the module bootstrap are mandatory:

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

### 2.6 Link page assets relative to the theme HTML

Link the page-level theme stylesheet using `../css/themes/<theme-id>.css`. Resolve images, fonts, and other local assets relative to `ui-patterns/themes/<theme-id>.html`. Do not use paths relative to the repository root unless they are absolute site URLs.

### 2.7 Register optional theme enhancements only when necessary

Do not add theme-specific JavaScript just to change appearance. If behavior cannot be expressed through existing engine variants, public component options, or CSS, create `ui-patterns/js/theme-enhancements/<theme-id>.js`, export `applyThemeEnhancements()`, and register the module explicitly in `ui-patterns/js/theme-page.js`. Set `data-theme-enhancement="<theme-id>"` on the root HTML element. Explain why this exception is required.

## 3. Create the page-level theme stylesheet

Copy `ui-patterns/css/themes/_template.css` to `ui-patterns/css/themes/<theme-id>.css`. Preserve the source theme's typography, colors, decorative details, and responsive behavior while mapping its values to the semantic tokens below.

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

These are semantic tokens, not arbitrary aliases. Accent is the main interactive accent; on-accent is the readable foreground on accent; text is the normal foreground; surface is the component surface; border is the component boundary; focus is the visible keyboard focus color; danger is the destructive-action color.

Page-only variables such as `--bg`, `--card`, `--ink`, `--mut`, `--a`, `--b`, and `--l` may remain, but they do not replace the semantic token contract. Keep page-level selectors within the isolated gallery document; do not copy broad page selectors into the reusable component stylesheet.

## 4. Register the gallery theme

Add exactly one entry to the `THEMES` array in `ui-patterns/js/theme-registry.js`. Use this shape and keep `file` relative to the `ui-patterns/` directory:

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

The `file` value MUST begin with `themes/`. It is consumed by the gallery picker as the iframe source. Do not use `../`, an absolute URL, or a path relative to the HTML page. The gallery picker is generated from this registry; do not hand-author another picker button.

## 5. Register the same theme in Vengrath UI

Add a matching `{ id, name }` record to `THEMES` in `lib/vengrathUI/themes/registry.js`. Add the new ID to every matching theme-token group in `lib/vengrathUI/styles/vengrathUI.css`, preserving all existing component-root selectors and using the values from the page's semantic theme tokens. Every public component root carrying `data-ui-theme="<theme-id>"` must receive the new theme values.

Do not add a one-off button-only selector. Do not edit the public factory implementations just to add colors. The component stylesheet must remain scoped to `.ui-patterns-*` component roots and must not globally restyle host-page elements.

## 6. Keep gallery and library responsibilities separate

Theme HTML and the gallery's specimen engines remain gallery assets. Reusable DOM behavior belongs in the Vengrath UI factories under `lib/vengrathUI/components/`; theme appearance belongs in the library's component token stylesheet. A gallery-only specimen does not become a public library component merely because it appears in a theme page. If a new public factory is justified, export it from `lib/vengrathUI/vengrathUI.js`, document it in `lib/vengrathUI/docs/API.md`, add it to the component demo, and update the package validator.

## 7. Mandatory validation

Run the package validator from the repository root:

```sh
npm --prefix lib/vengrathUI run validate
node ui-patterns/scripts/validate-gallery.mjs
```

Then serve the site over HTTP(S) and manually verify direct theme-page loading, gallery picker switching, hash/local-storage restoration, synchronized tabs and search, Button skin transfer, keyboard focus, reduced-motion behavior, responsive layout, and representative specimen interactions. Check the browser console for module, asset, and initialization errors. Static validation is not browser QA.

## 8. Required pull-request contents

A normal gallery theme addition MUST update:

- `ui-patterns/themes/<theme-id>.html`
- `ui-patterns/css/themes/<theme-id>.css`
- `ui-patterns/js/theme-registry.js`
- `lib/vengrathUI/themes/registry.js`
- `lib/vengrathUI/styles/vengrathUI.css`

It may also update `ui-patterns/js/theme-page.js` and add a file under `ui-patterns/js/theme-enhancements/` only when the exception path in section 2.7 is justified. Update the package API, demo, and validator whenever a public component factory is added.

## 9. Final rule

Keep the narrowest responsibility in the correct layer: page composition and specimen rendering belong to the gallery; reusable DOM structure and interaction belong to Vengrath UI factories; theme appearance belongs to scoped CSS tokens; theme-only behavior belongs in a registered gallery enhancement only when unavoidable. The historical source archive remains unchanged.
