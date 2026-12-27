/* Menaces of Gloomforest Legacy — campaign-local runtime. */
async function loadJson(path){const r=await fetch(path);
  if(!r.ok)throw new Error("Nie udało się wczytać pliku: "+path);
  return r.json();
  }
function createHomeButton(){const a=document.createElement("a");
  a.className="vengrath-home-button";
  a.href="/";
  a.setAttribute("aria-label","Vengrath — strona główna");
  const img=document.createElement("img");
  img.src="/core/graphics/favicon/favicon.ico";
  img.alt="";
  const label=document.createElement("span");
  label.textContent="VENGRATH";
  a.append(img,label);
  return a;
  }
function mountNavbar(mount,accent){mount.classList.add("subpage-navbar");
  const left=document.createElement("div");
  left.className="subpage-navbar__left";
  left.append(createHomeButton());
  const nav=document.createElement("nav");
  nav.className="subpage-navbar__sections";
  nav.setAttribute("aria-label","Sekcje kampanii");
  const buttons=[["Kampania",
  "campaign"],
  ["Postaci",
  "characters"]].map(([label,id],i)=>{const b=document.createElement("button");b.type="button";b.className="subpage-navbar-button";b.textContent=label;b.dataset.section=id;b.style.setProperty("--section-color",accent);b.setAttribute("aria-pressed",String(i===0));b.addEventListener("click",()=>select(id));nav.append(b);return b;});
  mount.replaceChildren(left,nav);
  function select(id){document.querySelectorAll("[data-page-section]").forEach(s=>s.hidden=s.dataset.pageSection!==id);
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.section===id)));
    mount.dispatchEvent(new CustomEvent("vengrath:sectionchange",{bubbles:true,detail:{section:id}}));
    }const scroll=()=>mount.classList.toggle("is-scrolled",window.scrollY>12);
  scroll();
  window.addEventListener("scroll",scroll,{passive:true});
  select("campaign");
  }
function renderCampaign(c){const container=document.querySelector("#campaign-section-content");
  const card=document.createElement("section");
  card.className="ddc-card";
  const title=document.createElement("div");
  title.className="ddc-card-title";
  const number=document.createElement("span");
  number.textContent="01";
  const label=document.createElement("strong");
  label.textContent="AKTA KAMPANII";
  title.append(number,label);
  const body=document.createElement("div");
  body.className="ddc-card-body";
  const grid=document.createElement("div");
  grid.className="ddc-intro-grid";
  const paper=document.createElement("article");
  paper.className="ddc-paper";
  const kicker=document.createElement("div");
  kicker.className="ddc-section-mark";
  kicker.textContent=c.introLabel;
  const heading=document.createElement("h2");
  heading.textContent=c.introTitle;
  paper.append(kicker,heading);
  c.introParagraphs.forEach(t=>{const p=document.createElement("p");p.textContent=t;paper.append(p);});
  const dossier=document.createElement("aside");
  dossier.className="ddc-case";
  const dt=document.createElement("div");
  dt.className="ddc-case-label";
  dt.textContent=c.dossierTitle;
  dossier.append(dt);
  c.dossier.forEach(([k,v])=>{const row=document.createElement("div");row.className="ddc-case-row";const term=document.createElement("span");term.textContent=k;const detail=document.createElement("strong");detail.textContent=v;if(k==="STATUS")detail.className="ddc-active";row.append(term,detail);dossier.append(row);});
  grid.append(paper,dossier);
  body.append(grid);
  card.append(title,body);
  container.replaceChildren(card);
  const party=document.createElement("section");
  party.className="ddc-party-portrait";
  const copy=document.createElement("div");
  copy.className="ddc-party-copy";
  const pl=document.createElement("div");
  pl.className="ddc-section-mark";
  pl.textContent=c.partyLabel;
  const pt=document.createElement("h2");
  pt.textContent=c.partyTitle;
  const pd=document.createElement("p");
  pd.textContent=c.partyDescription;
  copy.append(pl,pt,pd);
  const figure=document.createElement("figure");
  figure.className="ddc-party-image";
  const image=document.createElement("img");
  image.src=c.partyImage;
  image.alt=c.partyImageAlt;
  image.loading="lazy";
  figure.append(image);
  party.append(copy,figure);
  container.append(party);
  if(c.manifesto){const section=document.createElement("section");
    section.className="ddc-manifesto";
    const symbol=document.createElement("div");
    symbol.className="ddc-manifesto-symbol";
    symbol.textContent="✦";
    const text=document.createElement("div");
    const ml=document.createElement("div");
    ml.className="ddc-section-mark";
    ml.textContent=c.manifesto.label;
    const quote=document.createElement("p");
    quote.textContent=c.manifesto.text;
    const attribution=document.createElement("span");
    attribution.textContent=c.manifesto.attribution;
    text.append(ml,quote,attribution);
    section.append(symbol,text);
    container.append(section);
    }c.emptySections.forEach(item=>{const section=document.createElement("section");section.className="ddc-section";const head=document.createElement("div");head.className="ddc-section-head";const group=document.createElement("div");const k=document.createElement("div");k.className="ddc-section-mark";k.textContent=item.label;const h=document.createElement("h2");h.textContent=item.title;group.append(k,h);head.append(group);section.append(head);container.append(section);});
  }
function renderAchievements(items){const f=document.createDocumentFragment();
  for(const item of items){const b=document.createElement("span");
    b.className="achievement-badge";
    b.textContent=item.icon||"✦";
    b.title=item.name||item.id;
    b.setAttribute("aria-label",item.name||item.id);
    f.append(b);
    }return f;
  }
function createCharacterCard(c,defs){const card=document.createElement("article");
  card.className="character-card";
  card.dataset.status=c.status||"";
  const earned=(Array.isArray(c.achievementIds)?c.achievementIds:[]).map(id=>defs.get(id)).filter(Boolean);
  const badges=document.createElement("div");
  badges.className="character-card__achievements";
  badges.append(renderAchievements(earned));
  const portrait=document.createElement("div");
  portrait.className="character-card__portrait";
  const img=document.createElement("img");
  img.src=c.portrait;
  img.alt=c.character||"Portret postaci";
  img.loading="lazy";
  portrait.append(img);
  const status=document.createElement("span");
  status.className="character-card__status";
  status.textContent=c.status||"";
  portrait.append(status);
  const body=document.createElement("div");
  body.className="character-card__body";
  const name=document.createElement("h3");
  name.textContent=c.character||"Nieznana postać";
  const player=document.createElement("p");
  player.className="character-card__player";
  player.textContent=c.player||"Nie podano";
  body.append(name,player);
  for(const [l,v] of [["Kampanie",c.campaigns],["Klasy",c.classes],["Rasa",c.race]]){const row=document.createElement("div");
    row.className="character-card__row";
    const label=document.createElement("span");
    label.className="character-card__label";
    label.textContent=l;
    const value=document.createElement("span");
    value.className="character-card__value";
    value.textContent=Array.isArray(v)?v.join(", "):v||"Nie podano";
    row.append(label,value);
    body.append(row);
    }const count=document.createElement("p");
  count.className="character-card__achievement-count";
  count.textContent=earned.length?earned.length+" osiągnięć":"Brak zdobytych osiągnięć";
  card.append(badges,portrait,body,count);
  return card;
  }
async function renderCharacters(c){document.querySelector("#characters-kicker").textContent=c.kicker;
  document.querySelector("#characters-title").textContent=c.title;
  document.querySelector("#characters-description").textContent=c.description;
  const [cr,
  ar]=await Promise.all([fetch("/core/data/characters.json"),fetch("/core/data/achievements.json")]);
  if(!cr.ok||!ar.ok)throw new Error("Nie udało się wczytać danych postaci.");
  const [catalog,
  achievements]=await Promise.all([cr.json(),ar.json()]);
  const byId=new Map(catalog.map(x=>[x.id,x]));
  const selected=[...new Set(c.characterIds)].map(id=>byId.get(id)).filter(Boolean);
  const container=document.querySelector("#character-gallery");
  container.replaceChildren();
  if(!selected.length){const empty=document.createElement("p");
    empty.className="character-gallery__empty";
    empty.textContent=c.emptyMessage||"Brak postaci spełniających kryteria.";
    container.append(empty);
    return;
    }const grid=document.createElement("div");
  grid.className="character-gallery";
  const defs=new Map(achievements.map(x=>[x.id,x]));
  selected.forEach(x=>grid.append(createCharacterCard(x,defs)));
  container.append(grid);
  }
async function initialize() {
  const accent =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--theme-accent-2")
      .trim() || "#bca06a";

  const [manifest,
   content] = await Promise.all([
    loadJson("./manifest.json"),
    loadJson("./content.json"),
  ]);

  const hero = document.querySelector("#campaign-hero");

  hero.id = "top";

  const copy = hero.querySelector(".subpage-hero__copy");

  copy.querySelector(".mg-legacy-hero-kicker").textContent = content.campaign.kicker;

  copy.querySelector(".mg-legacy-hero-lead").textContent = content.campaign.lead;

  const mount = document.createElement("div");

  mount.className = "mg-navbar-mount";

  hero.prepend(mount);

  mountNavbar(mount, accent);

  renderCampaign(content.campaign);


  let charactersPromise;

  document.addEventListener("vengrath:sectionchange", (event) => {
    if (event.detail?.section !== "characters" || charactersPromise) return;
    charactersPromise = renderCharacters(content.characters).catch((error) => {
      console.error("Nie udało się wczytać postaci.", error);
      charactersPromise = null;
      document.querySelector("#character-gallery").replaceChildren(
        Object.assign(document.createElement("p"), {
          className: "character-gallery__empty",
          textContent: "Nie udało się wczytać postaci.",
        }),
      );
    });
  });


  const selectedSection = document.querySelector(
    '.subpage-navbar-button[aria-pressed="true"]',
  )?.dataset.section;

  if (selectedSection) {
    document.dispatchEvent(
      new CustomEvent("vengrath:sectionchange", {
        detail: { section: selectedSection },
      }),
    );

  }

  document.querySelector("main")?.setAttribute("aria-busy", "false");

  document.body.classList.remove("campaign-startup-loading");

}
initialize().catch((error) => {
  console.error("Nie udało się uruchomić strony Menaces of Gloomforest Legacy.", error);
  document.querySelector("main")?.setAttribute("aria-busy", "false");
  document.body.classList.remove("campaign-startup-loading");
  const message = document.createElement("p");
  message.className = "mg-legacy-load-error";
  message.setAttribute("role", "alert");
  message.textContent = "Nie udało się wczytać archiwum kampanii.";
  document.body.prepend(message);
});
