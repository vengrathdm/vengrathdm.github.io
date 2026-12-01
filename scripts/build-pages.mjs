import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = path.join(repositoryRoot, "dist");
const excludedDirectories = new Set([
  ".git",
  ".github",
  "desktop-tools",
  "dist",
  "node_modules",
  "scripts",
]);
const excludedFiles = new Set([".editorconfig", ".gitignore", "README.md"]);

if (!outputRoot.startsWith(`${repositoryRoot}${path.sep}`)) {
  throw new Error("The Pages output directory must remain inside the repository.");
}

fs.rmSync(outputRoot, { recursive: true, force: true });
fs.mkdirSync(outputRoot, { recursive: true });

for (const entry of fs.readdirSync(repositoryRoot, { withFileTypes: true })) {
  if (entry.isDirectory() && excludedDirectories.has(entry.name)) continue;
  if (entry.isFile() && excludedFiles.has(entry.name)) continue;

  const source = path.join(repositoryRoot, entry.name);
  const destination = path.join(outputRoot, entry.name);
  fs.cpSync(source, destination, { recursive: true });
}

console.log(`Assembled the GitHub Pages site in ${path.relative(repositoryRoot, outputRoot)}.`);
