/**
 * Vengrath Interface Kit — browser-global entry point.
 *
 * Import this module in a browser to expose the complete public API as
 * window.VengrathUI (also available as globalThis.VengrathUI).
 */
import * as api from "./vengrathUI.js";

const namespace = Object.freeze({ ...api });
if (typeof globalThis !== "undefined") {
  globalThis.VengrathUI = namespace;
}

export * from "./vengrathUI.js";
export default namespace;
