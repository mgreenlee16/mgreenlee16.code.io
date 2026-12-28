---
title: Nastran and Abaqus
blurb: Read and write both input formats, and run Nastran's static, modal and buckling solutions with a free solver.
mins: 50
verify: docs
---
> [!warn]
> MSC Nastran and Abaqus themselves were not run here. The Nastran decks in this lesson were run with **MYSTRAN**, a free solver that reads the same format, and compared with theory. The Abaqus sections follow published manual pages.

## A Nastran deck

A deck has three parts: the solution, the case control, and the bulk data.

```nastran file=beam.bdf
SOL 101
CEND
TITLE = CANTILEVER
SUBCASE 1
  SPC = 1
  LOAD = 2
  DISPLACEMENT = ALL
  SPCFORCES = ALL
  STRESS = ALL
BEGIN BULK
GRID,1,,0.0,0.0,0.0
GRID,2,,0.5,0.0,0.0
GRID,3,,1.0,0.0,0.0
CBAR,1,10,1,2,0.0,0.0,1.0
CBAR,2,10,2,3,0.0,0.0,1.0
PBAR,10,20,5.0-3,1.0417-6,4.1667-6,2.86-6
MAT1,20,7.0+10,,0.33,2700.0
SPC1,1,123456,1
FORCE,2,3,,1000.0,0.0,0.0,-1.0
ENDDATA
```

- A line has ten fields of 8 characters, or fields separated by commas.
- **Real numbers need a decimal point, integers must not have one.** `7.0+10` means $7.0\times10^{10}$.
- Directions 1 to 6 are three translations and three rotations.
- `GRID, id, , x, y, z`
- `CBAR, id, property, grid A, grid B, x1, x2, x3`: the last three give a vector that fixes how the cross section is turned. It points up here, so the load bends the beam about the first moment of inertia of `PBAR`.

What MYSTRAN printed for this deck:

| Result | MYSTRAN | Theory |
|---|---|---|
| tip deflection | −4.571282 mm | $PL^3/3EI$ = 4.571282 mm |
| deflection at the middle | −1.428526 mm | 1.428526 mm |
| rotation at the tip | 6.856923e-3 rad | $PL^2/2EI$ = 6.856923e-3 rad |

> [!check]
> The [Linear Static Analysis User's Guide](https://documentation-be.hexagon.com/bundle/MSC_Nastran_2022.1_Linear_Static_Analysis_User_Guide/raw/resource/enus/MSC_Nastran_2022.1_Linear_Static_Analysis_User_Guide.pdf) from Hexagon covers the format and each card. Or run the script below: it repeats this case.

## Solution numbers

| SOL | Analysis |
|---|---|
| 101 | linear static |
| 103 | modes |
| 105 | buckling |
| 111, 112 | modal frequency response, modal transient response |
| 144 | static aeroelasticity |
| 145 | flutter |
| 200 | optimization |
| 400 | nonlinear |

What each of the first three needs:

| SOL | Case control | Bulk data |
|---|---|---|
| 101 | `SPC`, `LOAD` | constraints and loads |
| 103 | `SPC`, `METHOD = 5` | `EIGRL,5,,,4` asks for four modes. Density in `MAT1` |
| 105 | subcase 1 with the load, subcase 2 with `STATSUB = 1` and `METHOD` | a load, and `EIGRL` |

> [!check]
> The table of solutions is in the [Getting Started Guide](https://documentation-be.hexagon.com/bundle/MSC_Nastran_2021.1_Getting_Started_Guide/raw/resource/enus/MSC_Nastran_2021.1_Getting_Started_Guide.pdf). SOL 101, 103 and 105 run in the next section.

## Run three solutions yourself

MYSTRAN installs with pip and is free. This script writes three decks for the same beam with ten elements, runs them, and compares with theory:

```bash
pip install mystran numpy
python cantilever.py
```

```python file=cantilever.py
# needs: pip install mystran numpy
import re, subprocess
from pathlib import Path
import numpy as np
from mystran import get_mystran_binary

E, I1, I2, A, rho, L, P = 70e9, 1.0417e-6, 4.1667e-6, 5e-3, 2700.0, 1.0, 1000.0
N = 10
bulk = [f"GRID,{i+1},,{L*i/N:.2f},0.0,0.0" for i in range(N + 1)]
bulk += [f"CBAR,{i},10,{i},{i+1},0.0,0.0,1.0" for i in range(1, N + 1)]
bulk += ["PBAR,10,20,5.0-3,1.0417-6,4.1667-6,2.86-6", "MAT1,20,7.0+10,,0.33,2700.0", "SPC1,1,123456,1"]

def run(name, control, extra):
    deck = "\n".join(control + ["BEGIN BULK"] + bulk + extra + ["ENDDATA"]) + "\n"
    Path(name + ".bdf").write_text(deck)
    subprocess.run([str(get_mystran_binary()), name + ".bdf"], capture_output=True, timeout=60)
    text = Path(name + ".F06").read_text(errors="replace")
    assert "FATAL" not in text, "read the .F06 file"
    return text

f = run("static", ["SOL 101", "CEND", "SPC = 1", "LOAD = 2", "DISPLACEMENT = ALL"], [f"FORCE,2,{N+1},,1000.0,0.0,0.0,-1.0"])
row = [l.split() for l in f.splitlines() if re.match(rf"\s+{N+1}\s+0\s", l)][0]
print(f"SOL 101  tip {float(row[4]):.6e} m      theory {-P*L**3/(3*E*I1):.6e} m")
f = run("modes", ["SOL 103", "CEND", "SPC = 1", "METHOD = 5", "DISPLACEMENT = ALL"], ["EIGRL,5,,,4", "PARAM,COUPMASS,1"])
f2 = run("buckling", ["SOL 105", "CEND", "SPC = 1", "SUBCASE 1", "  LOAD = 2", "  DISPLACEMENT = ALL", "SUBCASE 2", "  STATSUB = 1", "  METHOD = 5", "  DISPLACEMENT = ALL"],
     [f"FORCE,2,{N+1},,1000.0,-1.0,0.0,0.0", "EIGRL,5,,,2"])
rows = lambda t: [l.split() for l in t[t.find("R E A L   E I G E N V A L U E S"):].splitlines() if re.match(r"\s+\d+\s+\d+\s+[-\d.]+E", l)]
bl = np.array([1.8751, 4.6941])**2/(2*np.pi*L*L)
th = sorted([b*np.sqrt(E*I/(rho*A)) for b in bl for I in (I1, I2)])
for r, t in zip(rows(f), th):
    print(f"SOL 103  mode {r[0]}: {float(r[4]):7.2f} Hz   theory {t:7.2f} Hz")
print(f"SOL 105  factor {float(rows(f2)[0][2]):.2f}         theory {np.pi**2*E*I1/(4*L*L)/P:.2f}")
```

It printed:

```text
SOL 101  tip -4.571282e-03 m      theory -4.571282e-03 m
SOL 103  mode 1:   40.94 Hz   theory   41.13 Hz
SOL 103  mode 2:   81.88 Hz   theory   82.25 Hz
SOL 103  mode 3:  253.70 Hz   theory  257.74 Hz
SOL 103  mode 4:  507.40 Hz   theory  515.47 Hz
SOL 105  factor 179.92         theory 179.92
```

The static and buckling answers agree with theory. The frequencies are 0.5% to 1.6% low, because the mesh is coarse. With `N = 40` all four came within 0.2%.

Results go to the `.F06` file, which is text. **Search it for `FATAL` first.**

> [!check]
> Change `N` to 20 and run it again. Then change the length to 2 m and predict each result before you look: the tip moves 8 times as far, and the buckling factor falls to a quarter.

## Read Nastran numbers in Python

```python run file=small_field.py
def nas_float(s):
    """Nastran numbers such as 7.0+10 or 1.0417-6."""
    s = s.strip()
    for i in range(1, len(s)):
        if s[i] in "+-" and s[i-1] not in "eEdD":
            return float(s[:i] + "e" + s[i:])
    return float(s.replace("D", "e").replace("d", "e"))
def fields(line):
    return [f.strip() for f in line.split(",")] if "," in line else [line[i:i+8].strip() for i in range(0, 72, 8)]
card = "PBAR    10      20      5.0-3   1.0417-64.1667-62.86-6  "
print([nas_float(f) if "." in f else f for f in fields(card) if f])
```

For real work, **pyNastran** reads whole decks: `from pyNastran.bdf.bdf import read_bdf`.

Two connecting elements that are easy to confuse:

- `RBE2` is **rigid**: the dependent grids follow the independent grid. That adds stiffness.
- `RBE3` moves its reference grid with a **weighted average** of the others, and spreads loads. It adds no stiffness.

> [!check]
> Press Run for the reader. pyNastran 1.4.1 read this lesson's deck without errors: repeat it with `read_bdf("beam.bdf")`. Both RBE elements are described in the [Linear Static Analysis User's Guide](https://documentation-be.hexagon.com/bundle/MSC_Nastran_2022.1_Linear_Static_Analysis_User_Guide/raw/resource/enus/MSC_Nastran_2022.1_Linear_Static_Analysis_User_Guide.pdf).

## Abaqus: run a job

The input file uses keywords that start with a star. You already know them from the [CalculiX lesson](@fea/calculix), whose decks were run: CalculiX uses the same style, and many simple decks work in both.

```bash
abaqus job=beam cpus=8 interactive
```

| Option | Does |
|---|---|
| `job=beam` | required. Reads `beam.inp` unless you add `input=` |
| `cpus=8` | uses 8 cores |
| `interactive` | stays in the terminal and prints progress |
| `datacheck` | checks the model without solving it |
| `user=file` | adds a user subroutine |
| `oldjob=name` | continues from an earlier job |

`Abaqus/Standard` is the implicit solver, `Abaqus/Explicit` the explicit one. The free **Learning Edition** runs on Windows and is limited to 1,000 nodes.

> [!check]
> [Execution procedure for Abaqus](https://docs.software.vt.edu/abaqusv2025/English/SIMACAEEXCRefMap/simaexc-c-analysisproc.htm) lists every option. [Abaqus Learning Edition](https://www.3ds.com/edu/education/students/solutions/abaqus-le) has the limits.

## Abaqus: read results with Python

Results go to an `.odb` file, which Abaqus' own Python reads:

```python file=read_odb.py
# run with: abaqus python read_odb.py
from odbAccess import openOdb
odb = openOdb(path="beam.odb", readOnly=True)
frame = odb.steps["Step-1"].frames[-1]         # last frame of the step
S = frame.fieldOutputs["S"]
print(max(v.mises for v in S.values))
odb.close()
```

`readOnly` is off by default, so set it. `mises` exists only for tensors whose list of valid invariants includes it, which holds for stress `S`.

**User subroutines** extend the solver in Fortran:

| Subroutine | Solver | For |
|---|---|---|
| `UMAT` | Standard | a material. You must also return its Jacobian, the change of stress with strain |
| `VUMAT` | Explicit | a material |
| `DLOAD`, `VDLOAD` | Standard, Explicit | a load that varies in space and time |
| `UEL` | Standard | your own element |

> [!check]
> [Reading an output database](https://abaqus-docs.mit.edu/2017/English/SIMACAECMDRefMap/simacmd-c-odbintrosimpleexapyc.htm), [openOdb](https://abaqus-docs.mit.edu/2017/English/SIMACAEKERRefMap/simaker-c-odbopenodbcommandpyc.htm), [FieldValue](https://abaqus-docs.mit.edu/2017/English/SIMACAEKERRefMap/simaker-c-fieldvaluepyc.htm) and [the list of user subroutines](https://abaqus-docs.mit.edu/2017/English/SIMACAEANLRefMap/simaanl-c-subroutineavail.htm).

## Check yourself

??? Which Nastran solution number computes natural frequencies?
= 103 ~ 0
! Add `METHOD` in case control and an `EIGRL` card.

??? Write 2.05 × 10¹¹ in short Nastran form.
~ 2.05+11
! The decimal point is required.

??? Write, with commas, a GRID card for node 7 at (0.1, 0.0, 2.5).
~ GRID,7,,0.1,0.0,2.5
~ GRID,7,,.1,0.,2.5
~ GRID,7,,0.1,0.,2.5
! The empty field is the coordinate system.

??? Write, with commas, an EIGRL card with number 5 that asks for the first 4 modes.
~ EIGRL,5,,,4
! The empty fields are the limits of the frequency range.

??? Which word do you search for first in an F06 file?
~ FATAL
! Then compare the reactions with the loads.

??? Write the case control line that tells a buckling subcase to use the static result of subcase 1.
~ STATSUB = 1
~ STATSUB=1
! It goes in subcase 2 of SOL 105.

??? The factor in SOL 105 is 179.92 for a load of 1,000 N. What is the buckling load in N?
= 179920 ~ 0.5% N
! Factor times applied load. Theory: $\pi^2EI/4L^2$.

??? Write the command that runs the Abaqus job `wing` on 4 cores and keeps it in the terminal.
~$ abaqus job=wing cpus=4 interactive
~$ abaqus cpus=4 job=wing interactive
! It reads `wing.inp`.

??? In the first deck, what does `SPC1,1,123456,1` do?
& It creates constraint set 1, which fixes all six degrees of freedom, three translations and three rotations, at grid point 1. Case control activates it with `SPC = 1`.
+ Fixes six degrees of freedom at node 1
+ Belongs to set 1, chosen in case control

??? What is the difference between `RBE2` and `RBE3`?
& `RBE2` is rigid: dependent grids follow the independent grid, which adds stiffness. `RBE3` moves its reference grid with a weighted average of the other grids and spreads loads over them, and adds no stiffness.
+ `RBE2` rigid, adds stiffness
+ `RBE3` weighted average, no added stiffness
