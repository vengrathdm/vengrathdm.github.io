import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = relative => readFile(path.join(root, relative), "utf8");
const registry = await read("themes/registry.js");
const core = await read("components/core.js");
const advanced = await read("components/advanced.js");
const entry = await read("vengrathUI.js");
const css = await read("styles/vengrathUI.css");
const pkg = JSON.parse(await read("package.json"));
const api = await read("docs/API.md");
const parity = await read("docs/SPECIMEN-PARITY.md");
const demo = await read("examples/component-demo.html");
const readmeText = await read("README.md");
const ids = [...registry.matchAll(/id:\s*"([^"]+)"/g)].map(([, id]) => id);
if (ids.length !== 22) throw new Error("Expected 22 themes, found " + ids.length + ".");
for (const id of ids) if (!css.includes(`data-ui-theme="${id}"`)) throw new Error("Theme " + id + " is missing component token coverage.");
const declared = [...[...core.matchAll(/export function (create\w+)/g)].map(([, name]) => name), ...[...advanced.matchAll(/export function (create\w+)/g)].map(([, name]) => name), ...[...entry.matchAll(/export function (create\w+)/g)].map(([, name]) => name)];
const factories = [...new Set(declared)];
if (factories.length !== 70) throw new Error("Expected 70 factories, found " + factories.length + ".");
const mappedSpecimens = [...parity.matchAll(/^\\| .+ \\| `(create\\w+)` \\|$/gm)].map(([, name]) => name);
if (mappedSpecimens.length !== 63) throw new Error("Expected 63 mapped archive specimens, found " + mappedSpecimens.length + ".");
for (const name of mappedSpecimens) if (!factories.includes(name)) throw new Error("Archive specimen mapping references unknown factory " + name + ".");
for (const name of factories) {
  if (!entry.includes(name)) throw new Error("Factory " + name + " is not exported by the public entry.");
  if (!api.includes("`" + name + "`")) throw new Error("Factory " + name + " is missing from docs/API.md.");
  if (!demo.includes(name + "(")) throw new Error("Factory " + name + " is missing from examples/component-demo.html.");
}
for (const path of ["vengrathUI.js","vengrathUI.global.js","components/core.js","components/advanced.js","themes/registry.js","styles/vengrathUI.css","docs/API.md","docs/SPECIMEN-PARITY.md","docs/THEME-MIGRATION.md","examples/component-demo.html"]) if (!pkg.files.includes(path) && !pkg.files.some(entry => path.startsWith(entry.replace(/\/$/, "") + "/"))) throw new Error("Package files allowlist is missing " + path + ".");
if (pkg.name !== "vengrath-ui" || pkg.exports["."] !== "./vengrathUI.js") throw new Error("Package name or root export is incorrect.");
if (!readmeText.includes("./docs/API.md") || !readmeText.includes("./docs/THEME-MIGRATION.md")) throw new Error("README documentation links are missing.");
console.log("Vengrath UI validation passed: " + ids.length + " themes and " + factories.length + " factories.");
