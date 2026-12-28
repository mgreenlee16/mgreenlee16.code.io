/* lists.js: progress marks in lesson lists, open tracks, and the Continue button of a language page. */
(function () {
  const { $, $$, P, S } = UI, ex = S.get("chal", {});
  $$(".ll a").forEach(a => { if (a.dataset.id ? P.done(a.dataset.id) : ex[a.dataset.ex]) { a.parentNode.classList.add("on"); $("i", a).title = "Done"; } });
  $$("[data-n]").forEach(e => { const L = $$(".ll a", e.closest("details")), k = L.filter(a => P.done(a.dataset.id)).length; if (k) e.textContent = `${k} of ${L.length} done`; });
  const c = $("#cont"); if (c) { const L = $$(".ll a[data-id]"), n = L.find(a => !P.done(a.dataset.id)); if (n && n !== L[0]) { c.href = n.href; c.textContent = "Continue: " + $("b", n).textContent; } }
  const open = () => { const d = document.getElementById(location.hash.slice(1)); if (d && d.classList.contains("trk")) { d.open = true; d.scrollIntoView(); } }; addEventListener("hashchange", open); open();
})();
