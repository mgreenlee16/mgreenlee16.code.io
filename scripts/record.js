// Runs every code block marked "run" or "check" and every exercise solution with the real compiler or interpreter,
// and stores what it printed in content/outputs.json. Usage: npm run record [-- track/lesson-prefix] [--force]
const fs = require("fs"), path = require("path"), os = require("os"); const { spawn } = require("child_process"); const { parse } = require("../src/md.js"); const TRACKS = require("../src/tracks.js");
const R = path.join(__dirname, ".."), OF = path.join(R, "content/outputs.json"); const outputs = fs.existsSync(OF) ? JSON.parse(fs.readFileSync(OF)) : {};
const args = process.argv.slice(2), force = args.includes("--force"), pre = args.find(a => !a.startsWith("--")) || "";
const sh = (cmd, cwd, stdin, t = 90000) => new Promise(ok => { const p = spawn("bash", ["-c", cmd], { cwd, env: Object.assign({}, process.env, { MPLBACKEND: "Agg", OMP_NUM_THREADS: "4", OMPI_ALLOW_RUN_AS_ROOT: "1", OMPI_ALLOW_RUN_AS_ROOT_CONFIRM: "1", GNUTERM: "svg", LC_ALL: "C.UTF-8" }) }); let o = "", e = ""; const k = setTimeout(() => { e += "TIMEOUT"; p.kill("SIGKILL"); }, t); p.stdout.on("data", d => o += d); p.stderr.on("data", d => e += d); p.on("close", c => { clearTimeout(k); ok({ c, o, e }); }); p.stdin.end(stdin || ""); });
const JULIA = process.env.JULIA || "julia";
const RUN = {
  python: () => ["m.py", "python3 m.py"], matlab: () => ["m.m", "octave --no-gui --quiet --norc --eval \"page_screen_output(false); warning('off','all'); pkg load control; source('m.m')\""],
  c: a => ["m.c", `gcc -std=c17 -Wall ${a || "-O1"} m.c -o m -lm && ./m`], cpp: a => ["m.cpp", `g++ -std=c++20 -Wall -I/usr/include/eigen3 ${a || "-O1"} m.cpp -o m && ./m`],
  fortran: a => ["m.f90", `gfortran -Wall ${a || "-O1"} m.f90 -o m && ./m`], rust: () => ["m.rs", "rustc -O m.rs -o m 2>&1 && ./m"], julia: () => ["m.jl", JULIA + " --startup-file=no m.jl"], js: () => ["m.js", "node m.js"], bash: () => ["m.sh", "bash m.sh"], make: () => ["Makefile", "make -n"], lua: () => ["m.lua", "lua m.lua"],
};
async function exec(lang, code, o = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "rec-")); let [f, cmd] = RUN[lang](o.args && o.args.replace(/,/g, " ")); if (o.mpi) cmd = `mpicc -O1 -Wall m.c -o m -lm && mpirun --oversubscribe -n ${o.mpi} ./m`;
  if (lang === "matlab") code = "1;\n" + code; const fig = o.fig; if (fig && lang === "python") code += "\nimport matplotlib.pyplot as _p\n_p.savefig('fig.svg', bbox_inches='tight')\n"; if (fig && lang === "matlab") code = "graphics_toolkit('gnuplot'); figure('visible','off');\n" + code + "\nprint('fig.svg','-dsvg','-S640,440');\n";
  fs.writeFileSync(path.join(d, f), code.endsWith("\n") ? code : code + "\n"); const r = await sh(cmd, d); const svg = fig && fs.existsSync(path.join(d, "fig.svg")) ? fs.readFileSync(path.join(d, "fig.svg"), "utf8") : null; fs.rmSync(d, { recursive: true, force: true }); return Object.assign(r, { svg });
}
const cap = s => { const L = s.replace(/\s+$/, "").split("\n"); return L.length > 60 ? L.slice(0, 58).join("\n") + `\n… ${L.length - 58} more lines` : L.join("\n"); };
const norm = s => s.trim().split(/\s+/).join(" ");
(async () => {
  const jobs = [], live = new Set(); const seen = new Set();
  for (const t of TRACKS.concat([{ id: "extra", lessons: ["compare", "plans", "about"] }])) for (const s of t.lessons) { const id = t.id + "/" + s, f = path.join(R, "content", id + ".md"); if (!fs.existsSync(f)) continue; const L = parse(fs.readFileSync(f, "utf8"), { root: "", lesson: id, outputs });
    for (const r of L.runs) { live.add(r.id); if (!id.startsWith(pre) || seen.has(r.id) || (outputs[r.id] && !force)) continue; seen.add(r.id); jobs.push(async () => { const x = await exec(r.lang, r.code, r.opts); const want = +(r.opts.exit || 0); const bad = r.opts.fails ? x.c === 0 : x.c !== want; if (bad) return console.log(`FAIL ${id} [${r.lang}] ${r.code.split("\n")[0]}\n${(x.o + x.e).slice(-900)}\n`); if (/warning:/.test(x.e) && !r.opts.fails) console.log(`warn ${id}: ${x.e.slice(0, 400)}`); const o = { out: cap(x.o + (r.opts.fails || r.opts.err ? x.e : "")) }; if (x.svg) { fs.mkdirSync(path.join(R, "assets/figs"), { recursive: true }); fs.writeFileSync(path.join(R, "assets/figs", r.id + ".svg"), x.svg); o.fig = 1; } outputs[r.id] = o; }); }
    for (const c of L.challenges) { const k = "ch:" + c.id, h = require("crypto").createHash("sha1").update(c.solution + c.test + c.expect + c.start).digest("hex").slice(0, 10); live.add(k); if (!id.startsWith(pre) || (outputs[k] && outputs[k].h === h && !force)) continue; jobs.push(async () => { const x = await exec(c.lang, c.solution + (c.test ? "\n" + c.test : "")); if (x.c !== 0 || (c.expect && norm(x.o) !== norm(c.expect))) return console.log(`FAIL exercise ${k}\n${x.e.slice(-600)}\ngot: ${x.o.slice(0, 500)}\nwant: ${c.expect}\n`); if (c.test && c.lang === "python") { const y = await exec(c.lang, c.start + "\n" + c.test); if (y.c === 0) console.log(`WEAK exercise ${k}: the starter code already passes`); } outputs[k] = { ok: 1, h, out: cap(x.o) }; }); } }
  console.log(jobs.length + " blocks to run"); let i = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (i < jobs.length) await jobs[i++](); }));
  if (!pre) for (const k in outputs) if (!live.has(k)) { if (outputs[k].fig) fs.rmSync(path.join(R, "assets/figs", k + ".svg"), { force: true }); delete outputs[k]; }
  if (pre && fs.existsSync(OF)) { const now = JSON.parse(fs.readFileSync(OF)); for (const k in now) if (!(k in outputs)) outputs[k] = now[k]; }
  fs.writeFileSync(OF, "{\n" + Object.keys(outputs).sort().map(k => JSON.stringify(k) + ": " + JSON.stringify(outputs[k])).join(",\n") + "\n}\n"); console.log("recorded " + Object.keys(outputs).length);
})();
