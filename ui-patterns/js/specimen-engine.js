import { mountSpecimens as mountBase } from "./engines/base.js";
import { mountSpecimens as mountCursed } from "./engines/cursed.js";
import { mountSpecimens as mountCyberpunk } from "./engines/cyberpunk.js";
import { mountSpecimens as mountDwarven } from "./engines/dwarven.js";
import { mountSpecimens as mountZlota } from "./engines/zlota.js";

const engines = Object.freeze({ base: mountBase, cursed: mountCursed, cyberpunk: mountCyberpunk, dwarven: mountDwarven, zlota: mountZlota });

/** Mount the complete specimen catalogue and its interactions for one source-compatible variant. */
export function mountSpecimenEngine(variant = "base") {
  const mount = engines[variant];
  if (!mount) throw new Error(`Unknown specimen engine variant: ${variant}`);
  mount();
}
