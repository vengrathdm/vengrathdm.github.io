import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const STORAGE_KEY="closely-coupleapp-v1";
const themes={pink:"PINK POP",blue:"BLUE HOUR",yellow:"SUNSHINE",dark:"AFTER DARK"};
const $=id=>document.getElementById(id);
const escapeHTML=(v="")=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const initials=n=>(n?.trim()?.[0]||"?").toUpperCase();
const dateLabel=()=>new Intl.DateTimeFormat(undefined,{weekday:"long",month:"long",day:"numeric"}).format(new Date()).toUpperCase();
const relativeDate=iso=>new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}).format(new Date(iso));
const readState=()=>{try{return JSON.parse(localStorage.getItem(STORAGE_KEY))||{}}catch{return {}}};
let state={yourName:"You",theirName:"Jess",messages:[],pairId:null,userId:null,online:false,...readState()};
let selectedTheme="pink",toastTimer,supabase=null,realtimeChannel=null;
const cfg=window.COUPLEAPP_CONFIG||{};
const configured=cfg.SUPABASE_URL?.startsWith("https://")&&!cfg.SUPABASE_URL.includes("YOUR-PROJECT")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("YOUR_");
if(configured)supabase=createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const save=()=>localStorage.setItem(STORAGE_KEY,JSON.stringify({...state,messages:state.online?[]:state.messages}));
function toast(m){const el=$("toast");el.textContent=m;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
function openModal(id){$(id).hidden=false;document.body.style.overflow="hidden"}
function closeModal(id){$(id).hidden=true;document.body.style.overflow=""}
function setConnection(label,ok=false){$("connection-status").querySelector("span").textContent=label;$("connection-status").classList.toggle("connected",ok)}
function render(){
  $("date-label").textContent=dateLabel()+" · YOUR LITTLE CORNER OF THE INTERNET";
  $("avatar-a").textContent=initials(state.yourName);$("avatar-b").textContent=initials(state.theirName);
  $("greeting").textContent=state.pairId?"A little space for "+state.yourName+" & "+state.theirName+".":"A tiny space for the things that make someone's day.";
  $("pair-banner").querySelector("strong").textContent=state.pairId?"You're connected. Just the two of you.":"Make this your shared space";
  $("pair-banner").querySelector("span").textContent=state.pairId?"Your messages sync across both devices.":"Connect two devices to send little requests both ways.";
  $("pair-button").textContent=state.pairId?"Pair settings →":"Connect →";
  $("message-count").textContent=String(state.messages.length).padStart(2,"0");
  const list=$("message-list");
  if(!state.messages.length){list.innerHTML='<div class="empty-state"><div class="empty-heart">♡</div><h3>It\'s quiet in here.</h3><p>Send the first little note. Someone\'s day might get better.</p></div>';return}
  list.innerHTML=[...state.messages].sort((a,b)=>new Date(b.created_at||b.createdAt)-new Date(a.created_at||a.createdAt)).map(m=>{
    const mine=m.sender_id?m.sender_id===state.userId:m.sender==="me";
    const from=mine?state.yourName:state.theirName,to=mine?state.theirName:state.yourName;
    return `<article class="message-card ${escapeHTML(m.theme)}"><div class="card-top"><span class="sender-chip"><span class="sender-dot">${escapeHTML(initials(from))}</span> ${escapeHTML(from)}</span><span class="card-date">${escapeHTML(relativeDate(m.created_at||m.createdAt))}</span></div><h3>${escapeHTML(m.title)}</h3><div class="appreciation">♥ ${escapeHTML(to)} will appreciate this</div><p>${escapeHTML(m.body)}</p><div class="card-bottom"><span>${mine?"SENT WITH LOVE":"FOR YOU"}</span><span>♥</span></div></article>`;
  }).join("");
}
function updatePreview(){
  $("theme-name").textContent=themes[selectedTheme];$("live-preview").className="live-preview "+selectedTheme;
  $("preview-recipient").textContent=state.theirName;$("preview-from").textContent="FROM "+state.yourName.toUpperCase()+" · JUST NOW";
  $("preview-title").textContent=$("message-title").value.trim()||"YOUR LITTLE NOTE";$("preview-body").textContent=$("message-body").value.trim()||"The details go here...";
}
async function ensureAuth(){
  if(!supabase)return false;
  const {data:{session},error}=await supabase.auth.getSession();if(error)throw error;
  if(!session){const {error:signError}=await supabase.auth.signInAnonymously();if(signError)throw signError}
  const {data:{user}}=await supabase.auth.getUser();state.userId=user.id;return true;
}
async function loadPair(){
  if(!supabase||!state.userId)return;
  const {data:mine,error}=await supabase.from("pair_members").select("pair_id,user_id,display_name").eq("user_id",state.userId).maybeSingle();
  if(error)throw error;
  if(!mine){state.pairId=null;state.online=true;state.messages=[];setConnection("NOT PAIRED",false);save();render();return}
  const {data:members,error:membersError}=await supabase.from("pair_members").select("user_id,display_name").eq("pair_id",mine.pair_id);
  if(membersError)throw membersError;
  const other=members.find(x=>x.user_id!==state.userId);
  state.pairId=mine.pair_id;state.yourName=mine.display_name;state.theirName=other?.display_name||"Your person";state.online=true;
  const {data:messages,error:messageError}=await supabase.from("messages").select("*").eq("pair_id",state.pairId).order("created_at",{ascending:false}).limit(100);
  if(messageError)throw messageError;
  state.messages=messages||[];save();render();setConnection("LIVE SYNC",true);
  if(realtimeChannel)await supabase.removeChannel(realtimeChannel);
  realtimeChannel=supabase.channel("pair-"+state.pairId)
    .on("postgres_changes",{event:"INSERT",schema:"public",table:"messages",filter:"pair_id=eq."+state.pairId},payload=>{
      if(!state.messages.some(m=>m.id===payload.new.id)){state.messages.unshift(payload.new);save();render();if(payload.new.sender_id!==state.userId)toast("A little note from "+state.theirName+".")}
    })
    .subscribe((status,error)=>{
      console.info("Message realtime status:",status,error||"");
      if(status==="SUBSCRIBED")setConnection("LIVE SYNC",true);
      else if(status==="CHANNEL_ERROR"||status==="TIMED_OUT")setConnection("RECONNECTING",false);
    });
}
async function syncMessages(){
  if(!supabase||!state.online||!state.pairId||document.visibilityState==="hidden")return;
  const {data,error}=await supabase.from("messages").select("*").eq("pair_id",state.pairId).order("created_at",{ascending:false}).limit(100);
  if(error){console.warn("Message sync failed",error);return}
  const known=new Set(state.messages.map(m=>m.id));
  const incoming=(data||[]).filter(m=>!known.has(m.id));
  if(incoming.length){state.messages=[...(data||[])];save();render()}
}
async function initBackend(){
  if(!supabase){setConnection("SETUP NEEDED");$("settings-note").textContent="Add your Supabase project URL and anon key in config.js, then run the SQL migration. Local preview mode is active.";render();return}
  try{setConnection("CONNECTING");await ensureAuth();await loadPair()}
  catch(e){console.error(e);setConnection("BACKEND ERROR");toast("Backend setup: "+(e.message||"check Supabase configuration"))}
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")syncMessages()});
  window.addEventListener("focus",syncMessages);
  window.setInterval(syncMessages,12000);
}
async function createInvite(displayName){
  const {data,error}=await supabase.rpc("create_pair_invite",{p_display_name:displayName});if(error)throw error;
  state.yourName=displayName;state.pairId=data.pair_id;state.pairCode=data.invite_code;save();
  $("invite-code").textContent=data.invite_code;$("invite-result").hidden=false;
  await loadPair();$("invite-result").hidden=false;$("invite-code").textContent=data.invite_code;
}
async function joinInvite(displayName,code){
  const {data,error}=await supabase.rpc("join_pair_by_code",{p_code:code,p_display_name:displayName});if(error)throw error;
  state.yourName=displayName;state.pairId=data.pair_id;state.pairCode=null;save();await loadPair();closeModal("pair-modal");toast("You're connected. Say hello.");
}
async function enablePush(){
  if(!supabase||!state.userId||!state.pairId)throw new Error("Connect your shared space first.");
  if(!("serviceWorker"in navigator)||!("PushManager"in window))throw new Error("Push notifications are not supported by this browser.");
  if(!cfg.VAPID_PUBLIC_KEY||cfg.VAPID_PUBLIC_KEY.includes("YOUR_"))throw new Error("Add the VAPID public key to config.js first.");
  const permission=await Notification.requestPermission();if(permission!=="granted")throw new Error("Notification permission was not granted.");
  const registration=await navigator.serviceWorker.ready;
  const key=Uint8Array.from(atob(cfg.VAPID_PUBLIC_KEY.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
  const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  const json=subscription.toJSON();
  const {error}=await supabase.from("push_subscriptions").upsert({user_id:state.userId,endpoint:json.endpoint,subscription:json,updated_at:new Date().toISOString()},{onConflict:"endpoint"});
  if(error)throw error;toast("Push notifications enabled.");closeModal("settings-modal");
}
$("new-message-button").addEventListener("click",()=>{ $("message-form").reset();selectedTheme="pink";document.querySelectorAll(".theme-choice").forEach(b=>b.classList.toggle("active",b.dataset.theme==="pink"));updatePreview();openModal("message-modal")});
$("pair-button").addEventListener("click",()=>{ $("your-name").value=state.yourName==="You"?"":state.yourName;$("their-name").value=state.theirName;$("invite-result").hidden=!state.pairCode;$("invite-code").textContent=state.pairCode||"";openModal("pair-modal")});
$("settings-button").addEventListener("click",()=>{$("settings-your-name").value=state.yourName;$("settings-their-name").value=state.theirName;$("unpair-button").hidden=!(state.online&&state.pairId);openModal("settings-modal")});
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(backdrop=>backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeModal(backdrop.id)}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".modal-backdrop:not([hidden])").forEach(m=>closeModal(m.id))});
document.querySelectorAll(".theme-choice").forEach(b=>b.addEventListener("click",()=>{selectedTheme=b.dataset.theme;document.querySelectorAll(".theme-choice").forEach(x=>x.classList.toggle("active",x===b));updatePreview()}));
$("message-title").addEventListener("input",updatePreview);$("message-body").addEventListener("input",updatePreview);
$("message-form").addEventListener("submit",async e=>{
  e.preventDefault();const title=$("message-title").value.trim(),body=$("message-body").value.trim();if(!title||!body)return;
  try{
    if(state.online&&state.pairId){
      const {data,error}=await supabase.from("messages").insert({pair_id:state.pairId,sender_id:state.userId,title,body,theme:selectedTheme}).select().single();if(error)throw error;
      if(!state.messages.some(m=>m.id===data.id)){state.messages.unshift(data);render()}
      const {data:pushResult,error:pushError}=await supabase.functions.invoke("send-web-push",{body:{message_id:data.id}});
      if(pushError)console.warn("Push dispatch failed",pushError);
      else if(!pushResult?.sent)console.info("No push subscription found for the other member. They need to enable push notifications on their device.");
    }else if(!configured){state.messages.push({id:crypto.randomUUID(),title,body,theme:selectedTheme,sender:"me",createdAt:new Date().toISOString()});save();render()}
    else throw new Error("Pair your account before sending a shared message.");
    closeModal("message-modal");toast("Your note is on the board.");
  }catch(err){toast(err.message||"Could not send message.")}
});
$("pair-form").addEventListener("submit",async e=>{
  e.preventDefault();const name=$("your-name").value.trim();if(!name)return;
  if(!supabase){state.yourName=name;state.theirName=$("their-name").value.trim()||"Jess";state.pairCode="LOCAL-"+Math.random().toString(36).slice(2,7).toUpperCase();save();$("invite-code").textContent=state.pairCode;$("invite-result").hidden=false;render();toast("Preview only — configure Supabase for real pairing.");return}
  try{await ensureAuth();await createInvite(name);toast("Invite code created. Share it with your person.")}catch(err){toast(err.message||"Could not create invite")}
});
$("join-form").addEventListener("submit",async e=>{
  e.preventDefault();const name=$("join-name").value.trim();const code=$("join-code").value.trim();if(!name||!code)return;
  if(!supabase){toast("Configure Supabase to join a real shared space.");return}
  try{await ensureAuth();await joinInvite(name,code)}catch(err){toast(err.message||"Could not join this pair")}
});
$("copy-code").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(state.pairCode);toast("Code copied.")}catch{toast("Select and copy the code manually.")}});
$("save-settings").addEventListener("click",()=>{if(state.online){toast("Names are managed by your shared membership. To change them, reconnect with a new profile.");closeModal("settings-modal");return}state.yourName=$("settings-your-name").value.trim()||"You";state.theirName=$("settings-their-name").value.trim()||"Jess";save();render();closeModal("settings-modal");toast("Settings saved.")});
$("clear-demo").addEventListener("click",()=>{if(!confirm("Delete local preview data from this browser?"))return;localStorage.removeItem(STORAGE_KEY);state={yourName:"You",theirName:"Jess",messages:[]};save();render();closeModal("settings-modal");toast("Local preview data cleared.")});
$("unpair-button").addEventListener("click",async()=>{if(!supabase||!state.online||!state.pairId)return;if(!confirm("Unpair from this shared space? You will lose access to its messages. The other person keeps the space and its history, and can invite someone new."))return;const button=$("unpair-button");button.disabled=true;try{const {error}=await supabase.rpc("leave_pair");if(error)throw error;if(realtimeChannel){await supabase.removeChannel(realtimeChannel);realtimeChannel=null}state.pairId=null;state.pairCode=null;state.theirName="Jess";state.messages=[];save();render();setConnection("NOT PAIRED",false);closeModal("settings-modal");toast("You have been unpaired.")}catch(e){toast(e.message||"Could not unpair")}finally{button.disabled=false}});
$("enable-push").addEventListener("click",async()=>{try{await enablePush()}catch(e){toast(e.message||"Could not enable push")}});
if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(console.warn);
render();initBackend();
