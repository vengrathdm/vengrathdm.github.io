# UIUX Theme Gallery

This folder contains the theme gallery for the interactive UI specimen archive. Open `index.html` to use the gallery. Each other `.html` file is a self-contained theme page that supplies the visual skin and specimen content for one theme.

## How `index.html` works

`index.html` is the gallery controller. It does not contain the specimen catalogue itself. It:

- Defines the available themes in the `THEMES` array. Each entry has an `id`, display `name`, child `file`, and the four navbar fallback/theme colors: `bar`, `text`, `accent`, and `onAccent`.
- Builds one navbar button per theme and loads a theme page into an iframe the first time that theme is selected. Previously opened iframes are kept and hidden when another theme is selected.
- Reads the URL hash and saved local storage value to restore the selected theme. Selecting a theme updates the hash, the saved value, the page title, and the active navbar state.
- Synchronizes the selected specimen tab and search query between the parent gallery and the active child page using `postMessage`. The message protocol uses `archive:ready`, `archive:set`, and `archive:state`.
- Loads each child page in a hidden reference iframe to reproduce that theme's actual Button specimen on its navbar button. The probe removes scripts from the parsed copy, adds the exact Button specimen DOM, loads the child page's stylesheets, reads the specimen button's computed styles, and transfers those styles and specimen-specific hover, active, focus, and disabled rules to the matching navbar button. Google Fonts stylesheets used by themes are also added to the parent document when needed.
- Applies the navbar button size multiplier after the specimen styles have been copied. The current multiplier is `zoom: 1.5`, so it is not overwritten by the asynchronous theme-skin loader.

The child pages are loaded relative to this folder, so the `file` value must match the child filename exactly.

## How a child theme HTML should be structured

A theme page should be a complete, independently renderable HTML document with its own `<head>`, title, viewport metadata, theme stylesheets/fonts, CSS, specimen data, and JavaScript. Keep the page self-contained: the same file should work when opened directly as well as when loaded inside the gallery iframe.

The gallery expects the shared archive structure and identifiers:

- A tab navigation element with `id="lab-tabs"` (the theme pages use `class="lab-tabs"` and `role="tablist"`).
- A main specimen container with `id="lab-panels"`. The theme's specimen cards and panels are rendered into this container.
- A search field and tab controls consistent with the existing archive implementation, so the child page can keep its own search and category state.
- A specimen catalogue/data structure (in the existing pages this is `specimenGroups`) and the rendering/initialization code for the specimens.
- The archive synchronization bridge described below.

Use an existing theme file as the implementation template when creating another theme. Preserve the catalogue's specimen content, DOM hooks, and interaction handlers; theme work should primarily change the theme's CSS, fonts, decorative assets, and theme-specific visual details. Do not remove or replace the shared specimen layout or interaction behavior with a theme demo page.

The main desktop specimen grid is three cards per row. Preserve the shared layout dimensions and responsive behavior unless a specific change to the gallery layout has been requested. Keep the specimen markup and sizing consistent across themes so the archive remains comparable.

### Parent-child synchronization bridge

Every child page must retain the bridge to its parent window. The existing protocol is:

- On initialization, the child sends the parent an `archive:ready` message containing its current tab and search query.
- The parent responds with `archive:set` and the selected `tab` and `query`.
- When the user changes a tab or search query in the child, it sends `archive:state` with the updated values. The parent records that state and sends it to other child pages as they become ready.

The bridge should validate that incoming messages come from `parent`, avoid echoing parent-applied state back as a user change, and preserve the existing tab and query behavior. Do not remove or rename these message types or the parent-side message listener without updating both sides together.

## The Button specimen contract

Each child theme must include the same Button specimen structure in its specimen catalogue. The gallery's hidden probe relies on these exact class names and wrapper structure:

```html
<div class="everyday-button-demo">
  <button type="button" class="everyday-button">Save changes</button>
  <small class="everyday-button-status" role="status" aria-live="polite">Ready</small>
</div>
```

The `.everyday-button-demo` wrapper and `.everyday-button` button are required. Keep the status element as shown; the specimen's interaction should update its status text accessibly. The gallery probe locates the button with:

```js
article.querySelector(".everyday-button-demo .everyday-button")
```

The child theme's CSS should style the specimen button in its normal state and define its actual interaction states (at least hover and keyboard focus; active and disabled states where relevant). Scope those rules to the Button specimen, for example:

```css
.everyday-button-demo { /* specimen layout and typography */ }
.everyday-button-demo .everyday-button { /* the theme's actual button skin */ }
.everyday-button-demo .everyday-button:hover { /* hover state */ }
.everyday-button-demo .everyday-button:focus-visible { /* keyboard focus state */ }
```

Use the theme's real typography, shape, border, surface/texture, shadows, and state treatment here. The navbar button is not a separately invented approximation: `index.html` samples this Button specimen and mirrors its computed appearance and supported state rules. Keep the class names stable even if the visual design changes.

The Button specimen should remain part of the child page's normal specimen catalogue and be initialized like the other specimens. Do not rely on the hidden parent probe to execute child scripts; the probe intentionally strips scripts and inserts the known Button specimen markup itself.

## How to register a new theme in `index.html`

1. Add the new child HTML file in this folder, next to `index.html`.
2. Make sure the child page follows the structure and synchronization contract above, and includes the exact Button specimen markup and CSS.
3. Add one object to the `THEMES` array in `index.html`. For example:

```js
{
  id: "my-new-theme",
  name: "My New Theme",
  file: "my-new-theme.html",
  bar: "#111111",
  text: "#eeeeee",
  accent: "#d4af37",
  onAccent: "#111111"
}
```

Use a unique, URL/hash-safe `id`; `file` must exactly match the child filename. The four color values are the fallback/base theme values used when the specimen skin has not loaded or cannot be read. They should also be a reasonable representation of the theme palette. Keep the theme's `id` consistent with its filename slug where practical.

No separate navbar-button markup is needed. The parent creates the button automatically from the `THEMES` entry, then applies the skin sampled from the child page's Button specimen. Do not manually add a second button or duplicate the theme in another list.

## Adding or changing specimen content

Keep specimen definitions and their renderers in the child theme page. When adding a new specimen, preserve the archive's existing category/tab conventions, search behavior, specimen-card structure, and initialization patterns. Any interaction should be implemented and initialized in the child page, with accessible labels and status feedback where appropriate.

When creating a new theme from an existing one, start by copying a structurally compatible child theme and then adapt its CSS. Keep shared specimen behavior intact, including special interactions such as the Gooey segmented control and the visible progress indicator for hold-to-confirm/delete controls. A theme stylesheet should restyle those controls, not silently replace their interaction model.

## Validation checklist

Before registering or committing a theme, verify that:

- The child HTML opens independently and has no missing relative assets.
- `#lab-tabs` and `#lab-panels` exist.
- The specimen catalogue, search, tabs, and interaction initializers are present.
- The `archive:ready`, `archive:set`, and `archive:state` bridge remains functional.
- The Button specimen contains `.everyday-button-demo`, `.everyday-button`, and its live status element.
- The Button specimen has theme-specific default, hover, and keyboard-focus styling.
- The matching `THEMES` entry points to the exact filename and has a unique ID.
- The desktop specimen grid and responsive layout remain consistent with the shared archive.

Source-level checks are useful, but they do not replace opening the gallery in a browser and checking the rendered navbar, theme switching, synchronized tabs/search, and specimen interactions.
