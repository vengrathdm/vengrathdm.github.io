import vm from 'vm';

// Evaluate the engine script with a capturing `add` so we get real, executable definitions.
export function captureSpecimens(engine){
  const lines = engine.split('\n');
  const start = lines.findIndex(l => l.includes('/* Core action and content specimens'));
  const end = lines.findIndex(l => l.includes('/* Final archive integrity pass'));
  const head = lines.slice(0, 7).join('\n'); // M,$,$$,on,clamp,specimenGroups,groupFor
  const metaStart = engine.indexOf('const groupMeta');
  const metaEnd = engine.indexOf(';', metaStart) + 1;
  const meta = engine.slice(metaStart, metaEnd);
  const declarations = engine.slice(engine.indexOf('const specimenGroups'), engine.indexOf('const groupMeta'));
  const body = lines.slice(start, end).join('\n');
  const captured = [];
  const sandbox = {
    document: { querySelector: () => null },
    __cap: (name, how, why, html, init) => captured.push({ name, how, why, html, init: init ? init.toString() : null }),
    console,
  };
  const code = `
    const M=null,$=()=>null,$$=()=>[],on=()=>{},clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    ${declarations}
    ${meta}
    const add=(name,how,why,html,init)=>__cap(name,how,why,html,init);
    ${body}
    ({specimenGroups, groupFor, groupMeta});
  `;
  const ctx = vm.createContext(sandbox);
  const res = vm.runInContext(code, ctx);
  return { captured, specimenGroups: JSON.parse(JSON.stringify(res.specimenGroups)), groupFor: JSON.parse(JSON.stringify(res.groupFor)), groupMeta: JSON.parse(JSON.stringify(res.groupMeta)),
    initNoteRule: (engine.match(/if\(name!=='Pagination'[^)]*\)\{/) || [''])[0],
    helpers: lines.slice(67, 69).join('\n') };
}
