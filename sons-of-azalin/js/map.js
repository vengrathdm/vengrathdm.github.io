(() => {
  'use strict';

/* INTERACTIVE DARKON MAP — Leaflet CRS.Simple */
let darkonMapInstance=null, darkonMapPromise=null;
function initDarkonMap(navigate){
  if(darkonMapInstance){requestAnimationFrame(()=>darkonMapInstance.invalidateSize());return Promise.resolve();}
  if(darkonMapPromise)return darkonMapPromise;
  darkonMapPromise=(async()=>{
    if(!window.L)throw new Error("Leaflet nie został załadowany.");
    const dataUrl="../sons-of-azalin2/data/map-data.json";
    const imageUrl="../sons-of-azalin2/res/graphics/darkon-map.png";
    const response=await fetch(dataUrl);
    if(!response.ok)throw new Error("Nie udało się pobrać danych mapy: "+response.status);
    const data=await response.json();
    const imageSize=await new Promise(resolve=>{
      const img=new Image();
      img.onload=()=>resolve([img.naturalHeight||data.bounds.height,img.naturalWidth||data.bounds.width]);
      img.onerror=()=>resolve([data.bounds.height,data.bounds.width]);
      img.src=imageUrl;
    });
    const bounds=[[0,0],imageSize];
    const map=L.map("darkonMap",{crs:L.CRS.Simple,minZoom:-1.5,maxZoom:1.5,zoomSnap:.1,zoomDelta:.35,attributionControl:false,maxBounds:[[-160,-220],[imageSize[0]+160,imageSize[1]+220]],maxBoundsViscosity:.85});
    darkonMapInstance=map;
    L.imageOverlay(imageUrl,bounds).addTo(map);
    const regions=L.layerGroup(),trail=L.layerGroup(),locations=L.layerGroup();
    (data.regions||[]).forEach(region=>{
      L.polygon(region.coords,{color:region.color,weight:1.5,opacity:.72,fillColor:region.color,fillOpacity:.14,dashArray:"6 5"})
       .bindTooltip(region.name,{sticky:true,className:"darkon-tooltip",direction:"top"})
       .on("click",()=>updateMapInspector({name:region.name,category:"Terytorium Darkonu",description:region.description,sessions:[]},navigate))
       .addTo(regions);
    });
    if(Array.isArray(data.trail)&&data.trail.length>1)L.polyline(data.trail,{color:"#e3bc6e",weight:2.5,opacity:.85,dashArray:"8 8"}).addTo(trail);
    let selectedPin=null;
    (data.locations||[]).forEach((loc,index)=>{
      const icon=L.divIcon({className:"darkon-pin darkon-pin--"+(loc.tone||"gold"),html:'<span class="darkon-pin__core"></span>',iconSize:[22,22],iconAnchor:[11,11]});
      const pin=L.marker(loc.coords,{icon,title:loc.name}).bindTooltip(loc.name,{direction:"top",offset:[0,-10],className:"darkon-tooltip"});
      pin.on("click",()=>{
        if(selectedPin)selectedPin.classList.remove("is-selected");
        const node=pin.getElement();if(node){node.classList.add("is-selected");selectedPin=node;}
        updateMapInspector(loc,navigate);
      }).addTo(locations);
      if(index===0)updateMapInspector(loc,navigate);
    });
    regions.addTo(map);trail.addTo(map);locations.addTo(map);
    const layerGroups={regions,trail,locations};
    document.querySelectorAll(".brass-plaque[data-layer]").forEach(button=>{
      button.addEventListener("click",()=>{
        const group=layerGroups[button.dataset.layer];if(!group)return;
        if(map.hasLayer(group)){map.removeLayer(group);button.classList.remove("is-active");button.setAttribute("aria-pressed","false");}
        else{group.addTo(map);button.classList.add("is-active");button.setAttribute("aria-pressed","true");}
      });
    });
    document.getElementById("mapResetView").addEventListener("click",()=>map.fitBounds(bounds,{padding:[4,4]}));
    map.fitBounds(bounds,{padding:[4,4]});
    requestAnimationFrame(()=>map.invalidateSize());
  })().catch(error=>{
    if(darkonMapInstance){
      darkonMapInstance.remove();
      darkonMapInstance=null;
    }
    darkonMapPromise=null;
    console.error("Nie udało się uruchomić mapy Darkonu:",error);
  });
  return darkonMapPromise;
}
function updateMapInspector(loc,navigate){
  document.getElementById("mapLocTitle").textContent=loc.name;
  document.getElementById("mapLocCategory").textContent=loc.category;
  document.getElementById("mapLocDesc").textContent=loc.description;
  const wrap=document.getElementById("mapLocSessions");wrap.replaceChildren();
  (loc.sessions||[]).forEach(number=>{
    const button=document.createElement("button");button.type="button";button.className="map-session-chip";button.textContent="Sesja "+number+" →";
    button.addEventListener("click",()=>{navigate("kronika");setTimeout(()=>{const entry=[...document.querySelectorAll("#chron details")].find(item=>item.textContent.includes("Sesja "+number));if(entry){entry.open=true;entry.scrollIntoView({behavior:"smooth",block:"center"});}},950);});
    wrap.append(button);
  });
}
 
  window.SoaDarkonMap = Object.freeze({ init: initDarkonMap });
})();
