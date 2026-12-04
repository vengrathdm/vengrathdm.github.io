import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const siteRoot = path.join(repositoryRoot, "dist");
const campaignRegistryPath = path.join(siteRoot, "core/data/site-pages.json");
const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".webp", "image/webp"],
  [".woff2", "font/woff2"],
]);

if (!fs.existsSync(path.join(siteRoot, "index.html"))) {
  throw new Error("Build the Pages site before running its browser smoke check.");
}

const server = http.createServer((request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }

  const requestedPath = path.resolve(siteRoot, `.${pathname}`);
  if (!requestedPath.startsWith(`${siteRoot}${path.sep}`) && requestedPath !== siteRoot) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  let filePath = requestedPath;
  try {
    if (fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, "index.html");
    if (!fs.statSync(filePath).isFile()) throw new Error("Not a file");
  } catch {
    response.writeHead(404).end("Not found");
    return;
  }

  response.writeHead(200, {
    "content-type": contentTypes.get(path.extname(filePath)) || "application/octet-stream",
    "cache-control": "no-store",
  });
  fs.createReadStream(filePath).pipe(response);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
const origin = `http://127.0.0.1:${address.port}`;
const failures = new Set();
const pages = [
  { path: "/", ready: "#board .cell", name: "homepage Voronoi cards" },
  { path: "/heartwellwiki/", ready: "#rail li", name: "Heartwell wiki catalog" },
  { path: "/VVNovelMaker/", ready: ".app-shell", name: "VNovel Maker editor" },
];

const campaignRecords = JSON.parse(fs.readFileSync(campaignRegistryPath, "utf8"))
  .filter((record) => record?.type === "campaign" && typeof record.url === "string");
for (const record of campaignRecords) {
  const routeDirectory = record.url.replace(/^\/+|\/+$/g, "");
  const indexPath = path.join(siteRoot, routeDirectory, "index.html");
  const html = fs.readFileSync(indexPath, "utf8");
  const ready = record.visibility !== "public"
    ? "body"
    : html.includes("data-page-section")
    ? "[data-page-section]"
    : html.match(/id=["']campaign["']/i)
    ? "#campaign"
    : html.match(/<main\b/i)
    ? "main"
    : "body";
  pages.push({ path: record.url, ready, name: `campaign ${record.id}` });
}

let browser;
try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on("pageerror", (error) => failures.add(`Uncaught browser error: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const sourceUrl = message.location().url;
    if (!sourceUrl || sourceUrl.startsWith(origin)) {
      failures.add(`Browser console error: ${message.text()}`);
    }
  });
  page.on("response", (response) => {
    if (response.url().startsWith(origin) && response.status() >= 400) {
      failures.add(`Local request returned ${response.status()}: ${response.url()}`);
    }
  });
  page.on("requestfailed", (request) => {
    // Chromium reports navigation-driven image/script cancellations as ERR_ABORTED.
    // These are expected when the smoke test moves to the next route and are not
    // equivalent to a missing asset or a failed response.
    if (request.failure()?.errorText === "net::ERR_ABORTED") return;
    if (request.url().startsWith(origin)) {
      failures.add(`Local request failed: ${request.url()} (${request.failure()?.errorText})`);
    }
  });

  for (const route of pages) {
    await page.goto(`${origin}${route.path}`, { waitUntil: "domcontentloaded" });
    await page.locator(route.ready).first().waitFor({ state: "visible", timeout: 20_000 });
    console.log(`Loaded ${route.name} (${route.path}).`);
  }
} finally {
  await browser?.close();
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
}

if (failures.size) {
  console.error("Browser smoke check found problems:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Browser smoke check passed for ${pages.length} pages, including all ${campaignRecords.length} campaign routes.`);
}
