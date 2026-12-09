import { THEMES } from "../themes/registry.js";
const IDS = new Set(THEMES.map(theme => theme.id));
const ALIASES = { cyberpunk:"cyberpunk-terminal", dwarven:"dwarven-runes", editorial:"vengrath-editorial", "art-deco":"rich-art-deco", "dark-academia":"arcane-dark-academia", "vice-city":"vice-city-after-dark", "snow-white":"blood-red-snow-white", "belle-epoque":"belle-epoque-romana", zlota:"zlota-herezja" };
function root(tag, cls, theme) { const el=document.createElement(tag); el.className=cls; const id=ALIASES[theme]||theme||"arcane-dark-academia"; if(!IDS.has(id)) throw new RangeError("Unknown Vengrath UI theme: "+id); el.dataset.uiTheme=id; return el; }
function text(v,n) { if(typeof v!=="string"||!v.trim()) throw new TypeError(n+" must be a non-empty string."); return v; }
function fn(v,n) { if(v!==undefined&&typeof v!=="function") throw new TypeError(n+" must be a function."); }
function safeHref(v) { text(v,"href"); if(/^\s*(javascript|data|vbscript):/i.test(v)) throw new TypeError("href must not use an executable or data URL scheme."); return v; }

export function createDrawer({ title, content, side="right", theme, onClose }={}) {
  text(title,"title"); fn(onClose,"onClose"); if(!["left","right"].includes(side)) throw new RangeError("side must be left or right.");
  const dialog=root("dialog","ui-patterns-drawer",theme); dialog.dataset.side=side;
  const head=document.createElement("header"); const h=document.createElement("h2"); h.textContent=title;
  const close=document.createElement("button"); close.type="button"; close.textContent="Close"; close.addEventListener("click",()=>dialog.close()); head.append(h,close);
  const body=document.createElement("div"); body.className="ui-patterns-drawer__content"; if(content instanceof Node) body.append(content); else body.textContent=String(content??"");
  dialog.append(head,body); dialog.addEventListener("close",()=>onClose?.()); dialog.openDrawer=()=>dialog.showModal(); return dialog;
}

export function createCommandPalette({ commands, placeholder="Type a command…", theme, onSelect, inline=false }={}) {
  if(!Array.isArray(commands)||!commands.length) throw new TypeError("commands must be a non-empty array."); fn(onSelect,"onSelect");
  const rootEl=inline?root("div","ui-patterns-command-palette ui-patterns-command-palette--inline",theme):root("dialog","ui-patterns-command-palette",theme);
  const input=document.createElement("input");input.type="search";input.placeholder=placeholder;input.setAttribute("aria-label",placeholder);
  const list=document.createElement("div");list.className="ui-patterns-command-palette__list";list.setAttribute("role","listbox");
  commands.forEach((command,index)=>{text(command?.label,"command label");if(typeof command.action!=="function")throw new TypeError("Each command requires an action function.");const button=document.createElement("button");button.type="button";button.textContent=command.label;button.setAttribute("role","option");button.addEventListener("click",()=>{command.action();onSelect?.(command,index);if(!inline)rootEl.close();});list.append(button);});
  input.addEventListener("input",()=>{const q=input.value.toLocaleLowerCase();[...list.children].forEach((item,i)=>{item.hidden=!commands[i].label.toLocaleLowerCase().includes(q);});});
  rootEl.append(input,list);
  if(inline){rootEl.setAttribute("aria-label","Command palette");rootEl.focusInput=()=>input.focus();}
  else rootEl.openPalette=()=>{rootEl.showModal();input.value="";input.dispatchEvent(new Event("input"));input.focus();};
  return rootEl;
}

export function createCarousel({ items, initialIndex=0, label="Carousel", theme, onChange }={}) {
  if(!Array.isArray(items)||!items.length) throw new TypeError("items must be a non-empty array."); fn(onChange,"onChange");
  if(!Number.isInteger(initialIndex)||initialIndex<0||initialIndex>=items.length) throw new RangeError("initialIndex out of range.");
  const wrap=root("section","ui-patterns-carousel",theme); wrap.setAttribute("aria-label",label);
  const viewport=document.createElement("div"); viewport.className="ui-patterns-carousel__viewport";
  const prev=document.createElement("button"); prev.type="button"; prev.textContent="Previous";
  const next=document.createElement("button"); next.type="button"; next.textContent="Next";
  const status=document.createElement("output"); status.setAttribute("aria-live","polite");
  let index=initialIndex;
  function render(){ viewport.replaceChildren(); const item=items[index]; if(item instanceof Node) viewport.append(item); else viewport.textContent=String(item); status.textContent=(index+1)+" of "+items.length; prev.disabled=index===0; next.disabled=index===items.length-1; }
  prev.addEventListener("click",()=>{if(index>0){index--;render();onChange?.(index);}});
  next.addEventListener("click",()=>{if(index<items.length-1){index++;render();onChange?.(index);}});
  wrap.append(viewport,prev,status,next); render(); wrap.goTo=nextIndex=>{if(!Number.isInteger(nextIndex)||nextIndex<0||nextIndex>=items.length)throw new RangeError("carousel index out of range.");index=nextIndex;render();onChange?.(index);}; return wrap;
}

export function createSortableTable({ columns, rows, theme, caption="Sortable data" }={}) {
  if(!Array.isArray(columns)||!columns.length||!Array.isArray(rows)) throw new TypeError("columns and rows arrays are required.");
  const table=root("table","ui-patterns-table",theme); const cap=document.createElement("caption");cap.textContent=caption;table.append(cap);
  const head=document.createElement("thead"),tr=document.createElement("tr");let sortKey=null,direction=1;const body=document.createElement("tbody");
  columns.forEach(col=>{text(col?.key,"column key");text(col?.label,"column label");const th=document.createElement("th");const b=document.createElement("button");b.type="button";b.textContent=col.label;b.addEventListener("click",()=>{direction=sortKey===col.key?-direction:1;sortKey=col.key;render();});th.append(b);tr.append(th);});
  head.append(tr);table.append(head,body);
  function render(){body.replaceChildren();const data=[...rows];if(sortKey)data.sort((a,b)=>String(a[sortKey]??"").localeCompare(String(b[sortKey]??""),undefined,{numeric:true})*direction);data.forEach(row=>{const line=document.createElement("tr");columns.forEach(col=>{const td=document.createElement("td");td.textContent=String(row[col.key]??"");line.append(td);});body.append(line);});}
  render();return table;
}

export function createPasswordStrength({ label="Password", theme, onStrength }={}) {
  text(label,"label");fn(onStrength,"onStrength");
  const wrap=root("div","ui-patterns-password",theme);const input=document.createElement("input");input.type="password";input.autocomplete="new-password";input.setAttribute("aria-label",label);
  const meter=document.createElement("progress");meter.max=4;meter.value=0;meter.setAttribute("aria-label","Password strength");
  const output=document.createElement("output");output.textContent="No password";
  input.addEventListener("input",()=>{const v=input.value;let score=0;if(v.length>=8)score++;if(/[A-Z]/.test(v)&&/[a-z]/.test(v))score++;if(/\d/.test(v))score++;if(/[^A-Za-z0-9]/.test(v))score++;meter.value=score;output.textContent=["Very weak","Weak","Fair","Good","Strong"][score];onStrength?.({score,label:output.textContent});});
  wrap.append(input,meter,output);wrap.control=input;return wrap;
}

export function createMultiStepForm({ steps, theme, onComplete, onStepChange }={}) {
  if(!Array.isArray(steps)||!steps.length)throw new TypeError("steps must be a non-empty array.");fn(onComplete,"onComplete");fn(onStepChange,"onStepChange");
  const rootEl=root("section","ui-patterns-multistep",theme);const title=document.createElement("h3"),content=document.createElement("div"),actions=document.createElement("div");actions.className="ui-patterns-multistep__actions";
  const back=document.createElement("button");back.type="button";back.textContent="Back";const next=document.createElement("button");next.type="button";next.textContent="Next";
  let index=0;
  function render(){const step=steps[index];text(step?.title,"step title");title.textContent=step.title;content.replaceChildren();if(step.content instanceof Node)content.append(step.content);else content.textContent=String(step.content??"");back.disabled=index===0;next.textContent=index===steps.length-1?"Finish":"Next";}
  back.addEventListener("click",()=>{if(index>0){index--;render();onStepChange?.(index);}});
  next.addEventListener("click",()=>{if(index<steps.length-1){index++;render();onStepChange?.(index);}else onComplete?.();});
  actions.append(back,next);rootEl.append(title,content,actions);render();rootEl.goTo=indexTo=>{if(!Number.isInteger(indexTo)||indexTo<0||indexTo>=steps.length)throw new RangeError("step index out of range.");index=indexTo;render();onStepChange?.(index);};return rootEl;
}

export function createWheelPicker({ options, value, label="Choose an option", theme, onChange }={}) {
  if(!Array.isArray(options)||!options.length||options.some(x=>typeof x!=="string"))throw new TypeError("options must be a non-empty array of strings.");fn(onChange,"onChange");
  const selected=Math.max(0,options.indexOf(value));
  const rootEl=root("div","ui-patterns-wheel-picker",theme);
  const caption=document.createElement("span");caption.className="ui-patterns-wheel-picker__label";caption.textContent=label;
  const list=document.createElement("div");list.className="ui-patterns-wheel-picker__viewport";list.tabIndex=0;list.setAttribute("role","listbox");list.setAttribute("aria-label",label);
  const rows=options.map((item,index)=>{const row=document.createElement("div");row.className="ui-patterns-wheel-picker__item";row.setAttribute("role","option");row.setAttribute("aria-selected",String(index===selected));row.textContent=item;row.addEventListener("click",()=>choose(index,true));list.append(row);return row;});
  let current=selected;
  function choose(index,notify){current=Math.max(0,Math.min(options.length-1,index));rows.forEach((row,i)=>row.setAttribute("aria-selected",String(i===current)));rootEl.value=options[current];rows[current].scrollIntoView?.({block:"center",behavior:"smooth"});if(notify)onChange?.(options[current]);}
  list.addEventListener("keydown",event=>{if(!["ArrowDown","ArrowUp","Home","End"].includes(event.key))return;event.preventDefault();choose(event.key==="Home"?0:event.key==="End"?options.length-1:current+(event.key==="ArrowDown"?1:-1),true);});
  let scrollFrame=0;
  list.addEventListener("scroll",()=>{if(scrollFrame)cancelAnimationFrame(scrollFrame);scrollFrame=requestAnimationFrame(()=>{const mid=list.getBoundingClientRect().top+list.clientHeight/2;let best=current,dist=Infinity;rows.forEach((row,i)=>{const r=row.getBoundingClientRect(),d=Math.abs(r.top+r.height/2-mid);if(d<dist){dist=d;best=i;}});if(best!==current)choose(best,true);});});
  rootEl.append(caption,list);rootEl.control=list;rootEl.value=options[current];rootEl.setValue=index=>choose(typeof index==="number"?index:options.indexOf(index),false);requestAnimationFrame(()=>rows[current].scrollIntoView?.({block:"center"}));return rootEl;
}

export function createMarquee({ items, separator=" • ", theme, pauseOnHover=true }={}) {
  if(!Array.isArray(items)||!items.length)throw new TypeError("items must be a non-empty array of strings.");
  const rootEl=root("div","ui-patterns-marquee",theme);rootEl.setAttribute("aria-label",items.join(", "));
  const track=document.createElement("div");track.className="ui-patterns-marquee__track";const content=items.join(separator)+" "+separator+" "+items.join(separator);track.textContent=content;rootEl.append(track);
  if(pauseOnHover)rootEl.addEventListener("mouseenter",()=>track.style.animationPlayState="paused");
  if(pauseOnHover)rootEl.addEventListener("mouseleave",()=>track.style.animationPlayState="running");
  return rootEl;
}

export function createUndoAction({ message="Exhibition proposal", undoLabel="Undo", removeLabel="Remove", duration=5000, theme, onUndo, onCommit }={}) {
  text(message,"message");fn(onUndo,"onUndo");fn(onCommit,"onCommit");if(!Number.isFinite(duration)||duration<0)throw new RangeError("duration must be zero or positive.");
  const rootEl=root("div","ui-patterns-undo",theme);
  const item=document.createElement("div");item.className="ui-patterns-undo__item";item.append(document.createTextNode(message+" "));
  const remove=document.createElement("button");remove.type="button";remove.textContent=removeLabel;item.append(remove);
  const bar=document.createElement("div");bar.className="ui-patterns-undo__bar";bar.dataset.open="false";bar.setAttribute("role","status");
  const notice=document.createElement("span");notice.textContent="Item removed";
  const undo=document.createElement("button");undo.type="button";undo.textContent=undoLabel;bar.append(notice,undo);
  const status=document.createElement("small");status.className="ui-patterns-undo__status";status.setAttribute("aria-live","polite");status.textContent="1 item in this list";
  let timer=null,removed=false,committed=false;
  const restore=()=>{
    if(!removed||committed)return;
    if(timer)clearTimeout(timer);timer=null;removed=false;item.hidden=false;bar.dataset.open="false";status.textContent="1 item in this list";onUndo?.();
  };
  const commit=()=>{
    if(!removed||committed)return;
    committed=true;timer=null;bar.dataset.open="false";status.textContent="Removal completed";onCommit?.();
  };
  remove.addEventListener("click",()=>{
    if(removed||committed)return;
    removed=true;item.hidden=true;bar.dataset.open="true";status.textContent="0 items in this list";
    if(timer)clearTimeout(timer);timer=duration===0?null:setTimeout(commit,duration);
    if(duration===0)commit();
  });
  undo.addEventListener("click",restore);
  rootEl.append(item,bar,status);rootEl.commit=commit;rootEl.restore=restore;
  rootEl.destroy=()=>{if(timer)clearTimeout(timer);};return rootEl;
}

export function createConnectionStatus({ online=typeof navigator!=="undefined"?navigator.onLine:true, interactive=false, theme, onChange }={}) {
  fn(onChange,"onChange");
  if(interactive){
    const rootEl=root("div","ui-patterns-connection-demo",theme);
    const status=document.createElement("div");status.className="ui-patterns-connection-demo__status";status.setAttribute("role","status");
    const title=document.createElement("strong");title.className="ui-patterns-connection-demo__title";
    const toggle=document.createElement("button");toggle.type="button";
    let connected=Boolean(online);
    const render=notify=>{
      status.textContent=connected?"● Online · All changes synced":"● Offline · Changes will wait to sync";
      title.textContent=connected?"Workspace connected":"Working offline";
      toggle.textContent=connected?"Simulate offline":"Reconnect";
      status.dataset.online=String(connected);
      if(notify)onChange?.(connected);
    };
    toggle.addEventListener("click",()=>{connected=!connected;render(true);});
    render(false);rootEl.append(status,title,toggle);return rootEl;
  }
  const rootEl=root("span","ui-patterns-connection",theme);
  const render=(value,notify=false)=>{rootEl.dataset.online=String(Boolean(value));rootEl.textContent=value?"Online":"Offline";if(notify)onChange?.(Boolean(value));};
  const handleOnline=()=>render(true,true),handleOffline=()=>render(false,true);
  render(Boolean(online));window.addEventListener("online",handleOnline);window.addEventListener("offline",handleOffline);
  rootEl.destroy=()=>{window.removeEventListener("online",handleOnline);window.removeEventListener("offline",handleOffline);};return rootEl;
}

export function createLoadingState({ label="Loading", fullScreen=false, actionLabel="Generate report", duration=1800, theme, onComplete }={}) {
  text(label,"label");fn(onComplete,"onComplete");
  if(!Number.isFinite(duration)||duration<0)throw new RangeError("duration must be zero or positive.");
  const rootEl=root(fullScreen?"div":"section","ui-patterns-loading",theme);rootEl.dataset.fullScreen=String(Boolean(fullScreen));
  if(!fullScreen){
    rootEl.setAttribute("role","status");rootEl.setAttribute("aria-live","polite");
    const spinner=document.createElement("span");spinner.setAttribute("aria-hidden","true");spinner.className="ui-patterns-loading__spinner";
    const msg=document.createElement("span");msg.textContent=label;rootEl.append(spinner,msg);return rootEl;
  }
  rootEl.classList.add("ui-patterns-loading--demo");
  const content=document.createElement("div");content.className="ui-patterns-loading__content";
  const title=document.createElement("strong");title.textContent="Report workspace";
  const status=document.createElement("p");status.className="ui-patterns-loading__status";status.setAttribute("aria-live","polite");status.textContent="Ready to generate";
  const start=document.createElement("button");start.type="button";start.textContent=actionLabel;
  const layer=document.createElement("div");layer.className="ui-patterns-loading__layer";layer.hidden=true;layer.setAttribute("aria-live","assertive");
  const panel=document.createElement("div");const spinner=document.createElement("span");spinner.className="ui-patterns-loading__spinner";spinner.setAttribute("aria-hidden","true");
  const message=document.createElement("strong");message.textContent=label;const wait=document.createElement("p");wait.textContent="Please wait";panel.append(spinner,message,wait);layer.append(panel);content.append(title,status,start);rootEl.append(content,layer);
  let timer=0;
  start.addEventListener("click",()=>{
    if(timer)clearTimeout(timer);layer.hidden=false;status.textContent="Operation in progress";start.disabled=true;
    timer=setTimeout(()=>{layer.hidden=true;status.textContent="Report ready (demo)";start.disabled=false;start.textContent="Generate again";timer=0;onComplete?.();},duration);
  });
  rootEl.destroy=()=>{if(timer)clearTimeout(timer);};
  return rootEl;
}

export function createMenu({ label="Actions", items, theme }={}) {
  text(label,"label");if(!Array.isArray(items)||!items.length)throw new TypeError("items must be a non-empty array.");
  const rootEl=root("div","ui-patterns-menu",theme);const trigger=document.createElement("button");trigger.type="button";trigger.textContent=label;trigger.setAttribute("aria-expanded","false");const menu=document.createElement("div");menu.setAttribute("role","menu");menu.hidden=true;
  items.forEach(item=>{text(item?.label,"menu item label");if(typeof item.action!=="function")throw new TypeError("Each menu item requires an action.");const b=document.createElement("button");b.type="button";b.textContent=item.label;b.setAttribute("role","menuitem");b.addEventListener("click",()=>{item.action();menu.hidden=true;trigger.setAttribute("aria-expanded","false");trigger.focus();});menu.append(b);});
  trigger.addEventListener("click",()=>{menu.hidden=!menu.hidden;trigger.setAttribute("aria-expanded",String(!menu.hidden));if(!menu.hidden)menu.querySelector("button")?.focus();});
  rootEl.addEventListener("keydown",event=>{if(event.key==="Escape"){menu.hidden=true;trigger.setAttribute("aria-expanded","false");trigger.focus();}});rootEl.append(trigger,menu);return rootEl;
}

export function createAutocomplete({ label="Search", suggestions, value="", theme, onSelect }={}) {
  text(label,"label");if(!Array.isArray(suggestions))throw new TypeError("suggestions must be an array.");fn(onSelect,"onSelect");
  const rootEl=root("div","ui-patterns-autocomplete",theme);const input=document.createElement("input");input.type="search";input.value=value;input.setAttribute("aria-label",label);const list=document.createElement("ul");list.setAttribute("role","listbox");list.hidden=true;
  function render(){list.replaceChildren();const matches=suggestions.filter(x=>String(x).toLocaleLowerCase().includes(input.value.toLocaleLowerCase())).slice(0,8);matches.forEach(item=>{const li=document.createElement("li");const b=document.createElement("button");b.type="button";b.textContent=item;b.setAttribute("role","option");b.addEventListener("click",()=>{input.value=item;list.hidden=true;onSelect?.(item);});li.append(b);list.append(li);});list.hidden=!matches.length||!input.value;}
  input.addEventListener("input",render);input.addEventListener("focus",render);input.addEventListener("keydown",e=>{if(e.key==="Escape")list.hidden=true;});rootEl.append(input,list);rootEl.control=input;return rootEl;
}

export function createMultiSelect({ label="Choose options", options, selected=[], theme, onChange }={}) {
  text(label,"label");if(!Array.isArray(options)||!options.length)throw new TypeError("options must be a non-empty array.");fn(onChange,"onChange");
  const rootEl=root("fieldset","ui-patterns-multiselect",theme);const legend=document.createElement("legend");legend.textContent=label;rootEl.append(legend);const active=new Set(selected);
  options.forEach(item=>{text(item,"option");const row=document.createElement("label");const input=document.createElement("input");input.type="checkbox";input.value=item;input.checked=active.has(item);input.addEventListener("change",()=>{if(input.checked)active.add(item);else active.delete(item);onChange?.([...active]);});const span=document.createElement("span");span.textContent=item;row.append(input,span);rootEl.append(row);});return rootEl;
}

export function createDynamicIsland({ message="✦ Upload", expandedMessage="portfolio.fig, 72% uploaded", compactMessage="● Upload", theme }={}) {
  text(message,"message");text(expandedMessage,"expandedMessage");text(compactMessage,"compactMessage");
  const button=root("button","ui-patterns-dynamic-island",theme);button.type="button";button.style.width="130px";button.style.height="40px";button.style.borderRadius="30px";button.setAttribute("aria-expanded","false");button.textContent=message;
  let expanded=false;
  const toggle=()=>{expanded=!expanded;button.style.width=expanded?"90%":"130px";button.style.height=expanded?"110px":"40px";button.textContent=expanded?expandedMessage:compactMessage;button.setAttribute("aria-expanded",String(expanded));};
  button.addEventListener("click",toggle);
  button.setMessage=(next)=>{text(next,"message");button.textContent=next;};
  button.expand=()=>{if(!expanded)toggle();};button.collapse=()=>{if(expanded)toggle();};return button;
}

export function createTiltCard({ title, content, intensity=15, theme }={}) {
  text(title,"title");if(!Number.isFinite(intensity)||intensity<0||intensity>20)throw new RangeError("intensity must be between 0 and 20.");
  const card=root("div","ui-patterns-tilt-card",theme);
  if(content instanceof Node)card.append(content);else if(content!==undefined&&content!=="")card.textContent=String(content);else card.textContent=title;
  card.addEventListener("pointermove",event=>{
    if(typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const r=card.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;
    const nx=Math.max(-.5,Math.min(.5,x/r.width-.5)),ny=Math.max(-.5,Math.min(.5,y/r.height-.5));
    card.style.transform="perspective(500px) rotateY("+nx*30+"deg) rotateX("+(-ny*30)+"deg)";
    card.style.background="radial-gradient(circle at "+x+"px "+y+"px,var(--ui-theme-rose,#d9988a),var(--ui-theme-accent,#5a3347) 70%)";
  });
  card.addEventListener("pointerleave",()=>{card.style.transform="";card.style.background="";});return card;
}

export function createFileNavigation({ items, theme, onSelect }={}) {
  if(!Array.isArray(items)||!items.length)throw new TypeError("items must be a non-empty array.");fn(onSelect,"onSelect");
  const rootEl=root("nav","ui-patterns-file-navigation",theme);rootEl.setAttribute("aria-label","File navigation");const list=document.createElement("ul");
  items.forEach(item=>{text(item?.label,"item label");const li=document.createElement("li");const b=document.createElement("button");b.type="button";b.textContent=item.label;b.addEventListener("click",()=>onSelect?.(item));li.append(b);list.append(li);});rootEl.append(list);return rootEl;
}

export function createCitation({ quote, source, href, theme, variant="quote", number=1 }={}) {
  text(quote,"quote");text(source,"source");
  if(variant==="marker"){
    const rootEl=root("div","ui-patterns-citation-marker",theme);
    const paragraph=document.createElement("p");paragraph.textContent=quote;
    const marker=document.createElement("span");marker.className="ui-patterns-citation-marker__source";marker.tabIndex=0;marker.setAttribute("role","note");
    marker.setAttribute("aria-label","Citation "+number+": "+source);
    const sup=document.createElement("sup");sup.textContent="["+number+"]";
    const details=document.createElement("span");details.textContent=source;
    marker.append(sup,document.createTextNode(" "));
    if(href){const link=document.createElement("a");link.href=safeHref(href);link.textContent=source;marker.append(link);}else marker.append(details);
    paragraph.append(marker);
    const status=document.createElement("div");status.className="ui-patterns-citation-marker__status";status.textContent="Citation marker and source attribution";
    marker.title="Source: "+source;rootEl.append(paragraph,status);return rootEl;
  }
  if(variant!=="quote")throw new RangeError("variant must be quote or marker.");
  const rootEl=root("figure","ui-patterns-citation",theme);const block=document.createElement("blockquote");block.textContent=quote;const caption=document.createElement("figcaption");
  if(href){const a=document.createElement("a");a.href=safeHref(href);a.textContent=source;caption.append(a);}else caption.textContent=source;
  rootEl.append(block,caption);return rootEl;
}

export function createNotificationCenter({ title="Notifications", theme }={}) {
  const rootEl=root("section","ui-patterns-notification-center",theme);const heading=document.createElement("h3");heading.textContent=title;const list=document.createElement("ul");rootEl.append(heading,list);
  rootEl.addNotification=message=>{text(message,"notification");const li=document.createElement("li");li.textContent=message;list.prepend(li);return li;};
  rootEl.clear=()=>list.replaceChildren();return rootEl;
}

export function createMagneticButton({ label, theme, onClick, strength=10 }={}) {
  text(label,"label");fn(onClick,"onClick");if(!Number.isFinite(strength)||strength<0||strength>24)throw new RangeError("strength must be between 0 and 24.");
  const button=root("button","ui-patterns-magnetic-button",theme);button.type="button";button.textContent=label;if(onClick)button.addEventListener("click",onClick);
  button.addEventListener("pointermove",event=>{if(typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;const r=button.getBoundingClientRect();const x=(event.clientX-r.left)/r.width-.5,y=(event.clientY-r.top)/r.height-.5;button.style.transform="translate("+x*strength+"px,"+y*strength+"px)";});
  button.addEventListener("pointerleave",()=>{button.style.transform="";});return button;
}

export function createDockNavigation({ items, theme, onSelect }={}) {
  if(!Array.isArray(items)||!items.length)throw new TypeError("items must be a non-empty array.");fn(onSelect,"onSelect");
  items.forEach(item=>text(item?.label,"item label"));
  const wrap=root("div","ui-patterns-dock-wrap",theme);
  const nav=root("nav","ui-patterns-dock",theme);nav.setAttribute("aria-label","Primary navigation");
  const label=document.createElement("p");label.className="ui-patterns-dock__label";label.setAttribute("aria-live","polite");label.textContent="Hover or focus a circle to preview its label.";
  const buttons=items.map((item,index)=>{const b=document.createElement("button");b.type="button";b.textContent=item.icon||item.label.slice(0,1).toUpperCase();b.title=item.label;b.setAttribute("aria-label",item.label);b.setAttribute("aria-current",String(Boolean(item.current)));const activate=()=>{label.textContent=item.description?item.label+" — "+item.description:item.label;buttons.forEach((other,i)=>other.setAttribute("aria-current",String(i===index)));};b.addEventListener("focus",activate);b.addEventListener("pointerenter",activate);b.addEventListener("click",()=>{activate();onSelect?.(item,index);});nav.append(b);return b;});
  nav.addEventListener("pointermove",event=>{if(event.pointerType==="touch")return;buttons.forEach(b=>{const r=b.getBoundingClientRect(),dx=event.clientX-(r.left+r.width/2);b.style.setProperty("--dock-scale",String(1+.8*Math.exp(-dx*dx/9800)));});});
  nav.addEventListener("pointerleave",()=>buttons.forEach(b=>b.style.setProperty("--dock-scale","1")));
  wrap.append(nav,label);return wrap;
}

export function createRadialMenu({ label="Open actions", items, theme }={}) {
  text(label,"label");if(!Array.isArray(items)||!items.length||items.length>8)throw new TypeError("items must contain between one and eight actions.");
  const wrap=root("div","ui-patterns-radial-menu",theme);const trigger=document.createElement("button");trigger.type="button";trigger.textContent=label;trigger.setAttribute("aria-expanded","false");const menu=document.createElement("div");menu.className="ui-patterns-radial-menu__items";menu.hidden=true;
  items.forEach(item=>{text(item?.label,"item label");if(typeof item.action!=="function")throw new TypeError("Each radial item requires an action.");const b=document.createElement("button");b.type="button";b.textContent=item.label;b.addEventListener("click",()=>{item.action();menu.hidden=true;trigger.setAttribute("aria-expanded","false");trigger.focus();});menu.append(b);});
  trigger.addEventListener("click",()=>{menu.hidden=!menu.hidden;trigger.setAttribute("aria-expanded",String(!menu.hidden));});wrap.append(trigger,menu);return wrap;
}

export function createToolbar({ items, selectedIndex=0, theme, label="Toolbar", onSelect }={}) {
  text(label,"label");if(!Array.isArray(items)||!items.length)throw new TypeError("items must be a non-empty array.");fn(onSelect,"onSelect");
  const entries=items.map(item=>typeof item==="string"?{label:item}:item);
  entries.forEach(item=>text(item?.label,"item label"));
  if(!Number.isInteger(selectedIndex)||selectedIndex<0||selectedIndex>=entries.length)throw new RangeError("selectedIndex out of range.");
  const wrap=root("div","ui-patterns-toolbar",theme);wrap.setAttribute("aria-label",label);
  let selected=selectedIndex,open=false;
  const draw=()=>{
    wrap.replaceChildren();
    entries.forEach((item,index)=>{
      if(!open&&index!==selected)return;
      const button=document.createElement("button");button.type="button";button.textContent=item.label;
      button.setAttribute("aria-pressed",String(index===selected));
      if(index===selected)button.classList.add("ui-patterns-toolbar__selected");
      button.addEventListener("click",()=>{
        if(index===selected){open=!open;draw();wrap.querySelector(".ui-patterns-toolbar__selected")?.focus();return;}
        selected=index;open=false;draw();item.action?.();onSelect?.(item,index);wrap.querySelector(".ui-patterns-toolbar__selected")?.focus();
      });
      wrap.append(button);
    });
    wrap.setAttribute("data-expanded",String(open));
  };
  draw();wrap.expand=()=>{open=true;draw();};wrap.collapse=()=>{open=false;draw();};return wrap;
}

export function createMegaMenu({ label="Explore", sections, theme }={}) {
  text(label,"label");if(!Array.isArray(sections)||!sections.length)throw new TypeError("sections must be a non-empty array.");
  const wrap=root("div","ui-patterns-mega-menu",theme);const trigger=document.createElement("button");trigger.type="button";trigger.textContent=label;trigger.setAttribute("aria-expanded","false");const panel=document.createElement("div");panel.className="ui-patterns-mega-menu__panel";panel.hidden=true;
  sections.forEach(section=>{text(section?.title,"section title");const group=document.createElement("section");const h=document.createElement("h3");h.textContent=section.title;group.append(h);(section.items||[]).forEach(item=>{text(item?.label,"link label");const a=document.createElement("a");a.href=safeHref(item.href);a.textContent=item.label;group.append(a);});panel.append(group);});
  trigger.addEventListener("click",()=>{panel.hidden=!panel.hidden;trigger.setAttribute("aria-expanded",String(!panel.hidden));});wrap.append(trigger,panel);return wrap;
}

export function createContextMenu({ label="More options", items, theme }={}) {
  text(label,"label");if(!Array.isArray(items)||!items.length)throw new TypeError("items must be a non-empty array.");
  const wrap=root("div","ui-patterns-context-menu",theme);const trigger=document.createElement("button");trigger.type="button";trigger.textContent=label;trigger.setAttribute("aria-expanded","false");const menu=document.createElement("div");menu.setAttribute("role","menu");menu.hidden=true;
  items.forEach(item=>{text(item?.label,"item label");if(typeof item.action!=="function")throw new TypeError("Each context item requires an action.");const b=document.createElement("button");b.type="button";b.textContent=item.label;b.setAttribute("role","menuitem");b.addEventListener("click",()=>{item.action();menu.hidden=true;trigger.setAttribute("aria-expanded","false");});menu.append(b);});
  trigger.addEventListener("contextmenu",event=>{event.preventDefault();menu.hidden=false;trigger.setAttribute("aria-expanded","true");});trigger.addEventListener("click",()=>{menu.hidden=!menu.hidden;trigger.setAttribute("aria-expanded",String(!menu.hidden));});wrap.addEventListener("keydown",event=>{if(event.key==="Escape"){menu.hidden=true;trigger.setAttribute("aria-expanded","false");trigger.focus();}});wrap.append(trigger,menu);return wrap;
}

export function createCompareSlider({ beforeSrc, afterSrc, beforeLabel="Before", afterLabel="After", value=50, theme }={}) {
  if((beforeSrc&&!afterSrc)||(!beforeSrc&&afterSrc))throw new TypeError("beforeSrc and afterSrc must be provided together.");
  if(!beforeSrc&&(!beforeLabel||!afterLabel))throw new TypeError("beforeLabel and afterLabel are required for text comparisons.");
  if(!Number.isFinite(value)||value<0||value>100)throw new RangeError("value must be between 0 and 100.");
  const wrap=root("div","ui-patterns-compare",theme);
  const before=beforeSrc?document.createElement("img"):document.createElement("div");
  if(beforeSrc){before.src=safeHref(beforeSrc);before.alt=beforeLabel;}else{before.className="ui-patterns-compare__before";before.textContent=beforeLabel;}
  const after=afterSrc?document.createElement("img"):document.createElement("div");
  if(afterSrc){after.src=safeHref(afterSrc);after.alt=afterLabel;}else{after.className="ui-patterns-compare__label";after.textContent=afterLabel;}
  const layer=document.createElement("div");layer.className="ui-patterns-compare__after";layer.append(after);
  const range=document.createElement("input");range.type="range";range.min="0";range.max="100";range.value=String(value);range.setAttribute("aria-label","Comparison position");
  const update=()=>layer.style.clipPath="inset(0 0 0 "+range.value+"%)";
  range.addEventListener("input",update);wrap.append(before,layer,range);update();return wrap;
}

export function createFlipCard({ front="✦", back="Hello World!", theme, label }={}) {
  text(front,"front");text(back,"back");
  const button=root("button","ui-patterns-flip-card",theme);
  button.type="button";
  button.setAttribute("aria-pressed","false");
  button.setAttribute("aria-label",label||"Show "+back);
  const inner=document.createElement("span");inner.className="ui-patterns-flip-card__inner";
  const frontEl=document.createElement("span");frontEl.className="ui-patterns-flip-card__front";
  const graphic=document.createElement("span");graphic.className="ui-patterns-flip-card__graphic";graphic.setAttribute("aria-hidden","true");graphic.textContent=front;
  frontEl.append(graphic);
  const backEl=document.createElement("span");backEl.className="ui-patterns-flip-card__back";
  const message=document.createElement("strong");message.textContent=back;backEl.append(message);
  inner.append(frontEl,backEl);button.append(inner);
  button.addEventListener("click",()=>{
    const flipped=button.getAttribute("aria-pressed")!=="true";
    button.setAttribute("aria-pressed",String(flipped));
    button.setAttribute("aria-label",flipped?"Show the symbol":"Show "+back);
  });
  return button;
}

export function createInlineValidation({ label, value="", validator, theme, onValidChange }={}) {
  text(label,"label");if(typeof validator!=="function")throw new TypeError("validator must be a function.");fn(onValidChange,"onValidChange");
  const wrap=root("label","ui-patterns-inline-validation",theme);const caption=document.createElement("span");caption.textContent=label;const input=document.createElement("input");input.value=value;input.setAttribute("aria-label",label);const message=document.createElement("output");message.setAttribute("aria-live","polite");
  input.addEventListener("input",()=>{const result=validator(input.value);const valid=result===true;input.setAttribute("aria-invalid",String(!valid));message.textContent=valid?"Looks good":typeof result==="string"?result:"Please check this value.";onValidChange?.(valid,input.value);});
  wrap.append(caption,input,message);wrap.control=input;return wrap;
}


/** Staggered column reveal between labelled content sections. */
export function createColumnFadeTransition({ sections, initialIndex=0, theme, onChange }={}) {
  if(!Array.isArray(sections)||sections.length<2) throw new TypeError("sections must contain at least two entries.");
  fn(onChange,"onChange");
  sections.forEach((s,i)=>{text(s?.label||"Section "+(i+1),"section label");text(s?.title,"section title");text(s?.description,"section description");});
  if(!Number.isInteger(initialIndex)||initialIndex<0||initialIndex>=sections.length) throw new RangeError("initialIndex out of range.");
  const wrap=root("section","ui-patterns-columnfade",theme);
  const nav=document.createElement("div");nav.className="ui-patterns-columnfade__nav";nav.setAttribute("role","group");nav.setAttribute("aria-label","Choose a section");
  const stage=document.createElement("div");stage.className="ui-patterns-columnfade__stage";
  const content=document.createElement("div");content.className="ui-patterns-columnfade__content";
  const columns=document.createElement("div");columns.className="ui-patterns-columnfade__columns";columns.setAttribute("aria-hidden","true");
  for(let i=0;i<12;i++){const col=document.createElement("span");col.className="ui-patterns-columnfade__column";col.style.setProperty("--column-index",String(i));columns.append(col);}
  stage.append(content,columns);
  let index=initialIndex;
  const buttons=sections.map((section,i)=>{const b=document.createElement("button");b.type="button";b.textContent=section.label||"Section "+(i+1);b.setAttribute("aria-pressed",String(i===index));b.addEventListener("click",()=>show(i));nav.append(b);return b;});
  function paint(){const section=sections[index];content.replaceChildren();const h=document.createElement("h3");h.textContent=section.title;const p=document.createElement("p");p.textContent=section.description;content.append(h,p);buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));}
  function show(next){if(next===index)return;index=next;stage.classList.remove("is-changing");void stage.offsetWidth;paint();stage.classList.add("is-changing");stage.addEventListener("animationend",event=>{if(event.target===columns.lastElementChild)stage.classList.remove("is-changing");});onChange?.(index,sections[index]);}
  paint();wrap.append(nav,stage);wrap.goTo=show;return wrap;
}

/** Pointer-proximity typography with a keyboard-safe static fallback. */
export function createProximityType({ text: value="Closer", theme }={}) {
  text(value,"text");
  const wrap=root("div","ui-patterns-proximity-type",theme);
  wrap.setAttribute("aria-label",value);
  wrap.style.fontSize="4rem";
  const letters=[...value].map(letter=>{
    const span=document.createElement("span");
    span.className="ui-patterns-proximity-type__letter";
    span.textContent=letter===" "?"\u00a0":letter;
    span.setAttribute("aria-hidden","true");
    span.style.fontWeight="300";
    wrap.append(span);
    return span;
  });
  wrap.addEventListener("pointermove",event=>{
    letters.forEach(el=>{
      const r=el.getBoundingClientRect();
      el.style.fontWeight=String(800-Math.min(500,Math.abs(event.clientX-r.x-r.width/2)*5));
    });
  });
  return wrap;
}

/** Expanding search pill that becomes an input on activation. */
export function createMorphingSearch({ placeholder="Search…", label="Open search", theme, onSearch }={}) {
  text(placeholder,"placeholder");fn(onSearch,"onSearch");
  const wrap=root("div","ui-patterns-morph-search",theme);
  const open=document.createElement("button");open.type="button";open.className="ui-patterns-morph-search__open";open.setAttribute("aria-label",label);open.textContent="⌕";
  const input=document.createElement("input");input.type="search";input.placeholder=placeholder;input.setAttribute("aria-label",placeholder);input.tabIndex=-1;input.hidden=true;
  const close=document.createElement("button");close.type="button";close.className="ui-patterns-morph-search__close";close.setAttribute("aria-label","Close search");close.textContent="×";close.hidden=true;
  const setOpen=value=>{wrap.dataset.open=String(value);input.hidden=!value;input.tabIndex=value?0:-1;close.hidden=!value;open.hidden=value;if(value)input.focus();else{input.value="";open.focus();}};
  open.addEventListener("click",()=>setOpen(true));close.addEventListener("click",()=>setOpen(false));
  input.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();setOpen(false);}else if(event.key==="Enter"){event.preventDefault();onSearch?.(input.value.trim());}});
  wrap.append(open,input,close);wrap.open=()=>setOpen(true);wrap.close=()=>setOpen(false);return wrap;
}

/** A primary action that expands into a compact feedback form. */
export function createButtonForm({ label="Feedback", placeholder="What felt odd?", submitLabel="Send", cancelLabel="Cancel", theme, onSubmit }={}) {
  text(label,"label");text(placeholder,"placeholder");fn(onSubmit,"onSubmit");
  const wrap=root("div","ui-patterns-button-form",theme);
  const trigger=document.createElement("button");trigger.type="button";trigger.className="ui-patterns-button-form__trigger";trigger.textContent=label;
  const form=document.createElement("div");form.className="ui-patterns-button-form__panel";form.hidden=true;
  const field=document.createElement("input");field.type="text";field.placeholder=placeholder;field.setAttribute("aria-label",placeholder);
  const actions=document.createElement("div");actions.className="ui-patterns-button-form__actions";
  const cancel=document.createElement("button");cancel.type="button";cancel.textContent=cancelLabel;
  const submit=document.createElement("button");submit.type="button";submit.textContent=submitLabel;submit.className="ui-patterns-button-form__submit";
  const status=document.createElement("p");status.className="ui-patterns-button-form__status";status.setAttribute("role","status");status.setAttribute("aria-live","polite");status.hidden=true;
  actions.append(cancel,submit);form.append(field,actions);
  const reset=()=>{form.hidden=true;trigger.hidden=false;field.value="";status.hidden=true;status.textContent="";trigger.focus();};
  trigger.addEventListener("click",()=>{trigger.hidden=true;form.hidden=false;field.focus();});
  cancel.addEventListener("click",reset);
  submit.addEventListener("click",()=>{const value=field.value.trim();onSubmit?.(value);form.hidden=true;status.hidden=false;status.textContent="Thanks (demo, nothing is sent)";});
  wrap.append(trigger,form,status);return wrap;
}

/** Compact application sidebar with a live content preview. */
export function createSidebarNavigation({ items, activeIndex=0, theme, onChange }={}) {
  if(!Array.isArray(items)||!items.length)throw new TypeError("items must be a non-empty array.");
  fn(onChange,"onChange");
  items.forEach((item,i)=>{text(item?.label,"item label");text(item?.description||item?.content||item.label,"item description");});
  if(!Number.isInteger(activeIndex)||activeIndex<0||activeIndex>=items.length)throw new RangeError("activeIndex out of range.");
  const wrap=root("div","ui-patterns-sidebar-navigation",theme);
  const nav=document.createElement("nav");nav.setAttribute("aria-label","Application sections");
  const preview=document.createElement("section");preview.className="ui-patterns-sidebar-navigation__preview";preview.setAttribute("aria-live","polite");
  const buttons=items.map((item,i)=>{const b=document.createElement("button");b.type="button";b.textContent=item.label;b.setAttribute("aria-current",i===activeIndex?"page":"false");b.addEventListener("click",()=>select(i));nav.append(b);return b;});
  function select(i,notify=true){activeIndex=i;buttons.forEach((b,j)=>b.setAttribute("aria-current",j===i?"page":"false"));preview.replaceChildren();const h=document.createElement("h3");h.textContent=items[i].title||items[i].label;const p=document.createElement("p");p.textContent=items[i].description||items[i].content||items[i].label;preview.append(h,p);if(notify)onChange?.(items[i],i);}
  select(activeIndex,false);wrap.append(nav,preview);return wrap;
}

/** Three-dimensional category ring with pointer drag, arrows, dots, and keys. */
export function createSpatialCarousel({ items, initialIndex=0, label="Explore categories", theme, onChange }={}) {
  if(!Array.isArray(items)||items.length<3)throw new TypeError("items must contain at least three entries.");
  fn(onChange,"onChange");items.forEach((item,i)=>{text(item?.title||item?.label,"item title");});
  if(!Number.isInteger(initialIndex)||initialIndex<0||initialIndex>=items.length)throw new RangeError("initialIndex out of range.");
  const wrap=root("section","ui-patterns-spatial-carousel",theme);wrap.setAttribute("aria-label",label);
  const head=document.createElement("header");head.className="ui-patterns-spatial-carousel__head";
  const heading=document.createElement("div");const kicker=document.createElement("small");kicker.textContent="DISCOVER";const h=document.createElement("h3");h.textContent=label;heading.append(kicker,h);
  const count=document.createElement("output");count.className="ui-patterns-spatial-carousel__index";head.append(heading,count);
  const stage=document.createElement("div");stage.className="ui-patterns-spatial-carousel__stage";stage.tabIndex=0;stage.setAttribute("role","group");stage.setAttribute("aria-label","Use arrow keys to browse categories");
  const perspective=document.createElement("div");perspective.className="ui-patterns-spatial-carousel__perspective";
  const track=document.createElement("div");track.className="ui-patterns-spatial-carousel__track";perspective.append(track);stage.append(perspective);
  const foot=document.createElement("footer");foot.className="ui-patterns-spatial-carousel__foot";
  const current=document.createElement("div");current.className="ui-patterns-spatial-carousel__current";
  const currentIndex=document.createElement("b");const currentTitle=document.createElement("span");current.append(currentIndex,currentTitle);
  const controls=document.createElement("div");controls.className="ui-patterns-spatial-carousel__controls";
  const prev=document.createElement("button");prev.type="button";prev.textContent="‹";prev.setAttribute("aria-label","Previous category");
  const next=document.createElement("button");next.type="button";next.textContent="›";next.setAttribute("aria-label","Next category");
  controls.append(prev,next);foot.append(current,controls);
  const dots=document.createElement("div");dots.className="ui-patterns-spatial-carousel__dots";dots.setAttribute("role","group");dots.setAttribute("aria-label","Choose category");
  let index=initialIndex,startX=null;
  const cards=items.map((item,i)=>{const card=document.createElement("button");card.type="button";card.className="ui-patterns-spatial-carousel__card";card.dataset.tone=item.tone||["wine","cream","gold","sage","plum"][i%5];const top=document.createElement("span");top.className="ui-patterns-spatial-carousel__card-top";top.textContent=item.kicker||String(i+1).padStart(2,"0");const symbol=document.createElement("span");symbol.className="ui-patterns-spatial-carousel__symbol";symbol.textContent=item.symbol||"✦";const bottom=document.createElement("span");bottom.className="ui-patterns-spatial-carousel__card-bottom";const title=document.createElement("strong");title.textContent=item.title||item.label;const desc=document.createElement("small");desc.textContent=item.description||"";bottom.append(title,desc);card.append(top,symbol,bottom);card.addEventListener("click",()=>go(i));track.append(card);const dot=document.createElement("button");dot.type="button";dot.className="ui-patterns-spatial-carousel__dot";dot.setAttribute("aria-label","Show "+(item.title||item.label));dot.addEventListener("click",()=>go(i));dots.append(dot);return card;});
  function render(notify=false){const step=360/items.length;cards.forEach((card,i)=>{const offset=((i-index+items.length)%items.length);const signed=offset>items.length/2?offset-items.length:offset;card.style.transform="rotateY("+(signed*step)+"deg) translateZ(175px)";card.setAttribute("aria-current",String(i===index));});count.textContent=String(index+1).padStart(2,"0")+" / "+String(items.length).padStart(2,"0");currentIndex.textContent=String(index+1).padStart(2,"0");currentTitle.textContent=items[index].title||items[index].label;[...dots.children].forEach((dot,i)=>dot.setAttribute("aria-current",String(i===index)));if(notify)onChange?.(items[index],index);}
  function go(i){index=(i+items.length)%items.length;render(true);}
  prev.addEventListener("click",()=>go(index-1));next.addEventListener("click",()=>go(index+1));
  stage.addEventListener("keydown",event=>{if(event.key==="ArrowLeft"){event.preventDefault();go(index-1);}else if(event.key==="ArrowRight"){event.preventDefault();go(index+1);}else if(event.key==="Home"){event.preventDefault();go(0);}else if(event.key==="End"){event.preventDefault();go(items.length-1);}});
  stage.addEventListener("pointerdown",event=>{startX=event.clientX;stage.setPointerCapture?.(event.pointerId);});
  stage.addEventListener("pointerup",event=>{if(startX===null)return;const delta=event.clientX-startX;if(Math.abs(delta)>35)go(index+(delta<0?1:-1));startX=null;});
  stage.addEventListener("pointercancel",()=>{startX=null;});
  wrap.append(head,stage,foot,dots);render();wrap.goTo=go;return wrap;
}

/** Month-grid date picker with previous/next month navigation. */
export function createCalendar({ value, min, max, theme, onChange, label="Choose a date" }={}) {
  fn(onChange,"onChange");
  const initial=value?new Date(value+"T12:00:00"):new Date();
  if(Number.isNaN(initial.getTime()))throw new TypeError("value must be a valid date string.");
  const minDate=min?new Date(min+"T00:00:00"):null,maxDate=max?new Date(max+"T23:59:59"):null;
  const wrap=root("section","ui-patterns-calendar",theme);wrap.setAttribute("aria-label",label);
  const head=document.createElement("header");head.className="ui-patterns-calendar__head";
  const prev=document.createElement("button");prev.type="button";prev.textContent="‹";prev.setAttribute("aria-label","Previous month");
  const title=document.createElement("strong");const next=document.createElement("button");next.type="button";next.textContent="›";next.setAttribute("aria-label","Next month");head.append(prev,title,next);
  const grid=document.createElement("div");grid.className="ui-patterns-calendar__grid";grid.setAttribute("role","grid");
  const note=document.createElement("p");note.className="ui-patterns-calendar__note";note.setAttribute("aria-live","polite");
  let year=initial.getFullYear(),month=initial.getMonth(),selected=new Date(initial.getFullYear(),initial.getMonth(),initial.getDate());
  const fmt=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  function render(){title.textContent=new Intl.DateTimeFormat(undefined,{month:"long",year:"numeric"}).format(new Date(year,month,1));grid.replaceChildren();["M","T","W","T","F","S","S"].forEach(day=>{const el=document.createElement("span");el.textContent=day;el.setAttribute("role","columnheader");grid.append(el);});const first=(new Date(year,month,1).getDay()+6)%7;const days=new Date(year,month+1,0).getDate();for(let i=0;i<first;i++){const blank=document.createElement("span");blank.setAttribute("aria-hidden","true");grid.append(blank);}for(let day=1;day<=days;day++){const date=new Date(year,month,day),key=fmt(date),b=document.createElement("button");b.type="button";b.textContent=String(day);b.setAttribute("role","gridcell");b.setAttribute("aria-pressed",String(Boolean(selected&&fmt(selected)===key)));b.disabled=Boolean((minDate&&date<minDate)||(maxDate&&date>maxDate));b.addEventListener("click",()=>{selected=date;note.textContent="Selected · "+fmt(date);render();onChange?.(fmt(date),new Date(date));});grid.append(b);}note.textContent=selected?"Selected · "+fmt(selected):"Select a date";}
  prev.addEventListener("click",()=>{month--;if(month<0){month=11;year--;}render();});next.addEventListener("click",()=>{month++;if(month>11){month=0;year++;}render();});
  wrap.append(head,grid,note);render();wrap.setValue=date=>{const d=new Date(date+"T12:00:00");if(Number.isNaN(d.getTime()))throw new TypeError("date must be valid.");selected=d;year=d.getFullYear();month=d.getMonth();render();};return wrap;
}


/** Gooey animated segmented selector with an accessible button group. */
export function createGooeySegmentedControl({ options, value, label="Choose a view", theme, onChange }={}) {
  if(!Array.isArray(options)||options.length<2||options.some(option=>typeof option!=="string"||!option.trim()))throw new TypeError("options must contain at least two non-empty strings.");
  fn(onChange,"onChange");
  const wrap=root("div","ui-patterns-gooey-segmented",theme);wrap.setAttribute("role","group");wrap.setAttribute("aria-label",label);
  const track=document.createElement("div");track.className="ui-patterns-gooey-segmented__track";
  const blobs=document.createElement("span");blobs.className="ui-patterns-gooey-segmented__blobs";const blobA=document.createElement("i"),blobB=document.createElement("i");blobs.append(blobA,blobB);
  const buttons=options.map((option,i)=>{const b=document.createElement("button");b.type="button";b.textContent=option;b.setAttribute("aria-pressed",String(option===value||(!value&&i===0)));b.addEventListener("click",()=>select(i));track.append(b);return b;});
  let selected=Math.max(0,options.indexOf(value));let settle=null;
  function geometry(index,expanded=false){const b=buttons[index],width=b.offsetWidth*(expanded?1.32:1);return {left:b.offsetLeft-(width-b.offsetWidth)/2,width};}
  function position(){const g=geometry(selected);for(const blob of [blobA,blobB]){blob.style.transition="none";blob.style.left=g.left+"px";blob.style.width=g.width+"px";}void track.offsetWidth;for(const blob of [blobA,blobB])blob.style.removeProperty("transition");}
  function select(index){if(!Number.isInteger(index)||index<0||index>=options.length)throw new RangeError("segment index out of range.");if(index===selected)return;selected=index;wrap.value=options[index];buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));const wide=geometry(index,true),final=geometry(index);blobA.style.left=wide.left+"px";blobA.style.width=wide.width+"px";if(settle!==null)clearTimeout(settle);settle=setTimeout(()=>{blobB.style.left=final.left+"px";blobB.style.width=final.width+"px";blobA.style.left=final.left+"px";blobA.style.width=final.width+"px";onChange?.(options[index]);},175);}
  track.append(blobs);wrap.append(track);if(typeof ResizeObserver!=="undefined"){const observer=new ResizeObserver(position);observer.observe(track);wrap.destroy=()=>observer.disconnect();}else if(typeof window!=="undefined")window.addEventListener("resize",position);
  requestAnimationFrame(position);wrap.value=options[selected];wrap.setValue=select;return wrap;
}


/** Compact hamburger navigation with an explicit expanded state. */
export function createHamburgerNavigation({ items, label="Open navigation", theme, onSelect }={}) {
  if(!Array.isArray(items)||!items.length)throw new TypeError("items must be a non-empty array.");fn(onSelect,"onSelect");
  items.forEach(item=>{text(item?.label,"navigation item label");if(item.href)safeHref(item.href);});
  const wrap=root("div","ui-patterns-hamburger-navigation",theme);
  const trigger=document.createElement("button");trigger.type="button";trigger.className="ui-patterns-hamburger-navigation__trigger";trigger.setAttribute("aria-expanded","false");trigger.setAttribute("aria-label",label);trigger.innerHTML="☰ <span>Menu</span>";
  const nav=document.createElement("nav");nav.className="ui-patterns-hamburger-navigation__panel";nav.hidden=true;nav.setAttribute("aria-label","Primary navigation");
  const status=document.createElement("small");status.className="ui-patterns-hamburger-navigation__status";status.setAttribute("aria-live","polite");status.textContent="Menu closed";
  const close=()=>{nav.hidden=true;trigger.setAttribute("aria-expanded","false");status.textContent="Menu closed";};
  trigger.addEventListener("click",()=>{const expanded=trigger.getAttribute("aria-expanded")!=="true";nav.hidden=!expanded;trigger.setAttribute("aria-expanded",String(expanded));status.textContent=expanded?"Menu open":"Menu closed";if(expanded)nav.querySelector("a,button")?.focus();});
  items.forEach((item,index)=>{
    const link=item.href?document.createElement("a"):document.createElement("button");
    if(link instanceof HTMLButtonElement)link.type="button";
    if(item.href)link.href=item.href;
    link.textContent=item.label;
    link.addEventListener("click",event=>{
      if(item.href)event.preventDefault();
      status.textContent=item.label+" selected";
      onSelect?.(item,index);close();status.textContent=item.label+" selected";trigger.focus();
    });
    nav.append(link);
  });
  wrap.addEventListener("keydown",event=>{if(event.key==="Escape"&&!nav.hidden){close();trigger.focus();}});
  wrap.append(trigger,nav,status);return wrap;
}

/** Native confirmation dialog with separate confirm and cancel outcomes. */
export function createConfirmationDialog({ title="Confirm action", message, confirmLabel="Confirm", cancelLabel="Cancel", theme, onConfirm, onCancel }={}) {
  text(title,"title");text(message,"message");fn(onConfirm,"onConfirm");fn(onCancel,"onCancel");
  const dialog=root("dialog","ui-patterns-confirmation-dialog",theme);
  const heading=document.createElement("h2");heading.textContent=title;
  const body=document.createElement("p");body.textContent=message;
  const actions=document.createElement("div");actions.className="ui-patterns-confirmation-dialog__actions";
  const cancel=document.createElement("button");cancel.type="button";cancel.textContent=cancelLabel;
  const confirm=document.createElement("button");confirm.type="button";confirm.textContent=confirmLabel;confirm.dataset.uiVariant="primary";
  cancel.addEventListener("click",()=>{dialog.close("cancel");onCancel?.();});
  confirm.addEventListener("click",()=>{dialog.close("confirm");onConfirm?.();});
  dialog.addEventListener("cancel",()=>onCancel?.());
  dialog.addEventListener("click",event=>{if(event.target===dialog&&dialog.open){dialog.close("cancel");onCancel?.();}});
  actions.append(cancel,confirm);dialog.append(heading,body,actions);
  dialog.openDialog=()=>{if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");};
  return dialog;
}

/** Native anchored popover using the browser top layer where supported. */
let anchoredPopoverId=0;
export function createAnchoredPopover({ triggerLabel="Details", content, theme, label="Additional information" }={}) {
  text(triggerLabel,"triggerLabel");
  const wrap=root("div","ui-patterns-anchored-popover",theme);
  const id="vengrath-popover-"+(++anchoredPopoverId);
  const trigger=document.createElement("button");trigger.type="button";trigger.textContent=triggerLabel;trigger.setAttribute("aria-label",triggerLabel);
  const panel=document.createElement("div");panel.className="ui-patterns-anchored-popover__panel";panel.id=id;panel.setAttribute("popover","auto");panel.setAttribute("aria-label",label);
  if(content instanceof Node)panel.append(content);else panel.textContent=String(content??"");
  trigger.setAttribute("popovertarget",id);
  if(typeof CSS!=="undefined"&&CSS.supports?.("position-area","bottom")){trigger.style.setProperty("anchor-name","--"+id);panel.style.setProperty("position-anchor","--"+id);panel.style.setProperty("position-area","bottom");panel.style.margin="8px";panel.style.inset="auto";}
  if(typeof panel.showPopover!=="function"){panel.hidden=true;trigger.removeAttribute("popovertarget");trigger.addEventListener("click",()=>{panel.hidden=!panel.hidden;trigger.setAttribute("aria-expanded",String(!panel.hidden));});document.addEventListener("pointerdown",event=>{if(!wrap.contains(event.target))panel.hidden=true;});}
  wrap.append(trigger,panel);return wrap;
}
