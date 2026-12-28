// Builds every page of the site from content/ and src/. Usage: npm run build
const fs = require("fs"), path = require("path");
const { parse, esc, makeMarked } = require("../src/md.js"); const TRACKS = require("../src/tracks.js"); const LABS = require("../src/labs.js"); const { GROUPS, MENUS } = require("../src/groups.js"); const { LANGS, TOPICS } = require("../content/langs.js"); const pages = require("../src/pages.js");
const R = path.join(__dirname, ".."); const rd = f => fs.readFileSync(path.join(R, f), "utf8"); const wr = (f, s) => { f = path.join(R, f); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const outputs = fs.existsSync(path.join(R, "content/outputs.json")) ? JSON.parse(rd("content/outputs.json")) : {};
const strict = process.argv.includes("--strict"); const problems = [];
const link1 = (root, here, [t, h, s]) => `<a href="${root}${h}"${h === here ? ' aria-current="page"' : ""}>${esc(t)}${s ? `<small>${esc(s)}</small>` : ""}</a>`;
const nav = (root, here) => MENUS.map(m => `<details class="nm" name="nav"${m.cols.some(c => c[1].some(i => i[1] === here)) ? " data-here" : ""}><summary>${m.t}</summary><div class="np">${m.cols.map(([t, L]) => `<div><b>${esc(t)}</b>${L.map(i => link1(root, here, i)).join("")}</div>`).join("")}</div></details>`).join("");
const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M27 4C14 5 7 10 7 16s7 11 20 12" fill="none" stroke="#f7a81b" stroke-width="2.6" stroke-linecap="round"/><path d="M27 10c-7 .6-10.500 3-10.500 6s3.500 5.400 10.500 6z" fill="#dfe8f7"/></svg>';
function page({ root, title, desc, body, scripts = [], here = "", cls = "", wide = false, katex = false }) {
  const S = ["ui.js", ...scripts];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc || "")}">
<link rel="icon" href="${root}assets/icon.svg" type="image/svg+xml">
${katex ? `<link rel="stylesheet" href="${root}assets/vendor/katex/katex.min.css">\n` : ""}<link rel="stylesheet" href="${root}assets/css/style.css">
<script>try{var t=localStorage.getItem("lc.theme")||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;var s=localStorage.getItem("lc.size");if(s)document.documentElement.style.fontSize=s+"%"}catch(e){}</script>
</head>
<body data-root="${root}"${cls ? ` class="${cls}"` : ""}>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="top-in"><a class="brand" href="${root}index.html">${LOGO}Learn Code</a><button class="menu" type="button" aria-expanded="false">Menu</button><nav aria-label="Main">${nav(root, here)}</nav><div class="tools"><button type="button" data-find aria-label="Search">Search</button><details class="nm disp" name="nav"><summary>Display</summary><div class="np"><div><b>Text size</b><span class="two"><button type="button" data-size="-1">Smaller</button><button type="button" data-size="1">Larger</button></span><b>Colors</b><button type="button" data-theme-toggle>Light or dark</button></div></div></details></div></div></header>
<main id="main"${wide ? ' class="wide"' : ""}>
${body}
</main>
<footer class="foot"><div><p>Learn Code is a personal study site. Ansys, MATLAB, Simulink and other product names belong to their owners. <a href="${root}about.html">About, sources and what was tested</a></p></div></footer>
${S.map(s => `<script src="${root}assets/js/${s}"></script>`).join("\n")}
</body>
</html>
`;
}
const all = [], byId = {}, Q = [], CH = {}, search = [], terms = [];
for (const t of TRACKS) for (const s of t.lessons) {
  const f = `content/${t.id}/${s}.md`, id = `${t.id}/${s}`; if (!fs.existsSync(path.join(R, f))) { problems.push("missing " + f); continue; }
  const ctx = { root: "../../", lesson: id, outputs }; let L; try { L = parse(rd(f), ctx); } catch (e) { throw new Error(f + ": " + e.message); }
  Object.assign(L, { id, track: t, slug: s, title: L.meta.title, mins: +L.meta.mins || 30 }); all.push(L); byId[id] = L;
  for (const r of L.runs) if (!outputs[r.id]) problems.push(`${id}: code not recorded (${r.lang}, ${r.code.split("\n")[0].slice(0, 50)})`); for (const c of L.challenges) if (!(outputs["ch:" + c.id] || {}).ok) problems.push(`${id}: exercise not verified (${c.title})`);
}
for (const L of all) for (const l of L.links) if (!byId[l.split("#")[0]]) problems.push(`${L.id}: link to missing lesson ${l}`);
for (const L of all) for (const l of L.labs) if (!LABS.some(x => x.id === l)) problems.push(`${L.id}: missing lab ${l}`);
fs.rmSync(path.join(R, "learn"), { recursive: true, force: true });
all.forEach((L, i) => {
  const t = L.track, n = t.lessons.indexOf(L.slug) + 1, prev = all[i - 1], next = all[i + 1], k = L.quiz.length;
  L.quiz.forEach(q => Q.push(Object.assign({ k: t.id }, q))); search.push({ t: L.title, b: L.meta.blurb, u: `learn/${L.id}.html`, k: t.short, h: L.toc.map(x => x[1].replace(/<[^>]+>/g, "")).join(" ") });
  const link = (x, d) => x ? `<a class="${d}" href="../../learn/${x.id}.html"><span>${d === "next" ? "Next lesson" : "Previous"}</span>${esc(x.title)}</a>` : "<span></span>";
  const lg = LANGS.find(g => g.lessons ? g.track === t.id && g.lessons.includes(L.slug) : g.track === t.id), group = GROUPS.find(g => g.tracks.includes(t.id));
  const same = !lg ? [] : TOPICS.filter(([, m]) => (m[lg.id] || "").split("#")[0] === L.id).map(([tt, m]) => [tt, LANGS.filter(g => g !== lg && m[g.id] && m[g.id].split("#")[0] !== L.id)]).filter(x => x[1].length);
  const rail = `<details class="rail"><summary>${esc(t.title)}: all ${t.lessons.length} lessons</summary><ol>${all.filter(x => x.track === t).map(x => `<li><a href="../../learn/${x.id}.html" data-id="${x.id}"${x === L ? ' aria-current="page"' : ""}>${esc(x.title)}</a></li>`).join("")}</ol></details>`;
  const body = `<div class="lay">${rail}<article class="prose" data-lesson="${L.id}">
<p class="crumb"><a href="../../lessons.html#g-${group.id}">${esc(group.title)}</a> / <a href="../../${lg ? `lang/${lg.id}.html` : `lessons.html#${t.id}`}">${esc(lg ? lg.name : t.title)}</a> / Lesson ${n} of ${t.lessons.length}</p>
<h1>${esc(L.title)}</h1>
<p class="lead">${makeMarked(ctxInline()).parseInline(L.meta.blurb)}</p>
<p class="meta">About ${L.mins} minutes${k ? `, ${k} question${k > 1 ? "s" : ""}` : ""}${L.challenges.length ? `, ${L.challenges.length} coding exercise${L.challenges.length > 1 ? "s" : ""}` : ""}<span id="lprog"></span></p>
${same.length ? `<details class="same"><summary>The same topic in another language</summary><ul>${same.map(([tt, G]) => `<li><b>${esc(tt)}</b> ${G.map(g => `<a href="../../learn/${TOPICS.find(x => x[0] === tt)[1][g.id].replace(/(#|$)/, ".html$1")}">${esc(g.name)}</a>`).join(" ")}</li>`).join("")}</ul><p><a href="../../compare.html?pair=${lg.id}-${lg.id === "python" ? "matlab" : "python"}">See ${esc(lg.name)} next to ${lg.id === "python" ? "MATLAB" : "Python"}</a></p></details>` : ""}
${L.html}
<section class="done"><h2 id="finish">Finish this lesson</h2><p id="donemsg">${k ? "Answer every question correctly and this lesson lights up on the home-page mesh. You can also mark it done yourself." : ""}</p><button class="btn" id="markdone" type="button">Mark as done</button></section>
<nav class="pn" aria-label="Lessons">${link(prev, "prev")}${link(next, "next")}</nav>
</article>
<aside class="toc"><nav aria-label="On this page"><b>On this page</b><ol>${L.toc.map(([a, h]) => `<li><a href="#${a}">${h}</a></li>`).join("")}</ol></nav></aside></div>
<script type="application/json" id="qdata">${JSON.stringify(L.quiz).replace(/</g, "\\u003c")}</script>
<script type="application/json" id="cdata">${JSON.stringify(Object.fromEntries(L.challenges.map(c => [c.id, { lang: c.lang, start: c.start, test: c.test, expect: c.expect || (outputs["ch:" + c.id] || {}).out || "", out: c.expect ? 1 : 0, need: c.need }]))).replace(/</g, "\\u003c")}</script>`;
  const labs = L.labs.length ? ["plot.js", "num.js", "blocksim.js", "shellsim.js", "cases.js", "labkit.js", ...new Set(L.labs.map(id => "labs/" + (LABS.find(x => x.id === id) || {}).file))] : [];
  wr(`learn/${L.id}.html`, page({ root: "../../", title: `${L.title} | Learn Code`, desc: L.meta.blurb.replace(/[`$*]/g, ""), body, wide: true, here: ["languages/web", "languages/choosing"].includes(L.id) ? `learn/${L.id}.html` : lg ? `lang/${lg.id}.html` : `lessons.html#${t.id}`, katex: true, scripts: ["quiz.js", "run.js", ...labs] }));
});
for (const m of fs.existsSync(path.join(R, "content/extra/drills.md")) ? rd("content/extra/drills.md").split(/^# (?=\w+$)/m).slice(1) : []) { const i = m.indexOf("\n"), k = m.slice(0, i).trim(); if (!TRACKS.some(t => t.id === k)) throw new Error("drills: unknown track " + k); parse("---\ntitle: x\n---\n" + m.slice(i), { root: "./", lesson: k + "/drill", outputs }).quiz.forEach(q => Q.push(Object.assign({ k }, q))); }
{ const ids = new Set(); for (const q of Q) { if (ids.has(q.id)) problems.push("duplicate question " + q.id); ids.add(q.id); } }
function ctxInline() { return { root: "../../", toc: [], links: [], runs: [], outputs, block: s => s }; }
wr("assets/js/data-lessons.js", "window.LESSONS=" + JSON.stringify(TRACKS.map(t => ({ id: t.id, title: t.title, short: t.short, group: GROUPS.find(g => g.tracks.includes(t.id)).title, blurb: t.blurb, lessons: all.filter(L => L.track === t).map(L => ({ s: L.slug, t: L.title, b: L.meta.blurb.replace(/[`*]/g, ""), m: L.mins, q: L.quiz.length })) }))) + ";\n");
wr("assets/js/data-questions.js", "window.QUESTIONS=" + JSON.stringify(Q) + ";\n");
wr("assets/js/data-search.js", "window.SEARCH=" + JSON.stringify(search.concat(LANGS.map(g => ({ t: g.name, b: g.lead, u: `lang/${g.id}.html`, k: "Language", h: "syntax sheet compare " + g.use })), LABS.map(l => ({ t: l.title, b: l.blurb, u: `labs/${l.id}.html`, k: "Lab", h: "" })))) + ";\n");
fs.rmSync(path.join(R, "labs"), { recursive: true, force: true }); fs.rmSync(path.join(R, "lang"), { recursive: true, force: true });
for (const [t, m] of TOPICS) for (const k in m) { const [l, a] = m[k].split("#"); if (!byId[l] || (a && !byId[l].toc.some(x => x[0] === a))) problems.push(`topics: ${t}, ${k}: no ${m[k]}` + (byId[l] ? " in " + byId[l].toc.map(x => x[0]).join(" ") : "")); }
for (const t of TRACKS) if (GROUPS.filter(g => g.tracks.includes(t.id)).length !== 1) problems.push("groups: " + t.id);
for (const l of LABS) wr(`labs/${l.id}.html`, page({ root: "../", title: `${l.title} | Learn Code`, desc: l.blurb, here: "labs.html", scripts: ["plot.js", "num.js", "blocksim.js", "shellsim.js", "cases.js", "labkit.js", "labs/" + l.file], body: `<p class="crumb"><a href="../labs.html">Labs</a></p><h1>${esc(l.title)}</h1><p class="lead">${esc(l.blurb)}</p><div class="lab" data-lab="${l.id}"></div>${l.lessons ? `<p>Explained in ${l.lessons.filter(x => byId[x]).map(x => `<a href="../learn/${x}.html">${esc(byId[x].title)}</a>`).join(" and ")}.</p>` : ""}` }));
const stats = { lessons: all.length, questions: Q.length, written: Q.filter(q => !q.c).length, labs: LABS.length, code: all.reduce((a, L) => a + L.runs.length, 0), chal: all.reduce((a, L) => a + L.challenges.length, 0) };
for (const [f, p] of Object.entries(pages({ TRACKS, LABS, all, byId, stats, outputs, esc, rd }))) wr(f, page(Object.assign({ root: "../".repeat(f.split("/").length - 1) || "./", here: f }, p)));
console.log(JSON.stringify(stats)); if (problems.length) { console.log(problems.length + " problems"); console.log(problems.slice(0, strict ? 1e9 : 25).join("\n")); if (strict) process.exit(1); }
module.exports = { all, Q };
