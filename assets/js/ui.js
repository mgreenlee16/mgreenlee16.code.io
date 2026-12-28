/* ui.js: theme, text size, menu, search, copy buttons and saved progress. Progress lives only in this browser. */
(function () {
  "use strict";
  const ROOT = document.body.dataset.root || "./";
  const S = {
    get(k, d) { try { const v = localStorage.getItem("lc." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("lc." + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
    raw(k, v) { try { localStorage.setItem("lc." + k, v); } catch (e) { /* storage unavailable */ } },
  };
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const h = (t, a, ...kids) => { const e = document.createElement(t); for (const k in a || {}) { if (k === "html") e.innerHTML = a[k]; else if (k.startsWith("on")) e.addEventListener(k.slice(2), a[k]); else if (k.startsWith("aria-") && a[k] != null) e.setAttribute(k, String(a[k])); else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k] === true ? "" : a[k]); } e.append(...kids.flat().filter(x => x != null)); return e; };
  const loaded = {};
  const load = src => loaded[src] || (loaded[src] = new Promise((ok, no) => document.head.appendChild(h("script", { src: ROOT + "assets/" + src, onload: ok, onerror: () => { delete loaded[src]; no(new Error("Could not load " + src)); } }))));

  $("[data-theme-toggle]").onclick = () => { const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; S.raw("theme", t); document.dispatchEvent(new Event("themechange")); };
  $$("[data-size]").forEach(b => b.onclick = () => { let s = +(S.get("size", 100)) || 100; s = Math.max(80, Math.min(150, s + 8 * b.dataset.size)); document.documentElement.style.fontSize = s + "%"; S.raw("size", s); });
  const menu = $(".menu"); menu.onclick = () => { const o = $(".top").classList.toggle("open"); menu.setAttribute("aria-expanded", o); };

  // one menu open at a time; a click outside or Escape closes it
  const nms = $$(".nm"); nms.forEach(d => d.addEventListener("toggle", () => { if (d.open) nms.forEach(o => { if (o !== d) o.open = false; }); }));
  document.addEventListener("click", e => { nms.forEach(d => { if (d.open && (!d.contains(e.target) || e.target.closest("a"))) d.open = false; }); if (!e.target.closest(".top") || e.target.closest(".top nav a")) { $(".top").classList.remove("open"); menu.setAttribute("aria-expanded", false); } });
  document.addEventListener("keydown", e => { if (e.key === "Escape") nms.forEach(d => { if (d.open) { d.open = false; $("summary", d).focus(); } }); });

  // the list of the track's lessons: beside the text on wide screens, folded above it on others
  const rail = $(".rail"), wide = matchMedia("(min-width:80rem)"); if (rail) { const f = () => { rail.open = wide.matches; }; wide.addEventListener("change", f); f(); }

  // copy buttons
  document.addEventListener("click", async e => { const b = e.target.closest(".cp"); if (!b) return; const c = b.closest(".code"), t = c._ed ? c._ed.state.doc.toString() : $("code", c).textContent; try { await navigator.clipboard.writeText(t); b.textContent = "Copied"; } catch (x) { b.textContent = "Copy failed"; } setTimeout(() => { b.textContent = "Copy"; }, 1500); });

  // search
  let dlg;
  async function find() {
    if (!dlg) {
      await load("js/data-search.js"); const inp = h("input", { type: "search", placeholder: "Search lessons and labs", "aria-label": "Search lessons and labs" }), ul = h("ul", {});
      dlg = h("dialog", { class: "find" }, inp, ul); document.body.append(dlg);
      const go = () => { const w = inp.value.toLowerCase().split(/\s+/).filter(Boolean); ul.innerHTML = ""; if (!w.length) return; const R = window.SEARCH.map(x => { let s = 0; const t = x.t.toLowerCase(), b = (x.b + " " + x.k).toLowerCase(), hh = x.h.toLowerCase(); for (const k of w) { const v = (t.includes(k) ? 6 : 0) + (b.includes(k) ? 3 : 0) + (hh.includes(k) ? 2 : 0); if (!v) return [0, x]; s += v; } return [s, x]; }).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 14); if (!R.length) ul.append(h("li", { class: "none" }, "Nothing matches. Try one word, such as shock or Kalman.")); for (const [, x] of R) ul.append(h("li", {}, h("a", { href: ROOT + x.u }, h("b", {}, x.t), h("span", {}, x.k + ": " + x.b.replace(/[`$*]/g, ""))))); };
      inp.oninput = go; dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
      inp.addEventListener("keydown", e => { if (e.key === "Enter") { const a = $("a", ul); if (a) location.href = a.href; } });
    }
    dlg.showModal(); $("input", dlg).select();
  }
  $("[data-find]").onclick = find;
  document.addEventListener("keydown", e => { if ((e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !e.target.isContentEditable) || (e.key === "k" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); find(); } });

  // progress
  const P = {
    done: id => !!S.get("done", {})[id], count: () => Object.keys(S.get("done", {})).length,
    setDone(id, v) { const d = S.get("done", {}); if (v) d[id] = 1; else delete d[id]; S.set("done", d); if (v) S.set("last", id); document.dispatchEvent(new Event("progress")); },
    q: () => S.get("q", {}), answer(id, ok) { const q = S.get("q", {}); q[id] = ok ? (q[id] === 1 || q[id] === undefined ? 1 : Math.min(1, q[id] + 1)) : -1; S.set("q", q); document.dispatchEvent(new Event("progress")); },
  };
  $$(".rail a").forEach(a => { if (P.done(a.dataset.id)) { a.classList.add("on"); a.append(h("span", { class: "sr-only" }, " (done)")); } });
  window.UI = { ROOT, S, $, $$, h, load, P, touch: matchMedia("(hover: none)").matches };
})();
