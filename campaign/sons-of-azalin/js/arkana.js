import * as THREE from "three";

const CONFIG = {
  revealStateUrl: "./arkana/revealState.json",
  dataDir: "./arkana/data",
  showHiddenNames: false,
  groupOrder: ["Blades", "Relics", "Regalia", "Tombs", "Grimoires"],
};

const section = document.getElementById("arkana");
if (!section) {
  throw new Error("#arkana section not found");
}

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

let itemsById = new Map();
let revealMap = new Map();
let groups = [];
let mode = "vault"; // "vault" | "group" | "inspect"
let activeGroup = null;
let inspectedItem = null;
let hoveredMesh = null;

const isRevealed = (id) => revealMap.get(id)?.revealed === true;

// Three.js references (populated on lazy init)
let canvas, renderer, scene, camera, worldGroup;
let MAT;
let activeNodes = [];
let exitingNodes = [];
let transitionToken = 0;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(-10, -10);
const projVec = new THREE.Vector3();
const CENTER_POS = new THREE.Vector3(1.0, 0.25, 0.4);
const VAULT_POSITIONS = [
  new THREE.Vector3(-1.3, 2.05, 0),
  new THREE.Vector3(3.3, 2.05, 0),
  new THREE.Vector3(1.0, 0.25, 1.1),
  new THREE.Vector3(-1.3, -1.55, 0),
  new THREE.Vector3(3.3, -1.55, 0),
];

// Orbit drag state for Inspector mode
let dragging = false;
let dragLast = { x: 0, y: 0 };
let inspectRot = { x: 0.15, y: 0.4 };
let inspectZoom = 6.2;
let lastTime = performance.now();

function buildRelic3D(kind, id = "", sealed = false) {
  const g = new THREE.Group();
  const m = (name) => (sealed ? MAT.sealed : MAT[name]);

  if (kind === "Blades") {
    if (id.endsWith("04")) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.5, 10), m("leather"));
      const headL = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.12, 8, 16, Math.PI * 0.85), m("steel"));
      headL.position.set(0.28, 0.78, 0);
      headL.rotation.z = Math.PI * 0.58;
      const headR = headL.clone();
      headR.position.x = -0.28;
      headR.rotation.z = -Math.PI * 0.58;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 6), m("brass"));
      spike.position.y = 1.48;
      g.add(shaft, headL, headR, spike);
    } else if (id.endsWith("03")) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 2.6, 10), m("brass"));
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 4), m("steel"));
      tip.position.y = 1.55;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 0.05), m("steel"));
      blade.position.set(0.32, 0.95, 0);
      blade.rotation.z = -0.18;
      g.add(pole, tip, blade);
    } else {
      const scale = id.endsWith("02") ? 0.78 : 1;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18 * scale, 1.85 * scale, 0.05), m("steel"));
      blade.position.y = 0.42 * scale;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13 * scale, 0.42 * scale, 4), m("steel"));
      tip.rotation.y = Math.PI / 4;
      tip.position.y = 1.54 * scale;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.95 * scale, 0.11, 0.14), m("brass"));
      guard.position.y = -0.48 * scale;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.52 * scale, 10), m("leather"));
      grip.position.y = -0.8 * scale;
      const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.13 * scale, 0), m("crimson"));
      pommel.position.y = -1.12 * scale;
      g.add(blade, tip, guard, grip, pommel);
    }
    g.rotation.z = -0.25;
  } else if (kind === "Relics") {
    const core = new THREE.Mesh(
      id.endsWith("02") ? new THREE.SphereGeometry(0.45, 16, 16) : new THREE.OctahedronGeometry(0.58, 0),
      m(id.endsWith("04") ? "crimson" : "gem")
    );
    core.scale.y = id.endsWith("02") ? 1 : 1.35;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.04, 10, 48), m("brass"));
    ring1.rotation.x = 1.05;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.032, 10, 48), m("brass"));
    ring2.rotation.y = 0.9;
    ring2.rotation.x = -0.5;
    g.add(core, ring1, ring2);
  } else if (kind === "Tombs") {
    if (id.endsWith("03")) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.18, 0.72, 16), m("brass"));
      cup.position.y = 0.55;
      const bloodPool = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 16), m("gem"));
      bloodPool.position.y = 0.85;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.8, 12), m("brass"));
      stem.position.y = -0.15;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.55, 0.25, 16), m("brass"));
      base.position.y = -0.62;
      g.add(cup, bloodPool, stem, base);
    } else if (id.endsWith("01")) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.8), m("steel"));
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.15, 8, 1, false, 0, Math.PI), m("brass"));
      lid.rotation.z = Math.PI / 2;
      lid.position.y = 0.42;
      const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), m("crimson"));
      seal.position.set(0, 0.1, 0.44);
      g.add(body, lid, seal);
    } else {
      const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.44, 1.15, 6, 1, true), m("brass"));
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.45, 6), m("brass"));
      cap.position.y = 0.78;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.2, 6), m("brass"));
      base.position.y = -0.64;
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), m("gem"));
      flame.scale.y = 1.5;
      g.add(frame, cap, base, flame);
    }
  } else if (kind === "Grimoires") {
    const cover = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.48, 0.34), m("leather"));
    const pages = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.38, 0.26), m("bone"));
    pages.position.x = 0.05;
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.52, 0.38), m("brass"));
    spine.position.x = -0.52;
    const clasp1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.4), m("brass"));
    clasp1.position.set(0.52, 0.35, 0);
    const clasp2 = clasp1.clone();
    clasp2.position.y = -0.35;
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), m("crimson"));
    wax.rotation.x = Math.PI / 2;
    wax.position.set(0.05, 0, 0.19);
    g.add(cover, pages, spine, clasp1, clasp2, wax);
    g.rotation.y = -0.4;
  } else {
    if (id.endsWith("01")) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.14, 14, 36), m("brass"));
      const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), m("gem"));
      stone.position.set(0, 0.72, 0.08);
      g.add(band, stone);
    } else if (id.endsWith("02")) {
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.78), m("brass"));
      mask.scale.set(0.86, 1.25, 0.58);
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.2), m("sealed"));
      eyeL.position.set(-0.2, 0.18, 0.34);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.2;
      g.add(mask, eyeL, eyeR);
    } else {
      const base = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.11, 10, 32), m("steel"));
      base.rotation.x = Math.PI / 2;
      g.add(base);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, i % 2 === 0 ? 0.8 : 0.52, 4),
          m(i % 2 === 0 ? "brass" : "steel")
        );
        spike.position.set(Math.cos(a) * 0.72, i % 2 === 0 ? 0.42 : 0.28, Math.sin(a) * 0.72);
        g.add(spike);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), m("gem"));
      gem.position.set(0, 0.16, 0.78);
      g.add(gem);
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
  activeNodes.forEach((n, i) => {
    retireNode(n, targetPosFn(n, i), 0.001, duration);
  });
  activeNodes = [];
  hoveredMesh = null;
  $("arkanaCaption").textContent = "";
}

function createLabel(title, sub) {
  const el = document.createElement("div");
  el.className = "arkana-obj-label";
  el.style.opacity = "0";
  el.style.transition = "opacity .35s ease, border-color .2s, color .2s";
  el.innerHTML = `${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ""}`;
  $("arkanaLabels").append(el);
  requestAnimationFrame(() => {
    el.style.opacity = "1";
  });
  return el;
}

function getGroupItemPos(idx, count) {
  const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
  const rx = 2.6, ry = 1.85;
  return new THREE.Vector3(1.1 + Math.cos(angle) * rx, 0.25 + Math.sin(angle) * ry, Math.sin(angle) * 0.4);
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
      mesh.userData = { nodeIndex: idx };
      worldGroup.add(mesh);

      const revCount = g.items.filter((i) => isRevealed(i.id)).length;
      const labelEl = createLabel(g.title, `${revCount} / ${g.items.length}`);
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

  const originPos = CENTER_POS.clone();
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

  const delay = fromNode ? 280 : 0;
  setTimeout(() => {
    if (token !== transitionToken) return;
    const count = g.items.length;
    g.items.forEach((item, idx) => {
      const target = getGroupItemPos(idx, count);
      const sealed = !isRevealed(item.id);
      const mesh = buildRelic3D(g.title, item.id, sealed);
      mesh.position.copy(originPos);
      mesh.scale.setScalar(0.01);
      mesh.userData = { nodeIndex: idx };
      worldGroup.add(mesh);

      const title = sealed && !CONFIG.showHiddenNames ? "Sealed Artifact" : item.name;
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
  }, delay);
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
          if (!isRevealed(target)) return `<li><span>${esc(lnk.label)} (sealed)</span></li>`;
          return `<li><button type="button" data-open-id="${esc(target)}">${esc(lnk.label || linked.name)} →</button></li>`;
        }
        return `<li><a href="${esc(target)}" target="_blank" rel="noopener noreferrer">${esc(lnk.label || target)} ↗</a></li>`;
      })
      .join("");
    parts.push(`<div class="arkana-viewer-links"><h4>Cross-References</h4><ul>${linkItems}</ul></div>`);
  }
  return parts.join("") || "<p>No record remains in the archive.</p>";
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
  const heroNode = sourceNode;

  if (heroNode && heroNode.type === "item") {
    activeNodes.forEach((n) => {
      if (n !== heroNode) {
        const drift = n.mesh.position.clone().sub(CENTER_POS).normalize().multiplyScalar(3.8);
        drift.z = -3.0;
        retireNode(n, n.mesh.position.clone().add(drift), 0.001, 0.48);
      }
    });
    if (heroNode.labelEl) {
      heroNode.labelEl.remove();
      heroNode.labelEl = null;
    }
    heroNode.type = "inspect";
    heroNode.basePos = heroPos.clone();
    heroNode.targetPos = heroPos.clone();
    heroNode.targetScale = 1.35;
    inspectRot = { x: heroNode.mesh.rotation.x, y: heroNode.mesh.rotation.y };
    inspectZoom = 6.2;
    activeNodes = [heroNode];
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

  const rarity = (item.sections || []).find((s) => s.label === "Rarity")?.value || "Relic";
  $("arkanaViewerStamp").textContent = rarity;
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
      const title = sealed && !CONFIG.showHiddenNames ? "Sealed Artifact" : item.name;
      const sub = sealed ? "REDACTED" : item.subtitle || "";
      currentHero.labelEl = createLabel(title, sub);
      activeNodes.push(currentHero);
    } else {
      const mesh = buildRelic3D(g.title, item.id, sealed);
      const startPos = target.clone().add(target.clone().sub(CENTER_POS).normalize().multiplyScalar(2.6));
      startPos.z = -2.2;
      mesh.position.copy(startPos);
      mesh.scale.setScalar(0.05);
      mesh.userData = { nodeIndex: idx };
      worldGroup.add(mesh);

      const title = sealed && !CONFIG.showHiddenNames ? "Sealed Artifact" : item.name;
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
    const hits = raycaster.intersectObject(node.mesh, true);
    if (hits.length) return node;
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
      const desiredY = n.targetPos.y + Math.sin(t * 1.4) * 0.09;
      n.mesh.position.x += (n.targetPos.x - n.mesh.position.x) * lerpK;
      n.mesh.position.y += (desiredY - n.mesh.position.y) * lerpK;
      n.mesh.position.z += (n.targetPos.z - n.mesh.position.z) * lerpK;
      const ts = n.targetScale ?? 1.35;
      n.mesh.scale.lerp(new THREE.Vector3(ts, ts, ts), lerpK);
    } else {
      n.mesh.rotation.y += dt * (n.mesh === hoveredMesh ? 1.15 : 0.42);
      const bobY = n.targetPos.y + Math.sin(t * 1.3 + n.phase) * 0.12;
      n.mesh.position.x += (n.targetPos.x - n.mesh.position.x) * lerpK;
      n.mesh.position.y += (bobY - n.mesh.position.y) * lerpK;
      n.mesh.position.z += (n.targetPos.z - n.mesh.position.z) * lerpK;
      const baseS = n.targetScale ?? 0.85;
      const targetScale = n.mesh === hoveredMesh ? baseS * 1.18 : baseS;
      n.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 1 - Math.exp(-dt * 10));

      if (n.labelEl) {
        projVec.copy(n.mesh.position);
        projVec.y -= 1.08;
        projVec.project(camera);
        const sx = (projVec.x * 0.5 + 0.5) * w;
        const sy = (-projVec.y * 0.5 + 0.5) * h;
        n.labelEl.style.left = `${sx}px`;
        n.labelEl.style.top = `${sy}px`;
      }
    }
  }

  renderer.render(scene, camera);
}

function startLoop() {
  if (!initialized || !isActive || rafId !== null) return;
  resizeRenderer();
  lastTime = performance.now();
  rafId = requestAnimationFrame(animate);
}

function stopLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  dragging = false;
}

function setupSceneAndEvents() {
  canvas = $("arkanaCanvas");
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x090508, 0.045);

  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.4, 12.5);

  const ambient = new THREE.AmbientLight(0x3a2a32, 0.9);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xf3d49a, 2.1);
  keyLight.position.set(5, 7, 6);
  scene.add(keyLight);

  const crimsonRim = new THREE.PointLight(0xb3283b, 14, 24);
  crimsonRim.position.set(-4.5, -1.5, 4);
  scene.add(crimsonRim);

  const mistFill = new THREE.PointLight(0x7091a8, 5, 22);
  mistFill.position.set(4, 3, -3);
  scene.add(mistFill);

  MAT = {
    brass: new THREE.MeshStandardMaterial({ color: 0xb8964e, metalness: 0.88, roughness: 0.28 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9aa2ab, metalness: 0.92, roughness: 0.24 }),
    crimson: new THREE.MeshStandardMaterial({
      color: 0x8a1626,
      metalness: 0.35,
      roughness: 0.38,
      emissive: 0x3b070e,
      emissiveIntensity: 0.5,
    }),
    bone: new THREE.MeshStandardMaterial({ color: 0xddd1b6, metalness: 0.08, roughness: 0.62 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x2a1816, metalness: 0.15, roughness: 0.72 }),
    gem: new THREE.MeshStandardMaterial({
      color: 0xb3283b,
      metalness: 0.2,
      roughness: 0.1,
      emissive: 0x8a1626,
      emissiveIntensity: 0.85,
    }),
    sealed: new THREE.MeshStandardMaterial({
      color: 0x0c080b,
      metalness: 0.4,
      roughness: 0.85,
      emissive: 0x1c0508,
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
      $("arkanaCaption").textContent = `${hit.data.title} — ${hit.data.items.length} artifacts archived`;
    } else if (hit.type === "item") {
      $("arkanaCaption").textContent = isRevealed(hit.data.id)
        ? `${hit.data.name} — ${hit.data.summary || ""}`
        : "Sealed Artifact — redacted by decree";
    }
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (!isActive) return;
    if (mode === "inspect") {
      dragging = true;
      dragLast = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = "grabbing";
    }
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

async function initArkana() {
  if (initialized) {
    resizeRenderer();
    return;
  }
  if (initPromise) return initPromise;

  initPromise = (async () => {
    setupSceneAndEvents();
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
          if (!res.ok) return { id: entry.id, name: entry.name || entry.id, group: "Relics", description: [] };
          return res.json();
        })
      );

      loaded.forEach((item) => itemsById.set(item.id, item));

      const grouped = new Map();
      loaded.forEach((item) => {
        const k = item.group || "Relics";
        if (!grouped.has(k)) grouped.set(k, []);
        grouped.get(k).push(item);
      });

      const orderedKeys = [
        ...CONFIG.groupOrder.filter((k) => grouped.has(k)),
        ...[...grouped.keys()].filter((k) => !CONFIG.groupOrder.includes(k)),
      ];

      groups = orderedKeys.map((title) => {
        const items = grouped.get(title).sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        return { title, items };
      });

      const totalRev = loaded.filter((i) => isRevealed(i.id)).length;
      $("arkanaCount").textContent = `Unbound · ${totalRev} / ${loaded.length}`;
      $("arkanaStatusMsg").hidden = true;

      initialized = true;
      resizeRenderer();
      showVault();
      if (isActive) startLoop();
    } catch (err) {
      $("arkanaStatusMsg").textContent = "Unable to load revealState.json and data/*.json. Serve over HTTP.";
      console.error("SoaArkana init error:", err);
      initPromise = null;
    }
  })();

  return initPromise;
}

function setActive(active) {
  isActive = Boolean(active);
  if (isActive) {
    if (!initialized) {
      initArkana();
    } else {
      startLoop();
    }
  } else {
    stopLoop();
  }
}

window.SoaArkana = Object.freeze({
  init: initArkana,
  setActive,
});

// If the page loaded directly on #arkana before this module executed, activate immediately
if (section.classList.contains("on")) {
  setActive(true);
}
