/* pair.js: shows two languages side by side, in the syntax sheet and in the programs of the comparison page. */
(function () {
  "use strict"; const { $, $$, S } = UI, root = $("[data-pair]"), fixed = root.dataset.pair, A = $('[data-pick="a"]'), B = $('[data-pick="b"]'), has = (s, v) => [...s.options].some(o => o.value === v);
  const put = (s, v) => { if (s && v && has(s, v)) s.value = v; };
  if (A) { const [a, b] = (location.search.match(/[?&]pair=(\w+)-(\w+)/) || []).slice(1); put(A, a || S.get("pair.a", "python")); put(B, b || S.get("pair.b", "matlab")); } else { const v = S.get("pair.b", "matlab"); put(B, v !== fixed ? v : S.get("pair.a", "python") !== fixed ? S.get("pair.a", "python") : fixed === "python" ? "matlab" : "python"); }
  const show = () => {
    const a = A ? A.value : fixed, b = B.value; S.set("pair.b", b); if (A) S.set("pair.a", a);
    $$(".sc,.prog").forEach(r => { [...r.children].forEach(c => { const l = c.dataset.l || c.dataset.lang; c.hidden = l !== a && l !== b; c.style.order = l === a ? 0 : 1; }); r.classList.toggle("one", a === b); });
    $$("[data-col]").forEach(c => c.classList.toggle("hi", c.dataset.col === a || c.dataset.col === b));
  };
  const sw = $("[data-swap]"); if (sw) sw.onclick = () => { const v = A.value; A.value = B.value; B.value = v; show(); };
  [A, B].forEach(s => { if (s) s.onchange = show; }); show();
})();
