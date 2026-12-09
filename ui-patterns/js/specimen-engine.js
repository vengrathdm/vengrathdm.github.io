const engines = Object.freeze({
  base: () => import("./engines/base.js"),
  cursed: () => import("./engines/cursed.js"),
  cyberpunk: () => import("./engines/cyberpunk.js"),
  dwarven: () => import("./engines/dwarven.js"),
  zlota: () => import("./engines/zlota.js")
});

/** Load only the source-compatible specimen engine needed by this theme. */
export async function mountSpecimenEngine(variant = "base") {
  const load = engines[variant];
  if (!load) throw new Error(`Unknown specimen engine variant: ${variant}`);
  const module = await load();
  module.mountSpecimens();
}
