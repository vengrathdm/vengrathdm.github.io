import fs from 'fs';import postcss from 'postcss';
const f=process.argv[2], pat=new RegExp(process.argv[3]);
const s=fs.readFileSync('/mnt/user-data/uploads/'+f+'.html','utf8');
const css=[...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
postcss.parse(css).walkRules(r=>{ if(r.selectors.some(x=>pat.test(x))) console.log(r.parent.type==='atrule'?'@'+r.parent.params+' ':'', r.selector.slice(0,160),'{',r.toString().replace(/\s+/g,' ').slice(r.selector.length,r.selector.length+420),'}');});
