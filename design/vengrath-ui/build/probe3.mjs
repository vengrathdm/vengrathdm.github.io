import fs from 'fs';import postcss from 'postcss';import sp from 'postcss-selector-parser';
const dir='/mnt/user-data/uploads/';
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.html')&&f!=='index.html')){
  const s=fs.readFileSync(dir+f,'utf8');
  const css=[...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
  const root=postcss.parse(css);const hits=[];
  root.walkRules(r=>{ if(r.parent.type==='atrule'&&/keyframes/.test(r.parent.name))return;
    for(const sel of r.selectors){
      const bodyLike=/^(html\s+)?body(::(before|after)|:after|:before)?$/.test(sel.trim())||/^:root$/.test(sel.trim())||/^html$/.test(sel.trim());
      if(!bodyLike)continue;
      r.walkDecls(d=>{ if(/^(height|min-height|max-height|position|overflow|overflow-x|overflow-y|display|inset|width|transform|filter|contain|will-change|perspective|zoom)$/.test(d.prop)) hits.push(sel.trim()+' {'+d.prop+':'+d.value.slice(0,50)+'}') });
    }
  });
  // :root combined compounds
  const odd=[];root.walkRules(r=>r.selectors.forEach(sel=>{if(/:root[^\s,{]/.test(sel)&&!/:root::/.test(sel)||/html[.#:\[]/.test(sel))odd.push(sel.slice(0,80))}));
  console.log('##',f);console.log('  ',hits.slice(0,14).join(' ; '));if(odd.length)console.log('   ODD:',odd.join(' || '));
}
