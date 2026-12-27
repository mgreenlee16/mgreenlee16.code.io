/* blocksim.js: the engine behind the block diagram lab. Loads in Node for tests. */
(function (root) {
  "use strict";
  const T = {
    step: { name: "Step", in: 0, out: 1, p: { time: 0, size: 1 }, f: (p, u, x, t) => t >= p.time ? p.size : 0 },
    sine: { name: "Sine", in: 0, out: 1, p: { amp: 1, freq: 1 }, f: (p, u, x, t) => p.amp * Math.sin(p.freq * t) },
    constant: { name: "Constant", in: 0, out: 1, p: { value: 1 }, f: p => p.value },
    gain: { name: "Gain", in: 1, out: 1, p: { K: 1 }, f: (p, u) => p.K * u[0], ft: true },
    sum: { name: "Sum", in: 2, out: 1, p: { signs: "+-" }, f: (p, u) => u.reduce((s, v, i) => s + (p.signs[i] === "-" ? -v : v), 0), ft: true, nin: p => String(p.signs).length },
    product: { name: "Product", in: 2, out: 1, p: {}, f: (p, u) => u[0] * u[1], ft: true },
    integrator: { name: "Integrator", in: 1, out: 1, p: { initial: 0 }, n: () => 1, x0: p => [p.initial], f: (p, u, x) => x[0], d: (p, u) => [u[0]] },
    tf: { name: "Transfer Fcn", in: 1, out: 1, p: { num: "1", den: "1 1" }, n: p => vec(p.den).length - 1, x0: p => new Array(vec(p.den).length - 1).fill(0), prep: p => { const d = vec(p.den), n = vec(p.num); if (d.length < 2) throw new Error("A transfer function needs at least a first-order denominator."); if (n.length > d.length) throw new Error("The numerator cannot have a higher order than the denominator."); const a = d.map(v => v / d[0]), b = new Array(d.length - n.length).fill(0).concat(n).map(v => v / d[0]); return { a, D: b[0], C: b.slice(1).map((v, i) => v - a[i + 1] * b[0]) }; }, f: (p, u, x, t, q) => q.C.reduce((s, c, i) => s + c * x[i], 0) + q.D * (q.D ? u[0] : 0), d: (p, u, x, q) => x.map((_, i) => i ? x[i - 1] : u[0] - q.a.slice(1).reduce((s, a, k) => s + a * x[k], 0)), ftq: q => q.D !== 0 },
    sat: { name: "Saturation", in: 1, out: 1, p: { lower: -1, upper: 1 }, f: (p, u) => Math.max(p.lower, Math.min(p.upper, u[0])), ft: true },
    fcn: { name: "sin(u)", in: 1, out: 1, p: {}, f: (p, u) => Math.sin(u[0]), ft: true },
    scope: { name: "Scope", in: 1, out: 0, p: { label: "y" }, f: (p, u) => u[0], ft: true, sink: true },
  };
  const vec = s => String(s).replace(/[\[\],]/g, " ").trim().split(/\s+/).map(Number);
  function sim(blocks, wires, tEnd = 10, n = 2000) {
    const id = {}; blocks.forEach((b, i) => { id[b.id] = i; }); const B = blocks.map(b => { const d = T[b.type], q = d.prep ? d.prep(b.p) : null; return { b, d, q, nin: d.nin ? d.nin(b.p) : d.in, src: [] }; });
    for (const w of wires) B[id[w.to]].src[w.port] = id[w.from]; for (const k of B) for (let i = 0; i < k.nin; i++) if (k.src[i] === undefined) throw new Error(`${k.d.name} has an input with nothing connected.`);
    const ft = k => k.d.ft || (k.d.ftq && k.d.ftq(k.q)), order = [], st = new Array(B.length).fill(0); const visit = i => { if (st[i] === 2) return; if (st[i] === 1) throw new Error("Algebraic loop: a signal feeds back to itself with no integrator in between. Put a state (an integrator or transfer function) in the loop."); st[i] = 1; if (ft(B[i])) for (const s of B[i].src) visit(s); st[i] = 2; order.push(i); }; B.forEach((_, i) => visit(i));
    let off = 0; const x = []; for (const k of B) { k.o = off; k.n = k.d.n ? k.d.n(k.b.p) : 0; if (k.n) x.push(...k.d.x0(k.b.p)); off += k.n; }
    const out = new Array(B.length).fill(0), U = k => k.src.map(s => out[s]), ev = (t, x) => { for (const i of order) { const k = B[i]; out[i] = k.d.f(k.b.p, ft(k) ? U(k) : [], x.slice(k.o, k.o + k.n), t, k.q); } }, der = (t, x) => { ev(t, x); const d = []; for (const k of B) if (k.n) d.push(...k.d.d(k.b.p, U(k), x.slice(k.o, k.o + k.n), k.q)); return d; };
    const h = tEnd / n, tt = [], sc = B.filter(k => k.d.sink).map(k => ({ k, name: k.b.p.label, y: [] })); let X = x, ax = (a, b, s) => a.map((v, i) => v + s * b[i]);
    for (let i = 0; i <= n; i++) { const t = i * h; ev(t, X); tt.push(t); sc.forEach(s => s.y.push(out[s.k.src[0]])); if (X.some(v => !(Math.abs(v) < 1e12))) break; const a = der(t, X), b = der(t + h / 2, ax(X, a, h / 2)), c = der(t + h / 2, ax(X, b, h / 2)), d = der(t + h, ax(X, c, h)); X = X.map((v, j) => v + h / 6 * (a[j] + 2 * b[j] + 2 * c[j] + d[j])); }
    return { t: tt, scopes: sc.map(s => ({ name: s.name, y: s.y })) };
  }
  root.BLOCKS = { T, sim, vec }; if (typeof module !== "undefined") module.exports = root.BLOCKS;
})(typeof window !== "undefined" ? window : globalThis);
