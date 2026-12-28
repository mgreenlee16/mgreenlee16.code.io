---
title: Meshing
blurb: Structured, unstructured and hybrid meshes, quality measures, refinement, and a plan for each kind of flow.
mins: 40
---
## Kinds of mesh

| Kind | Strong | Weak |
|---|---|---|
| Structured, multi-block (hexahedra) | accuracy, shocks aligned, boundary layers, stability studies | days of work for complex shapes |
| Unstructured (tetrahedra) | any shape, automatic | more cells, more dissipation |
| Prism layers + tetrahedra or polyhedra | practical default for RANS | quality where they meet |
| Cartesian with cut cells | fully automatic, adaptive | thin boundary layers |
| Overset (Chimera) | moving parts | interpolation, setup |

Lessons here cover [Gmsh](@design/gmsh), [blockMesh](@openfoam/first-case), [snappyHexMesh](@openfoam/snappyhexmesh) and [Ansys](@ansys/geometry-meshing).

## Quality

| Measure | Good | Trouble |
|---|---|---|
| Non-orthogonality | < 50° | > 70–80° |
| Skewness ([Fluent](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/flu_ug_GridQuality.html), 0–1) | near 0 | > 0.95 |
| Skewness (OpenFOAM) | < 2 | > 4 |
| Aspect ratio | any along walls, < 5 elsewhere | > 1000 in double precision needs care |
| Growth ratio | 1.1–1.2 | > 1.3 near walls |
| Volume jump | < 2 | > 5 |
| Negative volume | none | the run will not start |

High aspect ratio is fine, even needed, where the flow is thin and aligned: at walls.

## Plan before you draw

1. What do I need: pressure, heating, separation, a spectrum?
2. Where are the gradients: walls, shocks, shear layers, edges, wakes?
3. How thick is the boundary layer? Put 20 to 40 cells inside.
4. First cell from $y^+$.
5. Surface spacing from curvature: at least 20 points around a nose radius or leading edge.
6. Make three meshes with the **same topology**, each finer by the same factor.

```python run
import numpy as np
def tanh_wall(n, first, H):
    """n points from 0 to H with the given first spacing (one-sided hyperbolic tangent)."""
    from scipy.optimize import brentq
    f = lambda b, e: 1 - np.tanh(b*(1 - e))/np.tanh(b)
    b = brentq(lambda b: H*f(b, 1/(n - 1)) - first, 1e-3, 20)
    return H*f(b, np.linspace(0, 1, n))
y = tanh_wall(81, 2e-6, 0.02)
d = np.diff(y)
print(f"first {d[0]*1e6:.2f} um, last {d[-1]*1e6:.0f} um, largest growth ratio {max(d[1:]/d[:-1]):.3f}")
```

## For hypersonic flow

> [!aero]
> - Align the outer mesh with the bow shock, with about 10 cells between shock and boundary. Misaligned cells at the shock create errors that travel down the stagnation line into the heating.
> - Use hexahedra or prisms between the shock and the wall. Tetrahedra there give poor heating.
> - Check the **cell Reynolds number** at the wall, $Re_c=\rho_wa_w\Delta y/\mu_w$. Keep it near 1 or below for heating.
> - Resolve the entropy layer of a slightly blunted cone. It is thin and changes stability.
> - For stability analysis use at least 200 to 300 points across, half of them in the boundary layer, with smooth spacing. Second derivatives of the mean flow enter the equations.

## Refinement and adaptation

Refining everywhere by 2 costs 8 times more cells in 3-D. **Adaptive** refinement puts cells where an indicator is large: gradients of Mach number or density, or an **adjoint** error estimate for one output such as drag. Adapt, solve, adapt again, 5 to 10 times.

:::challenge python Geometric layers
Write `layers(first, ratio, total)` returning the **number** of layers needed so that a geometric series starting at `first` with growth `ratio` reaches at least `total` in height.
---start
import math

def layers(first, ratio, total):
    ...
---test
assert layers(1, 2, 7) == 3, "1 + 2 + 4 = 7"
assert layers(1, 2, 7.1) == 4
assert layers(1e-5, 1.2, 0.02) == 33
print("layer count works")
---solution
import math

def layers(first, ratio, total):
    n, h, s = 0, first, 0.0
    while s < total*(1 - 1e-12):
        s += h
        h *= ratio
        n += 1
    return n
:::

## Check yourself

??? First layer 10 μm, growth 1.2, 25 layers. What is the total height, in mm?
= 4.72 ~ 1% mm
! $10^{-5}(1.2^{25}-1)/0.2$.

??? You refine a 3-D mesh by a factor 1.5 in each direction. By what factor does the number of cells grow?
= 3.375 ~ 1%
! $1.5^3$.

??? Which OpenFOAM command checks the quality of a mesh?
~$ checkMesh
~$ checkMesh -allGeometry -allTopology
! Add `-allGeometry -allTopology` for all tests.

??? In which place is a cell with aspect ratio 2,000 acceptable?
* In an attached boundary layer, long side along the wall
- In the wake
- At the bow shock
! The flow changes a thousand times faster across the layer than along it.

??? Describe your mesh for a 0.4 m sharp cone at Mach 6 where you need laminar heating and mean flow for stability analysis.
& A structured axisymmetric mesh of quadrilaterals, one block, outer boundary just outside and parallel to the shock. 200 to 400 points normal to the wall with smooth clustering, first cell well under $y^+=1$, half the points inside the boundary layer. Fine streamwise spacing at the tip that grows smoothly. Three meshes with the same topology to show that heating and the profiles' derivatives no longer change.
+ Structured quadrilaterals, shock-aligned outer boundary
+ Very fine smooth wall-normal spacing, half in the layer
+ Clustering at the tip
+ A refinement study on the needed quantities
