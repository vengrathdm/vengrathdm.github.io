import { THEMES } from "./theme-registry.js";
import { loadButtonSpecimenSkins } from "./theme-loader.js";

const nav = document.getElementById("themes");
const stage = document.getElementById("stage");
const frames = Object.create(null);
const buttons = Object.create(null);
const ready = new Set();
let state = { tab: null, query: "" };
let current = null;

const sync = id => {
  if (ready.has(id) && state.tab) frames[id].contentWindow.postMessage({ type: "archive:set", ...state }, window.location.origin);
};

function show(id) {
  const theme = THEMES.find(item => item.id === id) || THEMES[0];
  current = theme.id;
  if (!frames[current]) {
    const frame = document.createElement("iframe");
    frame.title = theme.name;
    frame.src = theme.file;
    frames[current] = frame;
    stage.append(frame);
  }
  for (const [key, frame] of Object.entries(frames)) frame.classList.toggle("active", key === current);
  for (const [key, button] of Object.entries(buttons)) button.setAttribute("aria-pressed", String(key === current));
  document.title = theme.name + " — Wzorce elementów UI";
  sync(current);
  try {
    history.replaceState(null, "", "#" + current);
    localStorage.setItem("theme", current);
  } catch {}
}

for (const theme of THEMES) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = theme.name;
  button.dataset.themeId = theme.id;
  button.addEventListener("click", () => show(theme.id));
  button.style.setProperty("--theme-bar", theme.bar);
  button.style.setProperty("--theme-text", theme.text);
  button.style.setProperty("--theme-accent", theme.accent);
  button.style.setProperty("--theme-on-accent", theme.onAccent);
  button.setAttribute("aria-pressed", "false");
  buttons[theme.id] = button;
  nav.append(button);
}

/* Mirror each theme's own Button specimen skin onto its navbar control. */
loadButtonSpecimenSkins(THEMES, buttons);

window.addEventListener("message", event => {
  const id = Object.keys(frames).find(key => frames[key].contentWindow === event.source);
  if (!id || event.origin !== window.location.origin) return;
  if (event.data?.type === "archive:ready") {
    ready.add(id);
    if (!state.tab) state = { tab: event.data.tab, query: event.data.query };
    else sync(id);
  } else if (event.data?.type === "archive:state" && id === current) {
    state = { tab: event.data.tab, query: event.data.query };
  }
});

window.addEventListener("hashchange", () => show(location.hash.slice(1)));
let saved = location.hash.slice(1);
try { saved = saved || localStorage.getItem("theme"); } catch {}
show(saved);
