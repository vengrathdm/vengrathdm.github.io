function el(tag,cls,text){const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text!==undefined)n.textContent=text;
  return n;
  }
function createSubpageHero({title,backgroundImage,theme}){const hero=document.createElement("header");
  hero.className="subpage-hero";
  hero.style.setProperty("--hero-background","url('"+backgroundImage+"')");
  hero.style.setProperty("--campaign-accent",theme.accent);
  const copy=document.createElement("div");
  copy.className="subpage-hero__copy";
  copy.append(el("h1","",title));
  hero.append(copy);
  return hero;
  }
function mountSubpageNavbar(mount,{sections=[],playlistUrl}){mount.classList.add("subpage-navbar");
  const left=el("div","subpage-navbar__left"),
  home=el("a","vengrath-home-button");
  home.href="/";
  home.setAttribute("aria-label","Vengrath — strona główna");
  const image=el("img");
  image.src="/core/graphics/favicon/favicon.ico";
  image.alt="";
  home.append(image,el("span","","VENGRATH"));
  left.append(home);
  if(playlistUrl){const link=el("a","youtube-playlist-button","YouTube Playlista");
    link.href=playlistUrl;
    link.target="_blank";
    link.rel="noopener noreferrer";
    left.append(link);
    }const nav=el("nav","subpage-navbar__sections");
  nav.setAttribute("aria-label","Sekcje kampanii");
  const buttons=sections.map((section,i)=>{const b=el("button","subpage-navbar-button",section.text);b.type="button";b.dataset.section=section.sectionLink;b.style.setProperty("--section-color",section.color||"#bca06a");b.setAttribute("aria-pressed",String(i===0));b.addEventListener("click",()=>{document.querySelectorAll("[data-page-section]").forEach(panel=>panel.hidden=panel.dataset.pageSection!==section.sectionLink);buttons.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));mount.dispatchEvent(new CustomEvent("vengrath:sectionchange",{bubbles:true,detail:{section:section.sectionLink}}));});nav.append(b);return b;});
  mount.replaceChildren(left,nav);
  const update=()=>mount.classList.toggle("is-scrolled",window.scrollY>12);
  update();
  window.addEventListener("scroll",update,{passive:true});
  if(sections[0])document.querySelectorAll("[data-page-section]").forEach(panel=>panel.hidden=panel.dataset.pageSection!==sections[0].sectionLink);
  }
class CharacterGallery{constructor(root,options){this.root=root;
    this.ids=options.characterIds||[];
    }async render(){const [cr,
    ar]=await Promise.all([fetch("/core/data/characters.json"),fetch("/core/data/achievements.json")]);
    if(!cr.ok||!ar.ok)throw Error("Nie udało się wczytać katalogu postaci.");
    const [all,
    ach]=await Promise.all([cr.json(),ar.json()]),
    byId=new Map(all.map(x=>[x.id,x])),
    defs=new Map(ach.map(x=>[x.id,x])),
    selected=[...new Set(this.ids)].map(id=>byId.get(id)).filter(Boolean);
    this.root.replaceChildren();
    if(!selected.length){this.root.append(el("p","character-gallery__empty","Brak postaci spełniających kryteria."));
      return;
      }const grid=el("div","character-gallery");
    selected.forEach((character) => {
      const card = el("article", "character-card");
      card.dataset.status = character.status || "";
      const badges = el("div", "character-card__achievements");
      const earned = (character.achievementIds || [])
        .map((id) => defs.get(id))
        .filter(Boolean);
      earned.forEach((achievement) => {
        const badge = el("span", "achievement-badge", achievement.icon || "✦");
        badge.title = achievement.name || achievement.id;
        badges.append(badge);
      });

      const portrait = el("div", "character-card__portrait");
      const image = el("img");
      image.src = character.portrait;
      image.alt = character.character || "Portret postaci";
      image.loading = "lazy";
      portrait.append(image, el("span", "character-card__status", character.status || ""));

      const body = el("div", "character-card__body");
      body.append(
        el("h3", "", character.character || "Nieznana postać"),
        el("p", "character-card__player", character.player || "Nie podano"),
      );
      for (const [label, value] of [
        ["Kampanie", character.campaigns],
        ["Klasy", character.classes],
        ["Rasa", character.race],
      ]) {
        const row = el("div", "character-card__row");
        row.append(
          el("span", "character-card__label", label),
          el(
            "span",
            "character-card__value",
            Array.isArray(value) ? value.join(", ") : value || "Nie podano",
          ),
        );
        body.append(row);
      }

      card.append(
        badges,
        portrait,
        body,
        el(
          "p",
          "character-card__achievement-count",
          earned.length ? earned.length + " osiągnięć" : "Brak zdobytych osiągnięć",
        ),
      );
      grid.append(card);
    });
    this.root.append(grid);
    }}
function createChronicleRecord(s,{accent}){const article=el("article","chronicle-record");
  article.style.setProperty("--chronicle-accent",accent);
  const head=el("div","chronicle-record__header");
  head.tabIndex=0;
  head.setAttribute("role","button");
  head.setAttribute("aria-expanded","false");
  const raw=String(s.sessionNumber??s.number??"—"),
  m=raw.match(/^S?0*(\d+)([A-Z]?)$/i),
  num=m?String(Number(m[1])).padStart(2,"0")+m[2].toUpperCase():raw;
  head.append(el("span","chronicle-record__number",num),el("span","chronicle-record__title",s.title||"Bez tytułu"));
  const date=el("time","chronicle-record__date",s.date||"");
  date.hidden=!s.date;
  if(s.date)date.dateTime=s.date;
  const links=el("div","chronicle-record__recordings"),
  players=el("div","chronicle-record__players"),
  recs=Array.isArray(s.recordings)?s.recordings:[];
  links.hidden=!recs.length;
  recs.forEach((r,i)=>{const a=el("a","play-recording-button",recs.length>1?"Odtwórz część "+(r.partNumber||i+1):"Odtwórz");a.href=r.url;a.target="_blank";a.rel="noopener noreferrer";links.append(a);});
  head.append(date,links);
  links.addEventListener("click",e=>e.stopPropagation());
  const desc=el("div","chronicle-record__description");
  desc.hidden=true;
  desc.append(el("p","",s.description||s.notes||""));
  const toggle=()=>{const open=desc.hidden;
    desc.hidden=!open;
    head.setAttribute("aria-expanded",String(open));
    article.classList.toggle("is-expanded",open);
    };
  head.addEventListener("click",toggle);
  head.addEventListener("keydown",e=>{if(e.target===head&&(e.key==="Enter"||e.key===" ")){e.preventDefault();toggle();}});
  article.append(head,players,desc);
  return article;
  }
class AudioPlayer{constructor({src,storageKey="vengrath-audio-state",preload="none"}){this.audio=new Audio();
    this.audio.loop=true;
    this.audio.preload=preload;
    this.audio.src=src;
    this.storageKey=storageKey;
    this.listeners=new Set();
    this.audio.volume=.5;
    try{const s=JSON.parse(localStorage.getItem(storageKey)||"{}");
      this.audio.volume=Math.max(0,Math.min(1,Number(s.volume??.5)));
      this.pendingTime=Math.max(0,Number(s.time)||0);
      }catch{this.pendingTime=0;
      }["play",
    "pause",
    "volumechange",
    "timeupdate",
    "loadedmetadata"].forEach(t=>this.audio.addEventListener(t,()=>{if(t==="loadedmetadata"&&this.pendingTime>0)this.audio.currentTime=Math.min(this.pendingTime,this.audio.duration||this.pendingTime);this.persist();this.emit();}));
    window.addEventListener("pagehide",()=>this.persist());
    }persist(){try{localStorage.setItem(this.storageKey,JSON.stringify({volume:this.audio.volume,time:this.audio.currentTime||0}));
      }catch{}}snapshot(){return {playing:!this.audio.paused,
      volume:this.audio.volume,
      time:this.audio.currentTime||0};
    }subscribe(fn){this.listeners.add(fn);
    fn(this.snapshot());
    return ()=>this.listeners.delete(fn);
    }emit(){const s=this.snapshot();
    this.listeners.forEach(fn=>fn(s));
    }async play(){try{await this.audio.play();
      }catch(e){if(e?.name!=="NotAllowedError")console.error(e);
      }this.emit();
    }async toggle(){if(this.audio.paused)await this.play();
    else{this.audio.pause();
      this.emit();
      }}setVolume(v){this.audio.volume=Math.max(0,Math.min(1,v));
    this.persist();
    this.emit();
    }}
function mountAudioPlayerButton(player,color){const b=el("button","audio-player-button");
  b.type="button";
  b.style.setProperty("--player-color",color);
  const ring=el("span","audio-player-ring"),
  symbol=el("span","audio-player-symbol");
  b.append(ring,symbol);
  let dragging=false;
  const point=e=>{const r=b.getBoundingClientRect(),
    x=e.clientX-r.left-r.width/2,
    y=e.clientY-r.top-r.height/2;
    let a=Math.atan2(y,x)+Math.PI/2;
    if(a<0)a+=Math.PI*2;
    return {radius:Math.hypot(x,y),
      volume:a/(Math.PI*2)};
    };
  const volume=e=>player.setVolume(point(e).volume);
  b.addEventListener("click",e=>{if(dragging){e.preventDefault();return;}if(point(e).radius>18)volume(e);else player.toggle();});
  b.addEventListener("pointerdown",e=>{if(point(e).radius<=18)return;e.preventDefault();dragging=true;b.setPointerCapture(e.pointerId);volume(e);});
  b.addEventListener("pointermove",e=>{if(dragging)volume(e);});
  b.addEventListener("pointerup",()=>dragging=false);
  b.addEventListener("pointercancel",()=>dragging=false);
  player.subscribe(s=>{symbol.textContent=s.playing?"Ⅱ":"▶";b.setAttribute("aria-label",s.playing?"Wstrzymaj audio":"Odtwórz audio");ring.style.setProperty("--volume",s.volume*100+"%");});
  document.body.append(b);
  return {element:b,
    destroy(){b.remove();
      }};
  }












async function readJson(path) {
  const response = await fetch(path);

  if (!response.ok) throw new Error("Nie udało się wczytać pliku: " + path);

  return response.json();

}

async function initializeCampaignPage() {
  const root = document.documentElement;

  const accent =
    getComputedStyle(root).getPropertyValue("--theme-accent-2").trim() || "#d6c46f";

  const [manifest,
   content] = await Promise.all([
    readJson("./manifest.json"),
    readJson("./content.json"),
  ]);

  const hero = document.querySelector("#campaign-hero");

  const copy = hero.querySelector(".subpage-hero__copy");

  const heading = copy.querySelector("h1");

  heading.replaceChildren(
    document.createTextNode(content.campaign.heroFirstLine),
    document.createElement("br"),
    Object.assign(document.createElement("em"), {
      className: "tben-hero-title-accent",
      textContent: content.campaign.heroSecondLine,
    }),
  );

  copy.querySelector(".tben-hero-kicker").textContent = content.campaign.kicker;

  copy.querySelector(".tben-hero-lead").textContent = content.campaign.lead;

  const nav = document.createElement("div");

  nav.className = "tben-navbar-mount";

  hero.prepend(nav);

  mountSubpageNavbar(nav, {
    playlistUrl: manifest.playlistUrl || undefined,
    sections: [
      {text: "Kampania", sectionLink: "campaign", color: accent},
      {text: "Postaci", sectionLink: "characters", color: accent},
      {text: "Kronika", sectionLink: "chronicle", color: accent},
    ],
  });


  document.querySelector("#intro-title").textContent = content.campaign.introTitle;

  document.querySelector("#intro-copy").replaceChildren(...content.campaign.introParagraphs.map((text) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    return paragraph;
  }));

  document.querySelector("#campaign-dossier").replaceChildren(...content.campaign.dossier.map((item) => {
    const row = document.createElement("div");
    row.className = "tben-dossier-row";
    const label = document.createElement("span");
    label.textContent = item.label;
    const value = document.createElement("strong");
    value.textContent = item.value;
    if (item.label === "STATUS") value.className = "tben-status";
    row.append(label, value);
    return row;
  }));

  document.querySelector("#party-title").textContent = content.campaign.partyTitle;

  document.querySelector("#party-description").textContent = content.campaign.partyDescription;

  const partyImage = document.querySelector("#party-image");

  partyImage.src = content.campaign.partyImage;

  partyImage.alt = content.campaign.title;

  partyImage.loading = "lazy";

  partyImage.decoding = "async";

  document.querySelector("#manifesto-title").textContent = content.campaign.manifestoTitle;

  document.querySelector("#manifesto-quote").textContent = "„" + content.campaign.manifesto + "”";

  document.querySelector("#manifesto-tags").textContent = content.campaign.manifestoTags;

  document.querySelector("#campaign-archive").replaceChildren(...content.campaign.archiveSections.map((section) => {
    const article = document.createElement("article");
    article.className = "tben-archive-card";
    article.append(
      el("div", "tben-section-mark", "AKTA / " + section.number),
      el("h3", "", section.title),
      el("p", "", section.description),
    );
    return article;
  }));


  document.querySelector("#characters-kicker").textContent = content.characters.kicker;

  document.querySelector("#characters-title").textContent = content.characters.title;

  document.querySelector("#characters-description").textContent = content.characters.description;

  document.querySelector("#chronicle-kicker").textContent = content.chronicle.kicker;

  document.querySelector("#chronicle-title").textContent = content.chronicle.title;

  document.querySelector("#chronicle-description").textContent = content.chronicle.description;

  const playlist = document.querySelector("#chronicle-playlist");

  if (content.chronicle.playlistUrl) {
    playlist.href = content.chronicle.playlistUrl;

    playlist.hidden = false;

  }
  document.querySelector("#footer-title").textContent =
    "VENGRATH · " + content.campaign.title.toUpperCase();


  let characterPromise;

  let chronicleRendered = false;

  document.addEventListener("vengrath:sectionchange", (event) => {
    const section = event.detail?.section;
    if (section === "characters" && !characterPromise) {
      characterPromise = new CharacterGallery(document.querySelector("#character-gallery"), {
        characterIds: content.characters.characterIds,
      }).render().catch((error) => {
        console.error("Nie udało się wczytać postaci.", error);
        characterPromise = null;
        document.querySelector("#character-gallery").replaceChildren(
          el("p", "character-gallery__empty", "Nie udało się wczytać postaci."),
        );
      });
    }
    if (section === "chronicle" && !chronicleRendered) {
      document.querySelector("#chronicle-records").replaceChildren(
        ...content.chronicle.sessions.map((session) =>
          createChronicleRecord(session, {accent}),
        ),
      );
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

  if (manifest.audio?.src) {
    const audioPlayer = new AudioPlayer({
      src: manifest.audio.src,
      storageKey: manifest.audio.continuationKey,
      preload: "none",
    });

    mountAudioPlayerButton(audioPlayer, getComputedStyle(root).getPropertyValue("--theme-accent-1").trim() || accent);

  }
}
initializeCampaignPage().catch((error) => {
  console.error("Nie udało się uruchomić strony Turn Back the Endless Night.", error);
  document.querySelector("main")?.setAttribute("aria-busy", "false");
  document.body.classList.remove("campaign-startup-loading");
  const message = el("p", "tben-load-error", "Nie udało się wczytać archiwum kampanii.");
  message.setAttribute("role", "alert");
  document.body.prepend(message);
});
