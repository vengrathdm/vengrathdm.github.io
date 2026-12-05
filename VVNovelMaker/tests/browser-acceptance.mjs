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

  await page.getByRole("button", { name: "Asset Library" }).click();
  const png = join(temp, "tiny.png");
  const pngFront = join(temp, "tiny-front.png");
  const pngBytes = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j0ioAAAAASUVORK5CYII=", "base64");
  await writeFile(png, pngBytes);
  await writeFile(pngFront, pngBytes);
  await page.getByRole("button", { name: "Import Assets" }).first().click();
  await page.locator('input[type="file"][accept^="image/"]').setInputFiles([png, pngFront]);
  await page.locator(".asset-card").filter({ hasText: "tiny.png" }).waitFor();
  await page.locator(".asset-card").filter({ hasText: "tiny-front.png" }).waitFor();

  // Define a reusable character expression and bind it to a sprite asset.
  await page.getByRole("button", { name: "Character Manager" }).click();
  const characterProfile = page.locator(".character-profile").first();
  await characterProfile.getByRole("button", { name: "Add Expression" }).click();
  await characterProfile.getByLabel("Expression name · Anna").fill("angry");
  await characterProfile.getByLabel("Expression sprite · Anna").selectOption({ label: "tiny.png" });
  await characterProfile.locator("select[multiple]").selectOption({ label: "tiny.png" });

  // Duplicate a profile, verify independent editing, then remove the copy.
  await characterProfile.getByRole("button", { name: "Duplicate character Anna" }).click();
  const characterProfiles = page.locator(".character-profile");
  await expect(characterProfiles).toHaveCount(2);
  const copiedProfile = characterProfiles.nth(1);
  assert.equal(await copiedProfile.locator(".data-row input").first().inputValue(), "Anna Copy", "duplicate should receive a distinct name");
  assert.equal(await copiedProfile.locator(".character-expression-row input").inputValue(), "angry", "duplicate should copy expression names");
  assert.equal(await copiedProfile.locator(".character-expression-row select").inputValue(), await characterProfile.locator(".character-expression-row select").inputValue(), "duplicate should retain expression sprite references");
  await copiedProfile.locator(".data-row input").first().fill("Anna Alternate");
  assert.equal(await characterProfile.locator(".data-row input").first().inputValue(), "Anna", "editing the duplicate must not mutate the source profile");
  await copiedProfile.getByRole("button", { name: "Delete character Anna Alternate" }).click();
  await expect(characterProfiles).toHaveCount(1);

  // Verify layered authoring preview: two staged sprites, CG, overlay, and transition.
  await page.getByRole("button", { name: "Scene Builder" }).click();
  await page.getByRole("button", { name: "Stage Character" }).click();
  await page.getByRole("button", { name: "Stage Character" }).click();
  const stageRows = page.locator(".staging-row");
  await stageRows.nth(0).locator("select").nth(1).selectOption("");
  await stageRows.nth(0).locator("select").nth(2).selectOption("left");
  await stageRows.nth(0).locator("select").nth(3).selectOption("reveal-left");
  await stageRows.nth(1).locator("select").nth(1).selectOption({ label: "tiny.png" });
  await stageRows.nth(1).locator("select").nth(2).selectOption("right");
  await stageRows.nth(0).locator("input[list]").fill("angry");
  const cgSelect = page.locator(".form-scroll label.field").filter({ hasText: "CG / event illustration" }).locator("select");
  const tinyAssetId = await cgSelect.locator("option").nth(1).getAttribute("value");
  await cgSelect.selectOption(tinyAssetId);
  await page.getByLabel("CG placement").selectOption("behind");
  await page.locator(".preview-cg-image").waitFor();
  assert.equal(await page.locator(".preview-cg-image").evaluate(element => getComputedStyle(element).zIndex), "1", "CG can be placed behind characters");
  await page.getByLabel("CG placement").selectOption("foreground");
  await page.getByLabel("CG fit").selectOption("cover");
  const overlaySelect = page.getByLabel("Add overlay image");
  await overlaySelect.selectOption(tinyAssetId);
  const frontAssetId = await overlaySelect.locator('option').filter({ hasText: "tiny-front.png" }).getAttribute("value");
  await overlaySelect.selectOption(frontAssetId);
  await page.getByRole("button", { name: "Move overlay tiny.png down" }).click();
  assert.deepEqual(await page.locator(".overlay-layer-row strong").allTextContents(), ["tiny-front.png", "tiny.png"], "overlay stack controls should reorder layers from back to front");
  await page.locator(".form-scroll label.field").filter({ hasText: "Scene transition" }).locator("select").selectOption("fade");
  await page.waitForFunction(() => document.querySelectorAll(".preview-sprite-image").length === 2);
  await page.getByLabel("Layer order · Anna").first().fill("8");
  await page.getByLabel("Layer order · Anna").nth(1).fill("2");
  const stagedVisibility = page.getByLabel("Visible · Anna").first();
  await stagedVisibility.uncheck();
  await page.waitForFunction(() => document.querySelectorAll(".preview-sprite-image").length === 1);
  await stagedVisibility.check();
  await page.waitForFunction(() => document.querySelectorAll(".preview-sprite-image").length === 2);
  assert.equal(await page.locator(".preview-sprite-image").first().evaluate(element => getComputedStyle(element).zIndex), "8", "staged sprites should honor their explicit layer order");
  assert.ok((await page.locator(".preview-sprite-image").first().getAttribute("title"))?.includes("angry"), "staged preview should retain the selected expression label");
  assert.ok((await page.locator(".preview-sprite-image").first().getAttribute("class"))?.includes("stage-enter-reveal-left"), "the editor preview should apply the authored per-character entrance");
  assert.ok((await page.locator(".preview-sprite-image").first().evaluate(element => getComputedStyle(element).animationName)).includes("vn-stage-reveal-left"), "the editor preview should run the authored entrance animation");
  await page.locator(".preview-cg-image").waitFor();
  assert.equal(await page.locator(".preview-cg-image").evaluate(element => getComputedStyle(element).objectFit), "cover", "editor preview should apply the authored CG fit");
  assert.equal(await page.locator(".preview-cg-image").evaluate(element => getComputedStyle(element).zIndex), "3", "editor preview should place foreground CG above characters");
  await page.locator(".preview-overlay-image").nth(1).waitFor();
  assert.deepEqual(await page.locator(".preview-overlay-image").evaluateAll(items => items.map(item => item.alt)), ["Scene overlay · tiny-front.png", "Scene overlay · tiny.png"], "editor preview should honor authored overlay order");
  assert.equal(await page.locator(".preview-overlay-image").first().evaluate(element => getComputedStyle(element).zIndex), "100", "foreground overlays should render above staged character sprites");
  assert.equal(await page.locator(".dialogue-window").evaluate(element => getComputedStyle(element).zIndex), "110", "editor dialogue UI should remain above foreground overlays");
  assert.ok((await page.locator(".vn-preview").getAttribute("class")).includes("transition-fade"), "Fade should be reflected in the live preview");

  // Add a second Sub-scene with the same transition; each entry must replay the transition.
  await page.locator(".sequence-footer").getByRole("button", { name: "Dialogue" }).click();
  await page.locator(".form-scroll label.field").filter({ hasText: "Scene transition" }).locator("select").selectOption("fade");
  await page.locator(".sequence-item").first().click();

  await page.getByRole("button", { name: "Storyboard" }).click();
  const firstSceneNode = page.locator('.react-flow__node:not([data-id="END"])').first();
  await firstSceneNode.waitFor();
  const initialPosition = await firstSceneNode.evaluate(element => element.style.transform);
  const nodeBox = await firstSceneNode.boundingBox();
  await page.mouse.move(nodeBox.x + 90, nodeBox.y + 22);
  await page.mouse.down();
  await page.mouse.move(nodeBox.x + 190, nodeBox.y + 112, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const movedTransform = await firstSceneNode.evaluate(element => element.style.transform);
  assert.notEqual(movedTransform, initialPosition, "Scene nodes should be draggable on the Storyboard canvas");
  await page.waitForTimeout(900);
  await page.reload();
  await page.locator(".project-tree").waitFor();
  await page.getByRole("button", { name: "Storyboard" }).click();
  await page.locator('.react-flow__node:not([data-id="END"])').first().waitFor();
  const persistedTransform = await page.locator('.react-flow__node:not([data-id="END"])').first().evaluate(element => element.style.transform);
  assert.equal(persistedTransform, movedTransform, "dragged Scene positions should persist across reload");
  await page.getByRole("button", { name: "Add End Game route" }).click();
  await page.locator('.react-flow__node[data-id="END"]').getByText("END GAME").waitFor();
  assert.ok(await page.locator(".react-flow__edge").count() >= 1, "End Game routes should connect to the visible terminal graph node");
  const routeCondition = page.locator(".route-fields .field").filter({ hasText: "Condition expression" }).locator("input");
  await routeCondition.fill("trust >= 5");
  await page.getByLabel("Test variable · trust").fill("6");
  await page.getByRole("button", { name: "Evaluate route" }).click();
  await page.locator(".route-test-result").getByText(/^End Game · trust >= 5 · Priority/).waitFor();
  await page.getByLabel("Test variable · trust").fill("2");
  await page.getByRole("button", { name: "Evaluate route" }).click();
  await page.locator(".route-test-result").getByText("No enabled route matched; this scene has no fallback.", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Reset to project defaults" }).click();
  await routeCondition.fill("");
  await page.locator(".route-flags label").filter({ hasText: "Enabled" }).locator("input").uncheck();
  await page.waitForFunction(() => {
    const edge = document.querySelector(".react-flow__edge-path");
    return Boolean(edge && getComputedStyle(edge).opacity === "0.45");
  });
  assert.ok(await page.locator(".react-flow__edge").count() >= 1, "disabled routes should remain visible in the graph for editing");
  assert.equal(await page.locator(".react-flow__edge-path").first().evaluate(element => getComputedStyle(element).opacity), "0.45", "disabled routes should be visually de-emphasized");
  await page.locator(".route-flags label").filter({ hasText: "Enabled" }).locator("input").check();
  await page.getByRole("button", { name: "Scene Builder" }).click();

  // Add a Sub-scene entry effect and verify the runtime applies it on entry.
  const entryEffects = page.locator(".form-scroll .effect-editor").last();
  await entryEffects.locator(".effect-editor-heading button").click();
  const entryEffect = entryEffects.locator(".effect-row").first();
  await entryEffect.locator('[aria-label="Effect operation"]').selectOption("add");
  await entryEffect.locator('[aria-label="Effect value"]').fill("3");
  await page.waitForTimeout(800);
  await page.locator(".save-state").getByText("All changes saved locally", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await page.locator(".player-runtime-state").getByText("trust: 3", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Save Slot" }).click();
  await page.locator(".save-state").getByText("Preview saved to Slot 1", { exact: true }).waitFor();
  assert.equal(await page.locator(".player-stage .preview-sprite-image").count(), 2, "runtime preview should render both staged character sprites");
  await page.locator(".player-stage .preview-cg-image").waitFor();
  assert.equal(await page.locator(".player-stage .preview-cg-image").evaluate(element => getComputedStyle(element).objectFit), "cover", "runtime preview should apply the authored CG fit");
  assert.equal(await page.locator(".player-stage .preview-cg-image").evaluate(element => getComputedStyle(element).zIndex), "3", "runtime preview should place foreground CG above characters");
  await page.locator(".player-stage .preview-overlay-image").nth(1).waitFor();
  assert.deepEqual(await page.locator(".player-stage .preview-overlay-image").evaluateAll(items => items.map(item => item.alt)), ["Scene overlay · tiny-front.png", "Scene overlay · tiny.png"], "runtime preview should preserve authored overlay order");
  assert.equal(await page.locator(".player-stage .preview-overlay-image").first().evaluate(element => getComputedStyle(element).zIndex), "100", "runtime overlays should render above staged character sprites");
  assert.equal(await page.locator(".player-dialogue").evaluate(element => getComputedStyle(element).zIndex), "110", "runtime dialogue UI should remain above foreground overlays");
  assert.ok((await page.locator(".player-stage").getAttribute("class")).includes("transition-fade"), "runtime preview should apply the selected scene transition");
  const firstRuntimeStage = await page.locator(".player-stage").elementHandle();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForFunction(() => document.querySelectorAll(".player-stage").length === 1 && document.querySelector(".player-dialogue p")?.textContent === "This Sub-scene has no dialogue text.");
  assert.equal(await firstRuntimeStage.evaluate(element => element.isConnected), false, "entering a new Sub-scene should remount the runtime stage so the same transition can replay");
  assert.ok((await page.locator(".player-stage").getAttribute("class")).includes("transition-fade"), "the second Sub-scene should retain its selected transition");
  await page.locator(".player-modal .player-top .icon-button").click();
  await page.reload();
  await page.locator(".project-tree").waitFor();
  await page.locator(".save-state").getByText("Last opened project restored", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await page.getByRole("button", { name: "Load Slot" }).click();
  await page.locator(".player-dialogue p").getByText("Recovery checkpoint content", { exact: true }).waitFor();
  await page.locator(".player-runtime-state").getByText("trust: 3", { exact: true }).waitFor();
  await page.getByText("Sub-scene 1 / 2", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator(".player-dialogue p").getByText("This Sub-scene has no dialogue text.", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Finish Game Scene" }).click();
  await page.locator(".save-state").getByText("End Game route reached", { exact: true }).waitFor();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export ZIP" }).click()
  ]);
  const zipPath = join(temp, "project.vnovel.zip");
  await download.saveAs(zipPath);
  const zipBytes = await readFile(zipPath);
  assert.equal(zipBytes.readUInt32LE(0), 0x04034b50, "exported file should have a ZIP local-header signature");

  // Open the exported game directly in a clean browser profile without importing it into the editor.
  const portableContext = await browser.newContext();
  const portablePage = await portableContext.newPage();
  portablePage.on("pageerror", error => pageErrors.push(error.message));
  await portablePage.goto(`${origin}/?player=import`);
  await portablePage.getByRole("heading", { name: "Open a game bundle" }).waitFor();
  await portablePage.locator('input[type="file"][accept*=".vnovel.zip"]').setInputFiles(zipPath);
  await portablePage.getByRole("heading", { name: "Browser Acceptance Project" }).waitFor();
  await portablePage.locator(".standalone-game").waitFor();
  await portablePage.waitForFunction(() => document.querySelectorAll(".standalone-game .preview-sprite-image").length === 2);
  assert.ok((await portablePage.locator(".standalone-game .preview-sprite-image").first().getAttribute("class"))?.includes("stage-enter-reveal-left"), "portable player should preserve the authored character entrance");
  assert.ok((await portablePage.locator(".standalone-game .preview-sprite-image").first().evaluate(element => getComputedStyle(element).animationName)).includes("vn-stage-reveal-left"), "portable player should run the character entrance alongside the scene transition");
  await portablePage.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await portablePage.locator(".standalone-game .preview-sprite-image").first().evaluate(element => getComputedStyle(element).animationName), "none", "reduced-motion preference should suppress character entrance animation");
  await portablePage.emulateMedia({ reducedMotion: "no-preference" });
  await portablePage.locator(".standalone-game .preview-cg-image").waitFor();
  assert.equal(await portablePage.locator(".standalone-game .preview-cg-image").evaluate(element => getComputedStyle(element).objectFit), "cover", "portable player should preserve the authored CG fit");
  assert.equal(await portablePage.locator(".standalone-game .preview-cg-image").evaluate(element => getComputedStyle(element).zIndex), "3", "portable player should preserve foreground CG placement");
  await portablePage.locator(".standalone-game .preview-overlay-image").nth(1).waitFor();
  assert.deepEqual(await portablePage.locator(".standalone-game .preview-overlay-image").evaluateAll(items => items.map(item => item.alt)), ["tiny-front.png", "tiny.png"], "portable player should preserve the authored overlay stack order");
  assert.equal(await portablePage.locator(".standalone-game .preview-overlay-image").first().evaluate(element => getComputedStyle(element).zIndex), "100", "portable overlays should render above staged character sprites");
  assert.equal(await portablePage.locator(".standalone-dialogue").evaluate(element => getComputedStyle(element).zIndex), "110", "portable dialogue UI should remain above foreground overlays");
  await portablePage.locator(".standalone-notice").getByText(/Portable game loaded · 2 media file/).waitFor();
  await portablePage.getByRole("button", { name: "Skip text" }).waitFor();
  await portablePage.getByRole("button", { name: "Skip text" }).click();
  await portablePage.locator(".standalone-dialogue p").getByText("Recovery checkpoint content", { exact: true }).waitFor();
  assert.equal(await portablePage.locator(".topbar").count(), 0, "portable bundle playback must not mount the editor");
  const savePath = join(temp, "portable-save.json");
  const [saveDownload] = await Promise.all([
    portablePage.waitForEvent("download"),
    portablePage.getByRole("button", { name: "Export Save" }).click()
  ]);
  await saveDownload.saveAs(savePath);
  await portablePage.getByRole("button", { name: "Continue" }).click();
  await portablePage.locator(".standalone-footer").getByText(/Sub-scene 2 \/ 2/).waitFor();
  await portablePage.locator('input[type="file"][accept*="application/json"]').setInputFiles(savePath);
  await portablePage.getByRole("button", { name: "Skip text" }).click();
  await portablePage.locator(".standalone-dialogue p").getByText("Recovery checkpoint content", { exact: true }).waitFor();
  await portablePage.locator(".standalone-state").getByText("trust: 3", { exact: true }).waitFor();
  await portablePage.locator(".standalone-notice").getByText("Portable save file loaded", { exact: true }).waitFor();
  await portableContext.close();

  // A second context is a clean browser profile: import must restore the project and its media without shared IndexedDB.
  const secondContext = await browser.newContext();
  const secondPage = await secondContext.newPage();
  secondPage.on("pageerror", error => pageErrors.push(error.message));
  await secondPage.goto(origin);
  await secondPage.locator(".project-tree").waitFor();
  await secondPage.locator('input[type="file"][accept*=".zip"]').setInputFiles(zipPath);
  await secondPage.locator(".save-state").getByText(/Project bundle imported with 2 asset/).waitFor();
  await secondPage.getByRole("button", { name: "Character Manager" }).click();
  const importedExpression = secondPage.locator(".character-profile").first().locator(".character-expression-row");
  assert.equal(await importedExpression.locator('input[aria-label="Expression name · Anna"]').inputValue(), "angry", "ZIP import should preserve named character expressions");
  assert.ok(await importedExpression.locator('select[aria-label="Expression sprite · Anna"]').inputValue(), "ZIP import should remap expression sprite references");
  await secondPage.getByRole("button", { name: "Scene Builder" }).click();
  await secondPage.waitForFunction(() => document.querySelectorAll(".preview-sprite-image").length === 2);
  await secondPage.locator(".preview-cg-image").waitFor();
  assert.equal(await secondPage.locator(".preview-cg-image").evaluate(element => getComputedStyle(element).objectFit), "cover", "ZIP import should preserve CG fit");
  assert.equal(await secondPage.locator(".preview-cg-image").evaluate(element => getComputedStyle(element).zIndex), "3", "ZIP import should preserve CG placement");
  await secondPage.locator(".preview-overlay-image").nth(1).waitFor();
  assert.deepEqual(await secondPage.locator(".preview-overlay-image").evaluateAll(items => items.map(item => item.alt)), ["Scene overlay · tiny-front.png", "Scene overlay · tiny.png"], "ZIP import should preserve overlay order in the editor preview");
  assert.equal(await secondPage.locator(".dialogue-window").evaluate(element => getComputedStyle(element).zIndex), "110", "ZIP-imported project dialogue should remain above overlays");
  const importedEntryEffect = secondPage.locator(".form-scroll .effect-editor").last().locator('[aria-label="Effect value"]');
  assert.equal(await importedEntryEffect.inputValue(), "3", "ZIP import should preserve Sub-scene state effects");
  await secondPage.getByRole("button", { name: "Asset Library" }).click();
  await secondPage.locator(".asset-card").filter({ hasText: "tiny.png" }).waitFor();
  const importedAssetCount = await secondPage.evaluate(() => new Promise(resolve => {
    const request = indexedDB.open("vnovel-maker", 3);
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
  const sourceRow = page.locator('.project-library-item:has(strong:text-is("Browser Acceptance Project"))');
  assert.equal(await sourceRow.count(), 1, "source project should be in the Project Library");
  await sourceRow.getByRole("button", { name: "Duplicate" }).click();
  const duplicateRow = page.locator('.project-library-item:has(strong:text-is("Browser Acceptance Project Copy"))');
  await duplicateRow.waitFor();
  assert.equal(await duplicateRow.count(), 1, "duplicate project should appear in the library");
  const deleteConfirmation = page.waitForEvent("dialog").then(async dialog => {
    assert.equal(dialog.type(), "confirm", "deleting a project should require explicit confirmation");
    await dialog.accept();
  });
  await sourceRow.getByRole("button", { name: "Delete" }).click();
  await deleteConfirmation;
  await page.waitForFunction(() => !Array.from(document.querySelectorAll(".project-library-item strong")).some(item => item.textContent === "Browser Acceptance Project"));
  await duplicateRow.getByRole("button", { name: "Open" }).click();
  await page.waitForFunction(() => document.querySelector('[aria-label="Project name"]')?.value === "Browser Acceptance Project Copy");
  assert.equal(await page.getByRole("textbox", { name: "Project name" }).inputValue(), "Browser Acceptance Project Copy", "opening the duplicate should load its project title");
  await page.getByRole("button", { name: "Character Manager" }).click();
  const duplicatedExpression = page.locator(".character-profile").first().locator(".character-expression-row");
  assert.equal(await duplicatedExpression.locator('input[aria-label="Expression name · Anna"]').inputValue(), "angry", "project duplication should preserve named character expressions");
  assert.ok(await duplicatedExpression.locator('select[aria-label="Expression sprite · Anna"]').inputValue(), "project duplication should remap expression sprite references");
  await page.getByRole("button", { name: "Scene Builder" }).click();
  await page.waitForFunction(() => document.querySelectorAll(".preview-sprite-image").length === 2);
  await page.locator(".preview-cg-image").waitFor();
  await page.locator(".preview-overlay-image").nth(1).waitFor();
  assert.deepEqual(await page.locator(".preview-overlay-image").evaluateAll(items => items.map(item => item.alt)), ["Scene overlay · tiny-front.png", "Scene overlay · tiny.png"], "duplicated project should preserve authored overlay order");
  const duplicatedEntryEffect = page.locator(".form-scroll .effect-editor").last().locator('[aria-label="Effect value"]');
  assert.equal(await duplicatedEntryEffect.inputValue(), "3", "project duplication should preserve Sub-scene state effects");
  await page.getByRole("button", { name: "Asset Library" }).click();
  await page.locator(".asset-card").filter({ hasText: "tiny.png" }).waitFor();
  await page.reload();
  await page.locator(".save-state").getByText("Last opened project restored", { exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector('[aria-label="Project name"]')?.value === "Browser Acceptance Project Copy");
  assert.equal(await page.getByRole("textbox", { name: "Project name" }).inputValue(), "Browser Acceptance Project Copy", "reloading should restore the duplicated project title");

  // Launch the project in its separate player route and verify it runs without editor chrome.
  const playerPagePromise = context.waitForEvent("page");
  await page.getByRole("button", { name: "Launch standalone player" }).click();
  const playerPage = await playerPagePromise;
  await playerPage.locator(".standalone-player").waitFor();
  await playerPage.getByRole("heading", { name: "Browser Acceptance Project Copy" }).waitFor();
  await playerPage.locator(".standalone-game").waitFor();
  assert.equal(await playerPage.locator(".topbar").count(), 0, "standalone player must not mount the editor toolbar");
  await playerPage.getByRole("button", { name: "Save", exact: true }).click();
  await playerPage.getByRole("status").getByText("Saved Slot 1", { exact: true }).waitFor();
  await playerPage.close();

  // Verify the installed service worker can reopen the editor and local project without network access.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.reload();
  await page.locator(".save-state").getByText("Last opened project restored", { exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector('[aria-label="Project name"]')?.value === "Browser Acceptance Project Copy");
  assert.equal(await page.getByRole("textbox", { name: "Project name" }).inputValue(), "Browser Acceptance Project Copy", "offline reload should restore the duplicated project title");
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("textbox", { name: "Project name" }).waitFor();
  await page.waitForFunction(() => document.querySelector('[aria-label="Project name"]')?.value === "Browser Acceptance Project Copy");
  assert.equal(await page.getByRole("textbox", { name: "Project name" }).inputValue(), "Browser Acceptance Project Copy", "offline reload should restore the duplicated project title");
  assert.equal(await page.evaluate(() => navigator.onLine), false, "offline reload should run with the network disabled");
  await context.setOffline(false);
  // Choice options can route directly to a Game Scene or defer to Storyboard connections.
  await page.getByRole("button", { name: "Storyboard" }).click();
  await page.getByRole("button", { name: "Add Scene" }).click();
  await page.locator(".project-tree .tree-item").first().click();
  await page.locator(".sequence-footer").getByRole("button", { name: "Choice" }).click();
  const choiceDestination = page.getByLabel("Choice destination · Option one");
  await choiceDestination.selectOption({ label: "Game Scene 2" });
  assert.equal(await choiceDestination.locator("option:checked").textContent(), "Game Scene 2", "Choice destination should bind to the selected Game Scene");
  await choiceDestination.selectOption("");
  assert.equal(await choiceDestination.inputValue(), "", "a Choice can defer to Storyboard connections");
  await choiceDestination.selectOption({ label: "Game Scene 2" });
  await page.getByRole("button", { name: "Storyboard" }).click();
  const choiceGraphEdge = page.locator(".react-flow__edge").filter({ hasText: "Choice: Option one" });
  await choiceGraphEdge.waitFor();
  await choiceGraphEdge.locator(".react-flow__edge-path").click({ force: true });
  await page.locator(".type-pill").getByText("choice", { exact: true }).waitFor();
  const choiceCondition = page.getByLabel("Choice condition · Option one");
  await choiceCondition.fill("trust >= 5");
  assert.equal(await choiceCondition.inputValue(), "trust >= 5", "Choice availability conditions should be editable");
  await page.getByRole("button", { name: "Storyboard" }).click();
  await page.getByLabel("Test variable · trust").fill("5");
  await page.getByRole("button", { name: "Start simulation" }).click();
  for (let attempt = 0; attempt < 10; attempt++) {
    if (await page.getByRole("button", { name: "Choose: Option one" }).count()) break;
    const advance = page.getByRole("button", { name: "Advance simulation" });
    if (!(await advance.count()) || await advance.isDisabled()) break;
    await advance.click();
  }
  await page.getByRole("button", { name: "Choose: Option one" }).click();
  await page.getByRole("button", { name: "Advance simulation" }).click();
  await page.locator(".debug-trace").getByText(/Route → Game Scene 2 · direct Choice: Option one/).waitFor();
  await page.waitForTimeout(800);
  assert.deepEqual(pageErrors, [], "the editor should not emit uncaught browser errors");
  console.log("Chromium acceptance passed: project recovery, layered visual authoring preview, ZIP round-trip of visual references, duplicate/delete media isolation, and offline restoration.");
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
  await rm(temp, { recursive: true, force: true });
}
