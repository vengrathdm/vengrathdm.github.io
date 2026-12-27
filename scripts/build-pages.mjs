import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkPagesReferences } from "./check-pages-references.mjs";
import { validateSitePages } from "./validate-site-pages.mjs";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = path.join(repositoryRoot, "dist");
const categorizedDirectories = new Set([
  "archives",
  "campaigns",
  "lore",
  "tools",
]);
const excludedDirectories = new Set([
  ".git",
  ".github",
  "desktop-tools",
  "dist",
  "build-reports",
  "node_modules",
  "scripts",
]);
const excludedFiles = new Set([".editorconfig", ".gitignore", "README.md"]);

if (!outputRoot.startsWith(`${repositoryRoot}${path.sep}`)) {
  throw new Error("The Pages output directory must remain inside the repository.");
}

fs.rmSync(outputRoot, { recursive: true, force: true });
fs.mkdirSync(outputRoot, { recursive: true });

const copiedTopLevel = new Map();

function copyEntry(source, name, originLabel) {
  if (copiedTopLevel.has(name)) {
    throw new Error(
      `Duplicate published slug "${name}" from ${originLabel} (already mapped from ${copiedTopLevel.get(name)}).`,
    );
  }
  copiedTopLevel.set(name, originLabel);
  fs.cpSync(source, path.join(outputRoot, name), { recursive: true });
}

for (const entry of fs.readdirSync(repositoryRoot, { withFileTypes: true })) {
  if (entry.isDirectory() && excludedDirectories.has(entry.name)) continue;
  if (entry.isFile() && excludedFiles.has(entry.name)) continue;

  const source = path.join(repositoryRoot, entry.name);
  if (entry.isDirectory() && categorizedDirectories.has(entry.name)) {
    for (const child of fs.readdirSync(source, { withFileTypes: true })) {
      if (!child.isDirectory()) continue;
      copyEntry(path.join(source, child.name), child.name, `${entry.name}/${child.name}`);
    }
    continue;
  }

  copyEntry(source, entry.name, entry.name);
}

const cursorScript = '<script src="/core/cursor/cursor.js" defer data-site-cursor-engine></script>';
const oldCursorScripts = /<script\b(?=[^>]*\bsrc=["']\/core\/(?:cursor\/cursor\.js|templates\/Cursor\/Cursor\.js)["'])[^>]*>\s*<\/script\s*>/gi;
const oldCursorStylesheets = /<link\b(?=[^>]*\bhref=["']\/core\/templates\/Cursor\/Cursor\.css["'])[^>]*>\s*/gi;

function installCursorRuntime(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const destination = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      installCursorRuntime(destination);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith(".html")) continue;

    let html = fs.readFileSync(destination, "utf8");
    const usesNativeCursor = /<body\b[^>]*\bdata-cursor-mode=["']native["']/i.test(html);
    html = html.replace(oldCursorScripts, "").replace(oldCursorStylesheets, "");

    if (!usesNativeCursor) {
      html = html.replace(/<script\b[^>]*\bdata-site-cursor-engine(?:=["'][^"']*["'])?[^>]*>\s*<\/script\s*>/gi, "");
      if (/<\/head\s*>/i.test(html)) {
        html = html.replace(/<\/head\s*>/i, `  ${cursorScript}\n</head>`);
      } else if (/<\/body\s*>/i.test(html)) {
        html = html.replace(/<\/body\s*>/i, `  ${cursorScript}\n</body>`);
      } else {
        html += `\n${cursorScript}\n`;
      }
    }

    fs.writeFileSync(destination, html, "utf8");
  }
}

installCursorRuntime(outputRoot);

const referenceErrors = checkPagesReferences(outputRoot);
const campaignDataIssues = validateSitePages(outputRoot);
const reportDirectory = path.join(repositoryRoot, "build-reports");
const reportPath = path.join(reportDirectory, "pages-audit.json");
const report = {
  generatedAt: new Date().toISOString(),
  checkedArtifact: path.relative(repositoryRoot, outputRoot),
  summary: {
    brokenReferenceCount: referenceErrors.length,
    campaignDataIssueCount: campaignDataIssues.length,
  },
  brokenReferences: referenceErrors,
  campaignDataIssues,
};

fs.mkdirSync(reportDirectory, { recursive: true });
fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

if (referenceErrors.length || campaignDataIssues.length) {
  console.warn(
    `Pages audit found ${referenceErrors.length} broken reference(s) and ` +
      `${campaignDataIssues.length} campaign data issue(s). See ` +
      `${path.relative(repositoryRoot, reportPath)}.`,
  );
} else {
  console.log(`Pages audit passed. Report: ${path.relative(repositoryRoot, reportPath)}.`);
}

console.log(`Assembled the GitHub Pages site in ${path.relative(repositoryRoot, outputRoot)}.`);
