// Lesson format → HTML. See README.md ("Writing a lesson") for the syntax.
const { Marked } = require("marked");
const katex = require("katex");
const hljs = require("highlight.js");
const crypto = require("crypto");

const LANG = {
  python: ["Python", "python"], matlab: ["MATLAB", "matlab"], c: ["C", "c"], cpp: ["C++", "cpp"], fortran: ["Fortran", "fortran"],
  julia: ["Julia", "julia"], rust: ["Rust", "rust"], bash: ["Shell", "bash"], js: ["JavaScript", "javascript"], html: ["HTML", "xml"], foam: ["OpenFOAM dictionary", "cpp"],
  su2: ["SU2 config", "ini"], cmake: ["CMake", "cmake"], make: ["Makefile", "makefile"], latex: ["LaTeX", "latex"], cuda: ["CUDA C++", "cpp"],
  apdl: ["Ansys APDL", null], inp: ["CalculiX / Abaqus input", null], nastran: ["Nastran bulk data", null], gmsh: ["Gmsh script", "cpp"],
  text: ["", null], lua: ["Lua", "lua"], yaml: ["YAML", "yaml"], json: ["JSON", "json"], sql: ["SQL", "sql"], scheme: ["Fluent journal", "scheme"], xfoil: ["XFOIL session", null], ini: ["Config", "ini"], docker: ["Dockerfile", "dockerfile"],
};
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const hash = s => crypto.createHash("sha1").update(s).digest("hex").slice(0, 10);
const tex = (s, display) => katex.renderToString(s, { displayMode: display, throwOnError: true, strict: "ignore", output: "htmlAndMathml" });
const hl = (code, lang) => { const h = (LANG[lang] || [])[1]; return h ? hljs.highlight(code, { language: h }).value : esc(code); };

const math = {
  extensions: [
    { name: "bmath", level: "block", start: s => s.indexOf("$$"), tokenizer(s) { const m = /^\$\$([\s\S]+?)\$\$\s*(?:\n|$)/.exec(s); if (m) return { type: "bmath", raw: m[0], text: m[1] }; }, renderer: t => `<div class="eq">${tex(t.text, true)}</div>\n` },
    { name: "imath", level: "inline", start: s => { const i = s.indexOf("$"); return i < 0 ? undefined : i; }, tokenizer(s) { const m = /^\$([^\s$](?:[^$\n]*[^\s$])?)\$(?!\d)/.exec(s); if (m) return { type: "imath", raw: m[0], text: m[1] }; }, renderer: t => tex(t.text, false) },
  ],
};
const slugify = s => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function makeMarked(ctx) {
  const m = new Marked(math);
  m.use({ renderer: {
    heading(t) { const h = this.parser.parseInline(t.tokens); const id = slugify(t.text.replace(/[`$*]/g, "")); if (t.depth === 2) ctx.toc.push([id, h]); return `<h${t.depth} id="${id}">${h}</h${t.depth}>\n`; },
    code(t) { return codeBlock(t.text, t.lang || "text", ctx); },
    table(t) { const cell = (c, tag) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`; return `<div class="tw"><table><thead><tr>${t.header.map(c => cell(c, "th")).join("")}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => cell(c, "td")).join("")}</tr>`).join("")}</tbody></table></div>\n`; },
    link(t) { const ext = /^https?:/.test(t.href); let h = t.href; if (h.startsWith("@")) { ctx.links.push(h.slice(1)); h = ctx.root + "learn/" + h.slice(1).replace(/(#|$)/, ".html$1"); } else if (h.startsWith("/")) h = ctx.root + h.slice(1); return `<a href="${esc(h)}"${ext ? ' rel="noopener"' : ""}>${this.parser.parseInline(t.tokens)}</a>`; },
    blockquote(t) {
      const m = /^\[!(\w+)\]\s*/.exec(t.text);
      if (!m) return `<blockquote>${this.parser.parse(t.tokens)}</blockquote>`;
      const name = { key: "Key idea", warn: "Watch out", tip: "Tip", aero: "In aerospace", lab: "Try it", purdue: "At Purdue", check: "Check it yourself" }[m[1]];
      if (!name) throw new Error("unknown callout " + m[1]);
      return `<aside class="note ${m[1]}"><b class="nt">${name}</b>${ctx.block(t.text.slice(m[0].length))}</aside>\n`;
    },
  } });
  return m;
}

function codeBlock(code, info, ctx) {
  const [lang, ...opts] = info.split(/\s+/);
  if (!LANG[lang]) throw new Error("unknown language " + lang);
  const o = {}; opts.forEach(x => { const [k, v] = x.split("="); o[k] = v === undefined ? true : v; });
  const id = hash(lang + "\n" + code);
  const TAG = { python: 1, matlab: 1, c: 1, cpp: 1, fortran: 1, julia: 1, rust: 1, js: 1, bash: 1 }; const name = o.file ? esc(o.file) : LANG[lang][0], cbn = `<span${TAG[lang] ? ` class="lt" data-l="${lang}"` : ""}>${name}</span>`;
  if (o.mpi) { o.check = true; o.run = false; } // needs mpirun, which the online compilers lack
  if (!o.run && !o.check) return `<div class="code${lang === "text" ? " plain" : ""}">${name || lang !== "text" ? `<div class="cb">${cbn}<button class="cp" type="button">Copy</button></div>` : ""}<pre><code>${hl(code, lang)}</code></pre></div>\n`;
  ctx.runs.push({ id, lang, code, opts: o });
  const rec = ctx.outputs[id];
  const fig = rec && rec.fig ? `<div class="figout"><img src="${ctx.root}assets/figs/${id}.svg" alt="The plot this code draws" loading="lazy"></div>` : "";
  if (o.check && !o.run) return `<div class="code"><div class="cb">${cbn}<button class="cp" type="button">Copy</button></div><pre><code>${hl(code, lang)}</code></pre>${rec && rec.out && !o.quiet ? `<div class="out"><pre>${esc(rec.out)}</pre></div>` : ""}${fig}</div>\n`;
  return `<div class="code runs" data-lang="${lang}"${o.args ? ` data-args="${esc(o.args.replace(/,/g, " "))}"` : ""}${o.auto ? " data-auto" : ""}><div class="cb">${cbn}<button class="ed" type="button">Edit</button><button class="cp" type="button">Copy</button><button class="rn" type="button">Run</button></div><pre class="src"><code>${hl(code, lang)}</code></pre><div class="out"${rec && rec.out ? "" : " hidden"}><pre>${rec ? esc(rec.out) : ""}</pre></div>${fig}</div>\n`;
}

function parse(src, ctx) {
  // ctx: { root, lesson, outputs }
  Object.assign(ctx, { toc: [], runs: [], quiz: [], challenges: [], links: [], labs: [] });
  const m = /^---\n([\s\S]*?)\n---\n/.exec(src);
  if (!m) throw new Error("missing front matter");
  const meta = {}; m[1].split("\n").forEach(l => { const i = l.indexOf(":"); meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
  const mk = makeMarked(ctx);
  ctx.block = s => mk.parse(s);
  const inline = s => /```|\n\n|^[-|]/m.test(s) ? mk.parse(s) : mk.parseInline(s);
  const lines = src.slice(m[0].length).split("\n");
  let out = "", buf = [];
  const flush = () => { if (buf.join("").trim()) out += mk.parse(buf.join("\n")); buf = []; };
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i];
    if (/^```/.test(L)) { buf.push(L); i++; while (i < lines.length && !/^```\s*$/.test(lines[i])) buf.push(lines[i++]); if (i >= lines.length) throw new Error("unclosed fence"); buf.push(lines[i]); continue; }
    if (L.startsWith("??? ")) {
      flush();
      const q = [L.slice(4)]; const c = []; const ans = []; let exp = "", num = null; const ty = [], rub = []; let model = "", shell = false; let state = "q", fence = false;
      for (i++; i < lines.length; i++) {
        const l = lines[i];
        if (/^```/.test(l)) { fence = !fence; state === "m" ? (model += "\n" + l) : q.push(l); continue; }
        if (fence) { (state === "m" ? (model += "\n" + l) : q.push(l)); continue; }
        if (!l.trim()) break;
        if (/^[-*] /.test(l)) { state = "c"; if (l[0] === "*") ans.push(c.length); c.push(l.slice(2)); }
        else if (/^~(\$)? /.test(l)) { state = "t"; if (l[1] === "$") shell = true; ty.push(l.replace(/^~\$? /, "")); }
        else if (/^& /.test(l)) { state = "m"; model = l.slice(2); }
        else if (/^\+ /.test(l) && state !== "q") { state = "r"; rub.push(l.slice(2)); }
        else if (/^= /.test(l)) { const n = /^= (\S+)(?: ~ ?([\d.e-]+)(%?))?(?: (.*))?$/.exec(l); num = { v: +n[1], tol: n[2] ? (n[3] ? Math.abs(+n[1]) * n[2] / 100 : +n[2]) : Math.max(1e-9, Math.abs(+n[1]) * 0.01), u: n[4] || "" }; if (isNaN(num.v)) throw new Error("bad number: " + l); state = "n"; }
        else if (/^! /.test(l)) { state = "e"; exp = l.slice(2); }
        else if (state === "e") exp += " " + l; else if (state === "m") model += "\n" + l; else if (state === "q") q.push(l); else throw new Error("quiz syntax: " + l);
      }
      if (!num && !ty.length && !model && (!ans.length || c.length < 2)) throw new Error("question without answer: " + q[0]);
      if (model && rub.length < 2) throw new Error("self-graded question needs at least 2 rubric points: " + q[0]);
      if (!exp && !model && !ty.length && !/drill$/.test(ctx.lesson)) throw new Error("question without explanation: " + q[0]);
      const Q = { id: ctx.lesson + "#" + hash(q.join("\n")).slice(0, 5), q: inline(q.join("\n")), e: inline(exp) };
      if (num) { Q.n = num.v; Q.tol = num.tol; Q.u = inline(num.u); } else if (ty.length) { Q.t = ty; if (shell) Q.sh = 1; if (/^(c|cpp|languages|hpc)\//.test(ctx.lesson)) Q.sq = 1; } else if (model) { Q.m = inline(model); Q.r = rub.map(inline); } else { Q.c = c.map(inline); Q.a = ans; }
      ctx.quiz.push(Q); out += `<div class="q" data-q="${Q.id}"></div>\n`; continue;
    }
    if (L.startsWith(":::lab ")) { flush(); const r = /^:::lab (\S+)(?: (.*))?$/.exec(L); ctx.labs.push(r[1]); out += `<div class="lab" data-lab="${r[1]}"${r[2] ? ` data-opts="${esc(r[2])}"` : ""}></div>\n`; continue; }
    if (L.startsWith(":::challenge ")) {
      flush(); const r = /^:::challenge (\S+) (.*)$/.exec(L); const p = { prompt: [], start: [], test: [], expect: [], need: [], solution: [], hint: [] }; let k = "prompt";
      for (i++; lines[i] !== ":::"; i++) { if (i >= lines.length) throw new Error("unclosed challenge"); const s = /^---(start|test|expect|need|solution|hint)$/.exec(lines[i]); if (s) k = s[1]; else p[k].push(lines[i]); }
      const J = k => p[k].join("\n").trim();
      const ch = { id: ctx.lesson + "!" + slugify(r[2]), lang: r[1], title: r[2], start: p.start.join("\n").replace(/^\n+|\s+$/g, ""), test: J("test"), expect: J("expect"), solution: p.solution.join("\n").replace(/^\n+|\s+$/g, "") };
      // "need" lines are "pattern || message", checked against the source after the program passes. A leading "!" means that the pattern must be absent.
      ch.need = p.need.filter(x => x.trim()).map(x => { const [re, m] = x.split(" || "), not = re[0] === "!"; if (!m) throw new Error("need without message: " + r[2]); return [not ? re.slice(1) : re, m.trim(), not ? 1 : 0]; });
      if (!ch.solution || (!ch.test && !ch.expect)) throw new Error("challenge needs a solution and test: " + r[2]);
      ctx.challenges.push(ch);
      out += `<div class="chal" data-c="${esc(ch.id)}" data-lang="${ch.lang}"><h3 id="${slugify(r[2])}">Exercise: ${mk.parseInline(r[2])}</h3>${mk.parse(J("prompt"))}${J("hint") ? `<details><summary>Hint</summary>${mk.parse(J("hint"))}</details>` : ""}<div class="ced"></div><details class="sol"><summary>Show a solution</summary><div class="code"><pre><code>${hl(ch.solution, ch.lang)}</code></pre></div></details></div>\n`;
      continue;
    }
    buf.push(L);
  }
  flush();
  return { meta, html: out, toc: ctx.toc, runs: ctx.runs, quiz: ctx.quiz, challenges: ctx.challenges, links: ctx.links, labs: ctx.labs };
}
module.exports = { parse, esc, hl, tex, LANG, hash, slugify, makeMarked };
