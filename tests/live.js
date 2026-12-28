// Presses the real buttons on the real pages. Compiled languages and MATLAB go to the outside services, so this needs a network and a few minutes.
// Every example must print its recorded output. Every exercise must accept its own solution and refuse its unfinished start.
// Usage: PYODIDE=/path/to/pyodide node tests/live.js godbolt|matlab|python [base address of a published copy, or -] [track/]
const http = require("http"), fs = require("fs"), path = require("path"), { chromium } = require("playwright"), R = path.join(__dirname, "..") + "/", PY = path.resolve(process.env.PYODIDE || "pyodide") + "/";
const { parse } = require("../src/md.js"), O = require("../content/outputs.json"), T = require("../src/tracks.js"), [kind, site, only = ""] = process.argv.slice(2).map(x => x === "-" ? "" : x);
const SET = { godbolt: ["c", "cpp", "fortran", "rust", "julia"], matlab: ["matlab"], python: ["python"] }[kind], J = [];
for (const id of T.flatMap(t => t.lessons.map(s => t.id + "/" + s)).concat("extra/compare")) {
  if (!id.startsWith(only)) continue;
  const L = parse(fs.readFileSync(R + "content/" + id + ".md", "utf8"), { root: "", lesson: id, outputs: O }), u = id === "extra/compare" ? "compare.html" : `learn/${id}.html`;
  const rs = L.runs.filter(r => SET.includes(r.lang) && !r.opts.check && !r.opts.mpi), cs = L.challenges.filter(c => SET.includes(c.lang)); if (cs.length || (kind !== "python" && rs.length)) J.push({ u, runs: kind === "python" ? [] : rs, cs });
}
const toks = s => s.replace(/[[\],()=]/g, " ").trim().split(/\s+/), num = x => parseFloat(x), same = (a, b) => { const x = toks(a), y = toks(b); return x.length === y.length && x.every((t, i) => t === y[i] || (isFinite(num(t)) && Math.abs(num(t) - num(y[i])) <= 2e-2 * Math.max(1e-6, Math.abs(num(y[i]))))); };
const srv = http.createServer((q, s) => { const u = q.url.split("?")[0], f = u.startsWith("/py/") ? PY + u.slice(4) : R + u.slice(1); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".json": "application/json", ".svg": "image/svg+xml" }[path.extname(f)] || "application/octet-stream" }); s.end(d || ""); }); });
srv.listen(0, async () => {
  const base = site || `http://localhost:${srv.address().port}/`, b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: "localhost" } } : {}); let i = 0, n = 0, bad = 0, tabs = 0; const fail = m => { bad++; console.log("FAIL " + m); };
  await Promise.all(Array.from({ length: kind === "matlab" ? 3 : 4 }, async () => {
    const c = await b.newContext(); if (!site) await c.addInitScript(u => { if (location.hostname === "localhost") window.PYODIDE_URL = u + "py/"; }, base); const p = await c.newPage(); p.on("popup", w => { tabs++; w.close().catch(() => {}); });
    const goto = async (u, code) => { await p.goto(base + "about.html"); await p.evaluate(x => { localStorage.clear(); for (const k in x) localStorage.setItem("lc.code." + k, JSON.stringify(x[k])); }, code || {}); await p.goto(base + u); };
    while (i < J.length) {
      const j = J[i++]; try {
        if (j.runs.length) {
          await goto(j.u); await p.evaluate(() => document.querySelectorAll(".code.runs").forEach(e => { e.hidden = false; }));
          for (const r of j.runs) {
            const h = await p.evaluateHandle(([l, code]) => [...document.querySelectorAll(".code.runs")].find(e => e.dataset.lang === l && !e._seen && e.querySelector(".src code").textContent.trim() === code.trim()), [r.lang, r.code]); if (!(await h.evaluate(x => !!x))) { fail(`${j.u}: no button for ${r.code.slice(0, 40)}`); continue; }
            n++; const before = tabs; await h.evaluate(x => { x._seen = 1; x.querySelector(".rn").click(); }); await p.waitForFunction(x => !x.querySelector(".rn")._stop, h, { timeout: 90000 }); if (tabs > before || /new tab/.test(await h.evaluate(x => x.querySelector(".out").innerText))) continue;
            const got = await h.evaluate(x => [...x.querySelector(".out pre").childNodes].filter(q => q.className !== "warn").map(q => q.textContent).join("")), want = (O[r.id] || {}).out || ""; if (!same(got, want)) fail(`${j.u} ${r.lang}: ${r.code.split("\n")[0]}\n  got  ${JSON.stringify(got.slice(0, 260))}\n  want ${JSON.stringify(want.slice(0, 260))}`);
          }
        }
        for (const part of ["start", "solution"]) if (j.cs.length) {
          await goto(j.u, Object.fromEntries(j.cs.map(x => [x.id, Array.isArray(x[part]) ? x[part].join("\n") : x[part]])));
          for (const x of j.cs) { const e = p.locator(`.chal[data-c="${x.id}"]`); n++; await e.scrollIntoViewIfNeeded(); await e.locator(".cm-editor").waitFor({ timeout: 20000 }); await e.getByRole("button", { name: "Check my answer" }).click(); await p.waitForFunction(q => q.textContent, await e.locator(".vd").elementHandle(), { timeout: 90000 }); const v = await e.locator(".vd").innerText(), ok = /^Correct/.test(v); if (/cannot be checked here/.test(v)) { if (part === "solution") console.log("paste only: " + x.id); continue; } if (ok !== (part === "solution")) fail(`${x.id}: ${part} gives "${v.slice(0, 200)}" ${(await e.locator(".out").innerText()).slice(-300)}`); }
        }
      } catch (e) { fail(j.u + ": " + e.message.split("\n")[0]); }
    }
  }));
  console.log(`${kind}: ${n} presses, ${tabs} opened in a new tab, ${bad} failed`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
