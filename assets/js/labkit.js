/* labkit.js: controls and frame shared by the labs. */
(function () {
  "use strict";
  const { h, $$ } = UI, defs = {};
  function kit(el, opts) {
    el.classList.add("on"); const ctl = h("div", { class: "ctls" }), view = h("div", { class: "lview" }), read = h("div", { class: "read", "aria-live": "polite" }); el.append(ctl, view, read); const V = {}; let cb = () => {};
    const K = { el, view, V, opts,
      slider(k, label, min, max, step, val, f) { V[k] = val; const show = f || (v => +(+v).toPrecision(4)), o = h("output", {}, String(show(val))), i = h("input", { type: "range", min, max, step, value: val, "aria-label": label }); i.oninput = () => { V[k] = +i.value; o.textContent = show(V[k]); cb(k); }; const box = h("label", { class: "ct" }, h("span", {}, label, " ", o), i); ctl.append(box); K.set = Object.assign(K.set || {}, { [k]: v => { V[k] = v; i.value = v; o.textContent = show(v); } }); return box; },
      select(k, label, items, val) { V[k] = val; const s = h("select", { "aria-label": label }, items.map(([v, t]) => h("option", { value: v, selected: v === val }, t))); s.onchange = () => { V[k] = s.value; cb(k); }; const box = h("label", { class: "ct" }, h("span", {}, label), s); ctl.append(box); K.set = Object.assign(K.set || {}, { [k]: v => { V[k] = v; s.value = v; } }); return box; },
      number(k, label, val, unit) { V[k] = val; const i = h("input", { type: "text", inputmode: "decimal", value: val, "aria-label": label }); i.oninput = () => { const v = parseFloat(i.value); if (isFinite(v)) { V[k] = v; cb(k); } }; const box = h("label", { class: "ct" }, h("span", {}, label + (unit ? ` (${unit})` : "")), i); ctl.append(box); return box; },
      text(k, label, val) { V[k] = val; const i = h("input", { type: "text", value: val, "aria-label": label }); i.oninput = () => { V[k] = i.value; cb(k); }; const box = h("label", { class: "ct" }, h("span", {}, label), i); ctl.append(box); K.set = Object.assign(K.set || {}, { [k]: v => { V[k] = v; i.value = v; } }); return box; },
      check(k, label, val) { V[k] = val; const i = h("input", { type: "checkbox", checked: val }); i.onchange = () => { V[k] = i.checked; cb(k); }; ctl.append(h("label", { class: "ct ck" }, i, h("span", {}, label))); },
      button(label, fn) { const b = h("button", { type: "button", class: "btn sm", onclick: () => fn(b) }, label); ctl.append(b); return b; },
      row(...p) { const d = h("div", { class: "lrow" }, p); view.append(d); return d; }, box(c) { const d = h("div", { class: c || "" }); view.append(d); return d; },
      canvas(label, c) { const cv = h("canvas", { role: "img", "aria-label": label }), d = h("div", { class: "cvb " + (c || "") }, cv); view.append(d); cv.box = d; return cv; },
      read(items) { read.innerHTML = items.filter(Boolean).map(([a, b, c]) => `<div${c ? ` class="${c}"` : ""}><span>${a}</span><b>${b}</b></div>`).join(""); }, note(t) { let n = el.querySelector(".lnote"); if (!n) { n = h("p", { class: "lnote" }); el.append(n); } n.innerHTML = t; },
      on(f) { cb = f; f(); document.addEventListener("themechange", () => f("theme")); let w = el.clientWidth; new ResizeObserver(() => { if (Math.abs(el.clientWidth - w) > 20) { w = el.clientWidth; f("size"); } }).observe(el); },
      // runs f each frame while on screen and not paused
      loop(f, auto = true) { let run = auto && !matchMedia("(prefers-reduced-motion: reduce)").matches, vis = false; const b = K.button(run ? "Pause" : "Run", () => { run = !run; b.textContent = run ? "Pause" : "Run"; }); new IntersectionObserver(e => { vis = e[0].isIntersecting; }).observe(el); const t = () => { if (run && vis && !document.hidden) f(); requestAnimationFrame(t); }; requestAnimationFrame(t); return { stop() { run = false; b.textContent = "Run"; }, start() { run = true; b.textContent = "Pause"; }, get on() { return run; } }; } };
    return K;
  }
  const F = (v, d = 4) => { if (v === null || v === undefined || Number.isNaN(v)) return "none"; if (!isFinite(v)) return "∞"; const a = Math.abs(v); if (a !== 0 && (a >= 1e5 || a < 1e-3)) { const e = Math.floor(Math.log10(a)), m = (v / Math.pow(10, e)).toFixed(Math.max(0, d - 2)); return `${m}×10<sup>${String(e).replace("-", "−")}</sup>`; } return String(+v.toPrecision(d)).replace("-", "−"); };
  window.Lab = { kit, F, reg(id, fn) { defs[id] = fn; $$(`.lab[data-lab="${id}"]`).forEach(el => { if (el._on) return; el._on = 1; let o = {}; if (el.dataset.opts) o = JSON.parse(el.dataset.opts); try { fn(kit(el, o), o); } catch (e) { el.append(h("p", {}, "This lab could not start: " + e.message)); throw e; } }); } };
})();
