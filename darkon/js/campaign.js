/* Darkon: Korona Popiołu — kontroler widoków kampanii D&D 5e oraz pasków WebGL2:
   - Flow Tab Bar (#flowDock): płynna szklana kropla nawigująca między Galerią 3D, Kompendium, Frakcjami, Archetypami i Kampanią
   - Plated Tab Bar (#platedCatHost): anodowana tacka z chromowaną płytką filtrująca 5 kategorii akt Darkonu */

import { initFlowTabBar } from './flow-bar.js';
import { initPlatedTabBar } from './plated-bar.js';

const compendium = document.getElementById('compendium');
const compendiumClose = document.getElementById('compendiumClose');
const stage = document.getElementById('stage');
const overlay = document.getElementById('overlay');
const flowDockHost = document.getElementById('flowDock');
const openButtons = [...document.querySelectorAll('[data-open-view]')];

const VALID_VIEWS = new Set(['kompendium', 'frakcje', 'archetypy', 'status']);
let activeView = 'kompendium';
let loaded = false;
let loadPromise = null;
let returnFocusEl = null;

let contentData = null;
let loreData = null;
let activeCategory = 'all';
let searchQuery = '';
let activeEntryId = null;
let activeArchetypeId = null;
let platedBar = null;

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/* ---- Initialize Global Liquid-Glass Flow Tab Bar (#flowDock) ---- */
const flowBar = initFlowTabBar(flowDockHost, {
  onSelect(tabId) {
    if (tabId === 'galeria') {
      closeCompendium(false);
    } else if (VALID_VIEWS.has(tabId)) {
      openCompendium(tabId, false);
    }
  },
});

/* Sync #flowDock visibility: visible in 3D Hall at rest, in Finale, and inside #compendium;
   tucks away only when #overlay (original painting dialog) is open or mid-film #rail is active while #compendium is closed. */
function syncFlowDockVisibility() {
  if (!flowDockHost) return;
  const overlayOpen = overlay && !overlay.hidden;
  const compendiumOpen = compendium && !compendium.hidden;
  const railActive = stage && stage.classList.contains('has-rail');
  const hide = overlayOpen || (!compendiumOpen && railActive);
  flowDockHost.classList.toggle('is-hidden', Boolean(hide));
}
if (stage) new MutationObserver(syncFlowDockVisibility).observe(stage, { attributes: true, attributeFilter: ['class'] });
if (overlay) new MutationObserver(syncFlowDockVisibility).observe(overlay, { attributes: true, attributeFilter: ['hidden', 'class'] });
if (compendium) new MutationObserver(syncFlowDockVisibility).observe(compendium, { attributes: true, attributeFilter: ['hidden', 'class'] });
syncFlowDockVisibility();

async function ensureDataLoaded() {
  if (loaded) return;
  if (!loadPromise) {
    loadPromise = Promise.all([
      fetch('./content.json').then((r) => r.json()),
      fetch('./lore.json').then((r) => r.json()),
    ]).then(([content, lore]) => {
      contentData = content;
      loreData = lore;
      activeEntryId = lore.entries?.[0]?.id || null;
      activeArchetypeId = content.originArchetypes?.[0]?.id || null;
      renderAllViews();
      loaded = true;
    });
  }
  await loadPromise;
}

/* ---- 1. Kompendium Lore + Plated Tab Bar ---- */
function getFilteredEntries() {
  if (!loreData?.entries) return [];
  const q = searchQuery.trim().toLocaleLowerCase('pl-PL');
  return loreData.entries.filter((entry) => {
    const catOk = activeCategory === 'all' || entry.category === activeCategory;
    if (!catOk) return false;
    if (!q) return true;
    const hay = [
      entry.title,
      entry.summary,
      entry.categoryLabel,
      ...(entry.body || []),
      ...(entry.tags || []),
    ].join(' ').toLocaleLowerCase('pl-PL');
    return hay.includes(q);
  });
}

function mountPlatedCategories() {
  const host = document.getElementById('platedCatHost');
  if (!host || !loreData?.categories || platedBar) return;

  const tabs = loreData.categories.slice(0, 5).map((cat) => ({
    id: cat.id,
    label: cat.label,
    fullLabel: cat.fullLabel || cat.label,
    icon: cat.icon || 'house',
    count: cat.id === 'all'
      ? loreData.entries.length
      : loreData.entries.filter((e) => e.category === cat.id).length,
  }));

  // Index 2 is "Klątwy" (Księga Imion & Godzina Requiem) -> receives the glowing gold dot
  platedBar = initPlatedTabBar(host, {
    tabs,
    dotTab: 2,
    onSelect(catId) {
      activeCategory = catId || 'all';
      renderLoreListAndArticle();
    },
  });
}

function renderLoreListAndArticle() {
  const listHost = document.getElementById('loreEntryList');
  const countBadge = document.getElementById('loreCountBadge');
  const reader = document.getElementById('loreReader');
  if (!listHost || !reader) return;

  const entries = getFilteredEntries();
  if (countBadge) countBadge.textContent = String(entries.length);

  if (!entries.length) {
    listHost.innerHTML = '<div style="padding:18px;font-size:13px;color:var(--paper-50);">Brak wpisów spełniających kryteria wyszukiwania.</div>';
    reader.innerHTML = '<p style="color:var(--paper-60);font-size:14px;">Wyczyść filtr lub wybierz inną kategorię na chromowanym pasku powyżej.</p>';
    return;
  }

  if (!entries.some((e) => e.id === activeEntryId)) {
    activeEntryId = entries[0].id;
  }

  listHost.innerHTML = entries.map((entry) => {
    const on = entry.id === activeEntryId;
    return `<button type="button" class="lore-item-btn${on ? ' is-active' : ''}" data-lore-id="${escapeHtml(entry.id)}">
      <span class="lore-item-btn__cat">${escapeHtml(entry.categoryLabel)}</span>
      <span class="lore-item-btn__title">${escapeHtml(entry.title)}</span>
      <span class="lore-item-btn__sum">${escapeHtml(entry.summary)}</span>
    </button>`;
  }).join('');

  listHost.querySelectorAll('[data-lore-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeEntryId = btn.getAttribute('data-lore-id');
      renderLoreListAndArticle();
    });
  });

  const current = entries.find((e) => e.id === activeEntryId) || entries[0];
  const bannerHtml = current.banner
    ? `<figure class="lore-article__banner"><img src="${escapeHtml(current.banner)}" alt="${escapeHtml(current.title)}"></figure>`
    : '';
  const metaHtml = Array.isArray(current.meta) && current.meta.length
    ? `<div class="lore-article__meta">${current.meta.map((m) => `<div class="lore-meta-cell"><span>${escapeHtml(m.label)}</span><strong>${escapeHtml(m.value)}</strong></div>`).join('')}</div>`
    : '';
  const bodyHtml = (current.body || []).map((p) => `<p>${escapeHtml(p)}</p>`).join('');
  const tagsHtml = Array.isArray(current.tags) && current.tags.length
    ? `<div class="lore-article__tags">${current.tags.map((tag) => `<button type="button" class="lore-tag" data-lore-tag="${escapeHtml(tag)}"># ${escapeHtml(tag)}</button>`).join('')}</div>`
    : '';

  reader.innerHTML = `
    ${bannerHtml}
    <div>
      <p class="lore-article__cat caps">${escapeHtml(current.categoryLabel)}</p>
      <h4 class="lore-article__title display" style="margin-top:8px;">${escapeHtml(current.title)}</h4>
    </div>
    ${metaHtml}
    <div class="lore-article__body">${bodyHtml}</div>
    ${tagsHtml}
  `;

  reader.querySelectorAll('[data-lore-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tag = btn.getAttribute('data-lore-tag') || '';
      const input = document.getElementById('loreSearchInput');
      activeCategory = 'all';
      platedBar?.setCategory('all');
      searchQuery = tag;
      if (input) input.value = tag;
      renderLoreListAndArticle();
    });
  });
}

/* ---- 2. Frakcje ---- */
function renderFactions() {
  const host = document.getElementById('factionsGrid');
  const factions = contentData?.campaign?.factions || [];
  if (!host) return;
  host.innerHTML = factions.map((f) => `
    <article class="faction-card">
      <p class="faction-card__sigil caps">${escapeHtml(f.sigil)}</p>
      <h4 class="faction-card__name display">${escapeHtml(f.name)}</h4>
      <p class="faction-card__summary">${escapeHtml(f.summary)}</p>
      <div class="faction-card__facts">
        <div><strong>Siedziby i bastiony</strong>${escapeHtml(f.seat)}</div>
        <div><strong>Przywództwo</strong>${escapeHtml(f.leaders)}</div>
        <div><strong>Obecny stan (751 BC)</strong>${escapeHtml(f.status)}</div>
        <div><strong>Cel i doktryna</strong>${escapeHtml(f.agenda)}</div>
      </div>
      <div class="faction-card__hook">
        <strong>Punkt zaczepienia dla drużyny</strong>
        ${escapeHtml(f.playerHook)}
      </div>
    </article>
  `).join('');
}

/* ---- 3. Archetypy ---- */
function renderArchetypes() {
  const cardsHost = document.getElementById('archetypesCards');
  const detailHost = document.getElementById('archetypeDetail');
  const list = contentData?.originArchetypes || [];
  if (!cardsHost || !detailHost || !list.length) return;

  if (!list.some((a) => a.id === activeArchetypeId)) {
    activeArchetypeId = list[0].id;
  }

  cardsHost.innerHTML = list.map((a) => {
    const on = a.id === activeArchetypeId;
    return `<button type="button" class="arch-card${on ? ' is-active' : ''}" data-arch-id="${escapeHtml(a.id)}">
      <div class="arch-card__media"><img src="${escapeHtml(a.image)}" alt="${escapeHtml(a.title)}"></div>
      <div class="arch-card__body">
        <span class="arch-card__role">${escapeHtml(a.role)}</span>
        <span class="arch-card__title display">${escapeHtml(a.title)}</span>
      </div>
    </button>`;
  }).join('');

  cardsHost.querySelectorAll('[data-arch-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeArchetypeId = btn.getAttribute('data-arch-id');
      renderArchetypes();
    });
  });

  const cur = list.find((a) => a.id === activeArchetypeId) || list[0];
  detailHost.innerHTML = `
    <div class="archetype-detail__img"><img src="${escapeHtml(cur.image)}" alt="${escapeHtml(cur.title)}"></div>
    <div class="archetype-detail__content">
      <div>
        <p class="archetype-detail__role caps">${escapeHtml(cur.role)}</p>
        <h4 class="archetype-detail__title display" style="margin-top:8px;">${escapeHtml(cur.title)}</h4>
      </div>
      <p class="archetype-detail__hook">${escapeHtml(cur.hook)}</p>
      <div class="archetype-detail__box">
        <strong>Pamiątki i ekwipunek startowy</strong>
        ${escapeHtml(cur.equipment)}
      </div>
      <div class="archetype-detail__box archetype-detail__box--memory">
        <strong>Ślad wycięty przez Księgę Imion</strong>
        ${escapeHtml(cur.stolenMemory)}
      </div>
    </div>
  `;
}

/* ---- 4. Status i Założenia Kampanii ---- */
function renderStatus() {
  const st = contentData?.status;
  const pillars = contentData?.campaign?.pillars || [];
  const dossier = contentData?.dossier || [];
  if (!st) return;

  const heroHost = document.getElementById('statusHero');
  if (heroHost) {
    heroHost.innerHTML = `
      <p class="status-hero__badge caps">${escapeHtml(st.badge)}</p>
      <h3 class="status-hero__title display">${escapeHtml(st.headline)}</h3>
      <p class="status-hero__sum">${escapeHtml(st.summary)}</p>
      <div class="status-metrics">
        ${(st.metrics || []).map((m) => `<div class="metric-tile"><strong>${escapeHtml(m.value)}</strong><span>${escapeHtml(m.label)}</span></div>`).join('')}
      </div>
    `;
  }

  const pillarsHost = document.getElementById('pillarsRow');
  if (pillarsHost) {
    pillarsHost.innerHTML = pillars.map((p) => `
      <article class="pillar-card">
        <p class="pillar-card__tag caps">${escapeHtml(p.tag)}</p>
        <h4 class="pillar-card__title display">${escapeHtml(p.title)}</h4>
        <p class="pillar-card__body">${escapeHtml(p.body)}</p>
      </article>
    `).join('');
  }

  const dossierHost = document.getElementById('dossierDl');
  if (dossierHost) {
    dossierHost.innerHTML = dossier.map((row) => `
      <div class="dossier-row">
        <dt>${escapeHtml(row.label)}</dt>
        <dd>${escapeHtml(row.value)}</dd>
      </div>
    `).join('');
  }

  const tensionsHost = document.getElementById('tensionsStack');
  if (tensionsHost) {
    tensionsHost.innerHTML = (st.domainTensions || []).map((t) => `
      <div class="tension-item">
        <div class="tension-item__top">
          <span>${escapeHtml(t.name)}</span>
          <span class="tension-item__pct">${Number(t.percent)}%</span>
        </div>
        <div class="tension-item__bar"><i style="width:${Number(t.percent)}%"></i></div>
        <p class="tension-item__desc">${escapeHtml(t.detail)}</p>
      </div>
    `).join('');
  }

  const checklistHost = document.getElementById('checklistOl');
  if (checklistHost) {
    checklistHost.innerHTML = (st.checklist || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  }

  const actsHost = document.getElementById('actsStack');
  if (actsHost) {
    actsHost.innerHTML = (st.acts || []).map((a) => `
      <article class="act-item">
        <p class="act-item__num caps">${escapeHtml(a.act)}</p>
        <h5 class="act-item__title display">${escapeHtml(a.title)}</h5>
        <p class="act-item__body">${escapeHtml(a.body)}</p>
      </article>
    `).join('');
  }
}

function renderAllViews() {
  mountPlatedCategories();
  renderLoreListAndArticle();
  renderFactions();
  renderArchetypes();
  renderStatus();

  const searchInput = document.getElementById('loreSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      renderLoreListAndArticle();
    });
  }
}

/* ---- View Switching & Dialog Lifecycle ---- */
function setActiveTab(viewId) {
  if (!VALID_VIEWS.has(viewId)) viewId = 'kompendium';
  activeView = viewId;
  for (const id of VALID_VIEWS) {
    const sec = document.getElementById(`view-${id}`);
    if (sec) sec.hidden = id !== viewId;
  }
  const body = document.getElementById('compendiumBody');
  if (body) body.scrollTop = 0;
  if (viewId === 'kompendium') {
    requestAnimationFrame(() => platedBar?.refreshLayout());
  }
}

async function openCompendium(viewId = 'kompendium', syncDock = true) {
  await ensureDataLoaded();
  setActiveTab(viewId);
  if (syncDock) flowBar?.setTab(activeView, false);
  if (compendium.hidden) {
    returnFocusEl = document.activeElement;
    compendium.hidden = false;
    document.body.classList.add('is-locked');
    stage.classList.add('is-veiled');
    requestAnimationFrame(() => {
      compendium.classList.add('is-on');
      platedBar?.refreshLayout();
    });
  }
  syncFlowDockVisibility();
  history.replaceState(null, '', `#${activeView}`);
}

function closeCompendium(syncDock = true) {
  if (syncDock) flowBar?.setTab('galeria', false);
  if (!compendium || compendium.hidden) return;
  compendium.classList.remove('is-on');
  if (!overlay || overlay.hidden) {
    document.body.classList.remove('is-locked');
    stage.classList.remove('is-veiled');
  }
  if (location.hash && VALID_VIEWS.has(location.hash.slice(1))) {
    history.replaceState(null, '', location.pathname + location.search);
  }
  setTimeout(() => {
    compendium.hidden = true;
    syncFlowDockVisibility();
  }, 420);
  if (returnFocusEl && typeof returnFocusEl.focus === 'function') {
    returnFocusEl.focus({ preventScroll: true });
  }
}

openButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    openCompendium(btn.getAttribute('data-open-view') || 'kompendium', true);
  });
});

if (compendiumClose) {
  compendiumClose.addEventListener('click', () => closeCompendium(true));
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && compendium && !compendium.hidden) {
    closeCompendium(true);
  }
});

// Open directly if URL hash targets a campaign view (#kompendium, #frakcje, #archetypy, #status)
const initialHash = location.hash.replace(/^#/, '');
if (VALID_VIEWS.has(initialHash)) {
  openCompendium(initialHash, true);
}
window.addEventListener('hashchange', () => {
  const h = location.hash.replace(/^#/, '');
  if (VALID_VIEWS.has(h)) openCompendium(h, true);
  else if (h === 'galeria' || h === '') closeCompendium(true);
});
