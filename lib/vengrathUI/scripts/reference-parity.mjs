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
const sourceErrors = [], libraryErrors = [], sourceConsoleErrors = [], libraryConsoleErrors = [];
try {
  browser = await chromium.launch({headless:true});
  const context = await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1,reducedMotion:"reduce"});
  const source = await context.newPage(), library = await context.newPage();
  source.on("pageerror", e => sourceErrors.push(e.message));
  source.on("console", message => { if (message.type() === "error") sourceConsoleErrors.push(message.text()); });
  library.on("pageerror", e => libraryErrors.push(e.message));
  library.on("console", message => { if (message.type() === "error" && /Specimen initializer failed|Flowery Garden specimen mount failed/.test(message.text())) libraryConsoleErrors.push(message.text()); });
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
    const diff=pixelmatch(sourceImage.data,libraryImage.data,diffImage.data,sourceImage.width,sourceImage.height,{threshold:0,includeAA:true});
    const ratio=diff/(sourceImage.width*sourceImage.height);
    if(ratio>0){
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
    assert.equal(diff,0,"Archive chrome pixel mismatch for "+selector+": "+(ratio*100).toFixed(3)+"%.");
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
      const diff=pixelmatch(pa.data,pb.data,diffImage.data,pa.width,pa.height,{threshold:0,includeAA:true});
      const ratio=diff/(pa.width*pa.height);maxDiff=Math.max(maxDiff,ratio);
      if(ratio>0){
        await mkdir(artifactDir,{recursive:true});
        const stem=a[i].title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
        await writeFile(path.join(artifactDir,stem+"-source.png"),PNG.sync.write(pa));
        await writeFile(path.join(artifactDir,stem+"-library.png"),PNG.sync.write(pb));
        await writeFile(path.join(artifactDir,stem+"-diff.png"),PNG.sync.write(diffImage));
        console.error("Visual diff",a[i].title,{ratio,xSource: a[i].article.w,xLibrary:b[i].article.w,heightSource:a[i].article.h,heightLibrary:b[i].article.h});
      }
      assert.equal(diff,0,"Specimen pixel mismatch for "+a[i].title+": "+(ratio*100).toFixed(3)+"%");
      checked++;
    }
  }
  let responsiveChecked=0,maxResponsiveDiff=0;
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
      const pixels=pixelmatch(a.data,b.data,diff.data,a.width,a.height,{threshold:0,includeAA:true});
      const ratio=pixels/(a.width*a.height);
      maxResponsiveDiff=Math.max(maxResponsiveDiff,ratio);
      if(pixels>0){
        await mkdir(artifactDir,{recursive:true});
        const stem="responsive-"+selector.replace(/[^a-z0-9]+/gi,"-")+"-"+viewport.width;
        await writeFile(path.join(artifactDir,stem+"-source.png"),PNG.sync.write(a));
        await writeFile(path.join(artifactDir,stem+"-library.png"),PNG.sync.write(b));
        await writeFile(path.join(artifactDir,stem+"-diff.png"),PNG.sync.write(diff));
        const inspect=page=>page.locator(selector).evaluate(el=>{
          const metrics=node=>{const s=getComputedStyle(node),r=node.getBoundingClientRect();return {tag:node.tagName,className:node.className?.baseVal??node.className,x:+r.x.toFixed(2),y:+r.y.toFixed(2),width:+r.width.toFixed(2),height:+r.height.toFixed(2),display:s.display,position:s.position,padding:s.padding,margin:s.margin,gap:s.gap,font:s.font,background:s.background,border:s.border,backdropFilter:s.backdropFilter,overflow:s.overflow};};
          return {root:metrics(el.getRootNode().host||el.parentElement),container:metrics(el),children:[...el.children].map(metrics)};
        });
        console.error("Responsive archive chrome diagnostics",selector,viewport.width,{source:await inspect(source),library:await inspect(library),pixels,ratio});
      }
      assert.equal(pixels,0,"Responsive archive chrome mismatch: "+selector+" at "+viewport.width+" ("+(ratio*100).toFixed(3)+"%).");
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
        const pixels=pixelmatch(pa.data,pb.data,diff.data,pa.width,pa.height,{threshold:0,includeAA:true});
        const ratio=pixels/(pa.width*pa.height);
        maxResponsiveDiff=Math.max(maxResponsiveDiff,ratio);
        assert.equal(pixels,0,"Responsive pixel mismatch: "+a[i].title+" at "+viewport.width+" ("+(ratio*100).toFixed(3)+"%).");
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

  await Promise.all([
    source.goto(base+"/lib/vengrathUI/tests/fixtures/flowery-garden-reference.html"),
    library.goto(base+"/lib/vengrathUI-gallery/reference-specimens.html")
  ]);
  await Promise.all([
    source.waitForFunction(()=>document.querySelectorAll("#lab-panels > .tab-panel > article").length===63),
    library.waitForFunction(()=>document.querySelector("#archive > div[data-ui-theme='flowery-garden']")?.dataset.ready==="true")
  ]);
  const specimenInventory=await source.locator("#lab-panels > .tab-panel > article").evaluateAll(cards=>cards.map(card=>({
    group:card.parentElement.id.slice(6),
    name:card.querySelector("h2")?.textContent,
    width:card.getBoundingClientRect().width,
    markup:(()=>{const stage=card.querySelector(".s"),clone=stage?.cloneNode(true);clone?.querySelectorAll("[style]").forEach(el=>el.removeAttribute("style"));return clone?.innerHTML||""})()
  })));
  const actionState=async(page,group,name)=>{
    await selectTab(page,group);
    if(page===source) await page.locator("#lab-panels > .tab-panel").evaluateAll((panels,selected)=>panels.forEach(panel=>{
      const active=panel.id==="panel-"+selected;
      panel.hidden=!active;
      panel.setAttribute("aria-hidden",String(!active));
      panel.dataset.active=String(active);
    }),group);
    await page.locator("#panel-"+group).waitFor({state:"visible"});
    const cards=page.locator("#panel-"+group+" > article");
    const index=await cards.evaluateAll((nodes,title)=>nodes.findIndex(node=>node.querySelector("h2")?.textContent===title),name);
    assert.ok(index>=0,"Missing interaction specimen "+name);
    const stage=cards.nth(index).locator(".s");
    const click=async(selector,n=0)=>stage.locator(selector).nth(n).click({force:true});
    const fill=async(selector,value)=>stage.locator(selector).first().fill(value);
    const range=async(selector='input[type="range"]')=>stage.locator(selector).evaluate(el=>{
      const min=Number(el.min||0),max=Number(el.max||100);
      el.value=String(min+(max-min)*.78);
      el.dispatchEvent(new Event("input",{bubbles:true}));
      el.dispatchEvent(new Event("change",{bubbles:true}));
    });
    switch(name){
      case "Button": await click(".everyday-button"); break;
      case "Rotating infocard": await click(".flip-card-scene"); break;
      case "Audio-control button": await click(".audio-toggle"); break;
      case "ColumnFade section transition": await click(".cf-nav button",1); break;
      case "Marquee ticker": await stage.locator(".marquee").hover(); break;
      case "Hold-to-confirm button": {
        const button=stage.locator("button").first();await button.hover();await page.mouse.down();await page.waitForTimeout(1250);await page.mouse.up();break;
      }
      case "Magnetic button": await stage.hover(); break;
      case "Radial menu": await click("button.p.abs",0);await stage.locator("button.abs:not(.p)").first().evaluate(button=>button.click());break;
      case "Folding toolbar": await click(".row button",0);await click(".row button",1);break;
      case "Dynamic island": await click(".dynamic-island");break;
      case "Button that becomes a form": await click("button",0);await fill("input","A small interaction note");await click("button",1);break;
      case "Tilt and glare card": await stage.hover();break;
      case "Compare wipe": await range();break;
      case "Fisheye dock": await stage.locator(".dock button").nth(1).hover();break;
      case "Wheel picker": await stage.locator(".wheel-list").press("ArrowDown");break;
      case "Anchored popover": await click("button",0);break;
      case "Gooey segmented control": await click(".gooey-options button",1);break;
      case "Proximity type": await stage.hover();break;
      case "Hamburger navigation": await click(".specimen-menu button",0);await click(".specimen-menu-panel a",0);break;
      case "Morphing search bar": await click(".morph-search button",0);await fill(".morph-search input","garden");break;
      case "Search bar with live suggestions": await fill("input","gold");break;
      case "Toast notification": await click("button",0);await click(".toast-slot button",0);break;
      case "Modal dialog": await click("button",0);await click(".modal-layer button",0);break;
      case "Tabbed content": await click('[role="tab"]',1);break;
      case "Toggle switch": await click(".specimen-toggle");break;
      case "Progress indicator": await click("button",0);break;
      case "Skeleton loading state": await click("button",0);break;
      case "Filter chips": await click(".specimen-chip",0);break;
      case "Accordion": await click("summary",0);break;
      case "Star rating": await click(".specimen-stars button",4);break;
      case "Command palette": await fill("input","create");break;
      case "Breadcrumb navigation": await click(".specimen-breadcrumbs button",1);break;
      case "Content carousel": await click(".specimen-carousel button",1);break;
      case "Stepper / multi-step flow": await click("button",0);break;
      case "Tooltip": await stage.locator("button").first().focus();break;
      case "Password strength meter": await fill("input","Garden123!");break;
      case "Spatial category carousel": await stage.locator(".sc-stage").press("ArrowRight");break;
      case "Date picker / calendar": await click(".pui-cal-head button",1);break;
      case "File upload dropzone": await stage.locator('input[type="file"]').setInputFiles({name:"parity.txt",mimeType:"text/plain",buffer:Buffer.from("specimen parity")});break;
      case "Inline form validation": await click('button[type="submit"]',0);break;
      case "Empty and error states": await click("button",0);break;
      case "Sortable data table": await click(".pui-table thead button",0);break;
      case "Notification center": await click(".pui-notice button",0);break;
      case "Application sidebar navigation": await click(".pui-sidebar aside button",1);break;
      case "Mega menu": await click(".pui-mega > button",0);await click(".pui-mega-panel a",0);break;
      case "Right-side drawer": await click(".pui-drawer-open");await click(".pui-drawer-close");break;
      case "Multi-select dropdown": await click(".pui-multi-trigger");await stage.locator(".pui-multi-menu input").first().check({force:true});break;
      case "Autocomplete field": await fill(".pui-auto input","bot");await click(".pui-auto-list button",0);break;
      case "Multi-step form": await fill(".pui-flow-input","Parity project");await click(".pui-flow-next");break;
      case "Pagination": await click(".pui-page-next");break;
      case "Context menu": await click(".pui-context-trigger");await click(".pui-context-menu button",0);break;
      case "Confirmation dialog": await click(".pui-confirm-open");await click(".pui-confirm-cancel");break;
      case "Full-screen loading state": await click(".pui-load-start");break;
      case "Connection / offline status": await click(".pui-connection-toggle");break;
      case "Undoable action": {const remove=stage.locator(".pui-undo-remove");if(!(await remove.isVisible())) await click(".pui-undo-action");await click(".pui-undo-remove");await click(".pui-undo-action");break;}
      case "Radio group": await stage.locator('input[type="radio"]').nth(1).check({force:true});break;
      case "Text input": await fill("input","Garden interface");break;
      case "Textarea": await fill("textarea","Garden interface notes");break;
      case "Slider": await range();break;
      case "Popover": await click(".other-popover-trigger");await click(".other-popover-close");break;
      case "Link": await click(".other-link");break;
      case "Cite": await stage.locator(".other-citation").focus();break;
      case "File navigation list": await click(".other-file",1);break;
      default: {
        const button=stage.locator("button:visible:not(:disabled)").first();
        if(await button.count()) await button.click({force:true});
        else if(await stage.locator("input[type=range]").count()) await range();
        else if(await stage.locator("input:not([type=hidden])").count()) await fill("input:not([type=hidden])","Garden");
        else if(await stage.locator("textarea").count()) await fill("textarea","Garden");
        else if(await stage.locator("summary").count()) await click("summary",0);
        else if(await stage.locator("a").count()) await click("a",0);
        else await stage.hover();
      }
    }
    await page.waitForTimeout(35);
    return stage.evaluate(root=>{
      const clone=root.cloneNode(true);
      clone.querySelectorAll(".spatial-carousel [style]").forEach(element=>element.removeAttribute("style"));
      const controls=[...root.querySelectorAll("button,input,textarea,select,summary,a,[role],[tabindex]")].map(el=>{
        const style=getComputedStyle(el),animated=!!el.closest(".spatial-carousel");
        return {
          tag:el.tagName,type:el.type||"",value:"value" in el?el.value:null,checked:"checked" in el?el.checked:null,
          selectedIndex:"selectedIndex" in el?el.selectedIndex:null,disabled:!!el.disabled,text:el.textContent?.trim(),
          className:typeof el.className==="string"?el.className:"",styleAttr:animated?null:el.getAttribute("style"),
          attrs:[...el.attributes].filter(attr=>attr.name.startsWith("aria-")||attr.name.startsWith("data-")).map(attr=>[attr.name,attr.value]),
          files:el.files?[...el.files].map(file=>[file.name,file.size]):null,popoverOpen:el.matches?.(":popover-open")||false,
          visibility:style.visibility,display:style.display,transform:animated?null:style.transform,opacity:animated?null:style.opacity
        };
      });
      const visuals=[...root.querySelectorAll("*")].map(el=>{
        const style=getComputedStyle(el),animated=!!el.closest(".spatial-carousel");
        return {styleAttr:animated?null:el.getAttribute("style"),transform:animated?null:style.transform,opacity:animated?null:style.opacity,
          display:style.display,visibility:style.visibility,background:style.background,clipPath:style.clipPath,animationPlayState:style.animationPlayState};
      });
      return {html:clone.innerHTML,controls,visuals};
    });
  };
  let interactionChecks=0;
  for(const specimen of specimenInventory){
    if(specimen.name==="Pagination") continue; // the original initializer is broken; the repaired library Pagination is tested below.
    const [a,b]=await Promise.all([
      actionState(source,specimen.group,specimen.name),
      actionState(library,specimen.group,specimen.name)
    ]);
    assert.deepEqual(b,a,"Interaction state mismatch: "+specimen.name);
    interactionChecks++;
  }

  const knownSourceErrors = sourceErrors.filter(message => /querySelector(All)? is not a function/.test(message));
  assert.equal(knownSourceErrors.length, sourceErrors.length, "Unexpected source fixture runtime error: " + sourceErrors.join(" | "));
  assert.ok(sourceConsoleErrors.some(message => /Pagination/.test(message)), "Expected to detect the source archive's broken Pagination initializer.");
  assert.equal(specimenInventory.length,63,"Reference specimen inventory count.");
  assert.equal(interactionChecks,62,"Every source-supported specimen must receive an interaction-state comparison.");
  await selectTab(library,"navigation");
  const paginationCards = library.locator("#panel-navigation > article");
  const paginationIndex = await paginationCards.evaluateAll(nodes => nodes.findIndex(node => node.querySelector("h2")?.textContent === "Pagination"));
  assert.ok(paginationIndex >= 0, "Pagination specimen is missing.");
  const pagination = paginationCards.nth(paginationIndex);
  await pagination.locator(".pui-page-buttons button").nth(2).click();
  assert.equal(await pagination.locator(".pui-page-title").textContent(),"Records 6–10","Repaired Pagination control did not advance to page two.");
  const singleFactories = await library.evaluate(async sourceInventory => {
    const api = await import("../vengrathUI/vengrathUI.js");
    const results=[];
    const mount=document.createElement("div");
    mount.style.cssText="position:absolute;left:-10000px;top:0;visibility:hidden;contain:layout style";
    document.body.append(mount);
    for(const name of api.FLOWERY_GARDEN_SPECIMEN_NAMES){
      const source=sourceInventory.find(item=>item.name===name);
      if(!source) throw new Error("Missing source layout for standalone specimen: "+name);
      const specimen=api.createFloweryGardenSpecimen(name);
      specimen.style.width=source.width+"px";
      mount.append(specimen);
      await specimen.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      results.push({
        name:specimen.dataset.specimenName,
        ready:specimen.dataset.ready,
        markup:(()=>{const stage=specimen.shadowRoot.querySelector(".s"),clone=stage?.cloneNode(true);clone?.querySelectorAll("[style]").forEach(el=>el.removeAttribute("style"));return clone?.innerHTML||""})()
      });
      specimen.destroy();
    }
    mount.remove();
    return results;
  },specimenInventory);
  assert.equal(singleFactories.length,63,"Single-specimen factory inventory count.");
  for(const specimen of singleFactories){
    assert.equal(specimen.ready,"true","Single-specimen factory did not initialize: "+specimen.name);
    assert.ok(specimen.markup.length>0,"Single-specimen factory markup is missing: "+specimen.name);
    const sourceSpecimen=specimenInventory.find(item=>item.name===specimen.name);
    assert.ok(sourceSpecimen,"Missing source specimen for standalone factory: "+specimen.name);
    assert.equal(specimen.markup,sourceSpecimen.markup,"Standalone specimen markup differs from source: "+specimen.name);
  }
  assert.deepEqual(libraryErrors,[],"Library browser errors, including single-factory initialization.");
  assert.deepEqual(libraryConsoleErrors,[],"Library specimen initializer or mount errors.");
  const motionContext=await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1,reducedMotion:"no-preference"});
  try{
    const motionSource=await motionContext.newPage(),motionLibrary=await motionContext.newPage();
    await Promise.all([
      motionSource.goto(base+"/lib/vengrathUI/tests/fixtures/flowery-garden-reference.html"),
      motionLibrary.goto(base+"/lib/vengrathUI-gallery/reference-specimens.html")
    ]);
    await Promise.all([
      motionSource.waitForFunction(()=>document.querySelectorAll("#lab-panels > .tab-panel > article").length===63),
      motionLibrary.waitForFunction(()=>document.querySelector("#archive > div[data-ui-theme='flowery-garden']")?.dataset.ready==="true")
    ]);
    await Promise.all([motionSource.evaluate(()=>document.fonts.ready),motionLibrary.evaluate(()=>document.fonts.ready)]);
    const motionMetrics=page=>page.evaluate(()=>{
      const root=document.querySelector("#archive > div")?.shadowRoot||document;
      const article=name=>[...root.querySelectorAll("article")].find(node=>node.querySelector("h2")?.textContent===name);
      const style=element=>{
        if(!element)return null;
        const s=getComputedStyle(element);
        return {animationName:s.animationName,animationDuration:s.animationDuration,animationTimingFunction:s.animationTimingFunction,
          animationIterationCount:s.animationIterationCount,transitionProperty:s.transitionProperty,transitionDuration:s.transitionDuration,
          transitionTimingFunction:s.transitionTimingFunction,transformOrigin:s.transformOrigin,willChange:s.willChange};
      };
      return {
        reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,
        petal:style(root.querySelector("#medal .pt")),
        halo:style(root.querySelector("#medal .halo")),
        marquee:style(article("Marquee ticker")?.querySelector(".marquee-track")),
        dynamicIsland:style(article("Dynamic island")?.querySelector(".dynamic-island")),
        gooeyBlob:style(article("Gooey segmented control")?.querySelector(".gooey-blobs i")),
        spatialTrack:style(article("Spatial category carousel")?.querySelector(".sc-track")),
        spinner:style(article("Full-screen loading state")?.querySelector(".pui-spinner")),
        holdButton:style(article("Hold-to-confirm button")?.querySelector("button")),
        everydayButton:style(article("Button")?.querySelector(".everyday-button"))
      };
    });
    const [sourceMotion,libraryMotion]=await Promise.all([motionMetrics(motionSource),motionMetrics(motionLibrary)]);
    assert.equal(sourceMotion.reduced,false,"Normal-motion test context unexpectedly requested reduced motion.");
    assert.deepEqual(libraryMotion,sourceMotion,"Normal-motion CSS differs from the reference.");
    await selectTab(motionSource,"content-display");
    await motionSource.locator("#lab-panels > .tab-panel").evaluateAll((panels,selected)=>panels.forEach(panel=>{
      const active=panel.id==="panel-"+selected;panel.hidden=!active;panel.setAttribute("aria-hidden",String(!active));panel.dataset.active=String(active);
    }),"content-display");
    await selectTab(motionLibrary,"content-display");
    const hoverMarquee=async page=>{
      const element=page.locator("#panel-content-display > article").filter({hasText:"Marquee ticker"}).locator(".marquee");
      await element.scrollIntoViewIfNeeded();
      const bounds=await element.boundingBox();
      await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
    };
    await Promise.all([hoverMarquee(motionSource),hoverMarquee(motionLibrary)]);
    await Promise.all([motionSource.waitForTimeout(30),motionLibrary.waitForTimeout(30)]);
    const marqueeHoverState=page=>page.evaluate(()=>{
      const root=document.querySelector("#archive > div")?.shadowRoot||document;
      const article=[...root.querySelectorAll("article")].find(node=>node.querySelector("h2")?.textContent==="Marquee ticker");
      const marquee=article.querySelector(".marquee"),track=marquee.querySelector(".marquee-track");
      return {playState:getComputedStyle(track).animationPlayState,hovered:marquee.matches(":hover"),trackHovered:track.matches(":hover"),
        pointerEvents:getComputedStyle(marquee).pointerEvents,panelHidden:marquee.closest(".tab-panel").hidden};
    });
    const [sourceHover,libraryHover]=await Promise.all([marqueeHoverState(motionSource),marqueeHoverState(motionLibrary)]);
    console.log("Marquee hover parity diagnostics",{source:sourceHover,library:libraryHover});
    assert.equal(sourceHover.playState,"paused","Reference marquee did not pause on hover.");
    assert.deepEqual(libraryHover,sourceHover,"Library marquee hover state differs from the reference.");
    await selectTab(motionSource,"actions-controls");
    await motionSource.locator("#lab-panels > .tab-panel").evaluateAll((panels,selected)=>panels.forEach(panel=>{
      const active=panel.id==="panel-"+selected;panel.hidden=!active;panel.setAttribute("aria-hidden",String(!active));panel.dataset.active=String(active);
    }),"actions-controls");
    await selectTab(motionLibrary,"actions-controls");
    const holdWithSpace=async page=>{
      const card=page.locator("#panel-actions-controls > article").filter({hasText:"Hold-to-confirm button"}).first();
      const button=card.locator(".s button").first();
      const before=await button.textContent();
      await button.focus();
      await page.keyboard.down("Space");
      await page.waitForTimeout(1250);
      await page.keyboard.up("Space");
      await page.waitForTimeout(30);
      return {before,after:await button.textContent()};
    };
    const [sourceHold,libraryHold]=await Promise.all([holdWithSpace(motionSource),holdWithSpace(motionLibrary)]);
    assert.deepEqual(libraryHold,sourceHold,"Space-key hold-to-confirm behavior differs from the reference.");
    assert.notEqual(sourceHold.after,sourceHold.before,"Space-key hold-to-confirm did not complete.");
  }finally{
    await motionContext.close();
  }
  console.log("Parity passed: "+checked+" desktop specimens, "+responsiveChecked+" responsive specimens, "+interactionChecks+" per-specimen interaction states, and 63 standalone factories across "+groups.length+" groups; DOM, computed styles, screenshots, search, iframe bridge, and 9 multi-step interaction sequences match. Pagination is verified against the repaired library behavior. Max desktop pixel diff: "+(maxDiff*100).toFixed(3)+"%; max responsive pixel diff: "+(maxResponsiveDiff*100).toFixed(3)+"%.");
  await context.close();
} finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
