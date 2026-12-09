import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = file => readFile(path.join(root, file), "utf8");
const registry = await read("js/theme-registry.js");
const themes = [...registry.matchAll(/id:\s*"([^"]+)"[\s\S]*?file:\s*"([^"]+)"/g)].map(([, id, file]) => ({ id, file }));
if (themes.length !== 22) throw new Error("Expected 22 gallery themes, found " + themes.length + ".");
const variants = new Set(["base", "cursed", "cyberpunk", "dwarven", "zlota"]);
for (const theme of themes) {
  if (!theme.file.startsWith("themes/")) throw new Error("Theme " + theme.id + " has an invalid page path.");
  const html = await read(theme.file);
  const variant = html.match(/data-engine-variant=["\']([^"\']+)["\']/)?.[1];
  if (!variants.has(variant)) throw new Error("Theme " + theme.id + " has an unsupported engine variant.");
  if (!/id=["\']lab-tabs["\']/.test(html) || !/id=["\']lab-panels["\']/.test(html)) throw new Error("Theme " + theme.id + " is missing gallery mount hooks.");
  if (!/src=["\']\.\.\/js\/theme-page\.js["\']/.test(html)) throw new Error("Theme " + theme.id + " is missing the gallery page bootstrap.");
}
console.log("Gallery validation passed: " + themes.length + " theme pages.");
