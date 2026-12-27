/* plot.js: small SVG line plots and canvas field plots, shared by the labs and the MATLAB runner. */
(function (root) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const fmt = v => { if (v === 0) return "0"; if (!isFinite(v)) return String(v); const a = Math.abs(v); return a >= 1e5 || a < 1e-3 ? v.toExponential(2).replace(/\.?0+e/, "e").replace("e+", "e") : String(+v.toPrecision(4)); };
  const sup = n => String(n).replace(/-/g, "⁻").replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);

  function ticks(lo, hi, log, n) {
    if (log) {
      const a = Math.ceil(Math.log10(lo) - 1e-9), b = Math.floor(Math.log10(hi) + 1e-9), st = Math.max(1, Math.ceil((b - a) / n)); const t = [];
      for (let i = a; i <= b; i += st) t.push([Math.pow(10, i), i === 0 ? "1" : i === 1 ? "10" : "10" + sup(i)]);
      if (t.length < 2) return ticks(lo, hi, false, 4).filter(x => x[0] > 0);
      return t;
    }
    const s0 = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(s0))), s = [1, 2, 5, 10].map(k => k * p).find(k => k >= s0 * 0.999), t = [];
    for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-6; v += s) t.push([Math.abs(v) < s * 1e-9 ? 0 : v, fmt(+(Math.abs(v) < s * 1e-9 ? 0 : v).toPrecision(10))]);
    return t;
  }
  function extent(S, k, log) {
    let lo = Infinity, hi = -Infinity;
    for (const s of S) for (const v of s[k] || []) if (isFinite(v) && (!log || v > 0)) { if (v < lo) lo = v; if (v > hi) hi = v; }
    for (const s of S) if (k === "y" && !log && (s.type === "bar" || s.type === "stem")) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    if (lo === Infinity) return log ? [0.1, 1] : [0, 1];
    if (lo === hi) { if (log) return [lo / 2, hi * 2]; const d = Math.abs(lo) * 0.1 || 1; return [lo - d, hi + d]; }
    return [lo, hi];
  }
  function pad([lo, hi], log, f) { if (log) { const r = Math.pow(hi / lo, f); return [lo / r, hi * r]; } const d = (hi - lo) * f; return [lo - d, hi + d]; }

  let uid = 0;
  /* spec: { title, xlabel, ylabel, xlog, ylog, xlim, ylim, equal, h, legend, series: [{ name, x, y, type, slot, color, dash, width, marker }], vlines, hlines, texts, revy } */
  function draw(box, sp) {
    box.innerHTML = ""; box.classList.add("plot");
    const S = (sp.series || []).filter(s => s.x && s.x.length);
    const W = Math.max(280, Math.min(sp.w || 760, box.clientWidth || 620)), H = sp.h || Math.round(Math.min(360, Math.max(220, W * 0.56)));
    const m = { l: 58, r: 14, t: sp.title ? 28 : 10, b: sp.xlabel ? 42 : 26 };
    let xl = sp.xlim ? sp.xlim.slice() : pad(extent(S, "x", sp.xlog), sp.xlog, S.some(s => s.type === "bar") ? 0.05 : 0), yl = sp.ylim ? sp.ylim.slice() : pad(extent(S, "y", sp.ylog), sp.ylog, 0.05);
    if (sp.xlim) { const e = extent(S, "x", sp.xlog); xl = xl.map((v, i) => isFinite(v) ? v : e[i]); }
    if (sp.ylim) { const e = extent(S, "y", sp.ylog); yl = yl.map((v, i) => isFinite(v) ? v : e[i]); }
    if (!sp.ylim && !sp.ylog) { if (S.every(s => s.type === "bar")) yl[0] = Math.min(yl[0], 0) === yl[0] && extent(S, "y")[0] >= 0 ? 0 : yl[0]; }
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    if (sp.equal && !sp.xlog && !sp.ylog) { const sx = (xl[1] - xl[0]) / pw, sy = (yl[1] - yl[0]) / ph, s = Math.max(sx, sy), cx = (xl[0] + xl[1]) / 2, cy = (yl[0] + yl[1]) / 2; xl = [cx - s * pw / 2, cx + s * pw / 2]; yl = [cy - s * ph / 2, cy + s * ph / 2]; }
    const tx = sp.xlog ? v => m.l + pw * Math.log(v / xl[0]) / Math.log(xl[1] / xl[0]) : v => m.l + pw * (v - xl[0]) / (xl[1] - xl[0]);
    let ty = sp.ylog ? v => m.t + ph * (1 - Math.log(v / yl[0]) / Math.log(yl[1] / yl[0])) : v => m.t + ph * (1 - (v - yl[0]) / (yl[1] - yl[0]));
    if (sp.revy) { const t0 = ty; ty = v => 2 * m.t + ph - t0(v); }
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": sp.aria || [sp.title, sp.ylabel && sp.xlabel ? sp.ylabel + " against " + sp.xlabel : ""].filter(Boolean).join(": ") || "Plot" });
    const id = "pc" + (++uid); el("rect", { x: m.l, y: m.t, width: pw, height: ph }, el("clipPath", { id }, svg));
    for (const [v, l] of ticks(xl[0], xl[1], sp.xlog, Math.max(3, Math.round(pw / 90)))) { const x = tx(v); if (x < m.l - 1 || x > W - m.r + 1) continue; el("line", { x1: x, x2: x, y1: m.t, y2: m.t + ph, class: "gr" }, svg); el("text", { x, y: m.t + ph + 16, "text-anchor": "middle", class: "tk" }, svg).textContent = l; }
    for (const [v, l] of ticks(yl[0], yl[1], sp.ylog, Math.max(3, Math.round(ph / 48)))) { const y = ty(v); if (y < m.t - 1 || y > m.t + ph + 1) continue; el("line", { x1: m.l, x2: m.l + pw, y1: y, y2: y, class: "gr" }, svg); el("text", { x: m.l - 6, y: y + 4, "text-anchor": "end", class: "tk" }, svg).textContent = l; }
    if (sp.title) el("text", { x: m.l, y: 16, class: "tt" }, svg).textContent = sp.title;
    if (sp.xlabel) el("text", { x: m.l + pw / 2, y: H - 6, "text-anchor": "middle", class: "lb" }, svg).textContent = sp.xlabel;
    if (sp.ylabel) el("text", { transform: `translate(13 ${m.t + ph / 2}) rotate(-90)`, "text-anchor": "middle", class: "lb" }, svg).textContent = sp.ylabel;
    const g = el("g", { "clip-path": `url(#${id})` }, svg);
    if (!sp.ylog && yl[0] < 0 && yl[1] > 0) el("line", { x1: m.l, x2: m.l + pw, y1: ty(0), y2: ty(0), class: "ax" }, g);
    for (const v of sp.vlines || []) { const o = typeof v === "object" ? v : { v }; el("line", { x1: tx(o.v), x2: tx(o.v), y1: m.t, y2: m.t + ph, class: "ref" }, g); if (o.label) el("text", { x: tx(o.v) + 4, y: m.t + 13, class: "tk" }, g).textContent = o.label; }
    for (const v of sp.hlines || []) { const o = typeof v === "object" ? v : { v }; el("line", { x1: m.l, x2: m.l + pw, y1: ty(o.v), y2: ty(o.v), class: "ref" }, g); if (o.label) el("text", { x: m.l + pw - 4, y: ty(o.v) - 4, "text-anchor": "end", class: "tk" }, g).textContent = o.label; }
    S.forEach((s, i) => {
      const slot = ((s.slot || i + 1) - 1) % 8 + 1; s._c = s.color || `var(--s${slot})`;
      const ok = j => isFinite(s.x[j]) && isFinite(s.y[j]) && (!sp.xlog || s.x[j] > 0) && (!sp.ylog || s.y[j] > 0);
      const n = Math.min(s.x.length, s.y.length), type = s.type || "line";
      if (type === "bar") { const bw = s.bw ? Math.abs(tx(xl[0] + s.bw) - tx(xl[0])) : Math.min(60, pw / n * 0.8); const y0 = ty(sp.ylog ? yl[0] : Math.max(yl[0], Math.min(yl[1], 0))); for (let j = 0; j < n; j++) if (ok(j)) { const y = ty(s.y[j]); el("rect", { x: tx(s.x[j]) - bw / 2 + 0.75, width: Math.max(1, bw - 1.5), y: Math.min(y, y0), height: Math.max(0.5, Math.abs(y0 - y)), style: `fill:${s._c}` }, g); } }
      if (type === "stem") for (let j = 0; j < n; j++) if (ok(j)) el("line", { x1: tx(s.x[j]), x2: tx(s.x[j]), y1: ty(sp.ylog ? yl[0] : 0), y2: ty(s.y[j]), style: `stroke:${s._c};stroke-width:1.6` }, g);
      if (type === "area") { let d = ""; for (let j = 0; j < n; j++) if (ok(j)) d += (d ? "L" : "M") + tx(s.x[j]).toFixed(1) + " " + ty(s.y[j]).toFixed(1); el("path", { d: d + "Z", style: `fill:${s._c};opacity:${s.opacity || 0.18};stroke:none` }, g); }
      if (type === "line" || type === "step") {
        let d = "", pen = false, st = Math.max(1, Math.floor(n / 6000));
        for (let j = 0; j < n; j += st) { if (!ok(j)) { pen = false; continue; } const X = tx(s.x[j]).toFixed(1), Y = ty(s.y[j]).toFixed(1); d += pen ? (type === "step" ? `H${X}V${Y}` : `L${X} ${Y}`) : `M${X} ${Y}`; pen = true; }
        el("path", { d, style: `stroke:${s._c};fill:none;stroke-width:${s.width || 2};stroke-linejoin:round${s.dash ? ";stroke-dasharray:" + (s.dash === true ? "6 4" : s.dash) : ""}` }, g);
      }
      if (type === "points" || type === "stem" || s.marker) { const st = Math.max(1, Math.floor(n / 3000)), r = s.r || (n > 200 ? 1.8 : 3.4), sq = s.marker === "s" || s.marker === "square", tri = s.marker === "^"; for (let j = 0; j < n; j += st) if (ok(j)) { const X = tx(s.x[j]), Y = ty(s.y[j]); if (sq) el("rect", { x: X - r, y: Y - r, width: 2 * r, height: 2 * r, style: `fill:${s._c}` }, g); else if (tri) el("path", { d: `M${X} ${Y - r * 1.2}L${X + r * 1.1} ${Y + r}L${X - r * 1.1} ${Y + r}Z`, style: `fill:${s._c}` }, g); else el("circle", { cx: X, cy: Y, r, style: `fill:${s._c}` }, g); } }
    });
    for (const t of sp.texts || []) el("text", { x: tx(t.x), y: ty(t.y), class: "lb", "text-anchor": t.anchor || "start" }, g).textContent = t.s;
    box.appendChild(svg);
    const named = S.filter(s => s.name);
    if (named.length > 1 || (sp.legend && named.length)) { const L = document.createElement("div"); L.className = "leg"; L.innerHTML = named.map(s => `<span><i style="background:${s._c}"${s.dash ? ' class="d"' : s.type === "points" ? ' class="p"' : ""}></i>${esc(s.name)}</span>`).join(""); box.appendChild(L); }
    // crosshair and readout
    if (S.length && !sp.nohover) {
      const cur = el("line", { y1: m.t, y2: m.t + ph, class: "cur", visibility: "hidden" }, svg), tip = document.createElement("div"); tip.className = "tip"; tip.hidden = true; box.appendChild(tip);
      const move = ev => {
        const R = svg.getBoundingClientRect(), k = W / R.width, px = (ev.clientX - R.left) * k, py = (ev.clientY - R.top) * k; if (px < m.l || px > W - m.r) return leave();
        const rows = []; let X0 = null;
        for (const s of S) { if (s.nohover || s.type === "area") continue; let b = -1, bd = Infinity; for (let j = 0; j < s.x.length; j++) { const d = Math.abs(tx(s.x[j]) - px) + (sp.equal || s.type === "points" ? Math.abs(ty(s.y[j]) - py) : 0); if (d < bd) { bd = d; b = j; } } if (b >= 0 && bd < 60) { if (X0 === null) X0 = s.x[b]; rows.push(`<i style="background:${s._c}"></i>${s.name ? esc(s.name) + " " : ""}<b>${fmt(s.y[b])}</b>`); } }
        if (!rows.length) return leave();
        cur.setAttribute("x1", tx(X0)); cur.setAttribute("x2", tx(X0)); cur.setAttribute("visibility", "visible");
        tip.innerHTML = `<div>${esc((sp.xlabel || "x").replace(/\s*[\(\[].*$/, ""))} <b>${fmt(X0)}</b></div>` + rows.slice(0, 8).map(r => `<div>${r}</div>`).join(""); tip.hidden = false;
        const bx = box.getBoundingClientRect(), x = ev.clientX - bx.left; tip.style.left = Math.max(4, x > bx.width / 2 ? x - tip.offsetWidth - 14 : x + 14) + "px"; tip.style.top = Math.max(4, ev.clientY - bx.top - tip.offsetHeight / 2) + "px";
      };
      const leave = () => { cur.setAttribute("visibility", "hidden"); tip.hidden = true; };
      svg.addEventListener("pointermove", move); svg.addEventListener("pointerleave", leave);
    }
    return { tx, ty, svg, xl, yl };
  }

  // ---------- field plots ----------
  const CM = {
    inferno: ["#000004", "#160b39", "#420a68", "#6a176e", "#932667", "#bc3754", "#dd513a", "#f37819", "#fca50a", "#f6d746", "#fcffa4"],
    viridis: ["#440154", "#482475", "#414487", "#355f8d", "#2a788e", "#21918c", "#22a884", "#44bf70", "#7ad151", "#bddf26", "#fde725"],
    coolwarm: ["#3b4cc0", "#5977e3", "#7b9ff9", "#9ebeff", "#c0d4f5", "#dddcdc", "#f2cbb7", "#f7ac8e", "#ee8468", "#d65244", "#b40426"],
    gray: ["#ffffff", "#e6e6e6", "#cccccc", "#b3b3b3", "#999999", "#808080", "#666666", "#4d4d4d", "#333333", "#1a1a1a", "#000000"],
  };
  const LUT = {};
  function lut(name) {
    if (LUT[name]) return LUT[name]; const c = CM[name].map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16))), L = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) { const t = i / 255 * (c.length - 1), a = Math.min(c.length - 2, Math.floor(t)), f = t - a; for (let k = 0; k < 3; k++) L[3 * i + k] = c[a][k] + f * (c[a + 1][k] - c[a][k]); }
    return LUT[name] = L;
  }
  const color = (name, t) => { const L = lut(name), i = 3 * Math.max(0, Math.min(255, Math.round(t * 255))); return `rgb(${L[i]},${L[i + 1]},${L[i + 2]})`; };
  /* field(canvas, nx, ny, get(i,j), {lo,hi,cmap}); j=0 is the bottom row; NaN is drawn as solid body */
  function field(cv, nx, ny, get, o = {}) {
    let lo = o.lo, hi = o.hi;
    if (lo === undefined) { lo = Infinity; hi = -Infinity; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = get(i, j); if (v < lo) lo = v; if (v > hi) hi = v; } }
    if (hi - lo < 1e-12) hi = lo + 1e-12;
    if (cv.width !== nx || cv.height !== ny) { cv.width = nx; cv.height = ny; }
    const cx = cv.getContext("2d"), im = cx.createImageData(nx, ny), L = lut(o.cmap || "inferno"), body = o.body || [120, 130, 150];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = get(i, j), p = 4 * ((ny - 1 - j) * nx + i); if (v !== v) { im.data[p] = body[0]; im.data[p + 1] = body[1]; im.data[p + 2] = body[2]; } else { const q = 3 * Math.max(0, Math.min(255, Math.round((v - lo) / (hi - lo) * 255))); im.data[p] = L[q]; im.data[p + 1] = L[q + 1]; im.data[p + 2] = L[q + 2]; } im.data[p + 3] = 255; }
    cx.putImageData(im, 0, 0); return [lo, hi];
  }
  const bar = (name, lo, hi, label) => `<div class="cbar"><span>${fmt(lo)}</span><i style="background:linear-gradient(90deg,${CM[name].join(",")})"></i><span>${fmt(hi)}</span>${label ? `<em>${esc(label)}</em>` : ""}</div>`;
  root.Plot = { draw, field, color, bar, fmt, CM, ticks };
})(typeof window !== "undefined" ? window : globalThis);
