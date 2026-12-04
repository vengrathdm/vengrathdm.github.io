import './style.css';

const $ = (s) => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 10);
const state = {
  title: 'My first visual novel', nodes: [], scenes: [], characters: [], assets: [],
  selectedNode: null, selectedScene: null, previewNode: null, dirty: false
};
const fileData = new Map();
const escapeHtml = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(msg) { const el=$('#toast'); el.textContent=msg; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'),2300); }
function changed(){state.dirty=true;$('#save-status').textContent='Unsaved changes';render();}
function node(id){return state.nodes.find(n=>n.id===id);}
function scene(id){return state.scenes.find(n=>n.id===id);}
function character(id){return state.characters.find(n=>n.id===id);}
function render(){
  $('#project-name').textContent=state.title;
  $('#node-count').textContent=state.nodes.length+' nodes';
  $('#node-list').innerHTML=state.nodes.map((n,i)=>`<article class="story-node ${state.selectedNode===n.id?'selected':''}" data-node="${n.id}"><div class="node-index">${i+1}</div><div class="node-main"><div class="node-type">${n.type==='choice'?'PLAYER CHOICE':n.type==='end'?'ENDING':'DIALOGUE'}</div><strong>${escapeHtml(character(n.characterId)?.name||n.speaker||'Narrator')}</strong><p>${escapeHtml(n.text||'Write your dialogue…')}</p>${n.characterId?'<small>'+escapeHtml(n.mood||'neutral')+' expression · character assigned</small>':''}${n.type==='choice'?'<small>'+n.options.length+' options</small>':''}</div><span class="node-arrow">›</span></article>`).join('') || '<div class="empty-state">Your story is empty. Add a dialogue node to begin.</div>';
  document.querySelectorAll('[data-node]').forEach(el=>el.addEventListener('click',()=>{state.selectedNode=el.dataset.node;render();}));
  renderNodeEditor(); renderScenes(); renderCharacters(); renderAssets();
}
function renderNodeEditor() {
  const n = node(state.selectedNode);
  const box = $('#node-editor');
  if (!n) {
    box.className = 'editor-empty';
    box.textContent = 'Select a story node to edit its dialogue and connections.';
    return;
  }

  n.options ||= [];
  const destinations = state.nodes.filter(item => item.id !== n.id);
  const destinationOptions = destinations.map(item =>
    `<option value="${item.id}">${escapeHtml((item.text || item.type).slice(0, 42))}</option>`
  ).join('');
  const characterOptions = state.characters.map(c =>
    `<option value="${c.id}">${escapeHtml(c.name)}</option>`
  ).join('');
  const imageOptions = state.assets.filter(a => a.kind === 'image').map(a =>
    `<option value="${a.id}">${escapeHtml(a.name)}</option>`
  ).join('');

  box.className = 'node-form';
  box.innerHTML = `
    <label>Node type
      <select id="edit-type">
        <option value="dialogue">Dialogue</option>
        <option value="choice">Player choice</option>
        <option value="end">Ending</option>
      </select>
    </label>
    <div class="form-section-title">Dialogue</div>
    <label>Speaker / narrator
      <input id="edit-speaker" value="${escapeHtml(n.speaker || 'Narrator')}" placeholder="Narrator or character name">
    </label>
    <label>Dialogue text
      <textarea id="edit-text" rows="5" placeholder="Write what happens…">${escapeHtml(n.text || '')}</textarea>
    </label>
    <div class="form-section-title">Character on screen</div>
    <label>Character
      <select id="edit-character"><option value="">No character / narration</option>${characterOptions}</select>
    </label>
    <label>Expression / mood
      <select id="edit-mood">
        <option value="neutral">Neutral</option><option value="happy">Happy</option>
        <option value="sad">Sad</option><option value="angry">Angry</option>
        <option value="surprised">Surprised</option><option value="shy">Shy</option>
        <option value="worried">Worried</option>
      </select>
    </label>
    <label>Character image for this line
      <select id="edit-sprite"><option value="">No sprite</option>${imageOptions}</select>
    </label>
    <label>Scene
      <select id="edit-scene"><option value="">Keep current / no scene</option>${state.scenes.map(x => `<option value="${x.id}">${escapeHtml(x.name)}</option>`).join('')}</select>
    </label>
    ${n.type === 'dialogue' ? '<label>Next node<select id="edit-next"><option value="">No connection</option>' + destinationOptions + '</select></label>' : ''}
    ${n.type === 'choice' ? '<div class="option-editor"><strong>Player choices</strong>' + n.options.map((o,i) => `<div class="choice-row"><input data-choice-text="${i}" value="${escapeHtml(o.text)}" aria-label="Choice text"><select data-choice-target="${i}"><option value="">Choose destination</option>${destinationOptions}</select><button class="icon-button" data-remove-choice="${i}" title="Remove choice">×</button></div>`).join('') + '<button id="add-choice" class="btn subtle full">＋ Add choice</button></div>' : ''}
    <div class="form-actions"><button class="btn danger" id="delete-node">Delete node</button></div>`;

  $('#edit-type').value = n.type;
  $('#edit-character').value = n.characterId || '';
  $('#edit-mood').value = n.mood || 'neutral';
  $('#edit-sprite').value = n.sprite || '';
  $('#edit-scene').value = n.sceneId || '';
  if ($('#edit-next')) $('#edit-next').value = n.next || '';

  $('#edit-type').onchange = e => { n.type = e.target.value; if (n.type === 'choice' && !n.options.length) n.options = [{text:'Option 1',target:''},{text:'Option 2',target:''}]; changed(); };
  $('#edit-speaker').oninput = e => { n.speaker = e.target.value; state.dirty = true; $('#save-status').textContent = 'Unsaved changes'; };
  $('#edit-text').oninput = e => { n.text = e.target.value; state.dirty = true; $('#save-status').textContent = 'Unsaved changes'; };
  $('#edit-character').onchange = e => { n.characterId = e.target.value; const c = character(n.characterId); if (c && !n.speaker) n.speaker = c.name; changed(); };
  $('#edit-mood').onchange = e => { n.mood = e.target.value; changed(); };
  $('#edit-sprite').onchange = e => { n.sprite = e.target.value; changed(); };
  $('#edit-scene').onchange = e => { n.sceneId = e.target.value; changed(); };
  if ($('#edit-next')) $('#edit-next').onchange = e => { n.next = e.target.value; changed(); };
  n.options.forEach((o,i) => {
    const t = $('[data-choice-text="' + i + '"]'), target = $('[data-choice-target="' + i + '"]');
    t.oninput = e => { o.text = e.target.value; state.dirty = true; };
    target.value = o.target || '';
    target.onchange = e => { o.target = e.target.value; changed(); };
  });
  document.querySelectorAll('[data-remove-choice]').forEach(button => button.onclick = () => { n.options.splice(+button.dataset.removeChoice, 1); changed(); });
  if ($('#add-choice')) $('#add-choice').onclick = () => { n.options.push({text:'New choice',target:''}); changed(); };
  $('#delete-node').onclick = () => {
    if (!confirm('Delete this node? Connections to it will be cleared.')) return;
    state.nodes = state.nodes.filter(item => item.id !== n.id);
    state.nodes.forEach(item => { if (item.next === n.id) item.next = ''; item.options?.forEach(o => { if (o.target === n.id) o.target = ''; }); });
    state.selectedNode = null; changed();
  };
}
function renderScenes(){
 $('#scene-list').innerHTML=state.scenes.map(s=>`<button class="simple-row ${state.selectedScene===s.id?'selected':''}" data-scene="${s.id}"><span>▧</span><span>${escapeHtml(s.name)}</span><small>›</small></button>`).join('')||'<div class="empty-state">No scenes yet. Add your first scene.</div>';
 document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>{state.selectedScene=b.dataset.scene;renderScenes();});
 const s=scene(state.selectedScene),box=$('#scene-editor');
 if(!s){box.innerHTML='<div class="editor-empty">Select a scene to edit it.</div>';return;}
 const bg=s.background?fileData.get(s.background):null;
 box.innerHTML=`<label>Scene name<input id="scene-name" value="${escapeHtml(s.name)}"></label><label>Background image<select id="scene-background"><option value="">No background</option>${state.assets.filter(a=>a.kind==='image').map(a=>`<option value="${a.id}">${escapeHtml(a.name)}</option>`).join('')}</select></label><div class="scene-canvas" ${bg?`style="background-image:url('${bg}')"`:''}><span>${bg?'':'Choose a background image'}</span></div><label>Scene music<select id="scene-music"><option value="">No music</option>${state.assets.filter(a=>a.kind==='audio').map(a=>`<option value="${a.id}">${escapeHtml(a.name)}</option>`).join('')}</select></label><button id="delete-scene" class="btn danger">Delete scene</button>`;
 $('#scene-background').value=s.background||'';$('#scene-music').value=s.music||'';
 $('#scene-name').oninput=e=>{s.name=e.target.value;state.dirty=true;$('#save-status').textContent='Unsaved changes';};
 $('#scene-background').onchange=e=>{s.background=e.target.value;changed();};
 $('#scene-music').onchange=e=>{s.music=e.target.value;changed();};
 $('#delete-scene').onclick=()=>{if(!confirm('Delete this scene?'))return;state.scenes=state.scenes.filter(x=>x.id!==s.id);state.selectedScene=null;changed();};
}
function renderCharacters(){
 $('#character-list').innerHTML=state.characters.map(c=>`<article class="character-card"><div class="avatar">${c.image&&fileData.get(c.image)?`<img src="${fileData.get(c.image)}">`:'♙'}</div><label>Character name<input data-char-name="${c.id}" value="${escapeHtml(c.name)}"></label><label>Sprite / expression<select data-char-image="${c.id}"><option value="">No sprite</option>${state.assets.filter(a=>a.kind==='image').map(a=>`<option value="${a.id}">${escapeHtml(a.name)}</option>`).join('')}</select></label><button class="btn danger" data-char-delete="${c.id}">Remove character</button></article>`).join('')||'<div class="empty-state">No characters yet. Add a character to build your cast.</div>';
 state.characters.forEach(c=>{const s=$('[data-char-image="'+c.id+'"]');if(s){s.value=c.image||'';s.onchange=e=>{c.image=e.target.value;changed();};}const n=$('[data-char-name="'+c.id+'"]');n.oninput=e=>{c.name=e.target.value;state.dirty=true;};});
 document.querySelectorAll('[data-char-delete]').forEach(b=>b.onclick=()=>{state.characters=state.characters.filter(c=>c.id!==b.dataset.charDelete);changed();});
}
function renderAssets() {
  $('#asset-list').innerHTML = state.assets.map(asset => {
    const data = fileData.get(asset.id);
    const preview = asset.kind === 'image' && data
      ? `<img class="asset-thumb" src="${data}" alt="">`
      : `<span class="asset-icon">${asset.kind === 'image' ? '▧' : '♫'}</span>`;
    const size = asset.size ? (asset.size / 1024 / 1024).toFixed(2) + ' MB' : '';
    return `<div class="asset-item">${preview}<div><strong>${escapeHtml(asset.name)}</strong><small>${asset.kind.toUpperCase()} · ${size}</small></div><button class="icon-button" data-asset-delete="${asset.id}" aria-label="Remove ${escapeHtml(asset.name)}">×</button></div>`;
  }).join('') || '<div class="empty-state">No imported assets. Use Import files to add images or audio.</div>';
  document.querySelectorAll('[data-asset-delete]').forEach(button => button.onclick = () => {
    const id = button.dataset.assetDelete;
    state.assets = state.assets.filter(asset => asset.id !== id);
    fileData.delete(id);
    state.scenes.forEach(item => { if (item.background === id) item.background = ''; if (item.music === id) item.music = ''; });
    state.characters.forEach(item => { if (item.image === id) item.image = ''; });
    state.nodes.forEach(item => { if (item.sprite === id) item.sprite = ''; });
    changed();
  });
}
function addNode(type='dialogue',text='New dialogue'){
 const n={id:uid(),type,speaker:'Narrator',text,next:'',characterId:'',mood:'neutral',sprite:'',sceneId:'',options:type==='choice'?[{text:'Choice A',target:''},{text:'Choice B',target:''}]:[]};
 state.nodes.push(n);state.selectedNode=n.id;changed();
}
function addExample(){
 state.nodes=[
 {id:'start',type:'dialogue',speaker:'Narrator',text:'The rain has finally stopped. You arrive at an old railway station.',next:'meet',options:[]},
 {id:'meet',type:'dialogue',speaker:'Mira',text:'I was wondering when you would get here.',next:'choice',options:[]},
 {id:'choice',type:'choice',speaker:'Mira',text:'What do you say?',next:'',options:[{text:'I missed you.',target:'warm'},{text:'Sorry I am late.',target:'cool'}]},
 {id:'warm',type:'dialogue',speaker:'Mira',text:'She smiles. I missed you too.',next:'end1',options:[]},
 {id:'cool',type:'dialogue',speaker:'Mira',text:'She looks away. It is fine.',next:'end2',options:[]},
 {id:'end1',type:'end',speaker:'Narrator',text:'Some stories begin again. — The End',next:'',options:[]},
 {id:'end2',type:'end',speaker:'Narrator',text:'The train leaves in silence. — The End',next:'',options:[]}
 ];
 state.title='The Last Train';state.selectedNode='start';changed();toast('Example story loaded');
}
function save(){
 const payload={format:'vvn-project',version:1,title:state.title,nodes:state.nodes,scenes:state.scenes,characters:state.characters,assets:state.assets.map(a=>({...a,data:fileData.get(a.id)||null}))};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=(state.title.toLowerCase().replace(/[^a-z0-9]+/g,'-')||'visual-novel')+'.vvn.json';a.click();URL.revokeObjectURL(url);
 state.dirty=false;$('#save-status').textContent='Saved (downloaded)';toast('Project file downloaded');
}
async function openProject(file) {
  try {
    const p = JSON.parse(await file.text());
    if (p.format !== 'vvn-project' || !Array.isArray(p.nodes)) {
      throw new Error('This is not a VVN project file.');
    }

    Object.assign(state, {
      title: p.title || 'Untitled project',
      nodes: p.nodes || [],
      scenes: p.scenes || [],
      characters: p.characters || [],
      assets: (p.assets || []).map(({ data, ...asset }) => asset),
      selectedNode: null,
      selectedScene: null,
      dirty: false
    });

    fileData.clear();
    (p.assets || []).forEach(asset => {
      if (asset.data) fileData.set(asset.id, asset.data);
    });

    state.selectedNode = state.nodes[0]?.id || null;
    state.selectedScene = state.scenes[0]?.id || null;
    $('#save-status').textContent = 'Project opened';
    render();
    toast('Project opened successfully');
  } catch (err) {
    toast('Could not open project: ' + err.message);
  }
}
function validate(){
 const errors=[];
 if(!state.nodes.length)errors.push('Add at least one story node.');
 if(state.nodes.length&&!state.nodes.some(n=>n.type==='end'))errors.push('Add an ending node.');
 const ids=new Set(state.nodes.map(n=>n.id));
 state.nodes.forEach(n=>{if(n.type==='dialogue'&&n.next&&!ids.has(n.next))errors.push('A dialogue node points to a missing node.');if(n.type==='choice'){if(n.options.length<2)errors.push('A choice needs at least two options.');n.options.forEach(o=>{if(!o.target||!ids.has(o.target))errors.push('A choice option has no valid destination.');});}});
 const start=state.nodes[0];if(start){const seen=new Set(),walk=id=>{if(!id||seen.has(id))return;seen.add(id);const n=node(id);if(!n)return;if(n.type==='choice')n.options.forEach(o=>walk(o.target));else walk(n.next);};walk(start.id);if(!state.nodes.some(n=>n.type==='end'&&seen.has(n.id)))errors.push('No ending is reachable from the first node.');}
 $('#validation-result').innerHTML=errors.length?'<strong>Needs attention</strong><ul>'+[...new Set(errors)].map(e=>'<li>'+escapeHtml(e)+'</li>').join('')+'</ul>':'<strong class="good">Basic story checks passed.</strong>';
}
function showNode(id) {
  const n = node(id);
  if (!n) return;
  const activeScene = scene(n.sceneId) || state.scenes[0];
  const background = activeScene?.background ? fileData.get(activeScene.background) : null;
  const spriteAsset = n.sprite ? fileData.get(n.sprite) : null;
  const characterName = character(n.characterId)?.name || n.speaker || 'Narrator';
  const mood = n.mood || 'neutral';

  if (n.type === 'end') {
    $('#game-screen').innerHTML = `<div class="game-dialogue"><div class="game-speaker">THE END</div><p>${escapeHtml(n.text)}</p><button class="choice-button" id="again">Play again</button></div>`;
    $('#again').onclick = () => startPreview();
    $('#preview-position').textContent = 'Ending';
    return;
  }

  const choices = n.type === 'choice'
    ? n.options.map(o => `<button class="choice-button" data-preview-target="${o.target}">${escapeHtml(o.text)}</button>`).join('')
    : '<button class="continue-button" id="continue-preview">Continue →</button>';

  $('#game-screen').innerHTML = `
    <div class="preview-scene" style="${background ? `background-image:url('${background}')` : ''}">
      ${spriteAsset ? `<div class="preview-character"><img src="${spriteAsset}" alt="${escapeHtml(characterName)} — ${escapeHtml(mood)}"></div>` : ''}
      <div class="game-dialogue">
        <div class="game-speaker">${escapeHtml(characterName)} <span class="mood-tag">${escapeHtml(mood)}</span></div>
        <p>${escapeHtml(n.text)}</p>
        <div class="game-choices">${choices}</div>
      </div>
    </div>`;
  if (n.type === 'choice') {
    document.querySelectorAll('[data-preview-target]').forEach(button => button.onclick = () => showNode(button.dataset.previewTarget));
  } else {
    $('#continue-preview').onclick = () => n.next ? showNode(n.next) : ($('#preview-position').textContent = 'No next node connected');
  }
  $('#preview-position').textContent = 'Playing · ' + n.type;
}
function startPreview(){if(!state.nodes.length){toast('Add a story node first');return;}showNode(state.nodes[0].id);}
document.querySelectorAll('.nav-item').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav-item,.view').forEach(x=>x.classList.remove('active'));b.classList.add('active');$('#view-'+b.dataset.view).classList.add('active');if(b.dataset.view==='preview')$('#preview-position').textContent='Ready to play';});
$('#add-node').onclick=()=>addNode();$('#add-scene').onclick=()=>{const s={id:uid(),name:'New scene',background:'',music:''};state.scenes.push(s);state.selectedScene=s.id;changed();};
$('#add-character').onclick=()=>{state.characters.push({id:uid(),name:'New character',image:''});changed();};
$('#new-project').onclick=()=>{if(state.dirty&&!confirm('Discard unsaved changes and start a new project?'))return;Object.assign(state,{title:'Untitled project',nodes:[],scenes:[],characters:[],assets:[],selectedNode:null,selectedScene:null,dirty:false});fileData.clear();$('#save-status').textContent='Not saved';render();};
$('#save-project').onclick=save;$('#load-example').onclick=addExample;$('#open-project').onclick=()=>$('#project-import').click();$('#project-import').onchange=e=>{const f=e.target.files[0];if(f)openProject(f);e.target.value='';};$('#start-preview').onclick=startPreview;$('#restart-preview').onclick=startPreview;$('#validate-project').onclick=validate;
$('#import-assets').onclick = () => $('#asset-import').click();
$('#asset-import').onchange = async e => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  let imported = 0;
  try {
    for (const file of files) {
      const kind = file.type.startsWith('image/') ? 'image' : file.type.startsWith('audio/') ? 'audio' : null;
      if (!kind) continue;
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Could not read ' + file.name));
        reader.readAsDataURL(file);
      });
      const id = uid();
      fileData.set(id, data);
      state.assets.push({id, name:file.name, kind, type:file.type, size:file.size});
      imported++;
    }
    if (imported) { changed(); toast('Imported ' + imported + ' file' + (imported === 1 ? '' : 's')); }
    else toast('No supported image or audio files were selected');
  } catch (error) {
    toast('Import failed: ' + error.message);
  } finally {
    e.target.value = '';
  }
};
window.addEventListener('beforeunload',e=>{if(state.dirty){e.preventDefault();e.returnValue='';}});
render();
