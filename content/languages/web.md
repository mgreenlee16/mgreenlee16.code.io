---
title: The web, SQL and other small languages
blurb: HTML, CSS, JavaScript, SQL, Lua and more. Enough to build a dashboard and read what you meet.
mins: 40
---
## How a page works

HTML is the content, CSS the look and JavaScript the behavior. This site is made of exactly those three.

```html file=index.html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Shock calculator</title>
  <style>
    body { font: 18px system-ui; max-width: 30rem; margin: 2rem auto; }
    output { font-weight: bold; }
  </style>
</head>
<body>
  <h1>Normal shock</h1>
  <label>Mach <input id="m" type="number" value="2" step="0.1" min="1"></label>
  <p>Pressure ratio: <output id="p"></output></p>
  <script>
    const m = document.querySelector("#m"), p = document.querySelector("#p");
    const update = () => { p.textContent = (1 + 2.8 / 2.4 * (m.value ** 2 - 1)).toFixed(3); };
    m.addEventListener("input", update);
    update();
  </script>
</body>
</html>
```

Save it as `index.html` and open it in a browser. To publish, push it to a GitHub repository and turn on Pages in the settings.

## JavaScript

```js run
const M = [2, 4, 6];
const ratio = M.map(m => 1 + 0.2 * m ** 2);
console.log(ratio);

const runs = [{ mach: 6, cd: 0.017 }, { mach: 4, cd: 0.021 }];
runs.sort((a, b) => a.mach - b.mach);
console.log(runs.map(r => `M${r.mach}: ${r.cd.toFixed(3)}`).join(", "));

const { mach, ...rest } = runs[0];
console.log(mach, rest);
console.log(0.1 + 0.2 === 0.3, "5" * 2, "5" + 2);
```

- `const` for names that do not change, `let` for those that do. Never `var`.
- `===` compares without converting. Avoid `==`.
- Every number is a double. There is no integer type.
- `await fetch(url)` gets data. **TypeScript** adds types and is the standard for larger projects.

Libraries: D3 and Plotly for charts, three.js for 3-D, React for apps. For a dashboard in pure Python use Streamlit or Dash.

## SQL

SQL asks questions of tables. It is in every company, and Python has SQLite built in.

```python run
import sqlite3
db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE runs (id INTEGER PRIMARY KEY, mach REAL, aoa REAL, cd REAL);
INSERT INTO runs (mach, aoa, cd) VALUES (4,0,.021),(4,4,.029),(6,0,.017),(6,4,.026);
""")
q = """
SELECT mach, COUNT(*) AS n, AVG(cd) AS mean_cd
FROM runs
WHERE aoa >= 0
GROUP BY mach
HAVING n > 1
ORDER BY mean_cd
"""
for row in db.execute(q):
    print(row)
print(db.execute("SELECT id FROM runs WHERE mach = ? AND cd < ?", (6, 0.02)).fetchall())
```

`JOIN ... ON a.id = b.run_id` combines tables. Pass values with `?`, never by pasting text into the query: that is how SQL injection happens.

## Small languages you will meet

| Language | Where |
|---|---|
| YAML | Cantera, conda, GitHub Actions, containers |
| JSON | APIs, settings, notebooks |
| TOML | `pyproject.toml`, Rust, fpm |
| XML | VTK files, JSBSim, Nek5000 parameters |
| Lua | Eilmer input files, plug-ins, HPC modules |
| Scheme | Fluent journals |
| Tcl | Pointwise, HyperMesh, FPGA tools |
| APDL | Ansys Mechanical |
| Ada, SPARK | flight software, avionics |
| Verilog, VHDL | FPGAs |
| G (LabVIEW) | wind-tunnel data acquisition |
| Excel VBA | everywhere, unfortunately |

```lua run
-- Lua: tables are both arrays and dictionaries, and arrays start at 1
local inflow = { p = 600, T = 52.8, mach = 6 }
inflow.u = inflow.mach * math.sqrt(1.4 * 287.05 * inflow.T)
print(string.format("%.1f m/s", inflow.u))
for i, v in ipairs({ "wall", "inflow" }) do print(i, v) end
```

Regular expressions are a small language too, for matching text: `\d+` is one or more digits, `[A-Z]` a capital letter, `^` the start of a line, `$` the end, `(...)` the part you want. Try them at regex101.com.

:::challenge js Best lift to drag
Write `best(runs)`. It takes an array of `{alpha, cl, cd}` and returns the `alpha` with the largest `cl/cd`.
---start
function best(runs) {

}
---test
const r = [{ alpha: 0, cl: 0.1, cd: 0.01 }, { alpha: 4, cl: 0.5, cd: 0.012 }, { alpha: 8, cl: 0.9, cd: 0.03 }];
if (best(r) !== 4) throw new Error("expected 4, got " + best(r));
if (best([r[2]]) !== 8) throw new Error("must work for one run");
if (r[0].alpha !== 0) throw new Error("do not reorder the input");
console.log("best works");
---solution
function best(runs) {
  return runs.reduce((a, b) => (b.cl / b.cd > a.cl / a.cd ? b : a)).alpha;
}
:::

## Check yourself

??? In JavaScript, make an array `y` with the square of each element `v` of `x`, using `map`.
~ const y = x.map(v => v ** 2);
~ const y = x.map(v => v * v);
~ let y = x.map(v => v * v);
~ const y = x.map((v) => v * v);
~ const y = x.map((v) => v ** 2);
! Arrow functions make short callbacks.

??? Write the SQL that returns every column of the table `runs` where `mach` is above 5.
~ SELECT * FROM runs WHERE mach > 5;
~ select * from runs where mach > 5;
! Keywords are not case sensitive. Capitals are a custom.

??? Write the SQL that gives the average `cd` for each `mach` in `runs`. Select `mach` first.
~ SELECT mach, AVG(cd) FROM runs GROUP BY mach;
~ select mach, avg(cd) from runs group by mach;
! The same idea as `groupby` in pandas.

??? Write the regular expression, without slashes, for one or more digits.
~ \d+
~ [0-9]+
! `*` instead of `+` would also match nothing.

??? In JavaScript, what is `"5" + 2`? Type the characters it gives, without quotes.
~ 52
! With text, `+` joins. `Number("5") + 2` gives 7.
