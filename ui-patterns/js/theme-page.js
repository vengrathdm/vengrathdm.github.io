import { mountSpecimenEngine } from "./specimen-engine.js";
import { connectArchiveBridge } from "./specimen-bridge.js";

const page = document.documentElement;
const variant = page.dataset.engineVariant || "base";
const enhancement = page.dataset.themeEnhancement;

await mountSpecimenEngine(variant);

const enhancements = {
  "belle-epoque-romana": () => import("./theme-enhancements/belle-epoque-romana.js"),
  "blood-red-snow-white": () => import("./theme-enhancements/blood-red-snow-white.js"),
  "dwarven-runes": () => import("./theme-enhancements/dwarven-runes.js"),
  "flowery-garden": () => import("./theme-enhancements/flowery-garden.js"),
  "lost-mine-of-phandelver": () => import("./theme-enhancements/lost-mine-of-phandelver.js"),
  "modular-rack": () => import("./theme-enhancements/modular-rack.js"),
  "orbital-wall": () => import("./theme-enhancements/orbital-wall.js"),
  "rich-art-deco": () => import("./theme-enhancements/rich-art-deco.js"),
  "rise-of-the-drow": () => import("./theme-enhancements/rise-of-the-drow.js"),
  "vice-city-after-dark": () => import("./theme-enhancements/vice-city-after-dark.js")
};

if (enhancement && enhancements[enhancement]) {
  const module = await enhancements[enhancement]();
  module.applyThemeEnhancements();
}

connectArchiveBridge();
