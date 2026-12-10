// Converts an original theme stylesheet (page-global) into Shadow-DOM-ready CSS.
//  - html / :root          -> :host
//  - body                  -> stays `body` (the runtime creates a real <body> element inside the shadow root,
//                             so selector specificity and ordering are identical to the source)
//  - rem units             -> calc(N * var(--vui-rem)) so host-page root font-size can't change the design
//  - @font-face / @import  -> split out into a document-level stylesheet (shadow trees ignore them)
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

const REM = /(^|[^\w.-])(-?\d*\.?\d+)rem\b/g;
const remToVar = v => {
  // do not touch url(...) contents (base64 payloads)
  return v.split(/(url\([^)]*\))/g).map(part => /^url\(/.test(part) ? part : part.replace(REM, (m, pre, n) => `${pre}calc(${n} * var(--vui-rem, 16px))`)).join('');
};
export const remizeHtml = h => h.replace(/(style="[^"]*")/g, s => remToVar(s));

const rewriteSelector = sel => selectorParser(root => {
  root.walk(n => {
    if (n.type === 'tag' && n.value.toLowerCase() === 'html') n.replaceWith(selectorParser.pseudo({ value: ':host' }));
    else if (n.type === 'pseudo' && n.value.toLowerCase() === ':root') n.value = ':host';
  });
}).processSync(sel);

export function transformCss(css){
  const root = postcss.parse(css);
  const doc = postcss.root();
  root.walkAtRules(at => {
    if (['font-face', 'import', 'property', 'font-feature-values', 'counter-style'].includes(at.name)) {
      doc.append(at.clone());
      at.remove();
    }
  });
  root.walkRules(rule => {
    const p = rule.parent;
    if (p && p.type === 'atrule' && /keyframes$/i.test(p.name)) return;
    rule.selector = rule.selectors.map(rewriteSelector).join(', ');
  });
  root.walkDecls(d => { if (/rem\b/.test(d.value)) d.value = remToVar(d.value); });
  return { shadow: root.toString(), doc: doc.toString() };
}
