/* run.js: runs code. Python runs here (Pyodide). C, C++, Fortran, Rust and Julia are sent to Compiler Explorer (godbolt.org), which compiles and runs them. */
(function () {
  "use strict";
  const { $, $$, h, load, S } = UI;
  const PY = window.PYODIDE_URL || "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/", CE = window.GODBOLT_URL || "https://godbolt.org";
  const LOCAL = { python: 1, js: 1 }, REMOTE = { c: ["c", "cg142", /^x86-64 gcc \d/], cpp: ["c++", "g142", /^x86-64 gcc \d/], fortran: ["fortran", "gfortran142", /^x86-64 gfortran \d/], rust: ["rust", "", /^rustc \d/], julia: ["julia", "", /^Julia \d/i] };
  const NAME = { python: "Python", matlab: "MATLAB", c: "C", cpp: "C++", fortran: "Fortran", rust: "Rust", julia: "Julia", js: "JavaScript" };

  // ---------- Python ----------
  const WORKER = `let py;self.onmessage=async e=>{const m=e.data;try{if(!py){postMessage({s:"Loading Python (about 10 MB the first time)…"});const M=await import(m.url+"pyodide.mjs");py=await M.loadPyodide({indexURL:m.url,env:{MPLBACKEND:"Agg",HOME:"/home/pyodide"}});}
let n=0;const w=t=>{n+=t.length;if(n<200000)postMessage({o:t+"\\n"})};py.setStdout({batched:w});py.setStderr({batched:w});
if(m.files)for(const f in m.files)py.FS.writeFile(f,m.files[f]);
postMessage({s:"Loading packages…"});await py.loadPackagesFromImports(m.code,{messageCallback(){}});postMessage({s:"Running…"});
await py.runPythonAsync("import warnings;warnings.filterwarnings('ignore',message='.*non-interactive.*');warnings.filterwarnings('ignore',message='.*parameter as float.*')");
const g=py.toPy({__name__:"__main__"});await py.runPythonAsync(m.code,{globals:g,filename:"your_code.py"});
if(m.code.includes("matplotlib")){const r=await py.runPythonAsync("import matplotlib.pyplot as _p,io as _i,base64 as _b\\n_r=[]\\nfor _n in _p.get_fignums():\\n    _f=_p.figure(_n);_s=_i.BytesIO();_f.savefig(_s,format='png',dpi=130,bbox_inches='tight');_r.append(_b.b64encode(_s.getvalue()).decode())\\n_p.close('all')\\n'|'.join(_r)");if(r)postMessage({f:r.split("|")});}
postMessage({d:1});}catch(x){let t=String(x.message||x);const i=t.indexOf('File "your_code.py"');if(i>0)t="Traceback (most recent call last):\\n  "+t.slice(i);postMessage({d:1,e:t.trim()});}};`;
  let W = null, busy = null;
  function python(code, cb) {
    if (!W) { W = new Worker(URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" })), { type: "module" }); W.onerror = e => { const c = busy; W = null; busy = null; if (c) c.done("Python could not be loaded. It comes from cdn.jsdelivr.net, so check your connection."); }; W.onmessage = e => { const m = e.data, c = busy; if (!c) return; if (m.s) c.status(m.s); if (m.o) c.out(m.o); if (m.f) m.f.forEach(b => c.img("data:image/png;base64," + b)); if (m.d) { busy = null; c.done(m.e && /NetworkError|dynamically imported|Failed to fetch|Importing a module/.test(m.e) ? "Python could not be loaded. It comes from cdn.jsdelivr.net, so check your connection." : m.e); } }; }
    if (busy) { cb.done("Another program is still running. Stop it first."); return () => {}; }
    busy = cb; W.postMessage({ code, url: PY }); return () => { if (W) W.terminate(); W = null; busy = null; cb.done("Stopped."); };
  }
  function js(code, cb) {
    const w = new Worker(URL.createObjectURL(new Blob([`const f=x=>typeof x==="string"?x:JSON.stringify(x);console.log=(...a)=>postMessage({o:a.map(f).join(" ")+"\\n"});const process={stdout:{write:s=>postMessage({o:s})}};onmessage=async e=>{try{await (0,eval)("(async()=>{"+e.data+"\\n})()");postMessage({d:1})}catch(x){postMessage({d:1,e:String(x)})}}`], { type: "text/javascript" })));
    const t = setTimeout(() => { w.terminate(); cb.done("Stopped after 20 seconds."); }, 20000); w.onmessage = e => { if (e.data.o) cb.out(e.data.o); if (e.data.d) { clearTimeout(t); w.terminate(); cb.done(e.data.e); } }; w.postMessage(code); return () => { clearTimeout(t); w.terminate(); cb.done("Stopped."); };
  }

  // ---------- Compiler Explorer ----------
  const ids = {};
  async function compilerFor(lang) {
    if (ids[lang]) return ids[lang]; const [ce, want, re] = REMOTE[lang];
    const r = await fetch(`${CE}/api/compilers/${encodeURIComponent(ce)}?fields=id,name,semver`, { headers: { Accept: "application/json" } }); if (!r.ok) throw new Error("status " + r.status); const L = await r.json();
    const v = x => (String(x.semver || x.name).match(/\d+/g) || []).slice(0, 3).reduce((a, d, i) => a + d * Math.pow(1000, 2 - i), 0);
    const hit = L.find(x => x.id === want) || L.filter(x => re.test(x.name)).sort((a, b) => v(b) - v(a))[0]; if (!hit) throw new Error("no compiler for " + lang); return ids[lang] = hit;
  }
  const FLAGS = { c: "-std=c17 -Wall -O1", cpp: "-std=c++20 -Wall -O1", fortran: "-Wall -O1", rust: "-O", julia: "" };
  function remote(lang, code, args, cb) {
    const ac = new AbortController(); let over = false; cb.status("Compiling on godbolt.org…");
    (async () => {
      const c = await compilerFor(lang); const eigen = /#include\s*<Eigen/.test(code);
      const ua = [FLAGS[lang], args, lang === "c" ? "-lm" : ""].filter(Boolean).join(" ");
      const r = await fetch(`${CE}/api/compiler/${c.id}/compile`, { method: "POST", signal: ac.signal, headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ source: code, compiler: c.id, lang: REMOTE[lang][0], options: { userArguments: ua, executeParameters: { args: [], stdin: "" }, compilerOptions: { executorRequest: true }, filters: { execute: true }, tools: [], libraries: eigen ? [{ id: "eigen", version: "340" }] : [] }, allowStoreCodeDebug: false }) });
      if (!r.ok) throw new Error("status " + r.status); const j = await r.json(), tx = a => (a || []).map(x => x.text).join("\n").replace(/\x1b\[[0-9;]*[mK]/g, ""); if (over) return;
      const b = j.buildResult || {}, warn = tx(b.stderr); if (warn.trim()) cb.out(warn.trim() + "\n", "warn"); if (b.code) return cb.done("The compiler reported errors, shown above."); const o = tx(j.stdout); if (o) cb.out(o + "\n"); const e = tx(j.stderr); if (e.trim()) cb.out(e + "\n", "warn");
      cb.done(j.timedOut ? "The program ran too long and was stopped." : j.code ? `The program ended with exit code ${j.code}.` : null);
    })().catch(e => { if (!over) cb.done("Could not reach Compiler Explorer (" + e.message + "). Copy the code and compile it on your computer, or use Open in Compiler Explorer."); });
    return () => { over = true; ac.abort(); cb.done("Stopped."); };
  }
  const can = l => !!(LOCAL[l] || REMOTE[l]);
  const run = (lang, code, args, cb) => lang === "python" ? python(code, cb) : lang === "js" ? js(code, cb) : remote(lang, code, args, cb);

  // ---------- run into an output box ----------
  function go(btn, out, lang, code, args, after) {
    if (btn._stop) { btn._stop(); return; } const label = btn.textContent;
    out.hidden = false; out.innerHTML = ""; const st = h("div", { class: "st", role: "status" }, "Starting…"), pre = h("pre", {}); out.append(st, pre); let text = "", ended = false; btn.textContent = "Stop";
    const cb = { status: s => { st.textContent = s; }, out: (s, c) => { if (c) pre.append(h("span", { class: c }, s)); else { text += s; pre.append(s); } }, img: src => out.append(h("img", { src, alt: "The plot your code drew" })), done: e => { if (ended) return; ended = true; btn._stop = null; btn.textContent = label; if (e) { st.remove(); pre.append(h("span", { class: "err" }, e)); } else { st.remove(); if (!text && !out.querySelector("img")) pre.append(h("span", { class: "st" }, "Finished. Nothing was printed.")); } if (after) after(text, e); } };
    btn._stop = run(lang, code, args, cb);
  }
  async function edit(parent, lang, doc, onRun, onChange) { await load("vendor/editor.js"); return window.CM.create(parent, lang, doc, onRun, onChange); }
  const norm = s => s.trim().split(/\s+/).join(" ");
  const same = (a, b) => { const x = norm(a).split(" "), y = norm(b).split(" "); return x.length === y.length && x.every((t, i) => t === y[i] || (isFinite(t) && isFinite(y[i]) && Math.abs(t - y[i]) <= 1e-3 * Math.max(1e-6, Math.abs(y[i])))); };

  $$(".code.runs").forEach(c => {
    const lang = c.dataset.lang, out = $(".out", c), code = () => c._ed ? c._ed.state.doc.toString() : $(".src code", c).textContent, rn = $(".rn", c), ed = $(".ed", c);
    if (!can(lang)) { rn.remove(); ed.remove(); return; } const fire = () => { const f = $(".figout", c); if (f) f.remove(); go(rn, out, lang, code(), c.dataset.args || ""); }; rn.onclick = fire; if (REMOTE[lang]) rn.title = "Sends this code to godbolt.org to compile and run";
    ed.onclick = async () => { if (c._ed) { const orig = $(".src code", c).textContent; c._ed.destroy(); c._ed = null; $(".edbox", c).remove(); $(".src", c).hidden = false; ed.textContent = "Edit"; void orig; return; } ed.disabled = true; try { const b = h("div", { class: "edbox" }); $(".src", c).before(b); const v = await edit(b, lang, $(".src code", c).textContent, fire); $(".src", c).hidden = true; c._ed = v; ed.textContent = "Undo edits"; v.focus(); } catch (e) { ed.textContent = "Editor failed to load"; } ed.disabled = false; };
  });

  // ---------- exercises ----------
  const cd = $("#cdata") ? JSON.parse($("#cdata").textContent) : {};
  $$(".chal").forEach(async b => {
    const id = b.dataset.c, d = cd[id], lang = d.lang, box = $(".ced", b), key = "code." + id, start = S.get(key, null) || d.start; let v = null; const ta = h("div", { class: "edbox" }), out = h("div", { class: "out", hidden: true }), vd = h("p", { class: "vd", role: "status" });
    const get = () => v ? v.state.doc.toString() : start, solved = () => { const s = S.get("chal", {}); s[id] = 1; S.set("chal", s); b.classList.add("ok"); };
    if (S.get("chal", {})[id]) b.classList.add("ok");
    if (can(lang)) {
      const verdict = (ok, m) => { vd.className = "vd " + (ok ? "good" : "bad"); vd.textContent = m; if (ok) solved(); };
      const rb = h("button", { type: "button", class: "btn sm ghost" }, "Run"), cb = h("button", { type: "button", class: "btn sm" }, "Check my answer"), rs = h("button", { type: "button", class: "lnk" }, "Start over");
      rb.onclick = () => { vd.textContent = ""; go(rb, out, lang, get(), ""); };
      cb.onclick = () => { vd.textContent = ""; go(cb, out, lang, get() + (d.test ? "\n" + d.test : ""), "", (t, e) => { if (e) verdict(false, /Assertion/.test(e) ? "Not yet: a test failed. The last line above says which." : "Not yet: the program did not finish cleanly."); else if (d.test || same(t, d.expect)) verdict(true, "Correct. Every test passed."); else verdict(false, "Not yet: the output should be\n" + d.expect); }); };
      rs.onclick = () => { S.set(key, null); if (v) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: d.start } }); vd.textContent = ""; };
      box.append(ta, h("div", { class: "row" }, rb, cb, rs), vd, out);
    } else {
      const inp = h("textarea", { rows: 4, "aria-label": "Paste your program's output", placeholder: "Run it in " + (NAME[lang] || lang) + " and paste the output here" }), cb = h("button", { type: "button", class: "btn sm" }, "Check my output");
      cb.onclick = () => { const ok = same(inp.value, d.expect); vd.className = "vd " + (ok ? "good" : "bad"); vd.textContent = ok ? "Correct. The output matches." : "That does not match yet. The output should be:\n" + d.expect; if (ok) solved(); };
      box.append(ta, h("div", { class: "row col" }, inp, cb), vd);
    }
    const mk = async () => { v = await edit(ta, lang, start, () => { const r = $(".row .ghost", b); if (r) r.click(); }, s => S.set(key, s)); };
    if ("IntersectionObserver" in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); mk().catch(() => { ta.append(h("pre", {}, start)); }); } }, { rootMargin: "400px" }); io.observe(b); } else mk();
  });
  window.Run = { go, edit, can, NAME, REMOTE, CE };
})();
