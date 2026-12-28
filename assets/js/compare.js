// Turns each "## task" and its code blocks into tabs, and remembers the language.
(function () {
  const { $, $$, h, S } = UI, box = $("#cmp"); let sec = null; const secs = []; [...box.children].forEach(e => { if (e.tagName === "H2") { sec = { h: e, b: [] }; secs.push(sec); } else if (sec && e.classList.contains("code")) sec.b.push(e); });
  const name = b => $(".cb span", b).textContent; const show = L => secs.forEach(s => { const want = s.b.some(b => name(b) === L) ? L : name(s.b[0]); s.b.forEach(b => { b.hidden = name(b) !== want; }); s.t.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x.textContent === want)); });
  for (let i = secs.length; i--;) if (!secs[i].b.length) secs.splice(i, 1);
  secs.forEach(s => { s.t = h("div", { class: "chips" }, s.b.map(b => h("button", { type: "button", onclick: () => { S.set("cmp", name(b)); show(name(b)); } }, name(b)))); s.b[0].before(s.t); }); show(S.get("cmp", "Python"));
})();
