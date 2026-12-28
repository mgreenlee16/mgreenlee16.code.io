/* quiz.js: draws questions, checks answers, and marks lessons done. */
(function () {
  "use strict";
  const { $, $$, h, P } = UI;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function parseNum(s) { s = s.trim().replace(/,/g, "").replace(/[×x]\s*10\^?/i, "e").replace(/−/g, "-").replace(/\s+/g, ""); const m = /^([+-]?[\d.]+(?:e[+-]?\d+)?)(?:\/([\d.]+))?%?$/i.exec(s); return m ? parseFloat(m[1]) / (m[2] ? parseFloat(m[2]) : 1) : NaN; }
  // Code answers: spacing, a trailing semicolon and (outside C-family languages) the quote style do not matter. In shell answers, spaces matter.
  function normCode(s, q) { s = s.trim().replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/[\u2212\u2013]/g, "-"); if (q.sh) return s.replace(/^\$\s+/, "").replace(/\s+/g, " ").replace(/'/g, '"'); const T = s.replace(/;\s*$/, "").match(/"(?:[^"\\]|\\.)*"|'(?:[^'\\\s]|\\.| (?=[^']*'))*'|\w+|[^\s\w]/g) || []; let o = ""; T.forEach(t => { if (!q.sq && /^'.*'$/.test(t) && t.length > 1) t = '"' + t.slice(1, -1) + '"'; o += (/\w$/.test(o) && /^\w/.test(t) ? " " : "") + t; }); return o; }
  function checkCode(v, q) { const a = normCode(v, q); let best = 0; for (const t of q.t) { if (/^\/.*\/$/.test(t) && t.length > 2 && !q.sh) { if (new RegExp("^(?:" + t.slice(1, -1) + ")$").test(a)) return { ok: true }; continue; } const b = normCode(t, q); if (a === b) return { ok: true }; let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; best = Math.max(best, i); } return { ok: false, upto: a.slice(0, best), short: best === a.length }; }
  function draw(box, q, onDone) {
    box.innerHTML = ""; box.className = "q"; let first = true;
    box.append(h("div", { class: "qt", html: q.q })); const res = h("div", { class: "qr", role: "status" });
    const finish = ok => { if (first) { P.answer(q.id, ok); first = false; } else if (ok) P.answer(q.id, true); box.classList.toggle("ok", ok); box.classList.toggle("no", !ok); if (onDone) onDone(ok); };
    if (q.c) {
      const multi = q.a.length > 1, order = shuffle(q.c.map((_, i) => i)), L = h("div", { class: "qc" }); if (multi) box.append(h("p", { class: "qh" }, "Choose every correct answer."));
      const bs = order.map(i => { const b = h("button", { type: "button", "aria-pressed": "false", html: q.c[i] }); b._i = i; b.onclick = () => { if (box.classList.contains("ok")) return; if (multi) { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); return; } const ok = q.a.includes(i); b.classList.add(ok ? "right" : "wrong"); res.innerHTML = (ok ? "<b>Correct.</b> " : "<b>Not quite.</b> Try again. ") + (ok ? q.e : ""); if (ok) bs.forEach(x => { x.disabled = true; }); else b.disabled = true; finish(ok); }; return b; });
      L.append(...bs); box.append(L);
      if (multi) box.append(h("button", { type: "button", class: "btn sm", onclick: () => { const sel = bs.filter(b => b.getAttribute("aria-pressed") === "true").map(b => b._i), ok = sel.length === q.a.length && sel.every(i => q.a.includes(i)); bs.forEach(b => { b.classList.remove("right", "wrong"); if (b.getAttribute("aria-pressed") === "true") b.classList.add(q.a.includes(b._i) ? "right" : "wrong"); }); if (ok) bs.forEach(b => { b.disabled = true; }); res.innerHTML = ok ? "<b>Correct.</b> " + q.e : "<b>Not quite.</b> " + (sel.every(i => q.a.includes(i)) ? "Those are right, but there are more." : "At least one of those does not belong."); finish(ok); } }, "Check"));
    } else if (q.t) {
      const long = q.t[0].length > 46, inp = h(long ? "textarea" : "input", { type: long ? null : "text", rows: long ? 2 : null, class: "ci", spellcheck: "false", autocapitalize: "off", autocomplete: "off", autocorrect: "off", placeholder: "Type the code", "aria-label": "Your code" }); let tries = 0; const E = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      const f = h("form", { class: "qn qcode" }, inp, h("button", { class: "btn sm" }, "Check"));
      if (long) inp.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
      f.onsubmit = e => { e.preventDefault(); if (!inp.value.trim()) { res.textContent = "Type your answer first."; return; } const r = checkCode(inp.value, q); tries++; const alt = `<code class="ans">${E(q.t[0])}</code>`; res.innerHTML = r.ok ? `<b>Correct.</b> ${q.e}` : "<b>Not quite.</b> " + (r.short ? "It is right so far, but something is missing at the end." : r.upto ? `It is right up to <code>${E(r.upto)}</code>.` : "Check the first word.") + (tries >= 2 ? ' <button type="button" class="lnk">Show the answer</button>' : ""); const b = $(".lnk", res); if (b) b.onclick = () => { res.innerHTML = `${alt} ${q.e} Type it once yourself to lock it in. `; res.append(h("button", { type: "button", class: "lnk", onclick: () => { res.innerHTML = `<b>Marked correct.</b> ${q.e}`; finish(true); } }, "My answer also works: mark it correct")); }; finish(r.ok); };
      box.append(f);
    } else if (q.m) {
      const ta = h("textarea", { rows: 5, class: "fr", "aria-label": "Your answer", placeholder: "Write your answer, then compare it with a model answer" }), go = h("button", { type: "button", class: "btn sm" }, "Compare with the model answer"); let done = false;
      go.onclick = () => { if (ta.value.trim().length < 12) { res.textContent = "Write at least a sentence first. Recalling it is what makes it stick."; return; } go.remove(); const cs = q.r.map(t => { const i = h("input", { type: "checkbox" }); return [i, h("label", { class: "rb" }, i, h("span", { html: t }))]; }); const rb = h("button", { type: "button", class: "btn sm" }, "Save my grade"); rb.onclick = () => { const n = cs.filter(c => c[0].checked).length, ok = n === cs.length; res.innerHTML = ok ? "<b>All points covered.</b>" : `<b>${n} of ${cs.length} points.</b> Rewrite your answer to include the rest, then grade it again.`; if (!done || ok) finish(ok); done = true; }; box.insertBefore(h("div", { class: "mdl" }, h("b", {}, "Model answer"), h("div", { html: q.m }), h("p", { class: "qh" }, "Tick each point your answer made."), ...cs.map(c => c[1]), rb), res); };
      box.append(ta, go);
    } else {
      const inp = h("input", { type: "text", inputmode: "text", autocomplete: "off", "aria-label": "Your answer" });
      const f = h("form", { class: "qn" }, inp, h("span", { html: q.u || "" }), h("button", { class: "btn sm" }, "Check")); let tries = 0;
      f.onsubmit = e => { e.preventDefault(); const v = parseNum(inp.value); if (isNaN(v)) { res.innerHTML = "Enter a number, such as 0.25 or 1.5e-6."; return; } const ok = Math.abs(v - q.n) <= q.tol * 1.0001; tries++; res.innerHTML = ok ? "<b>Correct.</b> " + q.e : "<b>Not quite.</b> Check your units and try again." + (tries >= 2 ? ` <button type="button" class="lnk">Show the answer</button>` : ""); const b = $(".lnk", res); if (b) b.onclick = () => { res.innerHTML = `<b>${+q.n.toPrecision(5)}</b> ${q.u || ""}. ${q.e}`; }; finish(ok); };
      box.append(f);
    }
    box.append(res);
  }
  window.Quiz = { draw, shuffle, parseNum, checkCode };

  const art = $("[data-lesson]"); if (!art) return;
  const id = art.dataset.lesson, data = JSON.parse($("#qdata").textContent), by = Object.fromEntries(data.map(q => [q.id, q]));
  const upd = () => {
    const a = P.q(), n = data.filter(q => a[q.id] === 1).length, d = P.done(id); $("#lprog").textContent = data.length ? `, ${n} of ${data.length} answered correctly` : "";
    $("#markdone").textContent = d ? "Mark as not done" : "Mark as done"; $(".done").classList.toggle("is", d); if (d) $("#donemsg").textContent = "Done. This lesson is lit on the home-page mesh."; else if (data.length) $("#donemsg").textContent = "Answer every question correctly and this lesson lights up on the home-page mesh. You can also mark it done yourself.";
  };
  const session = {};
  $$(".q[data-q]", art).forEach(b => { const q = by[b.dataset.q]; draw(b, q, ok => { session[q.id] = ok; const a = P.q(); if (data.every(x => session[x.id] || a[x.id] === 1) && !P.done(id)) { data.forEach(x => { if (session[x.id]) P.answer(x.id, true); }); P.setDone(id, true); } upd(); }); });
  $("#markdone").onclick = () => { P.setDone(id, !P.done(id)); upd(); }; UI.S.set("last", id); upd();
  const links = $$(".toc a"); if (links.length && "IntersectionObserver" in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle("on", a.hash === "#" + e.target.id)); }), { rootMargin: "-10% 0px -75% 0px" }); $$("h2[id]", art).forEach(x => io.observe(x)); }
})();
