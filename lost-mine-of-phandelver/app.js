/* Lost Mine of Phandelver — campaign-local runtime. */
async function json(p){const r=await fetch(p);
  if(!r.ok)throw Error("Nie udało się wczytać pliku: "+p);
  return r.json();
  }
function homeButton(){const a=document.createElement("a");
  a.className="vengrath-home-button";
  a.href="/";
  a.setAttribute("aria-label","Vengrath — strona główna");
  const i=document.createElement("img");
  i.src="/core/graphics/favicon/favicon.ico";
  i.alt="";
  const s=document.createElement("span");
  s.textContent="VENGRATH";
  a.append(i,s);
  return a;
  }
function navbar(mount,color,playlist){mount.classList.add("subpage-navbar");
  const left=document.createElement("div");
  left.className="subpage-navbar__left";
  left.append(homeButton());
  if(playlist){const link=document.createElement("a");
    link.className="youtube-playlist-button";
    link.href=playlist;
    link.target="_blank";
    link.rel="noopener noreferrer";
    link.draggable=false;
    link.setAttribute("aria-label","YouTube Playlista");
    const a=document.createElement("span");
    a.textContent="YouTube";
    const b=document.createElement("span");
    b.textContent="Playlista";
    link.append(a,b);
    left.append(link);
    }const nav=document.createElement("nav");
  nav.className="subpage-navbar__sections";
  nav.setAttribute("aria-label","Sekcje kampanii");
  const buttons=[["Kampania",
  "campaign"],
  ["Postaci",
  "characters"],
  ["Kronika",
  "chronicle"]].map(([label,id],i)=>{const b=document.createElement("button");b.type="button";b.className="subpage-navbar-button";b.textContent=label;b.dataset.section=id;b.style.setProperty("--section-color",color);b.setAttribute("aria-pressed",String(i===0));b.addEventListener("click",()=>select(id));nav.append(b);return b;});
  mount.replaceChildren(left,nav);
  function select(id){document.querySelectorAll("[data-page-section]").forEach(s=>s.hidden=s.dataset.pageSection!==id);
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.section===id)));
    mount.dispatchEvent(new CustomEvent("vengrath:sectionchange",{bubbles:true,detail:{section:id}}));
    }const sc=()=>mount.classList.toggle("is-scrolled",window.scrollY>12);
  sc();
  window.addEventListener("scroll",sc,{passive:true});
  select("campaign");
  }
function hero(c,accent,manifest){const h=document.querySelector("#campaign-hero");
  const copy=h.querySelector(".subpage-hero__copy"),
  heading=copy.querySelector("h1");
  heading.replaceChildren(document.createTextNode("Lost Mine"),document.createElement("br"),Object.assign(document.createElement("span"),{className:"lmop-hero-title-accent",textContent:"of Phandelver"}));
  copy.querySelector(".lmop-hero-kicker").textContent=c.kicker;
  copy.querySelector(".lmop-hero-lead").textContent=c.lead;
  const m=document.createElement("div");
  m.className="lmop-navbar-mount";
  h.prepend(m);
  const line=document.createElement("div");
  line.className="lmop-hero-mist-line";
  line.setAttribute("aria-hidden","true");
  h.append(line);
  navbar(m,accent,manifest.playlistUrl);
  }
function campaign(c){document.querySelector("#campaign-intro-title").textContent=c.introTitle;
  document.querySelector("#campaign-intro-copy").replaceChildren(...c.introParagraphs.map(t=>{const p=document.createElement("p");p.textContent=t;return p;}));
  document.querySelector("#campaign-dossier").replaceChildren(...c.dossier.map(([k,v])=>{const r=document.createElement("div");r.className="ddc-case-row";const s=document.createElement("span");s.textContent=k;const d=document.createElement("strong");d.textContent=v;if(k==="STATUS")d.className="ddc-active";r.append(s,d);return r;}));
  }
function badges(items){const f=document.createDocumentFragment();
  for(const x of items){const b=document.createElement("span");
    b.className="achievement-badge";
    b.textContent=x.icon||"✦";
    b.title=x.name||x.id;
    b.setAttribute("aria-label",x.name||x.id);
    f.append(b);
    }return f;
  }
function characterCard(c,defs){const card=document.createElement("article");
  card.className="character-card";
  card.dataset.status=c.status||"";
  const earned=(Array.isArray(c.achievementIds)?c.achievementIds:[]).map(id=>defs.get(id)).filter(Boolean);
  const bd=document.createElement("div");
  bd.className="character-card__achievements";
  bd.append(badges(earned));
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
  const h=document.createElement("h3");
  h.textContent=c.character||"Nieznana postać";
  const p=document.createElement("p");
  p.className="character-card__player";
  p.textContent=c.player||"Nie podano";
  body.append(h,p);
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
  card.append(bd,portrait,body,count);
  return card;
  }
async function characters(c){document.querySelector("#characters-kicker").textContent=c.kicker;
  document.querySelector("#characters-title").textContent=c.title;
  document.querySelector("#characters-description").textContent=c.description;
  const [cr,
  ar]=await Promise.all([fetch("/core/data/characters.json"),fetch("/core/data/achievements.json")]);
  if(!cr.ok||!ar.ok)throw Error("Nie udało się wczytać danych postaci.");
  const [all,
  ach]=await Promise.all([cr.json(),ar.json()]);
  const byId=new Map(all.map(x=>[x.id,x]));
  const selected=[...new Set(c.characterIds)].map(id=>byId.get(id)).filter(Boolean);
  const box=document.querySelector("#character-gallery");
  box.replaceChildren();
  if(!selected.length){const p=document.createElement("p");
    p.className="character-gallery__empty";
    p.textContent="Brak postaci spełniających kryteria.";
    box.append(p);
    return;
    }const grid=document.createElement("div");
  grid.className="character-gallery";
  const defs=new Map(ach.map(x=>[x.id,x]));
  selected.forEach(x=>grid.append(characterCard(x,defs)));
  box.append(grid);
  }
function ytTarget(value){try{const u=new URL(value),
    host=u.hostname.replace(/^www\./,"").toLowerCase();
    if(host==="youtu.be")return {videoId:u.pathname.split("/").filter(Boolean)[0]};
    if(host.endsWith("youtube.com")||host.endsWith("youtube-nocookie.com")){const videoId=u.searchParams.get("v")||u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1],
      playlistId=u.searchParams.get("list");
      if(videoId)return {videoId,
        playlistId};
      if(playlistId)return {playlistId};
      }}catch{}return null;
  }
let playerClose=null,playerSeq=0;

function playlistPlayer(url,title,number,label,accent){const target=ytTarget(url);
  if(!target)return null;
  const button=document.createElement("button");
  button.type="button";
  button.className="chronicle-inline-player__toggle";
  button.textContent=label;
  button.setAttribute("aria-expanded","false");
  const panel=document.createElement("section");
  panel.className="chronicle-inline-player";
  panel.hidden=true;
  panel.id="lmop-player-"+(++playerSeq);
  button.setAttribute("aria-controls",panel.id);
  const header=document.createElement("header");
  header.className="chronicle-inline-player__header";
  const heading=document.createElement("strong");
  heading.className="chronicle-inline-player__title";
  heading.textContent=title;
  const tag=document.createElement("span");
  tag.className="chronicle-inline-player__tag";
  tag.textContent="PLAYLISTA · YOUTUBE";
  header.append(heading,tag);
  const video=document.createElement("div");
  video.className="chronicle-inline-player__video";
  const footer=document.createElement("footer");
  footer.className="chronicle-inline-player__footer";
  const meta=document.createElement("span");
  meta.textContent="SESJA "+number;
  const external=document.createElement("a");
  external.href=url;
  external.target="_blank";
  external.rel="noopener noreferrer";
  external.textContent="OTWÓRZ W YOUTUBE ↗";
  footer.append(meta,external);
  panel.append(header,video,footer);
  const close=()=>{video.replaceChildren();
    panel.hidden=true;
    button.setAttribute("aria-expanded","false");
    if(playerClose===close)playerClose=null;
    };
  button.addEventListener("click",e=>{e.stopPropagation();if(!panel.hidden){close();return;}if(playerClose)playerClose();const frame=document.createElement("iframe");frame.src=target.videoId?"https://www.youtube-nocookie.com/embed/"+encodeURIComponent(target.videoId)+(target.playlistId?"?list="+encodeURIComponent(target.playlistId)+"&rel=0":"?rel=0"):"https://www.youtube-nocookie.com/embed/videoseries?list="+encodeURIComponent(target.playlistId);frame.title=title;frame.loading="lazy";frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";frame.referrerPolicy="strict-origin-when-cross-origin";frame.allowFullscreen=true;video.replaceChildren(frame);panel.hidden=false;button.setAttribute("aria-expanded","true");playerClose=close;});
  return {button,
    panel};
  }
function chronicle(c,playlist){document.querySelector("#chronicle-kicker").textContent=c.kicker;
  document.querySelector("#chronicle-title").textContent=c.title;
  document.querySelector("#chronicle-description").textContent=c.description;
  const container=document.querySelector("#campaign-chronicle");
  const entry=document.createElement("article");
  entry.className="lmop-archive-entry";
  const header=document.createElement("div");
  header.className="lmop-archive-entry__header";
  const number=document.createElement("span");
  number.className="lmop-archive-entry__number";
  number.textContent=String(c.entryNumber||"—").replace(/^S0*/i,"").padStart(2,"0");
  const title=document.createElement("h3");
  title.className="lmop-archive-entry__title";
  title.textContent=c.entryTitle||"Bez tytułu";
  const date=document.createElement("time");
  date.className="lmop-archive-entry__date";
  date.hidden=!c.entryDate;
  if(c.entryDate){date.dateTime=c.entryDate;
    date.textContent=c.entryDate;
    }const links=document.createElement("div");
  links.className="lmop-archive-entry__links";
  const players=document.createElement("div");
  players.className="chronicle-record__players";
  const player=playlistPlayer(playlist,c.title||"Nagrania kampanii",number.textContent,c.playlistLabel||"ODTWÓRZ PLAYLISTĘ",getComputedStyle(document.documentElement).getPropertyValue("--theme-accent-2").trim());
  if(player){links.append(player.button);
    players.append(player.panel);
    }else if(playlist){const a=document.createElement("a");
    a.className="lmop-playlist-link";
    a.href=playlist;
    a.target="_blank";
    a.rel="noopener noreferrer";
    a.textContent=c.playlistLabel||"OTWÓRZ PLAYLISTĘ →";
    links.append(a);
    }header.append(number,title,date,links);
  const description=document.createElement("p");
  description.className="lmop-archive-entry__description";
  description.textContent=c.entryDescription||"";
  entry.append(header,players,description);
  container.replaceChildren(entry);
  }
async function initialize() {
  // Theme tokens and the hero image are shipped in the initial CSS and HTML.
  const accent =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--theme-accent-2")
      .trim() || "#bca06a";

  const [manifest,
   content] = await Promise.all([
    json("./manifest.json"),
    json("./content.json"),
  ]);

  hero(content.campaign, accent, manifest);

  campaign(content.campaign);


  let characterPromise;

  let chronicleRendered = false;

  document.addEventListener("vengrath:sectionchange", (event) => {
    const section = event.detail?.section;
    if (section === "characters" && !characterPromise) {
      characterPromise = characters(content.characters).catch((error) => {
        console.error("Nie udało się wczytać postaci.", error);
        characterPromise = null;
        document.querySelector("#character-gallery").replaceChildren(
          Object.assign(document.createElement("p"), {
            className: "character-gallery__empty",
            textContent: "Nie udało się wczytać postaci. Spróbuj ponownie.",
          }),
        );
      });
    }
    if (section === "chronicle" && !chronicleRendered) {
      chronicle(content.chronicle, manifest.playlistUrl);
      chronicleRendered = true;
    }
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
  console.error("Nie udało się uruchomić strony Lost Mine of Phandelver.", error);
  document.querySelector("main")?.setAttribute("aria-busy", "false");
  document.body.classList.remove("campaign-startup-loading");
  const message = document.createElement("p");
  message.className = "lmop-load-error";
  message.setAttribute("role", "alert");
  message.textContent = "Nie udało się wczytać archiwum kampanii.";
  document.body.prepend(message);
});
