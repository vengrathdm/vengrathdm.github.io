import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = relative => readFile(path.join(root, relative), "utf8");
const registry = await read("js/theme-registry.js");
const componentSource = await read("js/components.js");
const advancedSource = await read("js/advanced-components.js");
const entry = await read("index.js");
const componentCss = await read("css/components.css");
const packageJson = JSON.parse(await read("package.json"));
const apiReference = await read("API.md");
const demo = await read("component-demo.html");

const themes = [...registry.matchAll(/id:\s*"([^"]+)"[\s\S]*?file:\s*"([^"]+)"/g)]
  .map(([, id, file]) => ({ id, file }));
if (themes.length !== 22) throw new Error(`Expected 22 registered themes, found ${themes.length}.`);

const allowedVariants = new Set(["base", "cursed", "cyberpunk", "dwarven", "zlota"]);
for (const theme of themes) {
  if (!theme.file.startsWith("themes/")) throw new Error(`Theme ${theme.id} has a non-rooted file path: ${theme.file}`);
  const html = await read(theme.file);
  if (!allowedVariants.has(html.match(/data-engine-variant=["']([^"']+)["']/)?.[1])) {
    throw new Error(`Theme ${theme.id} has a missing or unsupported data-engine-variant.`);
  }
  if (!/id=["']lab-tabs["']/.test(html)) throw new Error(`Theme ${theme.id} is missing #lab-tabs.`);
  if (!/id=["']lab-panels["']/.test(html)) throw new Error(`Theme ${theme.id} is missing #lab-panels.`);
  if (!/src=["']\.\.\/js\/theme-page\.js["']/.test(html)) throw new Error(`Theme ${theme.id} is missing the shared theme-page bootstrap.`);
  if (!componentCss.includes(`data-ui-theme="${theme.id}"`)) throw new Error(`Theme ${theme.id} has no public component token rule.`);
}

const declared = [
  ...[...componentSource.matchAll(/export function (create\w+)/g)].map(([, name]) => name),
  ...[...advancedSource.matchAll(/export function (create\w+)/g)].map(([, name]) => name),
  ...[...entry.matchAll(/export function (create\w+)/g)].map(([, name]) => name)
];
const unique = [...new Set(declared)];
if (unique.length !== 59) throw new Error(`Expected 59 public component factories, found ${unique.length}.`);
for (const name of unique) {
  if (!entry.includes(name)) throw new Error(`Factory ${name} is not referenced by the public entry point.`);
  if (!apiReference.includes("`" + name + "`")) throw new Error(`Factory ${name} is missing from API.md.`);
  if (!demo.includes(name + "(")) throw new Error(`Factory ${name} is missing from component-demo.html.`);
}
for (const file of ["index.js", "js/components.js", "js/advanced-components.js", "js/theme-registry.js", "css/components.css"]) {
  if (!packageJson.files.includes(file)) throw new Error(`Package files is missing ${file}.`);
}
await read("THEME-MIGRATION.md");
await read("API.md");
const readme = await read("README.md");
if (!readme.includes("./API.md") || !readme.includes("./THEME-MIGRATION.md")) throw new Error("README must link the API reference and strict theme migration guide.");
for (const file of ["API.md", "THEME-MIGRATION.md"]) if (!packageJson.files.includes(file)) throw new Error(`Package files is missing ${file}.`);
console.log(`UI Patterns validation passed: ${themes.length} themes, ${unique.length} factories, required theme hooks and package files present.`);
