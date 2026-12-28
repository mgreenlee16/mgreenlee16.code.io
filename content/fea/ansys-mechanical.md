---
title: Ansys Mechanical and APDL
blurb: Static, modal and buckling analyses, contact, submodels, and the command language, with a beam you can check by hand.
mins: 50
verify: docs
---
> [!warn]
> Not run here: there is no Ansys license. Commands and settings follow Ansys' public manuals. The beam below has a hand calculation, and the same beam was solved with a free code in the [Nastran lesson](@fea/nastran-abaqus).

## Know the answer first

The example is a cantilever: 1 m long, 50 mm wide, 100 mm high, aluminum, 1,000 N at the tip.

```python run file=hand.py
import math
E, rho, L, b, h, P = 70e9, 2700.0, 1.0, 0.05, 0.10, 1000.0
I, A = b*h**3/12, b*h
G = E/(2*1.33)
bend, shear = P*L**3/(3*E*I), P*L/(5/6*G*A)
print(f"tip deflection  {1e3*bend:.4f} mm bending + {1e3*shear:.4f} mm shear = {1e3*(bend + shear):.4f} mm")
print(f"stress at wall  {P*L*(h/2)/I/1e6:.2f} MPa")
print(f"reactions       {P:.0f} N and {P*L:.0f} N m")
for name, J in (("weak", h*b**3/12), ("strong", I)):
    print(f"first {name:6s} mode {1.8751**2/(2*math.pi*L*L)*math.sqrt(E*J/(rho*A)):6.2f} Hz")
print(f"buckling load   {math.pi**2*E*h*b**3/12/(4*L*L)/1e3:.1f} kN")
```

Solid elements include shear, so expect about 1.15 mm. The stress at a perfectly fixed corner rises as you refine the mesh, so compare the stress a little away from the wall.

> [!check]
> Press Run, or work it out by hand. The formulas are in [Beams and frames](@fea/beams).

## Static Structural

1. **Engineering Data**: the material.
2. **Geometry**, then **Model**: material on each body, contacts, mesh.
3. **Setup**: supports and loads.
4. **Solution**: insert the results you want, including the **force reaction**.
5. Compare the reaction with the load before you look at any stress.

**Large deflection** is a switch in the analysis settings. Ansys' advice: turn it on for a slender structure when the sideways displacement is more than 10% of the thickness.

> [!check]
> [Static Structural Analysis](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/wb_sim/ds_static_mechanical_analysis_type.html) and [Reactions](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/wb_sim/ds_Reactions.html).

## Contact

Where parts touch, Mechanical creates contacts. The type decides what the joint can do:

| Type | Gap can open | Can slide |
|---|---|---|
| Bonded (**the default**) | no | no |
| No Separation | no | a little, without friction |
| Frictionless | yes | yes |
| Frictional | yes | yes, once the friction limit is passed |

Bonded and No Separation are linear, so they solve in one pass. The other two need iterations. The default glues every joint, so look at each contact and ask whether that is true.

> [!check]
> [Contact definition](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/wb_sim/ds_Contact_Definition.html), under Type.

## Modes and buckling

- **Modal**: choose the number of modes. To include the stress from a load, link the Static Structural solution to the modal setup.
- **Eigenvalue buckling** must be linked to a Static Structural analysis. The result is a **load factor** that multiplies all loads. Apply a load of 1, and the factor is the buckling load itself.

Ansys states that eigenvalue buckling usually gives a load that is too high, because real parts have imperfections and nonlinear behavior. Use it as an upper estimate, not as a limit you may approach.

> [!check]
> [Eigenvalue buckling analysis](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/wb_sim/ds_buckling_analysis_type.html), [why it is not conservative](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/ans_str/Hlp_G_STR7_2.html), [pre-stress](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/wb_sim/ds_eigen_apply_pre_stress.html).

## Submodels

When one fillet matters in a large model:

1. Solve the whole model with a coarse mesh.
2. Cut out the region around the detail and mesh it finely.
3. Bring the displacements of the coarse model to the cut faces: **Imported Cut Boundary Constraint**.
4. Compare the stresses along the cut faces in both models. If they differ, the cut is too close to the detail.

This works because of Saint-Venant's principle: far from a detail, its exact shape does not matter.

> [!check]
> [Submodeling](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/wb_sim/ds_submodeling.html) and the [Advanced Analysis Guide](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/ans_adv/Hlp_G_ADV4_2.html).

## APDL

The solver under Mechanical is MAPDL, and it has its own command language. The text is short, repeatable, and runs on a cluster. This is the beam from above:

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
PRNSOL,U,Z                   ! displacement of the tip
ALLSEL
PRRSOL                       ! reactions: the sum must be 1000 N
FINISH
```

| Command | Does |
|---|---|
| `/PREP7`, `/SOLU`, `/POST1` | enter the model, solution and results parts |
| `ET`, `MP`, `SECTYPE` | element type, material property, section |
| `NSEL`, `ESEL`, `ASEL`, `ALLSEL` | select nodes, elements, areas, everything |
| `D`, `F`, `SF`, `ACEL` | displacement, force, surface load, acceleration |
| `ANTYPE,MODAL` and `MODOPT,LANB,6` | six modes with block Lanczos |
| `*GET` | puts a result into a parameter |

> [!tip]
> A selection stays active until you change it. Write `ALLSEL` when you are done with one.

> [!check]
> Every command has a public page in the [Command Reference](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/ans_cmd/Hlp_C_CmdTOC.html). Look up `NSEL` and `D` first and compare each field with the deck.

## PyMAPDL

The same commands from Python, in lower case:

```python file=pymapdl_beam.py
from ansys.mapdl.core import launch_mapdl
mapdl = launch_mapdl()
mapdl.prep7()
mapdl.et(1, "SOLID186")
mapdl.mp("EX", 1, 70e9)
mapdl.mp("PRXY", 1, 0.33)
mapdl.block(0, 1, 0, 0.05, 0, 0.1)
mapdl.esize(0.025)
mapdl.vmesh("ALL")
mapdl.run("/SOLU")
mapdl.antype("STATIC")
mapdl.nsel("S", "LOC", "X", 0)
mapdl.d("ALL", "ALL", 0)
mapdl.nsel("S", "LOC", "X", 1)
mapdl.f("ALL", "FZ", -1000/mapdl.mesh.n_node)
mapdl.allsel()
mapdl.solve()
mapdl.finish()
mapdl.post1()
mapdl.set(1)
print("tip", mapdl.post_processing.nodal_displacement("Z").min())      # about -1.15e-3
mapdl.exit()
```

You can read the documentation of every command without a license, from the package itself:

```bash
pip install ansys-mapdl-core
python -c "from ansys.mapdl.core.commands import Commands; help(Commands.nsel)"
```

> [!check]
> Ansys publishes a [beam example with its full printed output](https://examples.mapdl.docs.pyansys.com/verif-manual/vm-002-beam_stresses_and_deflections.html) and a comparison with Timoshenko's textbook. Read it next to this script. More in the [PyMAPDL documentation](https://mapdl.docs.pyansys.com/version/stable/).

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

??? Write the PyMAPDL line that does the same as `ESIZE,0.01`.
~ mapdl.esize(0.01)
! Same name in lower case, fields become arguments.

??? What contact type does Mechanical give a new contact by default?
~ bonded
! No sliding and no opening.

??? You applied 500 N, and eigenvalue buckling gives a load factor of 3.2. What is the calculated buckling load in N?
= 1600 ~ 0 N
! The factor scales all loads. The real part usually buckles earlier.

??? A panel is 2 mm thick and moves 0.5 mm sideways. Following Ansys' 10% advice, do you turn on large deflection?
* Yes
- No
! 0.5 mm is 25% of the thickness.

??? The contacts in your assembly are all bonded. Why might this hide a failure?
& Bonded contact glues the faces, so they can neither open nor slide. The joint is stiffer than in reality, and a gap that would open carries tension that cannot exist. Use frictional or frictionless contact where the joint matters.
+ Bonded cannot open or slide
+ Stiffness and load path are wrong at the joint

??? How do you check that a submodel was cut far enough from the detail?
& Compare stresses, or displacements, along the cut boundary in the coarse model and in the submodel. If they agree, the detail does not disturb the boundary. If not, move the cut farther away.
+ Compare along the cut boundary
+ Move the cut if they differ
