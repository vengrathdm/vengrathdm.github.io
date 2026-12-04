import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const origin = "http://127.0.0.1:4173";
const server = spawn("npm", ["run", "preview", "--", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], {
  stdio: "ignore",
  env: { ...process.env, CI: "1" }
});
const temp = await mkdtemp(join(tmpdir(), "vnovel-browser-"));
let browser;
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(origin);
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(500);
  }
  assert.ok(ready, "Vite preview server did not start");
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(origin);
  await page.locator(".project-tree").waitFor();

  await page.getByRole("button", { name: "Projects" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "New Project" }).click();
  await page.locator(".project-tree").waitFor();

  await page.getByRole("button", { name: "Projects" }).click();
  const newest = page.locator(".project-library-item").first();
  page.once("dialog", dialog => dialog.accept("Browser Acceptance Project"));
  await newest.getByRole("button", { name: "Rename" }).click();
  await page.getByRole("dialog").getByText("Browser Acceptance Project", { exact: true }).waitFor();

  await page.locator(".project-library-modal .icon-button").click();

  // Two edits separated by autosave create a last-known-good recovery checkpoint.
  const dialogue = page.locator("textarea").first();
  await dialogue.fill("Recovery checkpoint content");
  await page.waitForTimeout(1000);
  await dialogue.fill("Latest draft content");
  await page.waitForTimeout(1000);
  page.once("dialog", dialog => dialog.accept());
  await page.reload();
  await page.locator(".project-tree").waitFor();
  await page.locator(".save-state").getByText("Last opened project restored").waitFor();
  await page.waitForFunction(() => document.querySelector("textarea")?.value === "Recovery checkpoint content");
  assert.equal(await page.locator("textarea").first().inputValue(), "Recovery checkpoint content", "accepting recovery should restore the previous saved dialogue");
  const unexpectedDialogs = [];
  const recoveryPromptGuard = async dialog => { unexpectedDialogs.push(dialog.type()); await dialog.dismiss(); };
  page.on("dialog", recoveryPromptGuard);
  await page.reload();
  await page.locator(".save-state").getByText("Last opened project restored").waitFor();
  await page.waitForTimeout(250);
  page.off("dialog", recoveryPromptGuard);
  assert.deepEqual(unexpectedDialogs, [], "accepted recovery should clear the checkpoint instead of prompting repeatedly");

  await page.getByRole("button", { name: "Assets" }).click();
  const png = join(temp, "tiny.png");
  await writeFile(png, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j0ioAAAAASUVORK5CYII=", "base64"));
  await page.getByRole("button", { name: "Import Assets" }).first().click();
  await page.locator('input[type="file"][accept^="image/"]').setInputFiles(png);
  await page.locator(".asset-card").filter({ hasText: "tiny.png" }).waitFor();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export ZIP" }).click()
  ]);
  const zipPath = join(temp, "project.vnovel.zip");
  await download.saveAs(zipPath);
  const zipBytes = await readFile(zipPath);
  assert.equal(zipBytes.readUInt32LE(0), 0x04034b50, "exported file should have a ZIP local-header signature");

  // A second context is a clean browser profile: import must restore the project and its media without shared IndexedDB.
  const secondContext = await browser.newContext();
  const secondPage = await secondContext.newPage();
  secondPage.on("pageerror", error => pageErrors.push(error.message));
  await secondPage.goto(origin);
  await secondPage.locator(".project-tree").waitFor();
  await secondPage.locator('input[type="file"][accept*=".zip"]').setInputFiles(zipPath);
  await secondPage.locator(".save-state").getByText(/Project bundle imported with 1 asset/).waitFor();
  await secondPage.getByRole("button", { name: "Assets" }).click();
  await secondPage.locator(".asset-card").filter({ hasText: "tiny.png" }).waitFor();
  const importedAssetCount = await secondPage.evaluate(() => new Promise(resolve => {
    const request = indexedDB.open("vnovel-maker", 2);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("assets", "readonly");
      const get = tx.objectStore("assets").getAll();
      get.onsuccess = () => {
        resolve(get.result.filter(item => item.name === "tiny.png" && item.blob && item.blob.size > 0).length);
        db.close();
      };
    };
    request.onerror = () => resolve(0);
  }));
  assert.equal(importedAssetCount, 1, "ZIP import should persist the binary Blob in IndexedDB");
  await secondContext.close();

  // Duplicate the source project, delete the source, then verify the duplicate's media survives.
  await page.getByRole("button", { name: "Projects" }).click();
  const rows = page.locator(".project-library-item");
  let sourceRow;
  for (let index = 0; index < await rows.count(); index++) {
    const row = rows.nth(index);
    if ((await row.locator("strong").textContent()) === "Browser Acceptance Project") sourceRow = row;
  }
  assert.ok(sourceRow, "source project should be in the Project Library");
  await sourceRow.getByRole("button", { name: "Duplicate" }).click();
  await page.getByRole("dialog").getByText("Browser Acceptance Project Copy", { exact: true }).waitFor();
  let duplicateRow;
  for (let index = 0; index < await rows.count(); index++) {
    const row = rows.nth(index);
    if ((await row.locator("strong").textContent()) === "Browser Acceptance Project Copy") duplicateRow = row;
  }
  assert.ok(duplicateRow, "duplicate project should appear in the library");
  page.once("dialog", dialog => dialog.accept());
  await sourceRow.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByText("Browser Acceptance Project", { exact: true }).waitFor({ state: "detached" });
  const remainingDuplicateRow = page.getByRole("dialog").locator(".project-library-item").filter({ hasText: "Browser Acceptance Project Copy" });
  await remainingDuplicateRow.getByRole("button", { name: "Open" }).click();
  await page.locator(".project-tree").getByText("Browser Acceptance Project Copy").waitFor();
  await page.getByRole("button", { name: "Assets" }).click();
  await page.locator(".asset-card").filter({ hasText: "tiny.png" }).waitFor();
  await page.reload();
  await page.locator(".project-tree").getByText("Browser Acceptance Project Copy").waitFor();

  // Verify the installed service worker can reopen the editor and local project without network access.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.reload();
  await page.locator(".project-tree").getByText("Browser Acceptance Project Copy").waitFor();
  await context.setOffline(true);
  await page.reload();
  await page.locator(".project-tree").getByText("Browser Acceptance Project Copy").waitFor();
  assert.equal(await page.evaluate(() => navigator.onLine), false, "offline reload should run with the network disabled");
  await context.setOffline(false);
  assert.deepEqual(pageErrors, [], "the editor should not emit uncaught browser errors");
  console.log("Chromium acceptance passed: create/rename, media import, ZIP export, clean-profile ZIP import, duplicate/delete media isolation, and last-opened restoration.");
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
  await rm(temp, { recursive: true, force: true });
}
