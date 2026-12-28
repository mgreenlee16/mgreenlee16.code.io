/* run.js: runs code. Python runs here (Pyodide). C, C++, Fortran, Rust and Julia are sent to Compiler Explorer (godbolt.org), which compiles and runs them.
   MATLAB code is run by GNU Octave on sagecell.sagemath.org, or opened in Octave Online when it draws plots or needs the control package. */
(function () {
  "use strict";
  const { $, $$, h, load, S } = UI;
  const PY = window.PYODIDE_URL || "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/", CE = window.GODBOLT_URL || "https://godbolt.org", SC = window.SAGECELL_URL || "https://sagecell.sagemath.org", OO = "https://octave-online.net/", GDB = "https://www.onlinegdb.com/online_";
  const LOCAL = { python: 1, js: 1 }, REMOTE = { c: ["c", "cg142", /^x86-64 gcc \d/], cpp: ["c++", "g142", /^x86-64 gcc \d/], fortran: ["fortran", "gfortran142", /^x86-64 gfortran \d/], rust: ["rust", "r1850", /^rustc \d/], julia: ["julia", "julia_1_12_7", /^Julia \d/i] };
  const NAME = { python: "Python", matlab: "MATLAB", c: "C", cpp: "C++", fortran: "Fortran", rust: "Rust", julia: "Julia", js: "JavaScript" };

  // ---------- Python ----------
  const WORKER = `let py;self.onmessage=async e=>{const m=e.data;try{if(!py){postMessage({s:"Loading Python (about 10 MB the first time)…"});const M=await import(m.url+"pyodide.mjs");py=await M.loadPyodide({indexURL:m.url,env:{MPLBACKEND:"Agg",HOME:"/home/pyodide"}});}
let n=0;const w=t=>{n+=t.length;if(n<200000)postMessage({o:t+"\\n"})};py.setStdout({batched:w});py.setStderr({batched:w});
const L=(m.input||"").split("\\n");py.setStdin({stdin:()=>L.length?L.shift():null});
if(m.files)for(const f in m.files)py.FS.writeFile(f,m.files[f]);
postMessage({s:"Loading packages…"});await py.loadPackagesFromImports(m.code,{messageCallback(){}});postMessage({s:"Running…"});
await py.runPythonAsync("import warnings;warnings.filterwarnings('ignore',message='.*non-interactive.*');warnings.filterwarnings('ignore',message='.*parameter as float.*')");
const g=py.toPy({__name__:"__main__"});await py.runPythonAsync(m.code,{globals:g,filename:"your_code.py"});
if(m.code.includes("matplotlib")){const r=await py.runPythonAsync("import matplotlib.pyplot as _p,io as _i,base64 as _b\\n_r=[]\\nfor _n in _p.get_fignums():\\n    _f=_p.figure(_n);_s=_i.BytesIO();_f.savefig(_s,format='png',dpi=130,bbox_inches='tight');_r.append(_b.b64encode(_s.getvalue()).decode())\\n_p.close('all')\\n'|'.join(_r)");if(r)postMessage({f:r.split("|")});}
postMessage({d:1});}catch(x){let t=String(x.message||x);const i=t.indexOf('File "your_code.py"');if(i>0)t="Traceback (most recent call last):\\n  "+t.slice(i);postMessage({d:1,e:t.trim()});}};`;
  let W = null, busy = null;
  function python(code, cb, input) {
    if (!W) { W = new Worker(URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" })), { type: "module" }); W.onerror = e => { const c = busy; W = null; busy = null; if (c) c.done("Python could not be loaded. It comes from cdn.jsdelivr.net, so check your connection."); }; W.onmessage = e => { const m = e.data, c = busy; if (!c) return; if (m.s) c.status(m.s); if (m.o) c.out(m.o); if (m.f) m.f.forEach(b => c.img("data:image/png;base64," + b)); if (m.d) { busy = null; c.done(m.e && /NetworkError|dynamically imported|Failed to fetch|Importing a module/.test(m.e) ? "Python could not be loaded. It comes from cdn.jsdelivr.net, so check your connection." : m.e); } }; }
    if (busy) { cb.done("Another program is still running. Stop it first."); return () => {}; }
    busy = cb; W.postMessage({ code, url: PY, input }); return () => { if (W) W.terminate(); W = null; busy = null; cb.done("Stopped."); };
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
  const eigenOf = code => /#include\s*<Eigen/.test(code) ? [{ id: "eigen", version: "340" }] : [], flagsOf = (lang, args) => [FLAGS[lang], args, lang === "c" ? "-lm" : ""].filter(Boolean).join(" ");
  function remote(lang, code, args, cb, input, again) {
    const ac = new AbortController(); let over = false, redo = null; cb.status("Compiling on godbolt.org…");
    (async () => {
      const c = await compilerFor(lang);
      const r = await fetch(`${CE}/api/compiler/${c.id}/compile`, { method: "POST", signal: ac.signal, headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ source: code, compiler: c.id, lang: REMOTE[lang][0], options: { userArguments: flagsOf(lang, args), executeParameters: { args: [], stdin: input || "" }, compilerOptions: { executorRequest: true }, filters: { execute: true }, tools: [], libraries: eigenOf(code) }, allowStoreCodeDebug: false }) });
      if (!r.ok) throw new Error("status " + r.status); const j = await r.json(), tx = a => (a || []).map(x => x.text).join("\n").replace(/\x1b\[[0-9;]*[mK]/g, ""); if (over) return;
      if (lang === "julia" && j.timedOut && !again) { cb.status("The free service was busy. Trying once more…"); redo = remote(lang, code, args, Object.assign({}, cb, { status: () => {} }), input, true); return; }
      const b = j.buildResult || {}, warn = tx(b.stderr); if (warn.trim()) cb.out(warn.trim() + "\n", "warn"); if (b.code) return cb.done("The compiler reported errors, shown above."); const o = tx(j.stdout); if (o) cb.out(o + "\n"); const e = tx(j.stderr); if (e.trim()) cb.out(e + "\n", "warn");
      cb.done(j.timedOut ? "The program ran too long and was stopped." : j.code ? `The program ended with exit code ${j.code}.` : null);
    })().catch(e => { if (!over) cb.done("Could not reach Compiler Explorer (" + e.message + "). Try OnlineGDB under Open in, or compile it on your computer."); });
    return () => { over = true; ac.abort(); if (redo) redo(); cb.done("Stopped."); };
  }

  // ---------- MATLAB code, run by GNU Octave ----------
  // The service's own embed runs in a hidden frame, so its styles and globals stay out of this page. The policy lets the frame reach that service only.
  const FRAME = `<!DOCTYPE html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' ${SC}; style-src 'unsafe-inline' ${SC}; img-src data: ${SC}; font-src data: ${SC}; connect-src ${SC} ${SC.replace(/^http/, "ws")}"><body><div id="i"></div><div id="o"></div><script>
const say=m=>parent.postMessage(Object.assign({octave:1},m),"*");window.alert=t=>say({e:String(t)});
onmessage=e=>{if(e.source!==parent||!e.data.code)return;sagecell.makeSagecell({inputLocation:"#i",outputLocation:"#o",code:e.data.code,languages:["octave"],editor:"textarea",autoeval:true});
const t=setInterval(()=>{const o=document.querySelector("#o .sagecell_sessionOutput");if(!o||o.classList.contains("sagecell_active"))return;clearInterval(t);say({o:[...o.querySelectorAll("pre")].map(p=>p.textContent).join(""),d:1})},150)};
<\/script><script src="${SC}/static/embedded_sagecell.js" onload="say({ready:1})" onerror="say({e:'x'})"><\/script>`;
  const bare = code => code.replace(/"[^"\n]*"|(^|[\s(\[,;=])'(?:[^'\n]|'')*'/gm, "$1''").replace(/[%#].*$/gm, "");
  const DRAWS = /\b(figure|plot|plot3|semilogx|semilogy|loglog|surf|mesh|contourf?|quiver|histogram|hist|bar|errorbar|subplot|tiledlayout|animatedline|imagesc|pcolor|fplot|bode|bodemag|nyquist|rlocus|pzmap|margin|sgrid)\b\s*(\(|;|$)/m;
  const CONTROL = /\bpkg\s+load\s+(control|signal)|\b(tf|ss|zpk|pole|zero|feedback|step|stepinfo|impulse|lsim|lqr|dlqr|lqe|kalman|place|acker|care|dare|c2d|d2c|ctrb|obsv|damp|dcgain|bandwidth|margin|bode|nyquist|rlocus|pid|minreal|ssdata|tfdata|series|parallel|gram|lyap)\s*\(/;
  const outside = code => DRAWS.test(bare(code)) || CONTROL.test(bare(code));
  const octaveURL = code => OO + "#cmd=" + encodeURIComponent((CONTROL.test(bare(code)) && !/pkg\s+load\s+control/.test(code) ? "pkg load control\n" : "") + code);
  function octave(code, cb) {
    const F = []; let over = false; // more frames start if the first gets no answer, which happens now and then
    const add = () => { const f = h("iframe", { title: "GNU Octave", hidden: true, srcdoc: FRAME }); F.push(f); document.body.append(f); };
    const end = e => { if (over) return; over = true; clearTimeout(t); again.forEach(clearTimeout); removeEventListener("message", on); F.forEach(f => f.remove()); cb.done(e); }, lost = "Could not reach the Octave service at sagecell.sagemath.org. Use Octave Online under Open in.";
    const t = setTimeout(() => end("No answer after 60 seconds, so this was stopped. Try Octave Online under Open in."), 60000), again = [6000, 14000].map(ms => setTimeout(() => { cb.status("Still waiting, so asking again…"); add(); }, ms));
    const on = e => {
      const f = F.find(f => f.contentWindow === e.source); if (!f || !e.data || !e.data.octave) return; const m = e.data;
      if (m.ready) { cb.status("Running in GNU Octave on sagecell.sagemath.org…"); f.contentWindow.postMessage({ code: "format short\n" + code }, "*"); } if (m.e) return end(m.e === "x" ? lost : m.e);
      // Three lines stand above the code (two from the service, one from here), so the line numbers in its messages are shifted back.
      if (m.d) { const o = m.o.replace(/\/tmp\/tmp\w+\.input at line (\d+)/g, (_, n) => "your code at line " + (n - 3)).replace(/near line (\d+), column/g, (_, n) => `near line ${n - 3}, column`), bad = /(^|\n)(error: [^\n]*\n(error: called from|$)|parse error)/.test(o); if (o) cb.out(o, bad ? "warn" : undefined); end(bad ? "Octave reported an error, shown above." : null); }
    };
    addEventListener("message", on); cb.status("Contacting the Octave service…"); add(); return () => end("Stopped.");
  }
  const can = l => !!(LOCAL[l] || REMOTE[l] || l === "matlab");
  const run = (lang, code, args, cb, input) => lang === "python" ? python(code, cb, input) : lang === "js" ? js(code, cb) : lang === "matlab" ? octave(code, cb) : remote(lang, code, args, cb, input);

  // ---------- open the code somewhere else ----------
  const copy = t => { const a = h("textarea", { style: "position:fixed;opacity:0", "aria-hidden": "true" }); a.value = t; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { /* the async way below */ } a.remove(); if (!ok && navigator.clipboard) navigator.clipboard.writeText(t).catch(() => {}); };
  const explorerURL = (lang, code, args) => { const c = REMOTE[lang], id = (ids[lang] || {}).id || c[1], o = { options: flagsOf(lang, args), libs: eigenOf(code).map(l => ({ name: l.id, ver: l.version })) }; if (id) o.id = id; const s = { sessions: [{ id: 1, language: c[0], source: code, compilers: id ? [o] : [], executors: id ? [{ compiler: o, stdin: "", arguments: "" }] : [] }] }; return `${CE}/clientstate/${encodeURIComponent(btoa(JSON.stringify(s).replace(/[\u007F-\uFFFF]/g, x => "\\u" + ("000" + x.charCodeAt(0).toString(16)).slice(-4))))}`; };
  const PAGE = { c: "c_compiler", cpp: "c++_compiler", fortran: "fortran_compiler", rust: "rust_compiler", bash: "bash_shell" };
  function openIn(lang, code, args) {
    const L = []; if (PAGE[lang]) L.push(["OnlineGDB", lang === "bash" ? "Runs it in a browser terminal. The code is copied: paste it there, then press Run." : "Step through it with a debugger. The code is copied: paste it there, then press Debug.", () => GDB + PAGE[lang], 1]);
    if (REMOTE[lang]) L.push(["Compiler Explorer", "Opens with the code filled in, next to its assembly.", () => explorerURL(lang, code(), args ? args() : "")]);
    if (lang === "matlab") L.push(["Octave Online", "Opens and runs the code. Draws plots and has the control package.", () => octaveURL(code())], ["MATLAB Online", "The real MATLAB, with a MathWorks account. The code is copied: paste it there.", () => "https://matlab.mathworks.com/", 1]);
    if (!L.length) return null;
    const d = h("details", { class: "oi" }, h("summary", {}, "Open in"), h("div", {}, L.map(([n, t, u, c]) => { const a = h("a", { href: "#", target: "_blank", rel: "noopener" }, h("b", {}, n), h("span", {}, t)); a.onclick = () => { a.href = u(); if (c) copy(code()); d.open = false; }; a.onauxclick = a.onclick; return a; }))); return d;
  }
  addEventListener("click", e => $$("details.oi[open]").forEach(d => { if (!d.contains(e.target)) d.open = false; }));
  addEventListener("keydown", e => { if (e.key === "Escape") $$("details.oi[open]").forEach(d => { d.open = false; $("summary", d).focus(); }); });

  // ---------- run into an output box ----------
  function go(btn, out, lang, code, args, after, input) {
    if (btn._stop) { btn._stop(); return; } const label = btn.textContent;
    if (lang === "matlab" && outside(code)) { const u = octaveURL(code); open(u, "_blank", "noopener"); out.hidden = false; out.innerHTML = ""; out.append(h("div", { class: "st", role: "status" }, "This code draws a plot or uses the control package, so it runs in Octave Online, in a new tab. Close the welcome box there. The result takes a few seconds; if nothing appears, ", h("a", { href: u, target: "_blank", rel: "noopener" }, "open it again"), ".")); return; }
    out.hidden = false; out.innerHTML = ""; const st = h("div", { class: "st", role: "status" }, "Starting…"), pre = h("pre", {}); out.append(st, pre); let text = "", ended = false; btn.textContent = "Stop";
    const cb = { status: s => { st.textContent = s; }, out: (s, c) => { if (c) pre.append(h("span", { class: c }, s)); else { text += s; pre.append(s); } }, img: src => out.append(h("img", { src, alt: "The plot your code drew" })), done: e => { if (ended) return; ended = true; btn._stop = null; btn.textContent = label; if (e) { st.remove(); pre.append(h("span", { class: "err" }, e)); } else { st.remove(); if (!text && !out.querySelector("img")) pre.append(h("span", { class: "st" }, "Finished. Nothing was printed.")); } if (after) after(text, e); } };
    btn._stop = run(lang, code, args, cb, input); if (ended) btn._stop = null;
  }
  async function edit(parent, lang, doc, onRun, onChange) { await load("vendor/editor.js"); return window.CM.create(parent, lang, doc, onRun, onChange); }
  const norm = s => s.trim().split(/\s+/).join(" ");
  const same = (a, b) => { const x = norm(a).split(" "), y = norm(b).split(" "); return x.length === y.length && x.every((t, i) => t === y[i] || (isFinite(t) && isFinite(y[i]) && Math.abs(t - y[i]) <= 1e-3 * Math.max(1e-6, Math.abs(y[i])))); };

  $$(".code.runs").forEach(c => {
    const lang = c.dataset.lang, out = $(".out", c), code = () => c._ed ? c._ed.state.doc.toString() : $(".src code", c).textContent, rn = $(".rn", c), ed = $(".ed", c);
    if (!can(lang)) { rn.remove(); ed.remove(); return; } const oi = openIn(lang, code, () => c.dataset.args || ""); if (oi) ed.before(oi); const fire = () => { const f = $(".figout", c); if (f) f.remove(); go(rn, out, lang, code(), c.dataset.args || ""); }; rn.onclick = fire; if (REMOTE[lang]) rn.title = "Sends this code to godbolt.org to compile and run"; if (lang === "matlab") rn.title = outside(code()) ? "Opens this code in Octave Online, in a new tab" : "Sends this code to sagecell.sagemath.org to run in GNU Octave";
    ed.onclick = async () => { if (c._ed) { const orig = $(".src code", c).textContent; c._ed.destroy(); c._ed = null; $(".edbox", c).remove(); $(".src", c).hidden = false; ed.textContent = "Edit"; void orig; return; } ed.disabled = true; try { const b = h("div", { class: "edbox" }); $(".src", c).before(b); const v = await edit(b, lang, $(".src code", c).textContent, fire); $(".src", c).hidden = true; c._ed = v; ed.textContent = "Undo edits"; v.focus(); } catch (e) { ed.textContent = "Editor failed to load"; } ed.disabled = false; };
  });

  // ---------- exercises ----------
  const cd = $("#cdata") ? JSON.parse($("#cdata").textContent) : {};
  $$(".chal").forEach(async b => {
    const id = b.dataset.c, d = cd[id], lang = d.lang, box = $(".ced", b), key = "code." + id, start = S.get(key, null) || d.start; let v = null; const ta = h("div", { class: "edbox" }), out = h("div", { class: "out", hidden: true }), vd = h("p", { class: "vd", role: "status" });
    const get = () => v ? v.state.doc.toString() : start, solved = () => { const s = S.get("chal", {}); s[id] = 1; S.set("chal", s); b.classList.add("ok"); };
    if (S.get("chal", {})[id]) b.classList.add("ok");
    {
      const verdict = (ok, m) => { vd.className = "vd " + (ok ? "good" : "bad"); vd.textContent = m; if (ok) solved(); };
      const rb = h("button", { type: "button", class: "btn sm ghost" }, "Run"), cb = h("button", { type: "button", class: "btn sm" }, "Check my answer"), rs = h("button", { type: "button", class: "lnk" }, "Start over");
      rb.onclick = () => { vd.textContent = ""; go(rb, out, lang, get(), ""); };
      const paste = () => { const inp = h("textarea", { rows: 4, "aria-label": "Paste your program's output", placeholder: "Paste the output here" }), pb = h("button", { type: "button", class: "btn sm ghost" }, "Check this output"); pb.onclick = () => same(inp.value, d.expect) ? verdict(true, "Correct. The output matches.") : verdict(false, "Not yet: the output should be\n" + d.expect); return h("details", { class: "paste" }, h("summary", {}, "Ran it somewhere else? Paste the output"), h("div", { class: "row col" }, inp, pb)); };
      const runs = can(lang), pd = (lang === "matlab" || !runs) && d.expect ? paste() : null; if (!runs) pd.open = true;
      cb.onclick = () => { vd.textContent = ""; if (pd && outside(get())) { pd.open = true; $("textarea", pd).focus(); verdict(false, "This code draws a plot or uses the control package, so it cannot be checked here. Press Run, then paste the output below."); return; } go(cb, out, lang, get() + (d.test ? "\n" + d.test : ""), "", (t, e) => { if (e) verdict(false, /Assertion/.test(e) ? "Not yet: a test failed. The last line above says which." : "Not yet: the program did not finish cleanly."); else if (!(d.test && !d.out) && !same(t, d.expect)) verdict(false, "Not yet: the output should be\n" + d.expect); else { const src = get().replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""), miss = (d.need || []).find(([re, , not]) => new RegExp(re).test(src) === !!not); if (miss) verdict(false, "Almost: " + miss[1]); else verdict(true, d.test ? "Correct. Every test passed." : "Correct. The output matches."); } }); };
      rs.onclick = () => { S.set(key, null); if (v) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: d.start } }); vd.textContent = ""; };
      box.append(ta, h("div", { class: "row" }, runs ? [rb, cb] : null, openIn(lang, get), rs), vd, out); if (pd) box.append(pd);
    }
    const mk = async () => { v = await edit(ta, lang, start, () => { const r = $(".row .ghost", b); if (r) r.click(); }, s => S.set(key, s)); };
    if ("IntersectionObserver" in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); mk().catch(() => { ta.append(h("pre", {}, start)); }); } }, { rootMargin: "400px" }); io.observe(b); } else mk();
  });
  window.Run = { go, edit, can, openIn, outside, octaveURL, explorerURL, NAME, REMOTE, CE };
})();
