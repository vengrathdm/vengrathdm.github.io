// Fixes for latent bugs found in the ORIGINAL theme pages (the originals hide these failures by
// special-casing the "init failed" note). Each patch must match exactly once or the build fails.
export const PATCHES = [
  { name: 'Pagination', onlyIfMatches: true, from: "buttons=$$('.pui-page-buttons button')", to: "buttons=$$(s,'.pui-page-buttons button')",
    why: 'originals call $$() without the scope element, so Pagination never became interactive in any theme' },
  { name: 'Star rating', from: "stars=$(s,'.specimen-stars button')", to: "stars=$$(s,'.specimen-stars button')", onlyIfMatches: true,
    why: 'cyberpunk-terminal uses $ (single element) where $$ (list) is required, so the ratings never responded' },
];
export function applyPatches(captured, file, log = []) {
  for (const p of PATCHES) {
    const c = captured.find(x => x.name === p.name);
    if (!c || !c.init || !c.init.includes(p.from)) { if (p.onlyIfMatches || !c) continue; throw new Error('patch did not match: ' + p.name + ' in ' + file); }
    c.init = c.init.replace(p.from, () => p.to); log.push(p.name + ' @ ' + file);
  }
}
