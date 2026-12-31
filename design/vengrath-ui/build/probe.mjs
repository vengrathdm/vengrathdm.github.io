import {readTheme,captureSpecimens} from './extract.mjs';
import fs from 'fs';
const files=fs.readdirSync('/mnt/user-data/uploads').filter(f=>f.endsWith('.html')&&f!=='index.html');
const out={};
for(const f of files){const t=readTheme(f);const c=captureSpecimens(t.scripts[0]);out[f]=c;console.log(f,c.captured.length,c.initNoteRule,c.captured.filter(x=>!x.init).map(x=>x.name).join(','));}
const base=out['rich-art-deco.html'];
console.log(base.captured.map(x=>x.name).join(' | '));
console.log(base.helpers.slice(0,60));
