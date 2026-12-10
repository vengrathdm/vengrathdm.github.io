import {readTheme,captureSpecimens} from './extract.mjs';
import fs from 'fs';import crypto from 'crypto';
const files=fs.readdirSync('/mnt/user-data/uploads').filter(f=>f.endsWith('.html')&&f!=='index.html');
const base=captureSpecimens(readTheme('rich-art-deco.html').scripts[0]);
const bm=new Map(base.captured.map(c=>[c.name,c]));
const sigs={};
for(const f of files){
  const c=captureSpecimens(readTheme(f).scripts[0]);
  const diffs=[];
  c.captured.forEach((x,i)=>{const b=bm.get(x.name);
    if(!b){diffs.push('NEW:'+x.name+'@'+i);return}
    const fields=['how','why','html','init'].filter(k=>x[k]!==b[k]);
    if(fields.length)diffs.push(x.name+'['+fields+']');
    if(base.captured[i].name!==x.name&&b)diffs.push('ORDER:'+x.name);
  });
  const key=crypto.createHash('md5').update(diffs.join('|')).digest('hex').slice(0,6);
  (sigs[key]??=[]).push(f+' :: '+diffs.join('; '));
  const gk=JSON.stringify(c.groupMeta)===JSON.stringify(base.groupMeta);
  if(!gk)console.log('groupMeta differs',f);
}
for(const [k,v] of Object.entries(sigs)){console.log('SIG',k);v.forEach(x=>console.log('  ',x))}
