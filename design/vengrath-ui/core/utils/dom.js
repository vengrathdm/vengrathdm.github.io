const $ = (e, q) => e.querySelector(q), $$ = (e, q) => [...e.querySelectorAll(q)];
const on = (e, t, f) => e.addEventListener(t, f), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
