# Shared site cursor

The Pages build adds `/core/cursor/cursor.js` to every published HTML document. Cursor markup and script tags do not belong in individual pages.

The default is the Heartwell diamond. Set `data-cursor-theme="red-hand"` on a page's `<body>` to use the Red Hand cursor. Central theme assets, size tokens, and effects live in `cursor.css`.

Use `data-cursor` on an element for `pointer`, `grab`, `grabbing`, `crosshair`, `resize`, or `hidden` states. Native cursor behavior remains available to text inputs and regions marked with `data-cursor-native`. Set `data-cursor-mode="native"` on `<body>` to opt a page out entirely.

The custom cursor runs only on fine hover pointers and is disabled for touch devices and reduced-motion preferences. In those cases, the browser's native cursor remains available.
