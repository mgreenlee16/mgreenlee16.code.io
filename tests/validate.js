// Fast checks that need no browser: npm test. Builds the site strictly, then checks questions, links, engines and data.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), { execFileSync } = require("child_process");
const R = path.join(__dirname, ".."); let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 60) console.log("FAIL " + m); } }, near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(b)), `${m}: ${a} is not within ${tol * 100}% of ${b}`);
console.log(execFileSync("node", [path.join(R, "scripts/build.js"), "--strict"], { encoding: "utf8" }).trim());

// The checker from quiz.js, without a page.
const win = {}, src = fs.readFileSync(path.join(R, "assets/js/quiz.js"), "utf8");
vm.runInNewContext(src, { window: win, UI: { $: () => null, $$: () => [], h: () => ({}), P: {}, S: {} }, document: {}, console });
const { checkCode, parseNum } = win.Quiz;
global.window = {}; for (const f of ["data-questions", "data-lessons", "data-search"]) require(`../assets/js/${f}.js`);
const Q = window.QUESTIONS, L = window.LESSONS, GEN = require("../assets/js/gen.js");
function question(q, w) {
  ok(q.q && !(q.gen ? /undefined|NaN|\[object/ : /\[object/).test(q.q + q.e), w + ": broken text"); ok(!/katex-error/.test(q.q + q.e + (q.m || "")), w + ": bad formula");
  if (q.t) { q.t.forEach(t => { if (!/^\/.*\/$/.test(t) || q.sh) ok(checkCode(t, q).ok, `${w}: does not accept its own answer ${t}`); }); ok(!checkCode("zzz", q).ok, w + ": accepts nonsense"); ok(!/^\/.*\/$/.test(q.t[0]) || q.sh, w + ": the first answer is shown to the reader, so it cannot be a pattern"); }
  else if (q.c) { ok(new Set(q.c).size === q.c.length && q.c.length > 1 && q.a.length && q.a.length < q.c.length, w + ": choices"); }
  else if (q.m) ok(q.r.length >= 2, w + ": rubric"); else ok(Number.isFinite(q.n) && q.tol >= 0 && Math.abs(parseNum(String(q.n)) - q.n) <= q.tol + 1e-12 * Math.abs(q.n), w + ": number " + q.n);
}
Q.forEach(q => question(q, q.id));
GEN.forEach(g => { for (let i = 0; i < 300; i++) question(g.make(), "generator " + g.id); });
const mcq = Q.filter(q => q.c).length / Q.length; ok(mcq > .05 && mcq < .2, "most questions are written, and some are multiple choice: " + mcq);
L.forEach(t => ok(Q.filter(q => q.k === t.id).length >= 20, t.id + ": at least 20 questions"));
for (const [v, x] of [["1.5e-6", 1.5e-6], ["1.5 x 10^-6", 1.5e-6], ["1,000", 1000], ["3/4", .75], ["−2", -2], ["12%", 12]]) ok(parseNum(v) === x, "parseNum " + v);
ok(checkCode("x=A\\b", { t: ["x = A\\b;"] }).ok && !checkCode("x = A/b", { t: ["x = A\\b;"] }).ok && !checkCode("ls-l", { t: ["ls -l"], sh: 1 }).ok, "spacing rules");

// Every page: links, anchors, files, leftovers.
const html = [], walk = d => fs.readdirSync(path.join(R, d), { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (/^(node_modules|\.git|content|src|scripts|tests)/.test(p)) return; if (e.isDirectory()) walk(p); else if (p.endsWith(".html")) html.push(p); }); walk(".");
const text = {}, ids = {}; html.forEach(f => { text[f] = fs.readFileSync(path.join(R, f), "utf8"); ids[f] = new Set([...text[f].matchAll(/\sid="([^"]+)"/g)].map(m => m[1])); ok(ids[f].size === [...text[f].matchAll(/\sid="([^"]+)"/g)].length, f + ": duplicate id"); });
html.forEach(f => { const t = text[f].replace(/<script type="application\/json"[\s\S]*?<\/script>/g, "");
  ok(/<title>[^<]{8,}<\/title>/.test(t) && /name="description" content="[^"]{10,}/.test(t) && /<html lang="en"/.test(t), f + ": head"); ok((t.match(/<h1[ >]/g) || []).length === 1, f + ": one h1"); ok(!/@@|katex-error|TODO|%\w+%</.test(t.replace(/<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>/g, "")), f + ": leftovers");
  for (const m of t.matchAll(/(?:href|src)="([^"]*)"/g)) { let u = m[1].replace(/&amp;/g, "&"); if (/^(https?:|mailto:|data:)/.test(u)) { ok(!u.startsWith("http:"), f + ": insecure link " + u); continue; } const [p0, a] = u.split("#"), p = p0.split("?")[0], g = p ? path.normalize(p.startsWith("/") ? p.slice(1) : path.join(path.dirname(f), p)) : f; ok(!p.startsWith("/"), f + ": absolute link " + u); ok(fs.existsSync(path.join(R, g)), f + ": missing " + u); if (a && ids[g]) ok(ids[g].has(a), f + ": missing anchor " + u); } });
window.SEARCH.forEach(s => ok(fs.existsSync(path.join(R, s.u.split("#")[0])), "search: " + s.u));

// Exercises with a rule about the source: the solution follows it and the starting code does not.
{ const { parse } = require("../src/md.js"); let k = 0; for (const t of require("../src/tracks.js")) for (const l of t.lessons) { const id = t.id + "/" + l; parse(fs.readFileSync(path.join(R, "content", id + ".md"), "utf8"), { root: "", lesson: id, outputs: {} }).challenges.forEach(c => (c.need || []).forEach(([re, , not]) => { k++; ok(new RegExp(re).test(c.solution) !== !!not, c.id + ": solution breaks its rule"); ok(new RegExp(re).test(c.start) === !!not, c.id + ": start already follows the rule"); })); } ok(k >= 2, "source rules"); }

// Lessons on software that was not run here (front matter "verify: docs"): every section says how to check it, with a link or a run.
{ let k = 0; for (const t of require("../src/tracks.js")) for (const l of t.lessons) { const id = t.id + "/" + l, md = fs.readFileSync(path.join(R, "content", id + ".md"), "utf8"); if (!md.split("\n---\n")[0].includes("\nverify: docs")) { ok(!/not (?:been )?run (?:for this lesson|for this website)|follows? the (?:public )?documentation\b/i.test(md), id + ": says it was not run, but is not marked verify: docs"); continue; } k++;
    const bare = md.replace(/```[\s\S]*?```/g, m => m.replace(/^## /gm, "")); bare.split(/^## /m).slice(1).forEach(s => { const h = s.split("\n")[0]; if (h === "Check yourself") return; const box = (s.match(/^> \[!check\]\n(?:>.*\n?)+/m) || [""])[0]; ok(box, `${id}: "${h}" has no check box`); ok(!box || /\]\((?:https:|@|\/)/.test(box) || /run|install|download|compare|change|with \$/i.test(box), `${id}: "${h}" check box gives neither a link nor something to do`); }); }
  ok(k >= 13, "lessons marked verify: docs: " + k); }

// Data pages.
const cards = require("../content/cards.js"), atlas = require("../content/atlas.js"); Object.entries(cards).forEach(([k, d]) => { ok(d.length >= 10, "deck " + k); d.forEach(c => ok(c.length === 2 && c[0] && c[1], "card " + c)); });
ok(new Set(atlas.map(a => a.name)).size === atlas.length, "atlas names"); atlas.forEach(a => ok(["open", "free", "commercial", "restricted"].includes(a.lic) && a.cat && a.note && (!a.url || /^https:\/\//.test(a.url)), "atlas " + a.name));

// Lab engines against exact or published values.
const N = require("../assets/js/num.js"), D = Math.PI / 180;
{ const l = [1, 0, 1], r = [.125, 0, .1], ex = N.riemann(l, r); near(ex.p, .30313, 1e-4, "Sod pressure"); near(ex.u, .92745, 1e-4, "Sod speed");
  for (const f of ["rusanov", "hllc", "roe", "ausm"]) { const e = ["none", "vanleer"].map(k => { const s = N.euler1d({ n: 200, L: l, R: r, t: .2, flux: f, limiter: k }); return s.x.reduce((a, x, i) => a + Math.abs(s.W[i][0] - ex.at((x - .5) / .2)[0]) / 200, 0); }); ok(e[1] < e[0] && e[1] < .01, `Sod ${f} ${e}`); }
  near(N.beta(3, 20), 37.76, 1e-3, "shock angle"); let S = N.similarity(0, 300, null); near(S.fpp, .4696, 1e-3, "Blasius"); S = N.similarity(6, 55, null); near(S.Tw, 1 + 7.2 * Math.sqrt(.72), .03, "recovery at Mach 6");
  near(N.panel(N.naca4("2412", 60), 0).cl, .256, .03, "NACA 2412 panel lift"); near(N.beamModes(8, "cantilever").w[0], 3.516, 1e-3, "beam mode 1"); near(N.beamModes(8, "cantilever").w[2], 61.7, 5e-3, "beam mode 3"); near(N.atmos(11000).T, 216.65, 1e-3, "tropopause"); near(N.shock(3 * Math.sin(N.beta(3, 15) * D)).p, 2.822, 2e-3, "wedge pressure"); }
{ const { Shell } = require("../assets/js/shellsim.js"), s = new Shell(); ok(/hi/.test(s.run("echo hi")), "shell echo"); s.run("mkdir t && cd t"); s.run("echo abc > f.txt"); ok(/abc/.test(s.run("cat f.txt")), "shell redirect"); }
{ const C = require("../assets/js/cases.js"); for (const k of ["cavity", "cylinder", "plate", "wedge"]) { const c = C.foam({ kind: k, Re: 100, n: 40, U: 30, nu: 1.5e-5, L: 1, yp: 1, M: 3, th: 15, T: 300, p: 1e5 }); ok(Object.keys(c.files).some(f => /controlDict/.test(f)) && !/NaN|undefined/.test(JSON.stringify(c.files)), "OpenFOAM " + k); }
  for (const k of ["wedge", "laminar", "rans"]) { const c = C.su2({ kind: k, M: 6, Re: 1e6, T: 60, tw: .7, n: 60, th: 15, p: 1e5 }); ok(Object.values(c.files).some(t => /MACH_NUMBER= 6/.test(t)) && !/NaN|undefined/.test(JSON.stringify(c.files)), "SU2 " + k); } }
console.log(`${n} checks, ${html.length} pages, ${bad} failed`); process.exit(bad ? 1 : 0);
