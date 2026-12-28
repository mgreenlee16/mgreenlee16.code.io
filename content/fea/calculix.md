---
title: CalculiX
blurb: A free solver with Abaqus-style input: write a deck, run it, and read results with Python.
mins: 45
---
## What it is

**CalculiX** has two programs: `ccx`, the solver, and `cgx`, a pre- and post-processor. Input files look like Abaqus decks, so learning it teaches you both. Front ends: PrePoMax (Windows, easy), FreeCAD's FEM workbench, Mecway.

```bash
sudo apt install calculix-ccx calculix-cgx gmsh
ccx beam                 # reads beam.inp, writes beam.frd, beam.dat, beam.sta
export OMP_NUM_THREADS=4 # use four cores
```

## A deck

Lines with one `*` are keywords, `**` is a comment. No units: be consistent.

```inp file=beam.inp
** cantilever, 1000 N at the tip. meters, newtons
*INCLUDE, INPUT=mesh.inp
*MATERIAL, NAME=ALU
*ELASTIC
70.0E9, 0.33
*DENSITY
2700.0
*SOLID SECTION, ELSET=BEAM, MATERIAL=ALU
*BOUNDARY
FIX, 1, 3
*STEP
*STATIC
*CLOAD
TIP, 3, -58.8235
*NODE FILE
U
*EL FILE
S
*NODE PRINT, NSET=TIP, TOTALS=ONLY
U
*NODE PRINT, NSET=FIX, TOTALS=ONLY
RF
*END STEP
```

- `*BOUNDARY`: `set, first direction, last direction, value`. Value 0 if missing.
- `*CLOAD`: force on **each** node of the set. 17 nodes × 58.8 N = 1000 N.
- `*DLOAD`: pressure on faces, `element, P4, value`.
- `*NODE FILE`, `*EL FILE` go to the `.frd` for pictures. `*NODE PRINT`, `*EL PRINT` go to the `.dat` as text.

Other steps: `*FREQUENCY` with the number of modes, `*BUCKLE`, `*DYNAMIC`, `*HEAT TRANSFER`, `*STATIC` with `*STEP, NLGEOM`.

Real output of the frequency step for this beam:

```text
     E I G E N V A L U E   O U T P U T

 MODE NO    EIGENVALUE                       FREQUENCY
                                     REAL PART            IMAGINARY PART
                           (RAD/TIME)      (CYCLES/TIME     (RAD/TIME)

      1   0.6791369E+05   0.2606026E+03   0.4147618E+02   0.0000000E+00
      2   0.2657742E+06   0.5155330E+03   0.8204962E+02   0.0000000E+00
      3   0.2611656E+07   0.1616062E+04   0.2572042E+03   0.0000000E+00
```

41.48 Hz is bending about the thin side. Theory: 41.13 Hz. The clamp stops the section from contracting sideways, which stiffens it slightly.

## Mesh from Gmsh

```bash
gmsh -3 -order 2 -format inp part.geo -o mesh.inp
```

Physical groups become `ELSET`s, and with `Mesh.SaveGroupsOfNodes = 1;` also `NSET`s. Gmsh writes line and surface elements too (`T3D3`, `CPS6`): delete those blocks or they add stiffness. In 3-D keep only the `C3D10` blocks.

## Read the result file

The `.frd` format has fixed columns, 12 characters for each number:

```python run file=frd.py
def read_frd(lines):
    """Return node coordinates and all result blocks of the last step."""
    xyz, res, name = {}, {}, None
    for l in lines:
        if l.startswith("    2C"): name = "xyz"
        elif l.startswith(" -4"): name = l.split()[1]; res[name] = {}
        elif l.startswith(" -3"): name = None
        elif l.startswith(" -1") and name:
            node = int(l[3:13])
            row = [float(l[i:i+12]) for i in range(13, len(l.rstrip()), 12)]
            (xyz if name == "xyz" else res[name])[node] = row
    return xyz, res

demo = """    2C                             2                                     1
 -1         1 0.00000E+00 0.00000E+00 0.00000E+00
 -1         2 1.00000E+00 0.00000E+00 0.00000E+00
 -3
 -4  DISP        4    1
 -1         1 0.00000E+00 0.00000E+00 0.00000E+00
 -1         2-8.53452E-05-2.60016E-07-1.14286E-03
 -3
""".split("\n")
xyz, res = read_frd(demo)
print("tip moves", res["DISP"][2][2]*1000, "mm")
```

Numbers may touch each other when they are negative, so `split()` fails here. Slice by column.

To see it in ParaView, convert with `ccx2paraview beam.frd vtu`.

## Errors

| Message | Fix |
|---|---|
| `*ERROR reading *BOUNDARY: node set ... has not yet been defined` | define the set earlier, check spelling |
| `nonpositive jacobian` | element numbering or bad shape |
| `zero pivot`, huge displacement | not enough supports |
| `no convergence` | smaller increments |

:::challenge python Write node sets
Write `nset(name, nodes)`: the text of a `*NSET` block with at most 16 numbers per line, separated by `, `. Each line but the last ends with a comma. End with a newline.
---start
def nset(name, nodes):
    ...
---test
t = nset("TIP", list(range(1, 19)))
L = t.split("\n")
assert L[0] == "*NSET, NSET=TIP" and len(L) == 4 and L[3] == ""
assert L[1] == ", ".join(map(str, range(1, 17))) + "," and L[2] == "17, 18"
print(t)
---solution
def nset(name, nodes):
    rows = [", ".join(map(str, nodes[i:i+16])) for i in range(0, len(nodes), 16)]
    return f"*NSET, NSET={name}\n" + ",\n".join(rows) + "\n"
:::

## Check yourself

??? Write the command that solves `wing.inp`.
~$ ccx wing
! Without the extension.

??? Write the data line under `*BOUNDARY` that fixes directions 1 to 3 of the set `FIX`.
~ FIX, 1, 3
~ FIX,1,3
! Solid elements have no rotations, so 1 to 3 is a full clamp.

??? Write the keyword line that starts an eigenfrequency calculation.
~ *FREQUENCY
! The next line gives the number of modes.

??? `*CLOAD` with `TIP, 3, -100` and 25 nodes in `TIP`. What is the total force in N?
= -2500 ~ 0 N
! The value is per node. Use `*DLOAD` or weighted nodal forces for an even traction.

??? Write the two lines for a linear elastic material with $E=210000$ and $\nu=0.3$ (in MPa), starting with the keyword.
~ *ELASTIC 210000, 0.3
~ *ELASTIC 210000., 0.3
~ *ELASTIC 210000,0.3
! The numbers go on the line after the keyword.

??? A deck made from Gmsh gives a plate that is much too stiff at its edges. What is the likely cause?
& Gmsh also exported the boundary lines and surfaces as truss or shell elements. If they get a section or are included in a set with material, they add stiffness. Remove all element blocks except the ones you want to use.
+ Extra lower-dimensional elements were exported
+ Delete them from the mesh file
