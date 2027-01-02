// #arkana — XXI-Century 3D Occult Evidence & Relics Vault (dynamically loaded on first visit)
import * as THREE from "three";

const CONFIG = {
  revealStateUrl: "./arkana/revealState.json",
  dataDir: "./arkana/data",
  showHiddenNames: false,
  groupOrder: ["Ostrza", "Relikwie", "Insygnia", "Naczynia", "Akta"],
};

const section = document.getElementById("arkana");
const $ = (id) => document.getElementById(id);
const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

let initialized = false;
let initPromise = null;
let isActive = false;
let rafId = null;

const itemsById = new Map();
const revealMap = new Map();
let groups = [];
let mode = "vault";
let activeGroup = null;
let inspectedItem = null;
let hoveredMesh = null;

const isRevealed = (id) => revealMap.get(id)?.revealed === true;

let canvas, renderer, scene, camera, worldGroup, MAT;
let activeNodes = [];
let exitingNodes = [];
let transitionToken = 0;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(-10, -10);
const projVec = new THREE.Vector3();

const CENTER_POS = new THREE.Vector3(1.45, 0.25, 0.4);
const VAULT_POSITIONS = [
  new THREE.Vector3(-0.85, 2.05, 0),
  new THREE.Vector3(3.75, 2.05, 0),
  new THREE.Vector3(1.45, 0.25, 1.1),
  new THREE.Vector3(-0.85, -1.55, 0),
  new THREE.Vector3(3.75, -1.55, 0),
];

let dragging = false;
let dragLast = { x: 0, y: 0 };
let inspectRot = { x: 0.15, y: 0.4 };
let inspectZoom = 6.2;
let lastTime = performance.now();

function buildRelic3D(kind, id = "", sealed = false) {
  const g = new THREE.Group();
  const m = (name) => (sealed ? MAT.sealed : MAT[name]);

  if (kind === "Ostrza") {
    const scale = id.endsWith("02") ? 0.8 : 1;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 1.75 * scale, 0.045), m("chrome"));
    blade.position.y = 0.38 * scale;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11 * scale, 0.42 * scale, 4), m("chrome"));
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 1.46 * scale;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.75 * scale, 0.09, 0.12), m("graphite"));
    guard.position.y = -0.48 * scale;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.52 * scale, 10), m("graphite"));
    grip.position.y = -0.8 * scale;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 * scale, 0), m("crimson"));
    pommel.position.y = -1.12 * scale;
    g.add(blade, tip, guard, grip, pommel);
    g.rotation.z = -0.25;
  } else if (kind === "Relikwie") {
    const core = new THREE.Mesh(
      id.endsWith("02") ? new THREE.SphereGeometry(0.42, 16, 16) : new THREE.OctahedronGeometry(0.55, 0),
      m(id.endsWith("02") ? "cyan" : "crimson")
    );
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.036, 10, 48), m("chrome"));
    ring1.rotation.x = 1.05;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.028, 10, 48), m("graphite"));
    ring2.rotation.y = 0.9;
    ring2.rotation.x = -0.5;
    g.add(core, ring1, ring2);
  } else if (kind === "Naczynia") {
    if (id.endsWith("01")) {
      // Cryogenic Vitae Case
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.82, 0.48), m("graphite"));
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.1, 0.52), m("chrome"));
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.5), m("crimson"));
      led.position.y = 0.2;
      g.add(body, trim, led);
    } else {
      // Modern Blood Vial / Chalice
      const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.25, 16), m("chrome"));
      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.78, 16), m("crimson"));
      liquid.position.y = -0.14;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.22, 16), m("graphite"));
      cap.position.y = 0.68;
      g.add(vial, liquid, cap);
    }
  } else if (kind === "Akta") {
    // Encrypted Tablet / Dossier Slab
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.52, 0.12), m("graphite"));
    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.34, 0.14), m("obsidian"));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.12, 0.15), m("crimson"));
    stripe.position.y = 0.48;
    const node = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.15), m("cyan"));
    node.position.set(-0.26, -0.42, 0);
    g.add(slab, screen, stripe, node);
    g.rotation.y = -0.35;
  } else {
    // Insygnia — Metal Keycard / Signet Ring
    if (id.endsWith("02")) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.14, 14, 36), m("chrome"));
      const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), m("crimson"));
      stone.position.set(0, 0.7, 0.08);
      g.add(band, stone);
    } else {
      const card = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.92, 0.06), m("obsidian"));
      const chip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.08), m("chrome"));
      chip.position.set(-0.42, 0.12, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.14, 0.07), m("crimson"));
      bar.position.y = -0.28;
      g.add(card, chip, bar);
      g.rotation.y = -0.3;
    }
  }

  return g;
}

function retireNode(n, targetPos, targetScale = 0.001, duration = 0.55) {
  n.exiting = true;
  n.targetPos = targetPos.clone();
  n.targetScale = targetScale;
  n.exitTimer = duration;
  if (n.labelEl) {
    n.labelEl.style.opacity = "0";
    const el = n.labelEl;
    n.labelEl = null;
    setTimeout(() => el.remove(), 220);
  }
  exitingNodes.push(n);
}

function clearActiveToExit(targetPosFn, duration = 0.55) {
  activeNodes.forEach((n, i) => retireNode(n, targetPosFn(n, i), 0.001, duration));
  activeNodes = [];
  hoveredMesh = null;
  $("arkanaCaption").textContent = "";
}

function createLabel(title, sub) {
  const el = document.createElement("div");
  el.className = "arkana-obj-label";
  el.style.opacity = "0";
  el.innerHTML = `${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ""}`;
  $("arkanaLabels").append(el);
  requestAnimationFrame(() => {
    el.style.opacity = "1";
  });
  return el;
}

function getGroupItemPos(idx, count) {
  const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
  return new THREE.Vector3(1.45 + Math.cos(angle) * 2.6, 0.25 + Math.sin(angle) * 1.85, Math.sin(angle) * 0.4);
}

function getInspectHeroPos() {
  return new THREE.Vector3(window.innerWidth > 820 ? -1.85 : 0, window.innerWidth > 820 ? 0.15 : 0.65, 0);
}

function showVault(fromCenter = false) {
  const token = ++transitionToken;
  mode = "vault";
  activeGroup = null;
  inspectedItem = null;
  section.classList.remove("is-inspecting");
  $("arkanaInspector").hidden = true;
  $("arkanaBackBtn").hidden = true;

  clearActiveToExit(() => CENTER_POS, 0.52);

  const spawn = () => {
    if (token !== transitionToken) return;
    groups.forEach((g, idx) => {
      const target = VAULT_POSITIONS[idx] || new THREE.Vector3(0, 0, 0);
      const mesh = buildRelic3D(g.title, `${g.title}-01`, false);
      if (fromCenter) {
        mesh.position.copy(CENTER_POS);
        mesh.scale.setScalar(0.01);
      } else {
        mesh.position.copy(target);
        mesh.scale.setScalar(0.86);
      }
      worldGroup.add(mesh);

      const revCount = g.items.filter((i) => isRevealed(i.id)).length;
      const labelEl = createLabel(g.title, `${revCount} / ${g.items.length} ODKRYTYCH`);
      activeNodes.push({
        mesh,
        labelEl,
        type: "group",
        data: g,
        basePos: target.clone(),
        targetPos: target.clone(),
        targetScale: 0.86,
        phase: idx * 1.2,
      });
    });
  };

  if (fromCenter) setTimeout(spawn, 260);
  else spawn();
}

function showGroup(g, fromNode = null) {
  const token = ++transitionToken;
  mode = "group";
  activeGroup = g;
  inspectedItem = null;
  section.classList.remove("is-inspecting");
  $("arkanaInspector").hidden = true;
  $("arkanaBackBtn").hidden = false;

  activeNodes.forEach((n) => {
    if (n === fromNode) {
      retireNode(n, CENTER_POS, 1.05, 0.48);
    } else {
      const outDir = n.mesh.position.clone().sub(CENTER_POS).normalize().multiplyScalar(4.2);
      retireNode(n, n.mesh.position.clone().add(outDir), 0.001, 0.45);
    }
  });
  activeNodes = [];
  hoveredMesh = null;
  $("arkanaCaption").textContent = "";

  setTimeout(() => {
    if (token !== transitionToken) return;
    const count = g.items.length;
    g.items.forEach((item, idx) => {
      const target = getGroupItemPos(idx, count);
      const sealed = !isRevealed(item.id);
      const mesh = buildRelic3D(g.title, item.id, sealed);
      mesh.position.copy(CENTER_POS);
      mesh.scale.setScalar(0.01);
      worldGroup.add(mesh);

      const title = sealed && !CONFIG.showHiddenNames ? "Zapieczętowany Dowód" : item.name;
      const sub = sealed ? "REDACTED" : item.subtitle || "";
      const labelEl = createLabel(title, sub);
      activeNodes.push({
        mesh,
        labelEl,
        type: "item",
        data: item,
        basePos: target.clone(),
        targetPos: target.clone(),
        targetScale: 0.85,
        phase: idx * 1.4,
      });
    });
  }, fromNode ? 280 : 0);
}

function renderDetails(item) {
  const parts = [];
  const desc = Array.isArray(item.description) ? item.description : item.description ? [item.description] : [];
  desc.forEach((p) => parts.push(`<p>${esc(p)}</p>`));
  if (Array.isArray(item.sections)) {
    item.sections.forEach((s) => parts.push(`<p><strong>${esc(s.label)}:</strong> ${esc(s.value)}</p>`));
  }
  if (Array.isArray(item.tags) && item.tags.length) {
    parts.push(`<div class="arkana-viewer-tags">${item.tags.map((t) => `<span class="arkana-viewer-tag">${esc(t)}</span>`).join("")}</div>`);
  }
  if (Array.isArray(item.links) && item.links.length) {
    const linkItems = item.links
      .map((lnk) => {
        const target = String(lnk.target || "");
        if (itemsById.has(target)) {
          const linked = itemsById.get(target);
          if (!isRevealed(target)) return `<li><span>${esc(lnk.label)} (utajnione)</span></li>`;
          return `<li><button type="button" data-open-id="${esc(target)}">${esc(lnk.label || linked.name)} →</button></li>`;
        }
        return `<li><a href="${esc(target)}" target="_blank" rel="noopener noreferrer">${esc(lnk.label || target)} ↗</a></li>`;
      })
      .join("");
    parts.push(`<div class="arkana-viewer-links"><h4>Powiązane Akta</h4><ul>${linkItems}</ul></div>`);
  }
  return parts.join("") || "<p>Brak dodatkowych zapisków.</p>";
}

function inspectArtifact(item, sourceNode = null) {
  transitionToken++;
  mode = "inspect";
  inspectedItem = item;
  section.classList.add("is-inspecting");
  $("arkanaInspector").hidden = false;
  hoveredMesh = null;
  $("arkanaCaption").textContent = "";

  const heroPos = getInspectHeroPos();
  if (sourceNode && sourceNode.type === "item") {
    activeNodes.forEach((n) => {
      if (n !== sourceNode) {
        const drift = n.mesh.position.clone().sub(CENTER_POS).normalize().multiplyScalar(3.8);
        drift.z = -3.0;
        retireNode(n, n.mesh.position.clone().add(drift), 0.001, 0.48);
      }
    });
    if (sourceNode.labelEl) {
      sourceNode.labelEl.remove();
      sourceNode.labelEl = null;
    }
    sourceNode.type = "inspect";
    sourceNode.basePos = heroPos.clone();
    sourceNode.targetPos = heroPos.clone();
    sourceNode.targetScale = 1.35;
    inspectRot = { x: sourceNode.mesh.rotation.x, y: sourceNode.mesh.rotation.y };
    inspectZoom = 6.2;
    activeNodes = [sourceNode];
  } else {
    clearActiveToExit(() => new THREE.Vector3(-4.5, 0, -2.5), 0.4);
    const mesh = buildRelic3D(item.group, item.id, false);
    mesh.position.set(2.5, 0, -2.5);
    mesh.scale.setScalar(0.1);
    inspectRot = { x: 0.12, y: 0.35 };
    inspectZoom = 6.2;
    worldGroup.add(mesh);
    activeNodes = [
      {
        mesh,
        labelEl: null,
        type: "inspect",
        data: item,
        basePos: heroPos.clone(),
        targetPos: heroPos.clone(),
        targetScale: 1.35,
        phase: 0,
      },
    ];
  }

  const badge = (item.sections || []).find((s) => s.label === "Klasyfikacja")?.value || "Dowód";
  $("arkanaViewerStamp").textContent = badge;
  $("arkanaViewerTitle").textContent = item.name;
  $("arkanaViewerSubtitle").textContent = item.subtitle || item.group || "";
  $("arkanaViewerBody").innerHTML = renderDetails(item);
  $("arkanaViewerBody")
    .querySelectorAll("[data-open-id]")
    .forEach((btn) => {
      btn.onclick = () => {
        const next = itemsById.get(btn.dataset.openId);
        if (next && isRevealed(next.id)) inspectArtifact(next, null);
      };
    });
}

function closeInspector() {
  if (mode !== "inspect") return;
  if (!activeGroup) {
    showVault(true);
    return;
  }

  transitionToken++;
  const g = activeGroup;
  const currentHero = activeNodes[0] || null;
  const currentItemId = inspectedItem?.id;

  mode = "group";
  inspectedItem = null;
  section.classList.remove("is-inspecting");
  $("arkanaInspector").hidden = true;
  $("arkanaBackBtn").hidden = false;
  activeNodes = [];

  const count = g.items.length;
  g.items.forEach((item, idx) => {
    const target = getGroupItemPos(idx, count);
    const sealed = !isRevealed(item.id);

    if (currentHero && item.id === currentItemId) {
      currentHero.type = "item";
      currentHero.basePos = target.clone();
      currentHero.targetPos = target.clone();
      currentHero.targetScale = 0.85;
      currentHero.phase = idx * 1.4;
      const title = sealed && !CONFIG.showHiddenNames ? "Zapieczętowany Dowód" : item.name;
      currentHero.labelEl = createLabel(title, sealed ? "REDACTED" : item.subtitle || "");
      activeNodes.push(currentHero);
    } else {
      const mesh = buildRelic3D(g.title, item.id, sealed);
      const startPos = target.clone().add(target.clone().sub(CENTER_POS).normalize().multiplyScalar(2.6));
      startPos.z = -2.2;
      mesh.position.copy(startPos);
      mesh.scale.setScalar(0.05);
      worldGroup.add(mesh);

      const title = sealed && !CONFIG.showHiddenNames ? "Zapieczętowany Dowód" : item.name;
      const labelEl = createLabel(title, sealed ? "REDACTED" : item.subtitle || "");
      activeNodes.push({
        mesh,
        labelEl,
        type: "item",
        data: item,
        basePos: target.clone(),
        targetPos: target.clone(),
        targetScale: 0.85,
        phase: idx * 1.4,
      });
    }
  });
}

function updatePointer(e) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function hitNode() {
  raycaster.setFromCamera(pointer, camera);
  for (const node of activeNodes) {
    if (raycaster.intersectObject(node.mesh, true).length) return node;
  }
  return null;
}

function resizeRenderer() {
  if (!renderer || !camera) return;
  const w = section.clientWidth || window.innerWidth;
  const h = section.clientHeight || window.innerHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

function animate(now) {
  if (!isActive) {
    rafId = null;
    return;
  }
  rafId = requestAnimationFrame(animate);

  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const t = now * 0.001;

  const targetZ = mode === "inspect" ? inspectZoom : 11.2;
  const lerpK = 1 - Math.exp(-dt * 7.5);
  camera.position.z += (targetZ - camera.position.z) * lerpK;

  for (let i = exitingNodes.length - 1; i >= 0; i--) {
    const n = exitingNodes[i];
    n.exitTimer -= dt;
    n.mesh.position.lerp(n.targetPos, 1 - Math.exp(-dt * 8.5));
    const ts = n.targetScale;
    n.mesh.scale.lerp(new THREE.Vector3(ts, ts, ts), 1 - Math.exp(-dt * 9));
    n.mesh.rotation.y += dt * 1.4;
    if (n.exitTimer <= 0 || n.mesh.scale.x < 0.02) {
      worldGroup.remove(n.mesh);
      exitingNodes.splice(i, 1);
    }
  }

  const w = section.clientWidth || window.innerWidth;
  const h = section.clientHeight || window.innerHeight;

  for (const n of activeNodes) {
    if (n.type === "inspect") {
      if (!dragging) inspectRot.y += dt * 0.35;
      n.mesh.rotation.x += (inspectRot.x - n.mesh.rotation.x) * (1 - Math.exp(-dt * 10));
      n.mesh.rotation.y += (inspectRot.y - n.mesh.rotation.y) * (1 - Math.exp(-dt * 10));
      n.mesh.position.x += (n.targetPos.x - n.mesh.position.x) * lerpK;
      n.mesh.position.y += (n.targetPos.y + Math.sin(t * 1.4) * 0.09 - n.mesh.position.y) * lerpK;
      n.mesh.position.z += (n.targetPos.z - n.mesh.position.z) * lerpK;
      const ts = n.targetScale ?? 1.35;
      n.mesh.scale.lerp(new THREE.Vector3(ts, ts, ts), lerpK);
    } else {
      n.mesh.rotation.y += dt * (n.mesh === hoveredMesh ? 1.15 : 0.42);
      n.mesh.position.x += (n.targetPos.x - n.mesh.position.x) * lerpK;
      n.mesh.position.y += (n.targetPos.y + Math.sin(t * 1.3 + n.phase) * 0.12 - n.mesh.position.y) * lerpK;
      n.mesh.position.z += (n.targetPos.z - n.mesh.position.z) * lerpK;
      const baseS = n.targetScale ?? 0.85;
      const targetScale = n.mesh === hoveredMesh ? baseS * 1.18 : baseS;
      n.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 1 - Math.exp(-dt * 10));

      if (n.labelEl) {
        projVec.copy(n.mesh.position);
        projVec.y -= 1.08;
        projVec.project(camera);
        n.labelEl.style.left = `${(projVec.x * 0.5 + 0.5) * w}px`;
        n.labelEl.style.top = `${(-projVec.y * 0.5 + 0.5) * h}px`;
      }
    }
  }

  renderer.render(scene, camera);
}

function setupScene() {
  canvas = $("arkanaCanvas");
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x06070a, 0.044);

  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.4, 12.5);

  // Neo-noir forensic lighting: crisp studio white key + crimson neon rim + cold cyan CCTV fill
  scene.add(new THREE.AmbientLight(0x2a2f3d, 0.95));

  const keyLight = new THREE.DirectionalLight(0xeef2f9, 2.2);
  keyLight.position.set(5, 7, 6);
  scene.add(keyLight);

  const crimsonRim = new THREE.PointLight(0xff2e4c, 16, 25);
  crimsonRim.position.set(-4.5, -1.5, 4);
  scene.add(crimsonRim);

  const cyanFill = new THREE.PointLight(0x38bdf8, 6.5, 22);
  cyanFill.position.set(4, 3, -3);
  scene.add(cyanFill);

  MAT = {
    chrome: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.94, roughness: 0.18 }),
    graphite: new THREE.MeshStandardMaterial({ color: 0x262b38, metalness: 0.65, roughness: 0.42 }),
    obsidian: new THREE.MeshStandardMaterial({ color: 0x10131a, metalness: 0.4, roughness: 0.28 }),
    crimson: new THREE.MeshStandardMaterial({
      color: 0xd91c36,
      metalness: 0.25,
      roughness: 0.22,
      emissive: 0x8f0d22,
      emissiveIntensity: 0.85,
    }),
    cyan: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.2,
      roughness: 0.18,
      emissive: 0x0284c7,
      emissiveIntensity: 0.8,
    }),
    sealed: new THREE.MeshStandardMaterial({
      color: 0x0a0c12,
      metalness: 0.45,
      roughness: 0.85,
      emissive: 0x24060c,
      emissiveIntensity: 0.35,
    }),
  };

  worldGroup = new THREE.Group();
  scene.add(worldGroup);

  canvas.addEventListener("pointermove", (e) => {
    if (!isActive) return;
    updatePointer(e);
    if (mode === "inspect" && dragging) {
      inspectRot.y += (e.clientX - dragLast.x) * 0.011;
      inspectRot.x = Math.max(-1.2, Math.min(1.2, inspectRot.x + (e.clientY - dragLast.y) * 0.009));
      dragLast = { x: e.clientX, y: e.clientY };
      return;
    }
    if (mode === "inspect") {
      canvas.style.cursor = "grab";
      return;
    }
    const hit = hitNode();
    hoveredMesh = hit ? hit.mesh : null;
    canvas.style.cursor = hit ? "pointer" : "default";
    activeNodes.forEach((n) => n.labelEl?.classList.toggle("is-hovered", n === hit));
    if (!hit) {
      $("arkanaCaption").textContent = "";
      return;
    }
    if (hit.type === "group") {
      $("arkanaCaption").textContent = `${hit.data.title} — ${hit.data.items.length} zabezpieczone obiekty`;
    } else if (hit.type === "item") {
      $("arkanaCaption").textContent = isRevealed(hit.data.id)
        ? `${hit.data.name} — ${hit.data.summary || ""}`
        : "Zapieczętowany Dowód — dostęp zablokowany protokołem Maskarady";
    }
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (!isActive || mode !== "inspect") return;
    dragging = true;
    dragLast = { x: e.clientX, y: e.clientY };
    canvas.style.cursor = "grabbing";
  });

  window.addEventListener("pointerup", () => {
    dragging = false;
    if (isActive && mode === "inspect") canvas.style.cursor = "grab";
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!isActive || mode !== "inspect") return;
      inspectZoom = Math.max(3.8, Math.min(9.5, inspectZoom + e.deltaY * 0.004));
    },
    { passive: true }
  );

  canvas.addEventListener("click", (e) => {
    if (!isActive || mode === "inspect") return;
    updatePointer(e);
    const hit = hitNode();
    if (!hit) return;
    if (hit.type === "group") showGroup(hit.data, hit);
    else if (hit.type === "item" && isRevealed(hit.data.id)) inspectArtifact(hit.data, hit);
  });

  $("arkanaBackBtn").onclick = () => showVault(true);
  $("arkanaCloseInspector").onclick = closeInspector;

  window.addEventListener("keydown", (e) => {
    if (!isActive || e.key !== "Escape") return;
    if (mode === "inspect") closeInspector();
    else if (mode === "group") showVault(true);
  });

  window.addEventListener("resize", () => {
    if (isActive) resizeRenderer();
  });
}

async function init() {
  if (initialized) {
    resizeRenderer();
    return;
  }
  if (initPromise) return initPromise;

  initPromise = (async () => {
    setupScene();
    try {
      const stateRes = await fetch(CONFIG.revealStateUrl, { cache: "no-store" });
      if (!stateRes.ok) throw new Error(`HTTP ${stateRes.status}`);
      const state = await stateRes.json();
      const entries = Array.isArray(state) ? state : state.items || [];

      entries.forEach((entry) => {
        revealMap.set(entry.id, { name: entry.name || entry.id, revealed: Boolean(entry.revealed) });
      });

      const loaded = await Promise.all(
        entries.map(async (entry) => {
          const res = await fetch(`${CONFIG.dataDir}/${encodeURIComponent(entry.id)}.json`, { cache: "no-store" });
          if (!res.ok) return { id: entry.id, name: entry.name || entry.id, group: "Relikwie", description: [] };
          return res.json();
        })
      );

      loaded.forEach((item) => itemsById.set(item.id, item));

      const grouped = new Map();
      loaded.forEach((item) => {
        const k = item.group || "Relikwie";
        if (!grouped.has(k)) grouped.set(k, []);
        grouped.get(k).push(item);
      });

      const orderedKeys = [
        ...CONFIG.groupOrder.filter((k) => grouped.has(k)),
        ...[...grouped.keys()].filter((k) => !CONFIG.groupOrder.includes(k)),
      ];

      groups = orderedKeys.map((title) => ({
        title,
        items: grouped.get(title).sort((a, b) => (a.order ?? 999) - (b.order ?? 999)),
      }));

      const totalRev = loaded.filter((i) => isRevealed(i.id)).length;
      $("arkanaCount").textContent = `ZABEZPIECZONE // ${totalRev} / ${loaded.length}`;
      $("arkanaStatusMsg").hidden = true;

      initialized = true;
      resizeRenderer();
      showVault();
      if (isActive) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    } catch (err) {
      $("arkanaStatusMsg").textContent = "Błąd wczytywania depozytu (uruchom przez HTTP).";
      console.error("VTM Arkana init error:", err);
      initPromise = null;
    }
  })();

  return initPromise;
}

export function setActive(active) {
  isActive = Boolean(active);
  if (isActive) {
    if (!initialized) {
      init();
    } else if (rafId === null) {
      resizeRenderer();
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    }
  } else if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
    dragging = false;
  }
}
