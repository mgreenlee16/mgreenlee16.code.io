---
title: Meshing with blockMesh
blurb: Vertices, blocks, grading, curved edges and patches, for structured meshes you control fully.
mins: 45
---
## The parts

`blockMesh` builds hexahedral blocks from corner points.

```foam file=system/blockMeshDict
scale   1;                       // 0.001 if you write millimeters

vertices
(
    (0 0 0) (1 0 0) (1 1 0) (0 1 0)            // 0 1 2 3 on the back plane
    (0 0 0.1) (1 0 0.1) (1 1 0.1) (0 1 0.1)    // 4 5 6 7 on the front plane
);

blocks
(
    hex (0 1 2 3 4 5 6 7) (40 40 1) simpleGrading (1 1 1)
);

edges ( );

boundary
(
    lid          { type wall;  faces ((3 7 6 2)); }
    walls        { type wall;  faces ((0 4 7 3) (2 6 5 1) (1 5 4 0)); }
    frontAndBack { type empty; faces ((0 3 2 1) (4 5 6 7)); }
);
```

**Vertex order**: 0→1 is the local x direction, 0→3 is y, 0→4 is z. The four corners 0 1 2 3 must run counterclockwise seen from 4 5 6 7's side. If you get negative volumes, the order is wrong.

`checkMesh` on this mesh says 1600 cells, non-orthogonality 0, aspect ratio 1, `Mesh OK.`

## Grading

`simpleGrading (gx gy gz)` gives the **ratio of last to first cell**. A growth ratio $r$ over $n$ cells gives $g=r^{\,n-1}$.

```python run
def grading(H, n, first):
    """Expansion ratio for blockMesh from height, number of cells and first cell."""
    from scipy.optimize import brentq
    total = lambda r: first*(r**n - 1)/(r - 1) - H
    r = brentq(total, 1 + 1e-9, 5)
    return r, r**(n - 1)
r, g = grading(H=0.05, n=80, first=5e-6)
print(f"growth {r:.4f} per cell, write simpleGrading (1 {g:.1f} 1)")
```

Different grading in parts of one direction: `((0.5 0.6 10) (0.5 0.4 0.1))` means that half of the length has 60% of the cells with ratio 10, the rest 40% with ratio 0.1.

`edgeGrading` takes 12 values, one per edge.

## Curved edges

```foam
edges
(
    arc 1 2 (0.707 0.707 0)
    spline 4 5 ((0.1 0.02 0) (0.3 0.05 0))
    polyLine 6 7 ((0.5 0.1 0))
);
```

`project` puts edges and faces on a surface given in `geometry`.

## Several blocks

Blocks that share the same vertices are joined. Their shared edges **must** have the same number of cells and the same grading.

```foam
// a 15 degree wedge: flat floor from x = 0, ramp from x = 0.3 to 1
vertices
(
    (0 0 0) (0.3 0 0) (1 0.18756 0) (0 0.8 0) (0.3 0.8 0) (1 0.8 0)
    (0 0 .1) (0.3 0 .1) (1 0.18756 .1) (0 0.8 .1) (0.3 0.8 .1) (1 0.8 .1)
);
blocks
(
    hex (0 1 4 3 6 7 10 9)   (60 120 1) simpleGrading (1 1 1)
    hex (1 2 5 4 7 8 11 10) (140 120 1) simpleGrading (1 1 1)
);
```

:::lab foam-builder {"kind":"wedge"}

> [!aero]
> For a cone use an axisymmetric mesh: a wedge of 1° to 5° made of one cell around, with patches of type `wedge` and points on the axis merged. Tilt the upper edge so that it follows the shock.

## Generated dictionaries

For parameter studies, write the file from Python. It is only text:

```python run
import math
theta, L = 15, 0.7
h = L*math.tan(math.radians(theta))
print(f"vertex 2 is ({0.3 + L:g} {h:.5f} 0)")
```

:::challenge python Vertex numbers of a block
In a grid of blocks, write `hexa(i, j, nx, ny)`: the 8 vertex numbers of block (i, j), when the back plane holds the points `p = i + j*(nx+1)` for a grid of `nx` by `ny` blocks and the front plane follows with the same order. Return a list in `blockMesh` order.
---start
def hexa(i, j, nx, ny):
    ...
---test
assert hexa(0, 0, 1, 1) == [0, 1, 3, 2, 4, 5, 7, 6]
assert hexa(1, 0, 2, 1) == [1, 2, 5, 4, 7, 8, 11, 10], "the second block of the wedge above"
print("hex", "(" + " ".join(map(str, hexa(1, 0, 2, 1))) + ")")
---solution
def hexa(i, j, nx, ny):
    w = nx + 1
    n = w*(ny + 1)
    back = [i + j*w, i + 1 + j*w, i + 1 + (j + 1)*w, i + (j + 1)*w]
    return back + [p + n for p in back]
:::

## Check yourself

??? 50 cells with a growth of 1.1 per cell. What expansion ratio do you write in `simpleGrading`?
= 106.7 ~ 1%
! $1.1^{49}$.

??? Write the `edges` entry for a circular arc from vertex 3 to vertex 4 through the point (0 1 0).
~ arc 3 4 (0 1 0)
! The third point only has to lie on the arc.

??? Write a `blocks` entry for vertices 0 to 7 in order, with 100 by 50 by 1 cells and no grading.
~ hex (0 1 2 3 4 5 6 7) (100 50 1) simpleGrading (1 1 1)
! The entry goes inside `blocks ( ... );`.

??? Your vertices are in inches. What do you write for `scale`?
~ scale 0.0254;
~ 0.0254
! Older versions call it `convertToMeters`.

??? `blockMesh` reports "Inconsistent point locations between block pair". What did you do wrong?
& Two blocks share a face but divide it differently. Along a common edge, both blocks need the same number of cells and the same grading, given in the same direction.
+ The blocks share a face but divide it differently
+ Cell counts and gradings must match along shared edges
