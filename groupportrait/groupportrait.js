const $=id=>document.getElementById(id);
const grid=$("portrait-grid");
const search=$("search");
const filters={campaign:$("campaign-filter"),race:$("race-filter"),class:$("class-filter"),art:$("art-filter")};
const state={characters:[],artwork:new Map(),cards:new Map(),selected:null,sort:"chronology"};
const safe=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const valuesOf=value=>(Array.isArray(value)?value:[value]).filter(value=>typeof value==="string"&&value.trim()).map(value=>value.trim());
function idNumber(character){const match=String(character.id||"").match(/(\d+)$/);return match?Number(match[1]):Number.MAX_SAFE_INTEGER}
function fillSelect(select,values,label){const current=select.value;select.replaceChildren(new Option(label,""));for(const value of [...new Set(values)].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"})))select.add(new Option(value,value));if([...select.options].some(option=>option.value===current))select.value=current}
function createCard(character,index){
  const card=document.createElement("button");card.type="button";card.className="portrait-card";card.dataset.id=character.id;card.setAttribute("aria-pressed","false");card.setAttribute("aria-label",character.character+" — open details");
  const art=document.createElement("span");art.className="portrait-art";
  if(state.artwork.get(character.id)===false){
    card.classList.add("is-missing");
    art.innerHTML='<span class="missing-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="17" height="16" rx="1.5"/><circle cx="9" cy="10" r="1.6"/><path d="m5 18 5-5 3 3 2-2 4 4"/></svg>ARTWORK MISSING</span>';
    card.insertAdjacentHTML("beforeend",'<span class="missing-flag">MISSING</span>');
  }else{
    const image=document.createElement("img");image.alt="";image.loading=index<24?"eager":"lazy";image.decoding="async";image.fetchPriority=index<12?"high":"auto";image.src="/core/chibi/"+encodeURIComponent(character.id)+".webp";
    image.addEventListener("load",()=>card.classList.add("is-loaded"),{once:true});
    image.addEventListener("error",()=>{card.classList.add("is-missing");state.artwork.set(character.id,false);art.innerHTML='<span class="missing-mark">ARTWORK UNAVAILABLE</span>';card.insertAdjacentHTML("beforeend",'<span class="missing-flag">MISSING</span>');updateStats()},{once:true});
    art.append(image);
  }
  card.append(art);
  const name=document.createElement("span");name.className="portrait-name";name.textContent=character.character||character.id;card.append(name);
  const id=document.createElement("span");id.className="portrait-id";id.textContent=character.id;card.append(id);
  card.addEventListener("click",()=>selectCharacter(character,card));
  return card;
}
function updateStats(){
  const total=state.characters.length;const ready=[...state.artwork.values()].filter(Boolean).length;const missing=[...state.artwork.values()].filter(value=>value===false).length;
  $("total-count").textContent=total;$("art-count").textContent=ready;$("missing-count").textContent=missing;
}
function matches(character){
  const query=search.value.trim().toLocaleLowerCase();
  if(query){const haystack=[character.character,character.player,character.id,...valuesOf(character.campaigns),...valuesOf(character.classes),character.race].filter(Boolean).join(" ").toLocaleLowerCase();if(!haystack.includes(query))return false}
  if(filters.campaign.value&&!valuesOf(character.campaigns).includes(filters.campaign.value))return false;
  if(filters.race.value&&character.race!==filters.race.value)return false;
  if(filters.class.value&&!valuesOf(character.classes).includes(filters.class.value))return false;
  if(filters.art.value==="ready"&&state.artwork.get(character.id)!==true)return false;
  if(filters.art.value==="missing"&&state.artwork.get(character.id)!==false)return false;
  return true;
}
function sortedCharacters(){
  const list=state.characters.filter(matches);const mode=$("sort").value;
  const textSort=(a,b,key)=>String(a[key]||"").localeCompare(String(b[key]||""),undefined,{sensitivity:"base",numeric:true});
  if(mode==="name")list.sort((a,b)=>textSort(a,b,"character"));
  else if(mode==="player")list.sort((a,b)=>textSort(a,b,"player")||textSort(a,b,"character"));
  else if(mode==="race")list.sort((a,b)=>textSort(a,b,"race")||textSort(a,b,"character"));
  else if(mode==="class")list.sort((a,b)=>textSort({...a,classes:valuesOf(a.classes).join(", ")},{...b,classes:valuesOf(b.classes).join(", ")},"classes")||textSort(a,b,"character"));
  else list.sort((a,b)=>idNumber(a)-idNumber(b));
  return list;
}
function render(){
  const list=sortedCharacters();const fragment=document.createDocumentFragment();
  for(const character of list){const card=state.cards.get(character.id);fragment.append(card)}
  grid.replaceChildren(fragment);
  $("result-count").textContent=list.length+" OF "+state.characters.length+" CHARACTERS";
  $("view-label").textContent=filters.art.value==="missing"?"AWAITING ARTWORK":filters.art.value==="ready"?"ILLUSTRATED CHARACTERS":"THE FULL ROSTER";
  $("empty-state").hidden=list.length!==0;
  grid.hidden=list.length===0;
  for(const card of grid.children)card.setAttribute("aria-pressed",card.dataset.id===state.selected?"true":"false");
}
function selectCharacter(character,card){
  state.selected=character.id;
  $("inspector-name").textContent=character.character||character.id;
  $("inspector-player").textContent=character.player?"Played by "+character.player:"";
  const image=$("inspector-image");const art=$("inspector").querySelector(".inspector-art");image.alt=character.character||"";
  image.onload=()=>art.classList.remove("no-image");image.onerror=()=>art.classList.add("no-image");
  image.src="/core/chibi/"+encodeURIComponent(character.id)+".webp";
  const meta=[["PLAYER",character.player],["CAMPAIGN",valuesOf(character.campaigns).join(", ")],["RACE",character.race],["CLASS",valuesOf(character.classes).join(" / ")],["STATUS",character.status],["ID",character.id]].filter(([,value])=>value);
  $("inspector-meta").innerHTML=meta.map(([label,value])=>'<div><dt>'+safe(label)+'</dt><dd>'+safe(value)+'</dd></div>').join("");
  $("dossier-link").href="/hof/?character="+encodeURIComponent(character.id);
  $("inspector").setAttribute("aria-hidden","false");document.querySelector(".gallery-layout").classList.add("has-selection");
  renderSelection();
}
function renderSelection(){for(const card of grid.children)card.setAttribute("aria-pressed",card.dataset.id===state.selected?"true":"false")}
function closeInspector(){state.selected=null;$("inspector").setAttribute("aria-hidden","true");document.querySelector(".gallery-layout").classList.remove("has-selection");renderSelection()}
function reset(){search.value="";Object.values(filters).forEach(select=>select.value="");$("sort").value="chronology";closeInspector();render()}
async function init(){
  try{
    const [response,manifestResponse]=await Promise.all([
      fetch("/core/data/characters.json",{cache:"force-cache"}),
      fetch("./artwork-manifest.json",{cache:"force-cache"})
    ]);
    if(!response.ok||!manifestResponse.ok)throw new Error("Character data unavailable");
    const [data,manifest]=await Promise.all([response.json(),manifestResponse.json()]);
    const available=new Set(manifest);
    state.characters=[...new Map(data.filter(item=>item&&item.id).map(item=>[item.id,item])).values()];
    state.characters.forEach((character,index)=>{
      state.artwork.set(character.id,available.has(character.id));
      state.cards.set(character.id,createCard(character,index));
    });
    updateStats();
    fillSelect(filters.campaign,state.characters.flatMap(item=>valuesOf(item.campaigns)),"All campaigns");
    fillSelect(filters.race,state.characters.map(item=>item.race).filter(Boolean),"All races");
    fillSelect(filters.class,state.characters.flatMap(item=>valuesOf(item.classes)),"All classes");
    $("total-count").textContent=state.characters.length;
    // Create stable roster slots immediately. Image requests are lazy and do not
    // determine layout, so failed or late artwork never shifts another character.
    const fragment=document.createDocumentFragment();
    state.characters.forEach(character=>fragment.append(state.cards.get(character.id)));
    grid.replaceChildren(fragment);grid.setAttribute("aria-busy","false");
    $("result-count").textContent=state.characters.length+" CHARACTERS · ARTWORK LOADS ON DEMAND";
    render();
  }catch(error){grid.setAttribute("aria-busy","false");$("result-count").textContent="COULD NOT LOAD THE CHARACTER ROSTER";$("footer-status").textContent="DATA UNAVAILABLE";$("empty-state").hidden=false;$("empty-state").querySelector("p").textContent="The character database could not be reached. Reload the page to try again."}
}
let searchFrame=0;search.addEventListener("input",()=>{cancelAnimationFrame(searchFrame);searchFrame=requestAnimationFrame(render)});
Object.values(filters).forEach(select=>select.addEventListener("change",render));
$("sort").addEventListener("change",render);$("reset").addEventListener("click",reset);$("empty-reset").addEventListener("click",reset);$("inspector-close").addEventListener("click",closeInspector);
document.addEventListener("keydown",event=>{if(event.key==="/"&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){event.preventDefault();search.focus()}if(event.key==="Escape")closeInspector()});
$("dossier-link").addEventListener("click",event=>{event.preventDefault();if(!state.selected)return;$("dossier-frame").src=event.currentTarget.href;$("dossier-dialog").showModal()});
$("dossier-close").addEventListener("click",()=>{$("dossier-dialog").close();$("dossier-frame").removeAttribute("src")});
$("dossier-dialog").addEventListener("click",event=>{if(event.target===$("dossier-dialog")){$("dossier-dialog").close();$("dossier-frame").removeAttribute("src")}});
init();
