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
const referenceSpecimens = await read("components/flowery-garden-specimens.js");
const referencePage = await read("../vengrathUI-gallery/reference-specimens.html");
const galleryPage = await read("../vengrathUI-gallery/index.html");
const parityTest = await read("scripts/reference-parity.mjs");
const sourceFixture = await read("tests/fixtures/flowery-garden-reference.html");
const decorationFixture = await read("tests/fixtures/flowery-garden-decoration.js");
const bridgeFixture = await read("tests/fixtures/flowery-garden-bridge.js");
const demo = await read("examples/component-demo.html");
const readmeText = await read("README.md");
const ids = [...registry.matchAll(/id:\s*"([^"]+)"/g)].map(([, id]) => id);
if (ids.length !== 22) throw new Error("Expected 22 themes, found " + ids.length + ".");
for (const id of ids) if (!css.includes(`data-ui-theme="${id}"`)) throw new Error("Theme " + id + " is missing component token coverage.");
const declared = [...[...core.matchAll(/export function (create\w+)/g)].map(([, name]) => name), ...[...advanced.matchAll(/export function (create\w+)/g)].map(([, name]) => name), ...[...entry.matchAll(/export function (create\w+)/g)].map(([, name]) => name)];
const factories = [...new Set(declared)];
if (factories.length !== 70) throw new Error("Expected 70 factories, found " + factories.length + ".");
const specimenNames = [...referenceSpecimens.matchAll(/Object\.freeze\(\{ name:'([^']+)'/g)].map(([, name]) => name);
if (specimenNames.length !== 63 || new Set(specimenNames).size !== 63) throw new Error("Expected 63 unique source-faithful specimens, found " + specimenNames.length + ".");
const groupedDefinitions = [...referenceSpecimens.matchAll(/, group:"[^"]+"/g)].length;
const initializedDefinitions = [...referenceSpecimens.matchAll(/, init:/g)].length;
if (groupedDefinitions !== 63 || initializedDefinitions !== 63) throw new Error("Every reference specimen must retain its source category and initializer.");
for (const token of ["spatial-carousel", "flip-card-scene", "pui-table-wrap", "installDecorativeLayer", "const drag =", "const at =", "buttons=$$(s,'.pui-page-buttons button')", "#pollen", "#bloom"]) if (!referenceSpecimens.includes(token)) throw new Error("Source specimen renderer is missing " + token + ".");
const referenceApi = await import("../components/flowery-garden-specimens.js");
const publicApi = await import("../vengrathUI.js");
if (referenceApi.FLOWERY_GARDEN_SPECIMEN_NAMES.length !== 63) throw new Error("Reference specimen API did not load all 63 entries.");
for (const name of ["createFloweryGardenSpecimen", "createFloweryGardenSpecimenArchive"]) {
  if (typeof referenceApi[name] !== "function" || typeof publicApi[name] !== "function" || !entry.includes(name)) throw new Error("Missing public reference API export " + name + ".");
}
if (!pkg.exports["./flowery-garden-specimens"]) throw new Error("Package subpath for Flowery Garden specimens is missing.");
if (!api.includes("createFloweryGardenSpecimenArchive") || !api.includes("createFloweryGardenSpecimen(")) throw new Error("Source-faithful specimen API is missing from docs/API.md.");
if (!referencePage.includes("createFloweryGardenSpecimenArchive") || !referencePage.includes("await archive.ready")) throw new Error("Reference gallery page does not await the source-faithful archive.");
if (!pkg.scripts["test:reference"] || !parityTest.includes("pixelmatch") || !parityTest.includes("#lab-panels")) throw new Error("Browser reference parity test is not wired into the package scripts.");
if (!sourceFixture.includes("add('Spatial category carousel'") || !sourceFixture.includes("UI Pattern Archive") || !sourceFixture.includes("flowery-garden-decoration.js") || !sourceFixture.includes("flowery-garden-bridge.js") || !decorationFixture.includes("medallion();") || !bridgeFixture.includes("archive:ready")) throw new Error("Original HTML reference fixture or its external scripts are incomplete.");
if (!galleryPage.includes("./reference-specimens.html")) throw new Error("Main gallery does not link to the source-faithful archive.");
const mappedSpecimens = [...parity.matchAll(/^\| .+ \| `(create\w+)` \|$/gm)].map(([, name]) => name);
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
console.log("Vengrath UI validation passed: " + ids.length + " themes, " + factories.length + " reusable factories, and " + specimenNames.length + " source-faithful specimens.");
