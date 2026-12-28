(function () {
  "use strict"; const { $, $$, P, S } = UI, info = $(".mesh .info"), all = LESSONS.flatMap(t => t.lessons.map(l => Object.assign({ id: t.id + "/" + l.s, k: t.title }, l)));
  const rest = () => { const n = all.filter(l => P.done(l.id)).length; info.innerHTML = n ? `<b>${n} of ${all.length}</b><span>lessons lit</span>` : `<b>${all.length} lessons</b><span>${UI.touch ? "Tap" : "Point at"} a cell to see its lesson</span>`; };
  const upd = () => {
    const n = all.filter(l => P.done(l.id)).length, last = S.get("last", null), i = all.findIndex(l => l.id === last); let nx = i < 0 ? all[0] : !P.done(last) ? all[i] : all.slice(i).concat(all).find(l => !P.done(l.id)); $$(".mesh .c").forEach(c => { c.classList.toggle("on", P.done(c.dataset.id)); c.classList.toggle("next", !!nx && nx.id === c.dataset.id); });
    if (nx) { $("#go").href = `learn/${nx.id}.html`; $("#go").textContent = i < 0 && !n ? "Start with the first lesson" : "Continue: " + nx.t; } else { $("#go").href = "practice.html"; $("#go").textContent = "Every lesson is done. Practice"; } if (n) $("#prog").textContent = `${n} of ${all.length} lessons lit. Each lit cell shows the temperature a Mach 6 flow has there.`;
    $$(".tracks a").forEach(a => { const t = LESSONS.find(t => t.id === a.dataset.t), k = t.lessons.filter(l => P.done(t.id + "/" + l.s)).length; $("small", a).textContent = k ? `${k} of ${t.lessons.length}` : `${t.lessons.length} lessons`; }); rest();
  };
  $$(".mesh a[data-t]").forEach(a => { const on = () => { info.innerHTML = ""; info.append(UI.h("b", {}, a.dataset.t), UI.h("span", {}, a.dataset.k)); }; a.addEventListener("pointerenter", on); a.addEventListener("focus", on); a.addEventListener("pointerleave", rest); }); upd();
})();
