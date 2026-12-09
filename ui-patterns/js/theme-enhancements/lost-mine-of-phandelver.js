/* Theme-specific enhancement extracted from lost-mine-of-phandelver.html. */
export function applyThemeEnhancements(){

/* Theme-switcher bridge: shares the open category and search with the parent index.html. Inert when opened on its own. */
(() => {
  if (window.parent === window) return;
  const radios = () => [...document.querySelectorAll('.archive-tab-radio')];
  const box = document.querySelector('.archive-global-search .morph-search');
  const input = box.querySelector('input');
  const send = type => parent.postMessage({ type, tab: radios().find(r => r.checked)?.value, query: input.value }, '*');
  let applying = false;
  addEventListener('message', e => {
    if (e.source !== parent || e.data?.type !== 'archive:set') return;
    applying = true;
    const radio = radios().find(r => r.value === e.data.tab);
    if (radio && !radio.checked) { radio.checked = true; radio.dispatchEvent(new Event('change', { bubbles: true })); }
    const query = e.data.query || '';
    if (input.value !== query) {
      input.value = query;
      box.dataset.open = String(!!query);
      box.querySelector('.close').style.display = query ? 'block' : 'none';
      input.dispatchEvent(new Event('input'));
    }
    applying = false;
  });
  const report = () => { if (!applying) send('archive:state'); };
  document.addEventListener('change', e => { if (e.target.matches('.archive-tab-radio')) report(); });
  input.addEventListener('input', report);
  box.querySelector('.close').addEventListener('click', () => setTimeout(report));
  send('archive:ready');
})();

}
