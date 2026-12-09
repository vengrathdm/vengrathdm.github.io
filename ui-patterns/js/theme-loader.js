/* Loads the real Button specimen CSS into the gallery picker, then scales it. */
function splitPickerSelectors(text) {
  const parts = [];
  let current = "", round = 0, square = 0;
  for (const ch of text) {
    if (ch === "(") round++;
    else if (ch === ")") round--;
    else if (ch === "[") square++;
    else if (ch === "]") square--;
    if (ch === "," && round === 0 && square === 0) { parts.push(current.trim()); current = ""; }
    else current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function collectButtonSpecimenStates(doc, themeId) {
  const output = [];
  const prefix = `nav button[data-theme-id="${themeId}"]`;
  const walk = (rules, wrappers = []) => {
    for (const rule of rules) {
      if (rule.selectorText && rule.style) {
        for (const selector of splitPickerSelectors(rule.selectorText)) {
          if (!selector.includes(".everyday-button-demo") || !selector.toLowerCase().includes("button")) continue;
          const states = [];
          if (/:hover/i.test(selector)) states.push(":hover");
          if (/:active/i.test(selector)) states.push(":active");
          if (/:focus-visible/i.test(selector)) states.push(":focus-visible");
          else if (/:focus/i.test(selector)) states.push(":focus");
          if (/:disabled/i.test(selector)) states.push(":disabled");
          const pseudo = selector.match(/::(?:before|after)/i)?.[0] || "";
          if (!states.length && !pseudo) continue;
          const declarations = Array.from({ length: rule.style.length }, (_, i) => {
            const property = rule.style[i];
            return `${property}:${rule.style.getPropertyValue(property)} !important;`;
          }).join("");
          const wrap = css => wrappers.reduceRight((inner, wrapper) => `${wrapper}{${inner}}`, css);
          for (const state of states.length ? states : [""]) {
            output.push(wrap(`${prefix}${state}${pseudo}{${declarations}}`));
            if (state === ":hover" && !pseudo) output.push(wrap(`${prefix}[aria-pressed="true"]{${declarations}}`));
          }
        }
      } else if (rule.cssRules) {
        const isSupports = rule.constructor?.name === "CSSSupportsRule";
        const wrapper = rule.conditionText ? `@${isSupports ? "supports" : "media"} ${rule.conditionText}` : null;
        walk(rule.cssRules, wrapper ? [...wrappers, wrapper] : wrappers);
      }
    }
  };
  for (const sheet of doc.styleSheets) { try { walk(sheet.cssRules); } catch {} }
  return output.join("\n");
}

export async function loadButtonSpecimenSkins(themes, buttons, ownerDocument = document) {
  const skinStyle = ownerDocument.createElement("style");
  skinStyle.id = "picker-button-specimen-skins";
  ownerDocument.head.append(skinStyle);
  const fontLinks = new Set();
  const view = ownerDocument.defaultView;

  async function applyButtonSpecimenSkin(theme) {
    let frame;
    try {
      const response = await view.fetch(theme.file, { cache: "force-cache" });
      if (!response.ok) throw new Error("Could not load " + theme.file);
      const source = await response.text();
      const parsed = new view.DOMParser().parseFromString(source, "text/html");
      parsed.querySelectorAll("script,iframe,video,audio,source").forEach(node => node.remove());
      const base = parsed.createElement("base");
      base.href = new URL(theme.file, view.location.href).href;
      parsed.head.prepend(base);

      for (const link of parsed.querySelectorAll('link[rel="stylesheet"][href]')) {
        const href = link.href;
        if ((href.includes("fonts.googleapis.com") || href.includes("fonts.gstatic.com")) && !fontLinks.has(href)) {
          fontLinks.add(href);
          const fontLink = ownerDocument.createElement("link");
          fontLink.rel = "stylesheet";
          fontLink.href = href;
          ownerDocument.head.append(fontLink);
        }
      }

      let main = parsed.querySelector("main#lab-panels");
      if (!main) { main = parsed.createElement("main"); main.id = "lab-panels"; parsed.body.append(main); }
      const article = parsed.createElement("article");
      article.innerHTML = '<section class="spec-name"><h2>Button</h2></section><section class="spec-display"><div class="s"><div class="everyday-button-demo"><button type="button" class="everyday-button">Save changes</button><small class="everyday-button-status" role="status" aria-live="polite">Ready</small></div></div></section>';
      main.append(article);

      frame = ownerDocument.createElement("iframe");
      frame.setAttribute("aria-hidden", "true");
      frame.tabIndex = -1;
      frame.style.cssText = "position:fixed;left:-12000px;top:0;width:1200px;height:900px;border:0;visibility:hidden;pointer-events:none";
      ownerDocument.body.append(frame);
      await new Promise((resolve, reject) => {
        frame.onload = resolve;
        frame.onerror = reject;
        frame.srcdoc = "<!doctype html>" + parsed.documentElement.outerHTML;
      });
      const doc = frame.contentDocument;
      const heading = doc.querySelector("article .spec-name h2");
      const sample = heading?.textContent.trim() === "Button"
        ? heading.closest("article")?.querySelector(".everyday-button-demo .everyday-button")
        : null;
      if (!sample) throw new Error("Exact Button specimen probe was not found");
      try { await doc.fonts.ready; } catch {}

      const target = buttons[theme.id];
      const computed = frame.contentWindow.getComputedStyle(sample);
      for (let i = 0; i < computed.length; i++) {
        const property = computed[i], value = computed.getPropertyValue(property);
        if (value) target.style.setProperty(property, value);
      }
      const variables = new Set(source.match(/--[A-Za-z0-9_-]+/g) || []);
      for (const property of variables) {
        const value = computed.getPropertyValue(property);
        if (value) target.style.setProperty(property, value);
      }
      const stateCss = collectButtonSpecimenStates(doc, theme.id);
      if (stateCss) skinStyle.textContent += "\n" + stateCss;

      /* Scaling is deliberately last: the specimen skin must not overwrite it. */
      target.style.setProperty("zoom", "1.5", "important");
      target.dataset.skinReady = "true";
    } catch (error) {
      console.warn("Could not mirror Button specimen for " + theme.id, error);
    } finally {
      if (frame) frame.remove();
    }
  }

  for (let i = 0; i < themes.length; i += 3) {
    await Promise.all(themes.slice(i, i + 3).map(applyButtonSpecimenSkin));
  }
}
