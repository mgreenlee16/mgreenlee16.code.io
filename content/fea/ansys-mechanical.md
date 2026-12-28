---
title: Ansys Mechanical and APDL
blurb: The click path for static, modal and buckling analyses, and the command language underneath.
mins: 40
---
> [!warn]
> Not run for this website: there is no Ansys license here. The commands follow the documentation.

## Static Structural, step by step

1. **Engineering Data**: add the material (E, ν, density, expansion, yield).
2. **Geometry**: clean, simplify, use symmetry. Midsurfaces for thin walls.
3. **Model**: assign materials, check **contacts** (bonded by default: is this what you want?), mesh.
4. **Mesh**: element order quadratic, face sizing at stress raisers, check quality.
5. **Supports and loads**: fixed support, frictionless, remote force, pressure, acceleration.
6. **Solve.** Insert results first: total deformation, equivalent stress, **force reaction**, structural error.
7. **Check**: reaction = load, deformation believable, convergence tool on the stress of interest.

| Analysis | Extra |
|---|---|
| Modal | number of modes. Pre-stress by linking Static's Solution to Setup |
| Eigenvalue buckling | always starts from a static analysis. Load multiplier × load |
| Harmonic, random vibration | need modal first |
| Transient thermal → static | drag Solution to Setup for thermal stress |
| Topology optimization | from a static analysis |

**Remote points** and **bolt pretension** model joints. **Submodeling** cuts out a region with a fine mesh and takes its boundary displacement from the coarse model.

## APDL

Every click writes commands for the MAPDL solver. The text form is compact, repeatable, and works on clusters.

```apdl file=beam.inp
! cantilever with solid elements, 1000 N at the tip
/PREP7
L = 1.0
B = 0.05
H = 0.1
ET,1,SOLID186
MP,EX,1,70E9
MP,PRXY,1,0.33
MP,DENS,1,2700
BLOCK,0,L,0,B,0,H
ESIZE,H/4
VMESH,ALL
FINISH

/SOLU
ANTYPE,STATIC
NSEL,S,LOC,X,0
D,ALL,ALL,0
NSEL,S,LOC,X,L
*GET,NN,NODE,0,COUNT
F,ALL,FZ,-1000/NN
ALLSEL
SOLVE
FINISH

/POST1
SET,LAST
NSEL,S,LOC,X,L
NSORT,U,Z
*GET,UMIN,SORT,0,MIN
ALLSEL
PRRSOL                       ! reactions: the sum must be 1000 N
*CFOPEN,result,txt
*VWRITE,UMIN
(E16.8)
*CFCLOS
FINISH
```

```bash
ansys241 -b -np 8 -i beam.inp -o beam.out
```

| Command | Does |
|---|---|
| `ET`, `MP`, `SECTYPE` | element, material, section |
| `NSEL`, `ESEL`, `ASEL`, `ALLSEL` | select |
| `D`, `F`, `SF`, `ACEL` | displacement, force, pressure, gravity |
| `ANTYPE,MODAL` + `MODOPT,LANB,6` | six modes |
| `*DO … *ENDDO`, `*IF`, `*GET` | programming |

> [!tip]
> After every selection, write `ALLSEL`. Forgetting it applies the next command to a small part of the model, and nothing warns you.

## PyMAPDL

```python file=pymapdl_beam.py
from ansys.mapdl.core import launch_mapdl
mapdl = launch_mapdl(nproc=4)
mapdl.prep7()
mapdl.et(1, "SOLID186")
mapdl.mp("EX", 1, 70e9); mapdl.mp("PRXY", 1, 0.33)
mapdl.block(0, 1, 0, 0.05, 0, 0.1)
mapdl.esize(0.025); mapdl.vmesh("ALL")
mapdl.run("/SOLU"); mapdl.antype("STATIC")
mapdl.nsel("S", "LOC", "X", 0); mapdl.d("ALL", "ALL", 0)
mapdl.nsel("S", "LOC", "X", 1); mapdl.f("ALL", "FZ", -1000/mapdl.mesh.n_node)
mapdl.allsel(); mapdl.solve(); mapdl.finish()
mapdl.post1(); mapdl.set(1)
print("tip", mapdl.post_processing.nodal_displacement("Z").min())
mapdl.exit()
```

Same names, lower case. Expected answer: about −1.143 mm, from [Beams and frames](@fea/beams).

## Check yourself

??? Write the APDL command that sets Young's modulus of material 1 to 200 GPa in SI units.
~ MP,EX,1,200E9
~ MP,EX,1,2E11
~ mp,ex,1,200e9
! Poisson's ratio is `PRXY`.

??? Write the APDL command that selects all nodes at $x=0$ as a new set.
~ NSEL,S,LOC,X,0
! `S` starts a new selection, `R` narrows it, `A` adds.

??? Write the command that fixes all degrees of freedom of the selected nodes.
~ D,ALL,ALL,0
~ D,ALL,ALL
! The first `ALL` is the selected nodes, the second all directions.

??? Which command selects everything again?
~ ALLSEL
~ ALLSEL,ALL
! Use it before `SOLVE`.

??? The buckling analysis gives a load multiplier of 0.8 for your applied load. What does it mean?
* The structure buckles at 80% of the load
- It is safe with 20% reserve
- 80% of the elements have yielded
! And that is before a knockdown factor.

??? The default contacts in your assembly are "bonded". Why might this hide a failure?
& Bonded contact glues the faces, so they can neither open nor slide. The model is stiffer than reality, bolts carry too little load, and gaps that would open transfer tension that cannot exist. Use frictional or frictionless contact with bolt pretension where the joint matters.
+ Bonded cannot open or slide
+ Stiffness and load path are wrong at the joint
