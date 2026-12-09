const STORAGE_KEY = "closely-coupleapp-v1";
const themes = {pink:"PINK POP",blue:"BLUE HOUR",yellow:"SUNSHINE",dark:"AFTER DARK"};
const $ = (id) => document.getElementById(id);
const readState = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { return {}; } };
let state = { yourName:"You", theirName:"Jess", messages:[], ...readState() };
let selectedTheme = "pink";
let toastTimer;
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
const escapeHTML = (value="") => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const initials = (name) => (name.trim()[0] || "?").toUpperCase();
const dateLabel = () => new Intl.DateTimeFormat(undefined,{weekday:"long",month:"long",day:"numeric"}).format(new Date()).toUpperCase();
const relativeDate = (iso) => { const d = new Date(iso); return new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}).format(d); };
function toast(message){ const el=$("toast"); el.textContent=message; el.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),2400); }
function openModal(id){ $(id).hidden=false; document.body.style.overflow="hidden"; }
function closeModal(id){ $(id).hidden=true; document.body.style.overflow=""; }
function render(){
  $("date-label").textContent=dateLabel()+" · YOUR LITTLE CORNER OF THE INTERNET";
  $("avatar-a").textContent=initials(state.yourName); $("avatar-b").textContent=initials(state.theirName);
  $("greeting").textContent=state.pairCode ? "A little space for "+state.yourName+" & "+state.theirName+"." : "A tiny space for the things that make someone's day.";
  $("pair-banner").querySelector("strong").textContent=state.pairCode ? "Your shared space is ready (preview)" : "Make this your shared space";
  $("pair-banner").querySelector("span").textContent=state.pairCode ? "Preview pairing code: "+state.pairCode : "Connect two devices to send little requests both ways.";
  $("pair-button").textContent=state.pairCode?"View code →":"Connect →";
  $("message-count").textContent=String(state.messages.length).padStart(2,"0");
  const list=$("message-list");
  if(!state.messages.length){ list.innerHTML='<div class="empty-state"><div class="empty-heart">♡</div><h3>It's quiet in here.</h3><p>Send the first little note. Someone's day might get better.</p></div>'; return; }
  list.innerHTML=[...state.messages].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).map((m)=>{ const mine=m.sender==="me"; const from=mine?state.yourName:state.theirName; const to=mine?state.theirName:state.yourName; return `<article class="message-card ${themes[m.theme]?"":"pink"} ${escapeHTML(m.theme)}"><div class="card-top"><span class="sender-chip"><span class="sender-dot">${escapeHTML(initials(from))}</span> ${escapeHTML(from)}</span><span class="card-date">${escapeHTML(relativeDate(m.createdAt))}</span></div><h3>${escapeHTML(m.title)}</h3><div class="appreciation">♥ ${escapeHTML(to)} will appreciate this</div><p>${escapeHTML(m.body)}</p><div class="card-bottom"><span>${mine?"SENT WITH LOVE":"FOR YOU"}</span><span>♥</span></div></article>`; }).join("");
}
function updatePreview(){
  $("theme-name").textContent=themes[selectedTheme];
  const preview=$("live-preview"); preview.className="live-preview "+selectedTheme;
  $("preview-recipient").textContent=state.theirName;
  $("preview-from").textContent="FROM "+state.yourName.toUpperCase()+" · JUST NOW";
  $("preview-title").textContent=$("message-title").value.trim()||"YOUR LITTLE NOTE";
  $("preview-body").textContent=$("message-body").value.trim()||"The details go here...";
}
$("new-message-button").addEventListener("click",()=>{ $("message-form").reset(); selectedTheme="pink"; document.querySelectorAll(".theme-choice").forEach(b=>b.classList.toggle("active",b.dataset.theme==="pink")); updatePreview(); openModal("message-modal"); });
$("pair-button").addEventListener("click",()=>{ $("your-name").value=state.yourName==="You"?"":state.yourName; $("their-name").value=state.theirName; $("invite-result").hidden=!state.pairCode; $("invite-code").textContent=state.pairCode||""; openModal("pair-modal"); });
$("settings-button").addEventListener("click",()=>{ $("settings-your-name").value=state.yourName; $("settings-their-name").value=state.theirName; openModal("settings-modal"); });
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(backdrop=>backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeModal(backdrop.id)}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".modal-backdrop:not([hidden])").forEach(m=>closeModal(m.id));});
document.querySelectorAll(".theme-choice").forEach(b=>b.addEventListener("click",()=>{selectedTheme=b.dataset.theme;document.querySelectorAll(".theme-choice").forEach(x=>x.classList.toggle("active",x===b));updatePreview();}));
$("message-title").addEventListener("input",updatePreview); $("message-body").addEventListener("input",updatePreview);
$("message-form").addEventListener("submit",e=>{e.preventDefault();const title=$("message-title").value.trim(),body=$("message-body").value.trim();if(!title||!body)return;state.messages.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),title,body,theme:selectedTheme,sender:"me",createdAt:new Date().toISOString()});save();render();closeModal("message-modal");toast("Your note is on the board.");});
$("pair-form").addEventListener("submit",e=>{e.preventDefault();const a=$("your-name").value.trim(),b=$("their-name").value.trim();if(!a||!b)return;state.yourName=a;state.theirName=b;state.pairCode=Array.from(crypto.getRandomValues(new Uint8Array(4)),x=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x%32]).join("").match(/.{1,4}/g).join("-");save();$("invite-code").textContent=state.pairCode;$("invite-result").hidden=false;render();toast("Preview invite created on this device.");});
$("copy-code").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(state.pairCode);toast("Code copied.");}catch{toast("Select and copy the code manually.");}});
$("save-settings").addEventListener("click",()=>{state.yourName=$("settings-your-name").value.trim()||"You";state.theirName=$("settings-their-name").value.trim()||"Jess";save();render();closeModal("settings-modal");toast("Settings saved.");});
$("clear-demo").addEventListener("click",()=>{if(!confirm("Delete the messages and pairing preview stored in this browser?"))return;localStorage.removeItem(STORAGE_KEY);state={yourName:"You",theirName:"Jess",messages:[]};save();render();closeModal("settings-modal");toast("Local preview data cleared.");});
if("serviceWorker" in navigator && location.protocol!=="file:"){navigator.serviceWorker.register("./sw.js").catch(()=>{});}
render();
