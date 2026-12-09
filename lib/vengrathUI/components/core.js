import { THEMES } from "../themes/registry.js";

const THEME_IDS = new Set(THEMES.map(theme => theme.id));
const ALIASES = { cyberpunk: "cyberpunk-terminal", dwarven: "dwarven-runes", editorial: "vengrath-editorial", "art-deco": "rich-art-deco", "dark-academia": "arcane-dark-academia", "vice-city": "vice-city-after-dark", "snow-white": "blood-red-snow-white", "belle-epoque": "belle-epoque-romana", zlota: "zlota-herezja" };
function themeId(theme) {
  const id = ALIASES[theme] || theme || "arcane-dark-academia";
  if (!THEME_IDS.has(id)) throw new RangeError("Unknown Vengrath UI theme: " + id);
  return id;
}
function rootElement(tag, className, theme) {
  const el = document.createElement(tag);
  el.className = className;
  el.dataset.uiTheme = themeId(theme);
  return el;
}
function requiredText(value, name) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(name + " must be a non-empty string.");
  return value;
}
function callback(value, name) {
  if (value !== undefined && typeof value !== "function") throw new TypeError(name + " must be a function.");
}
function safeHref(value, name = "href") {
  requiredText(value, name);
  if (/^\s*(javascript|data|vbscript):/i.test(value)) throw new TypeError(name + " must not use an executable or data URL scheme.");
  return value;
}

export function createBadge({ label, tone = "neutral", theme } = {}) {
  requiredText(label, "label");
  if (!["neutral", "success", "warning", "danger", "info"].includes(tone)) throw new RangeError("Invalid badge tone: " + tone);
  const el = rootElement("span", "ui-patterns-badge", theme);
  el.dataset.tone = tone;
  el.textContent = label;
  return el;
}

export function createToggleSwitch({ label, checked = false, disabled = false, theme, onChange } = {}) {
  requiredText(label, "label"); callback(onChange, "onChange");
  const wrap = rootElement("label", "ui-patterns-toggle", theme);
  const input = document.createElement("input");
  input.type = "checkbox"; input.checked = Boolean(checked); input.disabled = Boolean(disabled);
  const track = document.createElement("span"); track.className = "ui-patterns-toggle__track"; track.setAttribute("aria-hidden", "true");
  const text = document.createElement("span"); text.className = "ui-patterns-toggle__label"; text.textContent = label;
  input.addEventListener("change", () => onChange?.(input.checked));
  wrap.append(input, track, text);
  return wrap;
}

export function createAccordion({ items, allowMultiple = false, theme } = {}) {
  if (!Array.isArray(items) || !items.length) throw new TypeError("items must be a non-empty array of {title, content} objects.");
  const root = rootElement("div", "ui-patterns-accordion", theme);
  const opened = new Set();
  const groupId = "ui-accordion-" + Math.random().toString(36).slice(2);
  items.forEach((item, index) => {
    requiredText(item?.title, "items[" + index + "].title");
    const section = document.createElement("section"); section.className = "ui-patterns-accordion__item";
    const trigger = document.createElement("button"); trigger.type = "button"; trigger.className = "ui-patterns-accordion__trigger";
    trigger.textContent = item.title; trigger.setAttribute("aria-expanded", "false"); trigger.id = groupId + "-trigger-" + index;
    const panel = document.createElement("div"); panel.className = "ui-patterns-accordion__panel"; panel.id = groupId + "-panel-" + index; panel.setAttribute("role", "region"); panel.setAttribute("aria-labelledby", trigger.id); panel.hidden = true; trigger.setAttribute("aria-controls", panel.id);
    if (item.content instanceof Node) panel.append(item.content); else panel.textContent = String(item.content ?? "");
    trigger.addEventListener("click", () => {
      const open = !opened.has(index);
      if (!allowMultiple) opened.clear();
      if (open) opened.add(index); else opened.delete(index);
      [...root.children].forEach((child, i) => {
        const active = opened.has(i);
        child.querySelector("button").setAttribute("aria-expanded", String(active));
        child.querySelector(".ui-patterns-accordion__panel").hidden = !active;
      });
    });
    section.append(trigger, panel); root.append(section);
  });
  return root;
}

export function createModal({ title, content, closeLabel = "Close", theme, onClose } = {}) {
  requiredText(title, "title"); callback(onClose, "onClose");
  if (typeof document === "undefined" || typeof HTMLDialogElement === "undefined") throw new Error("createModal() requires native dialog support.");
  const dialog = rootElement("dialog", "ui-patterns-modal", theme);
  const heading = document.createElement("h2"); heading.className = "ui-patterns-modal__title"; heading.textContent = title;
  const body = document.createElement("div"); body.className = "ui-patterns-modal__content";
  if (content instanceof Node) body.append(content); else body.textContent = String(content ?? "");
  const close = document.createElement("button"); close.type = "button"; close.className = "ui-patterns-modal__close"; close.textContent = closeLabel;
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => onClose?.());
  dialog.append(heading, body, close);
  dialog.openModal = () => dialog.showModal();
  return dialog;
}

export function createToast({ message, tone = "info", duration = 4000, theme, onDismiss } = {}) {
  requiredText(message, "message"); callback(onDismiss, "onDismiss");
  if (!["info", "success", "warning", "error"].includes(tone)) throw new RangeError("Invalid toast tone: " + tone);
  if (!Number.isFinite(duration) || duration < 0) throw new RangeError("duration must be zero or a positive number.");
  const toast = rootElement("div", "ui-patterns-toast", theme);
  toast.dataset.tone = tone; toast.setAttribute("role", tone === "error" ? "alert" : "status");
  const text = document.createElement("span"); text.textContent = message;
  const close = document.createElement("button"); close.type = "button"; close.className = "ui-patterns-toast__close"; close.setAttribute("aria-label", "Dismiss notification"); close.textContent = "×";
  let timer;
  const dismiss = () => { clearTimeout(timer); toast.remove(); onDismiss?.(); };
  close.addEventListener("click", dismiss); toast.append(text, close);
  toast.dismiss = dismiss;
  if (duration > 0) timer = setTimeout(dismiss, duration);
  return toast;
}

export function createProgress({ value = 0, max = 100, label = "Progress", theme, showValue = true, interactive = false } = {}) {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) throw new RangeError("value and max must be finite; max must be positive.");
  const root = rootElement("div", "ui-patterns-progress", theme);
  const caption = document.createElement("div"); caption.className = "ui-patterns-progress__label";
  const name = document.createElement("span"); name.textContent = label;
  const number = document.createElement("span"); number.hidden = !showValue;
  const bar = document.createElement("progress"); bar.max = max; bar.value = Math.max(0, Math.min(max, value)); bar.setAttribute("aria-label", label);
  const update = next => { if (!Number.isFinite(next)) throw new TypeError("Progress value must be finite."); bar.value = Math.max(0, Math.min(max, next)); number.textContent = Math.round(bar.value / max * 100) + "%"; };
  caption.append(name, number); root.append(caption, bar); update(value); root.setValue = update;
  if(interactive){
    const button=document.createElement("button");button.type="button";button.textContent="Advance progress";
    button.addEventListener("click",()=>update(bar.value>=max?0:Math.min(max,bar.value+max/10)));
    root.append(button);
  }
  return root;
}

export function createRating({ value = 0, max = 5, label = "Rating", theme, onChange, readOnly = false } = {}) {
  if (!Number.isInteger(max) || max < 1 || max > 10) throw new RangeError("max must be an integer from 1 to 10.");
  if (!Number.isFinite(value) || value < 0 || value > max) throw new RangeError("value must be between zero and max.");
  callback(onChange, "onChange");
  const root = rootElement("div", "ui-patterns-rating", theme); root.setAttribute("role", "group"); root.setAttribute("aria-label", label);
  const stars = [];
  for (let i = 1; i <= max; i++) {
    const star = document.createElement("button"); star.type = "button"; star.className = "ui-patterns-rating__star"; star.textContent = "★"; star.dataset.value = String(i);
    star.disabled = Boolean(readOnly); star.setAttribute("aria-label", i + " of " + max);
    star.addEventListener("click", () => { update(i); onChange?.(i); }); root.append(star); stars.push(star);
  }
  function update(next) { value = Math.max(0, Math.min(max, next)); stars.forEach((star, i) => { star.dataset.active = String(i < value); star.setAttribute("aria-pressed", String(i + 1 === value)); }); }
  update(value); root.setValue = update; return root;
}

export function createTextInput({ label, value = "", placeholder = "", type = "text", required = false, disabled = false, theme, onInput, onChange, name, autocomplete } = {}) {
  requiredText(label, "label"); callback(onInput, "onInput"); callback(onChange, "onChange");
  if (!["text", "email", "search", "url", "tel", "password", "number"].includes(type)) throw new RangeError("Unsupported text input type: " + type);
  const root = rootElement("label", "ui-patterns-field", theme);
  const caption = document.createElement("span"); caption.className = "ui-patterns-field__label"; caption.textContent = label;
  const input = document.createElement("input"); input.className = "ui-patterns-field__control"; input.type = type; input.value = String(value); input.placeholder = placeholder; input.required = Boolean(required); input.disabled = Boolean(disabled);
  if (name) input.name = name; if (autocomplete) input.autocomplete = autocomplete;
  input.addEventListener("input", () => onInput?.(input.value)); input.addEventListener("change", () => onChange?.(input.value));
  root.append(caption, input); root.control = input; return root;
}

export function createTextarea({ label, value = "", placeholder = "", rows = 4, required = false, disabled = false, theme, onInput, onChange, name } = {}) {
  requiredText(label, "label"); callback(onInput, "onInput"); callback(onChange, "onChange");
  if (!Number.isInteger(rows) || rows < 1) throw new RangeError("rows must be a positive integer.");
  const root = rootElement("label", "ui-patterns-field", theme);
  const caption = document.createElement("span"); caption.className = "ui-patterns-field__label"; caption.textContent = label;
  const input = document.createElement("textarea"); input.className = "ui-patterns-field__control"; input.value = String(value); input.placeholder = placeholder; input.rows = rows; input.required = Boolean(required); input.disabled = Boolean(disabled);
  if (name) input.name = name;
  input.addEventListener("input", () => onInput?.(input.value)); input.addEventListener("change", () => onChange?.(input.value));
  root.append(caption, input); root.control = input; return root;
}

export function createCheckbox({ label, checked = false, disabled = false, theme, onChange } = {}) {
  requiredText(label, "label"); callback(onChange, "onChange");
  const root = rootElement("label", "ui-patterns-checkbox", theme);
  const input = document.createElement("input"); input.type = "checkbox"; input.checked = Boolean(checked); input.disabled = Boolean(disabled);
  const text = document.createElement("span"); text.textContent = label;
  input.addEventListener("change", () => onChange?.(input.checked)); root.append(input, text); root.control = input; return root;
}

export function createSelect({ label, options, value, disabled = false, required = false, theme, onChange } = {}) {
  requiredText(label, "label"); callback(onChange, "onChange");
  if (!Array.isArray(options) || !options.length) throw new TypeError("options must be a non-empty array of strings or {label,value} objects.");
  const root = rootElement("label", "ui-patterns-field", theme);
  const caption = document.createElement("span"); caption.className = "ui-patterns-field__label"; caption.textContent = label;
  const select = document.createElement("select"); select.className = "ui-patterns-field__control"; select.disabled = Boolean(disabled); select.required = Boolean(required);
  options.forEach(item => { const option = document.createElement("option"); option.textContent = typeof item === "string" ? item : requiredText(item.label, "option.label"); option.value = typeof item === "string" ? item : String(item.value); select.append(option); });
  if (value !== undefined) select.value = String(value);
  select.addEventListener("change", () => onChange?.(select.value)); root.append(caption, select); root.control = select; return root;
}

export function createTooltip({ text, content, theme } = {}) {
  requiredText(text, "text"); requiredText(content, "content");
  const root = rootElement("span", "ui-patterns-tooltip", theme);
  const trigger = document.createElement("span"); trigger.className = "ui-patterns-tooltip__trigger"; trigger.textContent = text; trigger.tabIndex = 0; trigger.setAttribute("aria-describedby", "ui-patterns-tip-" + Math.random().toString(36).slice(2));
  const tip = document.createElement("span"); tip.className = "ui-patterns-tooltip__content"; tip.id = trigger.getAttribute("aria-describedby"); tip.setAttribute("role", "tooltip"); tip.textContent = content;
  root.append(trigger, tip); return root;
}

export function createPopover({ triggerLabel, content, theme } = {}) {
  requiredText(triggerLabel, "triggerLabel");
  const root = rootElement("div", "ui-patterns-popover", theme);
  const trigger = document.createElement("button"); trigger.type = "button"; trigger.className = "ui-patterns-popover__trigger"; trigger.textContent = triggerLabel; trigger.setAttribute("aria-expanded", "false");
  const panel = document.createElement("div"); panel.className = "ui-patterns-popover__panel"; panel.hidden = true;
  if (content instanceof Node) panel.append(content); else panel.textContent = String(content ?? "");
  trigger.addEventListener("click", () => { const open = panel.hidden; panel.hidden = !open; trigger.setAttribute("aria-expanded", String(open)); });
  root.append(trigger, panel); return root;
}

export function createSkeleton({ width = "100%", height = "1rem", lines = 1, theme, interactiveDemo = false } = {}) {
  if (!Number.isInteger(lines) || lines < 1 || lines > 20) throw new RangeError("lines must be an integer from 1 to 20.");
  if(interactiveDemo){
    const wrap=rootElement("div","ui-patterns-skeleton-demo",theme);
    const state=document.createElement("div");state.className="ui-patterns-skeleton-demo__state";
    const placeholder=rootElement("div","ui-patterns-skeleton",theme);placeholder.setAttribute("aria-hidden","true");
    for(let i=0;i<lines;i++){const line=document.createElement("span");line.style.width=i===lines-1&&lines>1?"82%":width;line.style.height=height;placeholder.append(line);}
    const loaded=document.createElement("div");loaded.className="ui-patterns-skeleton-demo__loaded";loaded.hidden=true;loaded.textContent="Exhibition overview";
    const button=document.createElement("button");button.type="button";button.textContent="Reveal content";
    let revealed=false;button.addEventListener("click",()=>{revealed=!revealed;placeholder.hidden=revealed;loaded.hidden=!revealed;button.textContent=revealed?"Show skeleton":"Reveal content";});
    state.append(placeholder,loaded);wrap.append(state,button);return wrap;
  }
  const root = rootElement("div", "ui-patterns-skeleton", theme); root.setAttribute("aria-hidden", "true");
  for (let i = 0; i < lines; i++) { const line = document.createElement("span"); line.style.width = i === lines - 1 && lines > 1 ? "72%" : width; line.style.height = height; root.append(line); }
  return root;
}

export function createEmptyState({ title, description = "", actionLabel, onAction, theme } = {}) {
  requiredText(title, "title"); callback(onAction, "onAction");
  const root = rootElement("section", "ui-patterns-empty-state", theme);
  const heading = document.createElement("h3"); heading.textContent = title;
  const detail = document.createElement("p"); detail.textContent = description;
  root.append(heading); if (description) root.append(detail);
  if (actionLabel) { requiredText(actionLabel, "actionLabel"); if (!onAction) throw new TypeError("onAction is required when actionLabel is provided."); const button = document.createElement("button"); button.type = "button"; button.textContent = actionLabel; button.addEventListener("click", onAction); root.append(button); }
  return root;
}

export function createFilterChips({ options, selected = [], theme, onChange } = {}) {
  if (!Array.isArray(options) || !options.length || options.some(x => typeof x !== "string")) throw new TypeError("options must be a non-empty array of strings.");
  callback(onChange, "onChange");
  const active = new Set(selected);
  const root = rootElement("div", "ui-patterns-filter-chips", theme); root.setAttribute("role", "group"); root.setAttribute("aria-label", "Filters");
  options.forEach(option => { const button = document.createElement("button"); button.type = "button"; button.textContent = option; button.setAttribute("aria-pressed", String(active.has(option))); button.addEventListener("click", () => { if (active.has(option)) active.delete(option); else active.add(option); button.setAttribute("aria-pressed", String(active.has(option))); onChange?.([...active]); }); root.append(button); });
  return root;
}

export function createPagination({ page = 1, pages, theme, onChange } = {}) {
  if (!Number.isInteger(pages) || pages < 1 || !Number.isInteger(page) || page < 1 || page > pages) throw new RangeError("page must be within 1..pages and pages must be a positive integer.");
  callback(onChange, "onChange");
  const root = rootElement("nav", "ui-patterns-pagination", theme); root.setAttribute("aria-label", "Pagination");
  const buttons = [];
  const update = next => { page = Math.max(1, Math.min(pages, next)); buttons.forEach((b, i) => { b.disabled = (i === 0 && page === 1) || (i === buttons.length - 1 && page === pages); }); root.querySelectorAll("[data-page]").forEach(b => { const active = Number(b.dataset.page) === page; b.setAttribute("aria-current", active ? "page" : "false"); }); };
  const prev = document.createElement("button"); prev.type = "button"; prev.textContent = "Previous"; prev.addEventListener("click", () => change(page - 1)); root.append(prev); buttons.push(prev);
  for (let i = 1; i <= pages; i++) { const b = document.createElement("button"); b.type = "button"; b.textContent = String(i); b.dataset.page = String(i); b.addEventListener("click", () => change(i)); root.append(b); }
  const next = document.createElement("button"); next.type = "button"; next.textContent = "Next"; next.addEventListener("click", () => change(page + 1)); root.append(next); buttons.push(next);
  function change(nextPage) { if (nextPage === page) return; update(nextPage); onChange?.(page); }
  update(page); root.setPage = update; return root;
}

export function createTabs({ tabs, active = 0, theme, onChange } = {}) {
  if (!Array.isArray(tabs) || tabs.length < 2) throw new TypeError("tabs must contain at least two {label,content} items.");
  if (!Number.isInteger(active) || active < 0 || active >= tabs.length) throw new RangeError("active tab index is out of range.");
  callback(onChange, "onChange");
  const root = rootElement("div", "ui-patterns-tabs", theme);
  const tabId = "ui-tabs-" + Math.random().toString(36).slice(2);
  const tablist = document.createElement("div"); tablist.className = "ui-patterns-tabs__list"; tablist.setAttribute("role", "tablist");
  const panel = document.createElement("section"); panel.className = "ui-patterns-tabs__panel"; panel.setAttribute("role", "tabpanel"); panel.id = tabId + "-panel";
  const buttons = [];
  tabs.forEach((tab, index) => {
    requiredText(tab?.label, "tabs[" + index + "].label");
    const button = document.createElement("button"); button.type = "button"; button.textContent = tab.label; button.setAttribute("role", "tab");
    button.id = tabId + "-tab-" + index; button.setAttribute("aria-controls", panel.id);
    button.addEventListener("click", () => select(index, true));
    tablist.append(button); buttons.push(button);
  });
  function select(index, notify) {
    active = index;
    buttons.forEach((button, i) => { button.setAttribute("aria-selected", String(i === active)); button.tabIndex = i === active ? 0 : -1; });
    panel.replaceChildren(); panel.setAttribute("aria-labelledby", buttons[active].id);
    const content = tabs[active].content;
    if (content instanceof Node) panel.append(content); else panel.textContent = String(content ?? "");
    if (notify) onChange?.(active, tabs[active]);
  }
  tablist.addEventListener("keydown", event => {
    let next = active;
    if (event.key === "ArrowRight") next = (active + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (active - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault(); select(next, true); buttons[next].focus();
  });
  root.append(tablist, panel); select(active, false); root.select = index => select(index, true); return root;
}

export function createBreadcrumbs({ items, separator = "/", theme } = {}) {
  if (!Array.isArray(items) || !items.length) throw new TypeError("items must be a non-empty array.");
  const nav = rootElement("nav", "ui-patterns-breadcrumbs", theme); nav.setAttribute("aria-label", "Breadcrumb");
  const list = document.createElement("ol");
  items.forEach((item, index) => {
    requiredText(item?.label, "breadcrumb label");
    const li = document.createElement("li");
    if (index < items.length - 1 && item.href) { const a = document.createElement("a"); a.href = safeHref(item.href, "breadcrumb href"); a.textContent = item.label; li.append(a); }
    else { const span = document.createElement("span"); span.textContent = item.label; if (index === items.length - 1) span.setAttribute("aria-current", "page"); li.append(span); }
    if (index < items.length - 1) { const sep = document.createElement("span"); sep.className = "ui-patterns-breadcrumbs__separator"; sep.setAttribute("aria-hidden", "true"); sep.textContent = separator; li.append(sep); }
    list.append(li);
  });
  nav.append(list); return nav;
}

export function createStepper({ steps, active = 0, theme } = {}) {
  if (!Array.isArray(steps) || !steps.length) throw new TypeError("steps must be a non-empty array of labels.");
  if (!Number.isInteger(active) || active < 0 || active >= steps.length) throw new RangeError("active step index is out of range.");
  const root = rootElement("ol", "ui-patterns-stepper", theme);
  steps.forEach((step, index) => { requiredText(step, "step label"); const li = document.createElement("li"); li.textContent = step; li.dataset.state = index < active ? "complete" : index === active ? "current" : "upcoming"; if (index === active) li.setAttribute("aria-current", "step"); root.append(li); });
  root.setStep = next => { if (!Number.isInteger(next) || next < 0 || next >= steps.length) throw new RangeError("step index out of range."); root.querySelectorAll("li").forEach((li, i) => { li.dataset.state = i < next ? "complete" : i === next ? "current" : "upcoming"; if (i === next) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); }); };
  return root;
}

export function createSlider({ label, min = 0, max = 100, value = 50, step = 1, theme, onInput, onChange } = {}) {
  requiredText(label, "label"); callback(onInput, "onInput"); callback(onChange, "onChange");
  if (![min, max, value, step].every(Number.isFinite) || max <= min || step <= 0 || value < min || value > max) throw new RangeError("Invalid slider range, value, or step.");
  const root = rootElement("label", "ui-patterns-field", theme);
  const caption = document.createElement("span"); caption.className = "ui-patterns-field__label"; caption.textContent = label;
  const input = document.createElement("input"); input.type = "range"; input.min = String(min); input.max = String(max); input.step = String(step); input.value = String(value); input.className = "ui-patterns-slider";
  input.addEventListener("input", () => onInput?.(Number(input.value))); input.addEventListener("change", () => onChange?.(Number(input.value)));
  root.append(caption, input); root.control = input; return root;
}

export function createCard({ title, description = "", content, footer, theme } = {}) {
  requiredText(title, "title");
  const root = rootElement("article", "ui-patterns-card", theme);
  const heading = document.createElement("h3"); heading.textContent = title; root.append(heading);
  if (description) { const p = document.createElement("p"); p.textContent = description; root.append(p); }
  if (content instanceof Node) root.append(content); else if (content !== undefined) { const body = document.createElement("div"); body.textContent = String(content); root.append(body); }
  if (footer instanceof Node) { const foot = document.createElement("footer"); foot.append(footer); root.append(foot); }
  return root;
}

export function createLink({ label, href, target, theme } = {}) {
  requiredText(label, "label"); safeHref(href);
  const link = rootElement("a", "ui-patterns-link", theme); link.textContent = label; link.href = href;
  if (target) { link.target = target; if (target === "_blank") link.rel = "noopener noreferrer"; }
  return link;
}

export function createSearchInput({ placeholder = "Search…", value = "", theme, onSearch } = {}) {
  callback(onSearch, "onSearch");
  const root = rootElement("label", "ui-patterns-search", theme);
  const input = document.createElement("input"); input.type = "search"; input.value = value; input.placeholder = placeholder; input.setAttribute("aria-label", placeholder);
  input.addEventListener("input", () => onSearch?.(input.value)); root.append(input); root.control = input; return root;
}

export function createDateInput({ label, value = "", min, max, required = false, disabled = false, theme, onChange } = {}) {
  requiredText(label, "label"); callback(onChange, "onChange");
  const root = rootElement("label", "ui-patterns-field", theme);
  const caption = document.createElement("span"); caption.className = "ui-patterns-field__label"; caption.textContent = label;
  const input = document.createElement("input"); input.type = "date"; input.className = "ui-patterns-field__control"; input.value = value; if (min) input.min = min; if (max) input.max = max; input.required = Boolean(required); input.disabled = Boolean(disabled);
  input.addEventListener("change", () => onChange?.(input.value)); root.append(caption, input); root.control = input; return root;
}

export function createRadioGroup({ label, options, value, direction = "vertical", theme, onChange } = {}) {
  requiredText(label, "label"); callback(onChange, "onChange");
  if (!Array.isArray(options) || !options.length) throw new TypeError("options must be a non-empty array.");
  if (!["vertical", "horizontal"].includes(direction)) throw new RangeError("direction must be vertical or horizontal.");
  const root = rootElement("fieldset", "ui-patterns-radio-group", theme); const groupName = "ui-radio-" + Math.random().toString(36).slice(2); const legend = document.createElement("legend"); legend.textContent = label; root.append(legend);
  root.dataset.direction = direction;
  options.forEach(item => { const option = typeof item === "string" ? { label: item, value: item } : item; requiredText(option?.label, "option.label"); const wrap = document.createElement("label"); const input = document.createElement("input"); input.type = "radio"; input.name = groupName; input.value = String(option.value); input.checked = String(value ?? "") === input.value; input.addEventListener("change", () => onChange?.(input.value)); const text = document.createElement("span"); text.textContent = option.label; wrap.append(input, text); root.append(wrap); });
  return root;
}

export function createFileDropzone({ label = "Choose a file or drop it here", accept, multiple = false, theme, onFiles } = {}) {
  requiredText(label, "label"); callback(onFiles, "onFiles");
  const root = rootElement("label", "ui-patterns-dropzone", theme); const text = document.createElement("span"); text.textContent = label;
  const input = document.createElement("input"); input.type = "file"; input.className = "ui-patterns-dropzone__input"; input.multiple = Boolean(multiple); if (accept) input.accept = accept;
  input.addEventListener("change", () => onFiles?.([...input.files]));
  root.addEventListener("dragover", event => { event.preventDefault(); root.dataset.dragging = "true"; });
  root.addEventListener("dragleave", () => { root.dataset.dragging = "false"; });
  root.addEventListener("drop", event => { event.preventDefault(); root.dataset.dragging = "false"; const files = [...event.dataTransfer.files]; onFiles?.(multiple ? files : files.slice(0, 1)); });
  root.append(text, input); return root;
}
