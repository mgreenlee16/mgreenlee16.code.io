// The syntax sheet: reads content/syntax/ and draws it, one cell per language. assets/js/pair.js shows two languages at a time.
const fs = require("fs"), path = require("path"), { hl, esc } = require("./md.js"), { LANGS, SHEET } = require("../content/langs.js");
const KEYS = SHEET.flatMap(g => g[1].map(r => r[0])), CODE = {};
for (const l of LANGS) {
  const C = CODE[l.id] = {}; let k = null;
  for (const L of fs.readFileSync(path.join(__dirname, "../content/syntax", l.file), "utf8").split("\n")) { const m = /^\s*(?:#|%|\/\/|!)@(\w+)(\+?)\s*$/.exec(L); if (m) { k = m[1] === "end" ? null : m[1]; if (k && !KEYS.includes(k)) throw new Error(`${l.file}: unknown key ${k}`); if (k && !m[2]) { if (C[k]) throw new Error(`${l.file}: ${k} twice`); C[k] = []; } } else if (k) C[k].push(L); }
  for (const k of KEYS) { if (!C[k]) throw new Error(`${l.file}: no ${k}`); const n = Math.min(...C[k].filter(x => x.trim()).map(x => /^ */.exec(x)[0].length)); C[k] = C[k].map(x => x.slice(n)).join("\n").trim(); }
}
const tag = (id, name) => `<span class="lt" data-l="${id}">${esc(name)}</span>`;
const sheet = () => SHEET.map(([g, R]) => `<h3>${esc(g)}</h3>${R.map(([k, t]) => `<div class="sr" id="s-${k}"><h4>${esc(t)}</h4><div class="sc">${LANGS.map(l => `<div data-l="${l.id}">${tag(l.id, l.name)}<pre><code>${hl(CODE[l.id][k], l.play)}</code></pre></div>`).join("")}</div></div>`).join("")}`).join("");
const picker = (a, b) => { const s = (n, v, lab) => `<label>${lab}<select data-pick="${n}">${LANGS.map(l => `<option value="${l.id}"${l.id === v ? " selected" : ""}>${esc(l.name)}</option>`).join("")}</select></label>`; return `<div class="pick">${a ? "" : s("a", "python", "Compare ")}${s("b", b || "matlab", a ? `Show ${esc(LANGS.find(l => l.id === a).name)} next to ` : " with ")}${a ? "" : '<button type="button" class="btn sm ghost" data-swap>Swap</button>'}</div>`; };
module.exports = { sheet, picker, tag, CODE };
