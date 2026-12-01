# Vengrath cursor system

A single framework-independent engine serves all static pages.

Load /core/cursor/cursor.js once, using defer. Set data-cursor-theme on body to vengrath, heartwell, or red-hand. The default is vengrath.

Use data-cursor on elements for pointer, grab, grabbing, crosshair, resize, or hidden states. Common links, buttons, draggable elements, Leaflet drag classes, and map placement classes are detected automatically.

Use data-cursor-native to preserve a native cursor in a region. Text fields retain the native text caret. The custom cursor runs only on fine hover pointers and is disabled for reduced-motion preferences and touch devices.
