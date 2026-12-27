// Solves Mach 6 flow over a blunt body with the site's own Euler solver and samples the temperature at every cell of the home-page mesh.
// Usage: node scripts/homefield.js   (writes src/homefield.json; rerun only when the number of lessons changes)
const fs = require("fs"), path = require("path"), N = require("../assets/js/num.js"), TR = require("../src/tracks.js");
const R = 26, nx = 112, ny = 92, x0 = 58, solid = (i, j) => { const x = i + .5 - x0, y = j + .5; return x > 0 ? y < R : Math.hypot(x, y) < R; };
const S = new N.Euler2(nx, ny, solid, 6, 1.4, (i, j) => { const x = i + .5 - x0, y = j + .5, r = Math.hypot(x, y); return x > 0 ? [0, 1] : [x / r, y / r]; });
for (let n = 0; n < 3000; n++) { S.step(0.4); if (n % 500 === 499) console.log(n + 1, S.res.toExponential(2)); }
const T = (x, y) => { const i = Math.max(0, Math.min(nx - 1, Math.floor(x * R + x0))), j = Math.max(0, Math.min(ny - 1, Math.floor(Math.abs(y) * R))); const v = S.temp(j * nx + i); return isNaN(v) ? null : v; };
// mesh: 18 strips from the outer boundary (just outside the bow shock) to the body
const H = 3.15, ns = TR.length, L = Math.PI / 2 + 1.9, outer = y => [-1.72 + 0.262 * y * y, y], inner = s => { const a = Math.abs(s), k = Math.sign(s) || 1; return a < Math.PI / 2 ? [-Math.cos(a), k * Math.sin(a)] : [a - Math.PI / 2, k]; };
const P = (i, t) => { const u = 1 - 2 * i / ns, a = outer(-H * u), b = inner(-L * u); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; };
const f = v => +v.toFixed(3), strips = TR.map((t, i) => { const n = t.lessons.length, cells = []; for (let k = 0; k < n; k++) { const q = [P(i, k / n), P(i + 1, k / n), P(i + 1, (k + 1) / n), P(i, (k + 1) / n)]; let s = 0, c = 0; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const p = P(i + (a + .5) / 5, (k + (b + .5) / 5) / n), v = T(...p); if (v !== null) { s += v; c++; } } cells.push([q.map(p => p.map(f)), f(c ? s / c : 7)]); } const m = P(i + .5, 0); return { label: m.map(f), cells }; });
fs.writeFileSync(path.join(__dirname, "../src/homefield.json"), JSON.stringify({ strips })); console.log("max T", Math.max(...strips.flatMap(s => s.cells.map(c => c[1]))));
