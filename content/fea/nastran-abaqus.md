---
title: Nastran and Abaqus
blurb: Read and write the two input formats the aerospace industry runs on.
mins: 35
---
> [!warn]
> Nastran and Abaqus were not run for this lesson. Free ways to practice: pyNastran reads and writes decks, MYSTRAN is an open Nastran-like solver, CalculiX runs most Abaqus-style decks, and Abaqus Student Edition is free with a node limit.

## Nastran

Born at NASA in the 1960s, still the standard for airframes. A deck has three parts:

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

- **Fields**: 10 columns of 8 characters, or separated by commas. `7.0+10` means $7.0\times10^{10}$. Real numbers **need** a decimal point.
- Directions 1–6: three translations, three rotations.
- `GRID, id, , x, y, z`. `CBAR, id, property, node A, node B, orientation`.

| SOL | Analysis |
|---|---|
| 101 | linear static |
| 103 | modes |
| 105 | buckling |
| 111, 112 | modal frequency, modal transient response |
| 144 | static aeroelasticity |
| 145 | flutter |
| 200 | optimization |
| 400 | nonlinear |

Elements: `CROD`, `CBAR`, `CBEAM`, `CQUAD4`, `CTRIA3`, `CHEXA`, `CTETRA`, `RBE2` (rigid), `RBE3` (spreads load).

Results: `.f06` is text. Search for `FATAL` first. `.op2` is binary for pre- and post-processors: Femap, Patran, HyperMesh.

Python reads both:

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

In practice use **pyNastran**: `from pyNastran.bdf.bdf import read_bdf`.

## Abaqus

Strong in nonlinear problems: contact, plasticity, composites, fracture. `Abaqus/Standard` is implicit, `Abaqus/Explicit` for impact. The `.inp` format is that of the [CalculiX lesson](@fea/calculix).

```bash
abaqus job=beam cpus=8 interactive
```

The interface (CAE) is scripted in Python:

```python file=read_odb.py
# run with: abaqus python read_odb.py
from odbAccess import openOdb
odb = openOdb("beam.odb", readOnly=True)
frame = odb.steps["Step-1"].frames[-1]
S = frame.fieldOutputs["S"]
print(max(v.mises for v in S.values))
odb.close()
```

`abaqus.rpy` records everything you click as Python: a good way to learn.

**User subroutines** are Fortran: `UMAT` (material), `DLOAD` (load), `UEL` (element). See [Fortran](@languages/fortran-basics).

Other names: LS-DYNA (crash), OptiStruct (topology), Code_Aster (open, from EDF), Elmer (open, multiphysics), Z88, OpenRadioss (open, crash).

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

??? What word do you search for first in an `.f06` file?
~ FATAL
~ USER FATAL MESSAGE
! Then check `EPSILON`, `MAXRATIO` and the reaction resultants.

??? In the deck above, what does `SPC1,1,123456,1` do?
& It creates constraint set 1 that fixes all six degrees of freedom, three translations and three rotations, at grid point 1. Case control activates it with `SPC = 1`.
+ Fixes six degrees of freedom at node 1
+ Belongs to set 1, chosen in case control

??? What is the difference between `RBE2` and `RBE3`?
& `RBE2` is rigid: dependent nodes follow the independent node, which adds stiffness. `RBE3` spreads a force or mass over many nodes as a weighted average and adds no stiffness: the reference node follows the average motion.
+ `RBE2` rigid, adds stiffness
+ `RBE3` distributes load or averages motion without stiffness
