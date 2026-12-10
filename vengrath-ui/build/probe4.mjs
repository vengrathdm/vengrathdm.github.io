import {readTheme} from './extract.mjs';import {transformCss} from './css.mjs';import fs from 'fs';
for(const f of fs.readdirSync('/mnt/user-data/uploads').filter(f=>f.endsWith('.html')&&f!=='index.html')){
  const t=readTheme(f);const o=transformCss(t.styles.join('\n'));
  console.log(f,t.styles.join('').length,'->',o.shadow.length,'doc',o.doc.length, 'host-rules',(o.shadow.match(/:host/g)||[]).length,'rem-left',(o.shadow.replace(/url\([^)]*\)/g,'').match(/[\d.]rem\b/g)||[]).length);
}
