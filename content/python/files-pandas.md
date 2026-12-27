---
title: Files, pandas and automation
blurb: Read any solver's output, combine a hundred runs into one table, and drive programs from Python.
mins: 40
---
## Paths and text files

```python run
from pathlib import Path

d = Path("runs/M6")
d.mkdir(parents=True, exist_ok=True)
(d / "note.txt").write_text("quiet tunnel\nM = 6\n")
for p in sorted(Path("runs").rglob("*.txt")):
    print(p, p.stem, p.suffix, p.parent)

with open(d / "note.txt") as f:
    for line in f:
        print(line.strip().upper())
```

`with` closes the file even if an error happens. `pathlib` works on every operating system.

## Pulling numbers out of a log

```python run
import re
log = """Time = 1
smoothSolver:  Solving for Ux, Initial residual = 0.51, Final residual = 0.02
GAMG:  Solving for p, Initial residual = 0.92, Final residual = 0.04
Time = 2
smoothSolver:  Solving for Ux, Initial residual = 1.1e-01, Final residual = 0.004
GAMG:  Solving for p, Initial residual = 3.5e-01, Final residual = 0.01"""
pat = re.compile(r"Solving for (\w+), Initial residual = ([\d.eE+-]+)")
hist = {}
for name, value in pat.findall(log):
    hist.setdefault(name, []).append(float(value))
print(hist)
```

Brackets in the pattern mark the parts you want back.

## NumPy text and binary

```python run
import numpy as np
a = np.array([[0, 0.01], [4, 0.45], [8, 0.88]])
np.savetxt("polar.csv", a, delimiter=",", header="alpha,cl", comments="", fmt="%.4f")
alpha, cl = np.loadtxt("polar.csv", delimiter=",", skiprows=1, unpack=True)
print(alpha, cl)
np.savez_compressed("run.npz", alpha=alpha, cl=cl)
print(np.load("run.npz")["cl"])
```

## pandas

A DataFrame is a table with named columns.

```python run
import pandas as pd
from io import StringIO

csv = """mach,aoa,cl,cd
4,0,0.00,0.021
4,4,0.18,0.029
6,0,0.00,0.017
6,4,0.15,0.026
6,8,0.31,0.052
"""
df = pd.read_csv(StringIO(csv))
df["ld"] = df.cl / df.cd
print(df.head(3))
print(df[df.mach == 6][["aoa", "ld"]].round(2))
print(df.groupby("mach").ld.max().round(2))
print(df.pivot(index="aoa", columns="mach", values="cd"))
```

| Task | Code |
|---|---|
| read, write | `pd.read_csv("f.csv")`, `df.to_csv("g.csv", index=False)` |
| odd separators | `pd.read_csv(f, sep=r"\s+", comment="#")` |
| look | `df.head()`, `df.describe()`, `df.info()` |
| filter rows | `df[(df.mach > 5) & (df.cd < 0.03)]` |
| one cell | `df.loc[3, "cd"]`, `df.iloc[0, 2]` |
| sort | `df.sort_values("cd")` |
| missing values | `df.dropna()`, `df.fillna(0)`, `df.isna().sum()` |
| join tables | `pd.merge(a, b, on="run")` |
| stack tables | `pd.concat([a, b])` |

Use `&` and `|` with brackets round each test, not `and` and `or`.

## Many runs into one table

```python run
import pandas as pd
from pathlib import Path

for m in (4, 6):                                       # pretend a solver wrote these
    for a in (0, 2):
        d = Path(f"sweep/M{m}_A{a}"); d.mkdir(parents=True, exist_ok=True)
        (d / "history.csv").write_text(f"iter,cd\n100,0.5\n200,{0.01*m + 0.001*a}\n")

rows = []
for f in sorted(Path("sweep").glob("M*_A*/history.csv")):
    m, a = f.parent.name[1:].split("_A")
    last = pd.read_csv(f).iloc[-1]
    rows.append({"mach": int(m), "aoa": int(a), "cd": last.cd})
print(pd.DataFrame(rows))
```

## Running other programs

```python
import subprocess, shutil
from pathlib import Path

template = Path("template.cfg").read_text()
for mach in (4, 5, 6):
    d = Path(f"M{mach}")
    d.mkdir(exist_ok=True)
    shutil.copy("cone.su2", d)
    (d / "case.cfg").write_text(template.replace("@MACH@", str(mach)))
    with open(d / "log", "w") as log:
        subprocess.run(["SU2_CFD", "case.cfg"], cwd=d, stdout=log, stderr=log, check=True)
```

`check=True` raises an error if the program fails. Pass the command as a list, not one string, so that spaces in names are safe.

Add options to your own script with `argparse`:

```python run
import argparse
p = argparse.ArgumentParser(description="Plot a residual history")
p.add_argument("file")
p.add_argument("--mach", type=float, default=6.0, help="freestream Mach number")
p.add_argument("--save", action="store_true")
print(p.parse_args(["history.csv", "--mach", "4.5"]))
```

:::challenge python Last converged value
Write `summary(text)` for a CSV with columns `iter`, `res` and `cd`. Return a dictionary with `"iters"`, the last iteration as an int, `"cd"`, the average of the last 3 values of `cd`, and `"ok"`, True when the last `res` is below 1e-6.
---start
import pandas as pd
from io import StringIO

def summary(text):
    df = pd.read_csv(StringIO(text))
    ...
---test
a = "iter,res,cd\n1,1,0.9\n2,1e-3,0.020\n3,1e-5,0.021\n4,1e-7,0.022\n"
b = "iter,res,cd\n10,1,1\n20,0.5,2\n30,0.2,3\n"
s, t = summary(a), summary(b)
assert s and s["iters"] == 4 and abs(s["cd"] - 0.021) < 1e-12 and s["ok"], s
assert t["iters"] == 30 and t["cd"] == 2 and not t["ok"], t
print("summaries are right")
---solution
import pandas as pd
from io import StringIO

def summary(text):
    df = pd.read_csv(StringIO(text))
    return {
        "iters": int(df["iter"].iloc[-1]),
        "cd": df["cd"].tail(3).mean(),
        "ok": bool(df["res"].iloc[-1] < 1e-6),
    }
:::

## Check yourself

??? Read `history.csv` into a DataFrame called `df` with pandas (`pd`).
~ df = pd.read_csv("history.csv")
! SU2 pads its column names with spaces: add `skipinitialspace=True`, then `df.columns.str.strip()`.

??? Select the rows of `df` where the column `mach` is above 5 and `cd` is below 0.03.
~ df[(df.mach > 5) & (df.cd < 0.03)]
~ df[(df["mach"] > 5) & (df["cd"] < 0.03)]
~ df.query("mach > 5 and cd < 0.03")
! The brackets round each test are required.

??? Average the column `cd` for each value of `mach`.
~ df.groupby("mach").cd.mean()
~ df.groupby("mach")["cd"].mean()
! `groupby` splits, `mean` combines.

??? Open `run.log` for reading as `f`, so that it closes by itself. Write the first line.
~ with open("run.log") as f:
~ with open("run.log", "r") as f:
! The file closes when the indented block ends.

??? Run the program `SU2_CFD case.cfg` from Python and raise an error if it fails.
~ subprocess.run(["SU2_CFD", "case.cfg"], check=True)
! Without `check=True` a failed run goes unnoticed.
