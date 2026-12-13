const registryUrl = "/core/data/site-pages.json";
const palette = {active:"#d8b979", realms:"#6c9eae", gothic:"#a18ab7", homebrew:"#c47b62", archive:"#879c7b", tools:"#d5a85f", hidden:"#b77a82"};
const $ = (id) => document.getElementById(id);
const state = { pages: [], routes: [], selected: null, filter: "all", query: "", includeHidden: false, zoom: 1 };

function splitLabel(value, max=17) {
  const words = value.split(/\s+/); const lines=[]; let line="";
  for (const word of words) { const next=line ? line+" "+word : word; if(next.length>max && line){lines.push(line);line=word;}else line=next; }
  if(line) lines.push(line);
  if(lines.length>2) { lines[1]=lines.slice(1).join(" "); lines.length=2; if(lines[1].length>max+5) lines[1]=lines[1].slice(0,max+2)+"…"; }
  return lines;
}
function buildRoutes(pages) {
  const campaigns=pages.filter(p=>p.type==="campaign");
  const active=campaigns.filter(p=>p.tags?.includes("Aktywna"));
  const hidden=campaigns.filter(p=>p.visibility!=="public" && !p.tags?.includes("Aktywna"));
  const remaining=campaigns.filter(p=>!active.includes(p)&&!hidden.includes(p));
  const realms=remaining.filter(p=>p.tags?.includes("Forgotten Realms")||p.tags?.includes("Wizards of the Coast"));
  const gothic=remaining.filter(p=>p.tags?.includes("Ravenloft")||p.tags?.includes("Planescape")||p.tags?.includes("Call of Cthulhu"));
  const used=new Set([...active,...hidden,...realms,...gothic]);
  const homebrew=remaining.filter(p=>!used.has(p));
  const routes=[];
  const add=(id,name,color,items,code)=>{if(items.length)routes.push({id,name,color,items,code});};
  add("active","ACTIVE CAMPAIGNS",palette.active,active,"A");
  add("realms","FORGOTTEN REALMS",palette.realms,realms,"B");
  add("gothic","DARK WORLDS",palette.gothic,gothic,"C");
  for(let i=0;i<homebrew.length;i+=12)add("homebrew-"+i,"HOMEbrew / THIRD-PARTY",palette.homebrew,homebrew.slice(i,i+12),"D"+(i/12+1));
  add("archive","LORE & ARCHIVES",palette.archive,pages.filter(p=>p.type==="archive"||p.type==="wiki"),"E");
  add("tools","TOOLS & UTILITIES",palette.tools,pages.filter(p=>p.type==="tool"),"F");
  if(hidden.length)add("hidden","IN PREPARATION",palette.hidden,hidden,"G");
  return routes;
}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function visiblePages(){return state.pages.filter(p=>state.includeHidden||p.visibility==="public");}
function currentRoutes(){return buildRoutes(visiblePages());}
function renderFilters(){
  const el=$("filters");el.innerHTML="";
  const all=document.createElement("button");all.className="filter"+(state.filter==="all"?" active":"");all.textContent="ALL LINES";all.dataset.filter="all";el.append(all);
  state.routes.forEach(r=>{const b=document.createElement("button");b.className="filter"+(state.filter===r.id?" active":"");b.textContent=r.name;b.dataset.filter=r.id;el.append(b);});
}
function renderMap(){
  const routes=currentRoutes();state.routes=routes;renderFilters();
  const maxItems=Math.max(1,...routes.map(r=>r.items.length));const width=Math.max(920,260+maxItems*116);const rowH=142;const height=routes.length*rowH+105;
  const svg=$("map");svg.setAttribute("viewBox",`0 0 ${width} ${height}`);svg.setAttribute("width",width);svg.setAttribute("height",height);
  const defs=`<defs><filter id="glow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  let markup=defs;
  routes.forEach((route,ri)=>{
    const y=76+ri*rowH;const endX=210+Math.max(1,route.items.length-1)*116+70;
    markup+=`<g class="route-group" data-route="${route.id}"><text class="route-code" x="18" y="${y-9}">${route.code}</text><text class="route-label" x="18" y="${y+9}">${escapeHtml(route.name)}</text><path class="route-track" d="M 190 ${y} H ${endX}" stroke="${route.color}"/><circle class="route-end" cx="190" cy="${y}" r="5" stroke="${route.color}"/><circle class="route-end" cx="${endX}" cy="${y}" r="5" stroke="${route.color}"/>`;
    route.items.forEach((p,i)=>{
      const x=250+i*116;const above=i%2===0;const labelY=y+(above?-25:36);const lines=splitLabel(p.title);const index=String(i+1).padStart(2,"0");
      const label=lines.map((line,j)=>`<tspan x="${x}" dy="${j===0?0:12}">${escapeHtml(line)}</tspan>`).join("");
      const isSelected=state.selected?.id===p.id;
      markup+=`<g class="station${isSelected?" selected":""}" data-id="${escapeHtml(p.id)}" data-route="${route.id}" tabindex="0" role="button" aria-label="${escapeHtml(p.title)}"><circle class="node-ring" cx="${x}" cy="${y}" r="8" style="--route:${route.color}"/><circle class="node-core" cx="${x}" cy="${y}" r="2.4"/><text class="station-index" x="${x}" y="${y+20}">${index}</text><text class="station-label" x="${x}" y="${labelY}">${label}</text><title>${escapeHtml(p.title)}</title></g>`;
    });
    markup+="</g>";
  });
  svg.innerHTML=markup;
  $("page-count").textContent=visiblePages().length;$("route-count").textContent=routes.length;
  $("map-canvas").style.width=(width*state.zoom+40)+"px";$("map-canvas").style.height=(height*state.zoom+40)+"px";
  svg.style.width=(width*state.zoom)+"px";svg.style.height=(height*state.zoom)+"px";
  applyFilters();
}
function applyFilters(){
  const q=state.query.toLocaleLowerCase();
  document.querySelectorAll(".station").forEach(node=>{
    const p=state.pages.find(x=>x.id===node.dataset.id);if(!p)return;
    const matches=(!q||[p.title,p.id,...(p.tags||[])].join(" ").toLocaleLowerCase().includes(q));
    const routeMatch=state.filter==="all"||node.dataset.route===state.filter;
    node.classList.toggle("filtered-out",!matches||!routeMatch);
  });
  document.querySelectorAll(".route-group").forEach(g=>g.classList.toggle("dimmed",state.filter!=="all"&&g.dataset.route!==state.filter));
}
function selectStation(id){
  const p=state.pages.find(x=>x.id===id);if(!p)return;state.selected=p;
  const route=state.routes.find(r=>r.items.some(x=>x.id===id));
  $("panel-empty").hidden=true;$("panel-detail").hidden=false;
  $("station-number").textContent=(route?.code||"—")+" / "+String(route?.items.findIndex(x=>x.id===id)+1).padStart(2,"0");
  $("panel-line").style.background=route?.color||palette.active;
  $("panel-type").textContent=(p.type||"destination")+" / "+(p.visibility==="public"?"PUBLIC":"HIDDEN");
  $("panel-title").textContent=p.title;
  const descriptions={campaign:"A campaign destination in the Vengrath collection. Follow this line to explore its world, sessions and supporting material.",wiki:"A reference stop for lore, worldbuilding and campaign knowledge.",archive:"A preserved collection from the Vengrath archive.",tool:"A standalone instrument in the Vengrath toolkit."};
  $("panel-description").textContent=descriptions[p.type]||"A destination in the Vengrath network.";
  $("panel-tags").innerHTML=(p.tags||[]).map(t=>`<span class="tag">${escapeHtml(t)}</span>`).join("");
  $("panel-open").href=p.url;$("panel-coordinate").textContent="NODE "+p.id.toUpperCase().slice(0,18);
  document.querySelectorAll(".station").forEach(n=>n.classList.toggle("selected",n.dataset.id===id));
}
$("filters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;state.filter=b.dataset.filter;renderFilters();applyFilters();});
$("search").addEventListener("input",e=>{state.query=e.target.value;applyFilters();});
$("show-hidden").addEventListener("change",e=>{state.includeHidden=e.target.checked;state.selected=null;$("panel-empty").hidden=false;$("panel-detail").hidden=true;renderMap();});
$("map").addEventListener("click",e=>{const node=e.target.closest(".station");if(node&&!node.classList.contains("filtered-out"))selectStation(node.dataset.id);});
$("map").addEventListener("keydown",e=>{const node=e.target.closest(".station");if(node&&(e.key==="Enter"||e.key===" ")){e.preventDefault();selectStation(node.dataset.id);}});
function setZoom(next){state.zoom=Math.max(.65,Math.min(1.6,next));renderMap();}
$("zoom-in").addEventListener("click",()=>setZoom(state.zoom+.15));$("zoom-out").addEventListener("click",()=>setZoom(state.zoom-.15));$("zoom-reset").addEventListener("click",()=>setZoom(1));
async function init(){
  try{
    const response=await fetch(registryUrl,{cache:"no-cache"});if(!response.ok)throw new Error("Could not load the site registry");
    state.pages=await response.json();renderMap();
    $("updated").textContent="REGISTRY LOADED / "+new Date().toLocaleDateString("en-GB");
  }catch(error){$("map").innerHTML='<text class="no-results" x="40" y="70">Unable to load the Vengrath page registry.</text>';$("page-count").textContent="—";$("route-count").textContent="—";console.error(error);}
}
init();