import fs from 'fs';import postcss from 'postcss';
const dir='/mnt/user-data/uploads/';
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.html')&&f!=='index.html')){
  const s=fs.readFileSync(dir+f,'utf8');
  const styles=[...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]);
  const css=styles.join('\n');
  const root=postcss.parse(css);
  const at={};const globalSel=new Set();let big=[];
  root.walk(n=>{
    if(n.type==='atrule'){at[n.name]=(at[n.name]||0)+1; if(n.name==='font-face'&&n.toString().length>20000)big.push('font-face '+n.toString().length)}
    if(n.type==='rule'&&n.parent.type==='root'||n.type==='rule'&&n.parent.type==='atrule'&&!/keyframes/.test(n.parent.name)){
      for(const sel of n.selectors){ if(/(^|[\s,>+~(])(html|body|:root|:host)\b/.test(sel)||/^(\*|::selection|::-webkit-scrollbar)/.test(sel)) globalSel.add(sel.slice(0,70)) }
    }
    if(n.type==='decl'&&/data:/.test(n.value)&&n.value.length>20000) big.push(n.prop+' '+n.value.length)
  });
  const links=[...s.matchAll(/<link[^>]+>/g)].map(m=>m[0].match(/href="([^"]+)"/)?.[1]).filter(Boolean);
  console.log('###',f,'styles',styles.length,JSON.stringify(at),'links',links.length,big.slice(0,4).join(' | '));
  console.log('  global:',[...globalSel].slice(0,25).join(' || '));
}
