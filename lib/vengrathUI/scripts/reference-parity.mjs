import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "../../..");
const artifactDir = path.resolve(scriptDir, "../artifacts");
const types = { ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8" };
const server = createServer(async (req,res) => {
  try {
    const file = path.resolve(root, "." + decodeURIComponent(new URL(req.url,"http://localhost").pathname));
    if (!file.startsWith(root + path.sep)) throw new Error("invalid path");
    res.writeHead(200, {"content-type":types[path.extname(file)] || "application/octet-stream"});
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end("Not found"); }
});
await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
const base = "http://127.0.0.1:" + server.address().port;
let browser;
const sourceErrors = [], libraryErrors = [], sourceConsoleErrors = [];
try {
  browser = await chromium.launch({headless:true});
  const context = await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1,reducedMotion:"reduce"});
  const source = await context.newPage(), library = await context.newPage();
  source.on("pageerror", e => sourceErrors.push(e.message));
  source.on("console", message => { if (message.type() === "error") sourceConsoleErrors.push(message.text()); });
  library.on("pageerror", e => libraryErrors.push(e.message));
  library.on("console", message => { if (message.type() === "error") libraryErrors.push(message.text()); });
  await source.goto(base+"/lib/vengrathUI/tests/fixtures/flowery-garden-reference.html",{waitUntil:"domcontentloaded"});
  await library.goto(base+"/lib/vengrathUI-gallery/reference-specimens.html",{waitUntil:"domcontentloaded"});
  try { await source.waitForFunction(()=>document.querySelectorAll("#lab-panels > .tab-panel > article").length===63,{timeout:10000}); }
  catch (error) {
    const state=await source.evaluate(()=>({url:location.href,title:document.title,body:document.body.innerHTML.slice(0,1800),panels:document.querySelectorAll("#lab-panels > .tab-panel").length,articles:document.querySelectorAll("#lab-panels article").length,scriptCount:document.scripts.length}));
    console.error("Source fixture state:",state,"page errors:",sourceErrors,"console errors:",sourceConsoleErrors);
    throw error;
  }
  try { await source.locator("#medal svg").waitFor({state:"attached",timeout:5000}); }
  catch (error) {
    const state=await source.evaluate(()=>({scriptCount:document.scripts.length,scriptTypes:[...document.scripts].map(s=>s.type),medal:document.querySelector("#medal")?.innerHTML,matchMedia:typeof matchMedia,pollen:!!document.querySelector("#pollen")}));
    console.error("Source decoration state:",state,"page errors:",sourceErrors,"console errors:",sourceConsoleErrors);
    throw error;
  }
  await library.waitForFunction(()=>document.querySelector("#archive > div[data-ui-theme='flowery-garden']"), null, {timeout:10000});
  assert.equal(await library.title(),await source.title(),"Archive document title mismatch.");
  for(const name of ["description","theme-color","viewport"]){
    const selector='meta[name="'+name+'"]';
    const sourceValue=await source.locator(selector).getAttribute("content");
    const libraryValue=await library.locator(selector).getAttribute("content");
    assert.equal(libraryValue,sourceValue,"Archive "+name+" metadata mismatch.");
  }
  try {
    await library.waitForFunction(()=>{const h=document.querySelector("#archive > div[data-ui-theme='flowery-garden']");return h?.dataset.ready==="true"&&h?.dataset.specimenCount==="63";}, null, {timeout:10000});
  } catch (error) {
    const state=await library.evaluate(()=>{const h=document.querySelector("#archive > div[data-ui-theme='flowery-garden']");return {body:document.body.innerHTML.slice(0,1200),dataset:h?{...h.dataset}:null,shadowCount:h?.shadowRoot?.querySelectorAll("article").length};});
    console.error("Reference archive mount state:",state,"page errors:",libraryErrors);
    throw error;
  }
  await Promise.all([source.evaluate(()=>document.fonts.ready),library.evaluate(()=>document.fonts.ready)]);
  for(const page of [source,library]){
    await page.locator("#pollen").evaluate(e=>e.style.display="none");
    await page.locator("#bloom").evaluate(e=>e.style.display="none");
    await page.locator(".back-link").evaluateAll(es=>es.forEach(e=>e.style.display="none"));
  }
  const typography = await Promise.all([
    source.locator("header p").evaluate(el=>({font:getComputedStyle(el).font,fontFamily:getComputedStyle(el).fontFamily,fontStyle:getComputedStyle(el).fontStyle,bodyFont:getComputedStyle(document.body).font,fontBody:getComputedStyle(document.documentElement).getPropertyValue("--f-body")})),
    library.locator("header p").evaluate(el=>{const host=el.getRootNode().host;return {font:getComputedStyle(el).font,fontFamily:getComputedStyle(el).fontFamily,fontStyle:getComputedStyle(el).fontStyle,hostFont:getComputedStyle(host).font,fontBody:getComputedStyle(host).getPropertyValue("--f-body")};})
  ]);
  console.log("Header typography comparison:",typography);
  for(const selector of ["header","#lab-tabs"]){
    const sourceLocator=source.locator(selector), libraryLocator=library.locator(selector);
    const sourceImage=PNG.sync.read(await sourceLocator.screenshot({animations:"disabled"}));
    const libraryImage=PNG.sync.read(await libraryLocator.screenshot({animations:"disabled"}));
    if(libraryImage.width!==sourceImage.width||libraryImage.height!==sourceImage.height){
      await mkdir(artifactDir,{recursive:true});
      const stem=selector==="#lab-tabs"?"archive-tabs":"archive-header";
      await writeFile(path.join(artifactDir,stem+"-source.png"),PNG.sync.write(sourceImage));
      await writeFile(path.join(artifactDir,stem+"-library.png"),PNG.sync.write(libraryImage));
      const [sourceBox,libraryBox]=await Promise.all([sourceLocator.boundingBox(),libraryLocator.boundingBox()]);
      console.error("Archive chrome geometry mismatch",selector,{sourceBox,libraryBox});
    }
    assert.equal(libraryImage.width,sourceImage.width,"Archive chrome width mismatch: "+selector);
    assert.equal(libraryImage.height,sourceImage.height,"Archive chrome height mismatch: "+selector);
    const diffImage=new PNG({width:sourceImage.width,height:sourceImage.height});
    const diff=pixelmatch(sourceImage.data,libraryImage.data,diffImage.data,sourceImage.width,sourceImage.height,{threshold:.1,includeAA:false});
    const ratio=diff/(sourceImage.width*sourceImage.height);
    if(ratio>.005){
      await mkdir(artifactDir,{recursive:true});
      const stem=selector==="#lab-tabs"?"archive-tabs":"archive-header";
      await writeFile(path.join(artifactDir,stem+"-source.png"),PNG.sync.write(sourceImage));
      await writeFile(path.join(artifactDir,stem+"-library.png"),PNG.sync.write(libraryImage));
      await writeFile(path.join(artifactDir,stem+"-diff.png"),PNG.sync.write(diffImage));
      console.error("Archive chrome visual diff",selector,ratio);
      if(selector==="header"){
        const inspect=page=>page.locator("header").evaluate(header=>{
          const style=element=>{const s=getComputedStyle(element),r=element.getBoundingClientRect();return {tag:element.tagName,className:element.className?.baseVal??element.className,x:+r.x.toFixed(2),y:+r.y.toFixed(2),w:+r.width.toFixed(2),h:+r.height.toFixed(2),font:s.font,lineHeight:s.lineHeight,color:s.color,background:s.background,padding:s.padding,margin:s.margin,display:s.display,grid:s.gridTemplateColumns,gap:s.gap};};
          const root=header.getRootNode();
          return {root:style(root.host||header.parentElement),header:style(header),children:[...header.children].map(style),heading:style(header.querySelector("h1")),intro:style(header.querySelector("p")),medal:style(header.querySelector(".medal")),svg:style(header.querySelector("svg"))};
        });
        console.error("Archive header computed metrics",{source:await inspect(source),library:await inspect(library)});
      }
    }
    assert.ok(ratio<=.0125,"Archive chrome pixel mismatch over 1.25% for "+selector+": "+(ratio*100).toFixed(3)+"%.");
  }
  const groups=await source.locator("#lab-panels > .tab-panel").evaluateAll(ns=>ns.map(n=>n.id.slice(6)));
  assert.deepEqual(await library.locator("#lab-panels > .tab-panel").evaluateAll(ns=>ns.map(n=>n.id.slice(6))),groups);
  const metrics = el => {
    const s=getComputedStyle(el),r=el.getBoundingClientRect();
    return {w:+r.width.toFixed(2),h:+r.height.toFixed(2),display:s.display,color:s.color,bg:s.background,border:s.border,radius:s.borderRadius,shadow:s.boxShadow,font:s.font,padding:s.padding,margin:s.margin,gap:s.gap,grid:s.gridTemplateRows,transform:s.transform,opacity:s.opacity};
  };
  const snapshots = (page,group) => page.locator("#panel-"+group+" > article").evaluateAll(cards=>cards.map(card=>{
    const stage=card.querySelector(".s"), style=el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();return {w:+r.width.toFixed(2),h:+r.height.toFixed(2),display:s.display,color:s.color,bg:s.background,border:s.border,radius:s.borderRadius,shadow:s.boxShadow,font:s.font,padding:s.padding,margin:s.margin,gap:s.gap,grid:s.gridTemplateRows,transform:s.transform,opacity:s.opacity};};
    return {title:card.querySelector("h2")?.textContent,html:stage.innerHTML,article:style(card),stage:style(stage),descendants:[...stage.querySelectorAll("*")].map(style)};
  }));
  const selectTab=async(page,group)=>page.locator("#tab-"+group).evaluate(input=>{if(!input.checked){input.checked=true;input.dispatchEvent(new Event("change",{bubbles:true}));}});
  let checked=0,maxDiff=0;
  for(const group of groups){
    await selectTab(source,group);
    await selectTab(library,group);
    // The source archive's final tab-sync block is malformed; normalize its
    // hidden/ARIA state to the intended selected-panel state for visual checks.
    await source.locator("#lab-panels > .tab-panel").evaluateAll((panels,selected)=>panels.forEach(panel=>{
      const active=panel.id==="panel-"+selected;
      panel.hidden=!active;
      panel.setAttribute("aria-hidden",String(!active));
      panel.dataset.active=String(active);
    }),group);
    await source.locator("#panel-"+group).waitFor({state:"visible"});
    await library.locator("#panel-"+group).waitFor({state:"visible"});
    await source.waitForTimeout(35);await library.waitForTimeout(35);
    const a=await snapshots(source,group),b=await snapshots(library,group);
    assert.deepEqual(b.map(x=>x.title),a.map(x=>x.title),"Specimen order mismatch: "+group);
    for(let i=0;i<a.length;i++){
      assert.equal(b[i].html,a[i].html,"Initial DOM mismatch: "+a[i].title);
      assert.deepEqual(b[i].article,a[i].article,"Card style mismatch: "+a[i].title);
      assert.deepEqual(b[i].stage,a[i].stage,"Stage style mismatch: "+a[i].title);
      assert.deepEqual(b[i].descendants,a[i].descendants,"Descendant style mismatch: "+a[i].title);
      const pa=PNG.sync.read(await source.locator("#panel-"+group+" > article").nth(i).screenshot({animations:"disabled"}));
      const pb=PNG.sync.read(await library.locator("#panel-"+group+" > article").nth(i).screenshot({animations:"disabled"}));
      assert.equal(pb.width,pa.width,"Screenshot width mismatch: "+a[i].title);
      assert.equal(pb.height,pa.height,"Screenshot height mismatch: "+a[i].title);
      const diffImage = new PNG({width:pa.width,height:pa.height});
      const diff=pixelmatch(pa.data,pb.data,diffImage.data,pa.width,pa.height,{threshold:.1,includeAA:false});
      const ratio=diff/(pa.width*pa.height);maxDiff=Math.max(maxDiff,ratio);
      if(ratio>.005){
        await mkdir(artifactDir,{recursive:true});
        const stem=a[i].title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
        await writeFile(path.join(artifactDir,stem+"-source.png"),PNG.sync.write(pa));
        await writeFile(path.join(artifactDir,stem+"-library.png"),PNG.sync.write(pb));
        await writeFile(path.join(artifactDir,stem+"-diff.png"),PNG.sync.write(diffImage));
        console.error("Visual diff",a[i].title,{ratio,xSource: a[i].article.w,xLibrary:b[i].article.w,heightSource:a[i].article.h,heightLibrary:b[i].article.h});
      }
      assert.ok(ratio<=.0125,"Pixel mismatch over 1.25% for "+a[i].title+": "+(ratio*100).toFixed(3)+"%");
      checked++;
    }
  }
  let responsiveChecked=0;
  for(const viewport of [{width:768,height:1024},{width:390,height:844}]){
    await Promise.all([source.setViewportSize(viewport),library.setViewportSize(viewport)]);
    await Promise.all([source.evaluate(()=>window.scrollTo(0,0)),library.evaluate(()=>window.scrollTo(0,0))]);
    await Promise.all([source.waitForTimeout(60),library.waitForTimeout(60)]);
    for(const selector of ["header","#lab-tabs"]){
      const a=PNG.sync.read(await source.locator(selector).screenshot({animations:"disabled"}));
      const b=PNG.sync.read(await library.locator(selector).screenshot({animations:"disabled"}));
      assert.equal(b.width,a.width,"Responsive archive chrome width mismatch: "+selector+" at "+viewport.width);
      assert.equal(b.height,a.height,"Responsive archive chrome height mismatch: "+selector+" at "+viewport.width);
      const diff=new PNG({width:a.width,height:a.height});
      const pixels=pixelmatch(a.data,b.data,diff.data,a.width,a.height,{threshold:.1,includeAA:false});
      const ratio=pixels/(a.width*a.height);
      assert.ok(ratio<=.0125,"Responsive archive chrome mismatch: "+selector+" at "+viewport.width+" ("+(ratio*100).toFixed(3)+"%).");
    }
    for(const group of groups){
      await selectTab(source,group);
      await selectTab(library,group);
      await source.locator("#lab-panels > .tab-panel").evaluateAll((panels,selected)=>panels.forEach(panel=>{
        const active=panel.id==="panel-"+selected;
        panel.hidden=!active;
        panel.setAttribute("aria-hidden",String(!active));
        panel.dataset.active=String(active);
      }),group);
      await source.locator("#panel-"+group).waitFor({state:"visible"});
      await library.locator("#panel-"+group).waitFor({state:"visible"});
      const a=await snapshots(source,group),b=await snapshots(library,group);
      assert.deepEqual(b.map(x=>x.title),a.map(x=>x.title),"Responsive specimen order mismatch: "+group+" at "+viewport.width);
      for(let i=0;i<a.length;i++){
        assert.equal(b[i].html,a[i].html,"Responsive initial DOM mismatch: "+a[i].title);
        assert.deepEqual(b[i].article,a[i].article,"Responsive card style mismatch: "+a[i].title);
        assert.deepEqual(b[i].stage,a[i].stage,"Responsive stage style mismatch: "+a[i].title);
        assert.deepEqual(b[i].descendants,a[i].descendants,"Responsive descendant style mismatch: "+a[i].title);
        const pa=PNG.sync.read(await source.locator("#panel-"+group+" > article").nth(i).screenshot({animations:"disabled"}));
        const pb=PNG.sync.read(await library.locator("#panel-"+group+" > article").nth(i).screenshot({animations:"disabled"}));
        assert.equal(pb.width,pa.width,"Responsive screenshot width mismatch: "+a[i].title);
        assert.equal(pb.height,pa.height,"Responsive screenshot height mismatch: "+a[i].title);
        const diff=new PNG({width:pa.width,height:pa.height});
        const pixels=pixelmatch(pa.data,pb.data,diff.data,pa.width,pa.height,{threshold:.1,includeAA:false});
        const ratio=pixels/(pa.width*pa.height);
        assert.ok(ratio<=.0125,"Responsive pixel mismatch: "+a[i].title+" at "+viewport.width+" ("+(ratio*100).toFixed(3)+"%).");
        responsiveChecked++;
      }
    }
  }

  const bridgePage=await context.newPage();
  await bridgePage.goto(base+"/lib/vengrathUI-gallery/reference-specimens.html",{waitUntil:"domcontentloaded"});
  await bridgePage.setContent(`<!doctype html><html><body>
    <script>
      window.bridgeMessages=[];
      window.addEventListener("message",event=>{
        const source=document.querySelector("#source-frame"),library=document.querySelector("#library-frame");
        const sender=event.source===source.contentWindow?"source":event.source===library.contentWindow?"library":"other";
        window.bridgeMessages.push({sender,type:event.data?.type,tab:event.data?.tab,query:event.data?.query});
      });
    </script>
    <iframe id="source-frame" src="${base}/lib/vengrathUI/tests/fixtures/flowery-garden-reference.html"></iframe>
    <iframe id="library-frame" src="${base}/lib/vengrathUI-gallery/reference-specimens.html"></iframe>
  </body></html>`);
  await bridgePage.waitForFunction(()=>["source","library"].every(sender=>window.bridgeMessages.some(message=>message.sender===sender&&message.type==="archive:ready")),null,{timeout:15000});
  await bridgePage.evaluate(()=>{
    for(const id of ["source-frame","library-frame"])document.querySelector("#"+id).contentWindow.postMessage({type:"archive:set",tab:"navigation",query:""},"*");
  });
  await bridgePage.waitForFunction(()=>{
    const source=document.querySelector("#source-frame").contentDocument;
    const library=document.querySelector("#library-frame").contentDocument.querySelector("#archive > div")?.shadowRoot;
    return source?.querySelector("#tab-navigation")?.checked&&library?.querySelector("#tab-navigation")?.checked;
  },null,{timeout:10000});
  await bridgePage.evaluate(()=>{
    for(const id of ["source-frame","library-frame"])document.querySelector("#"+id).contentWindow.postMessage({type:"archive:set",tab:"navigation",query:"magnetic"},"*");
  });
  await bridgePage.waitForFunction(()=>{
    const source=document.querySelector("#source-frame").contentDocument;
    const library=document.querySelector("#library-frame").contentDocument.querySelector("#archive > div")?.shadowRoot;
    return source?.querySelector(".archive-global-search input")?.value==="magnetic"&&
      library?.querySelector(".archive-global-search input")?.value==="magnetic"&&
      source?.querySelector(".archive-global-search .morph-search")?.dataset.open==="true"&&
      library?.querySelector(".archive-global-search .morph-search")?.dataset.open==="true";
  },null,{timeout:10000});
  await bridgePage.evaluate(()=>{
    for(const id of ["source-frame","library-frame"])document.querySelector("#"+id).contentWindow.postMessage({type:"archive:set",tab:"navigation",query:""},"*");
  });
  await bridgePage.waitForFunction(()=>{
    const source=document.querySelector("#source-frame").contentDocument;
    const library=document.querySelector("#library-frame").contentDocument.querySelector("#archive > div")?.shadowRoot;
    return source?.querySelector(".archive-global-search input")?.value===""&&library?.querySelector(".archive-global-search input")?.value==="";
  },null,{timeout:10000});
  await bridgePage.evaluate(()=>{
    for(const id of ["source-frame","library-frame"]){
      const frame=document.querySelector("#"+id),doc=frame.contentDocument,root=id==="source-frame"?doc:doc.querySelector("#archive > div").shadowRoot;
      const radio=root.querySelector("#tab-menus");radio.checked=true;radio.dispatchEvent(new Event("change",{bubbles:true}));
    }
  });
  await bridgePage.waitForFunction(()=>["source","library"].every(sender=>window.bridgeMessages.some(message=>message.sender===sender&&message.type==="archive:state"&&message.tab==="menus")),null,{timeout:10000});
  await bridgePage.close();

  for(const page of [source,library]){
    await page.locator(".archive-search-open").click();
    await page.locator(".archive-global-search input").fill("magnetic");
  }
  assert.deepEqual(await library.locator("#lab-panels article.archive-search-match h2").allTextContents(),await source.locator("#lab-panels article.archive-search-match h2").allTextContents(),"Global search mismatch.");
  for(const page of [source,library]) await page.locator(".archive-global-search .close").click();
  const exercises=[
    ["actions-controls","Button",".everyday-button"],
    ["content-display","Rotating infocard",".flip-card-scene"],
    ["actions-controls","Audio-control button",".audio-toggle"],
    ["feedback-status","Dynamic island",".dynamic-island"],
    ["feedback-status","Undoable action",".pui-undo-remove"],
    ["content-display","Sortable data table",".pui-table thead button"],
    ["navigation","Right-side drawer",".pui-drawer-open"],
    ["menus","Context menu",".pui-context-trigger"],
    ["actions-controls","Confirmation dialog",".pui-confirm-open"]
  ];
  for(const [group,name,selector] of exercises){
    const act=async page=>{
      await selectTab(page,group);
      await page.locator("#panel-"+group).waitFor({state:"visible"});
      const cards=page.locator("#panel-"+group+" > article");
      const index=await cards.evaluateAll((ns,n)=>ns.findIndex(x=>x.querySelector("h2")?.textContent===n),name);
      assert.ok(index>=0,"Missing interaction specimen "+name);
      const card=cards.nth(index);await card.locator(selector).first().click();await page.waitForTimeout(30);
      return card.locator(".s").innerHTML;
    };
    const [a,b]=await Promise.all([act(source),act(library)]);
    assert.equal(b,a,"Interactive state mismatch: "+name);
  }
  const knownSourceErrors = sourceErrors.filter(message => /querySelector(All)? is not a function/.test(message));
  assert.equal(knownSourceErrors.length, sourceErrors.length, "Unexpected source fixture runtime error: " + sourceErrors.join(" | "));
  assert.ok(sourceConsoleErrors.some(message => /Pagination/.test(message)), "Expected to detect the source archive's broken Pagination initializer.");
  assert.deepEqual(libraryErrors,[],"Library browser errors.");
  await selectTab(library,"navigation");
  const paginationCards = library.locator("#panel-navigation > article");
  const paginationIndex = await paginationCards.evaluateAll(nodes => nodes.findIndex(node => node.querySelector("h2")?.textContent === "Pagination"));
  assert.ok(paginationIndex >= 0, "Pagination specimen is missing.");
  const pagination = paginationCards.nth(paginationIndex);
  await pagination.locator(".pui-page-buttons button").nth(2).click();
  assert.equal(await pagination.locator(".pui-page-title").textContent(),"Records 6–10","Repaired Pagination control did not advance to page two.");
  const singleFactory = await library.evaluate(async () => {
    const api = await import("../vengrathUI/vengrathUI.js");
    const specimen = api.createFloweryGardenSpecimen("Rotating infocard");
    document.body.append(specimen);
    await specimen.ready;
    const result = { name: specimen.dataset.specimenName, ready: specimen.dataset.ready, markup: specimen.shadowRoot.querySelector(".s").innerHTML };
    specimen.destroy();
    return result;
  });
  assert.equal(singleFactory.name,"Rotating infocard","Single-specimen factory returned the wrong specimen.");
  assert.equal(singleFactory.ready,"true","Single-specimen factory did not initialize after mounting.");
  assert.ok(singleFactory.markup.includes("flip-card-scene"),"Single-specimen factory markup is missing.");
  console.log("Parity passed: "+checked+" desktop specimens and "+responsiveChecked+" responsive specimens across "+groups.length+" groups; DOM, computed styles, screenshots, search, iframe bridge, and 9 interaction states match. Repaired source defects: archive sync/search helpers and Pagination. Max desktop pixel diff: "+(maxDiff*100).toFixed(3)+"%.");
  await context.close();
} finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
