---
title: Gmsh
blurb: Scripted meshes: geometry, size fields, structured layers, physical groups, and the Python API.
mins: 45
---
## First mesh

Gmsh is an open-source mesher with its own language (`.geo`) and a Python API.

```gmsh file=plate.geo
SetFactory("OpenCASCADE");
h = 0.1;
Rectangle(1) = {0, 0, 0, 2, 1};
Disk(2) = {0.6, 0.5, 0, 0.1};
BooleanDifference(3) = { Surface{1}; Delete; }{ Surface{2}; Delete; };
Physical Surface("fluid") = {3};
Physical Curve("inlet") = Curve In BoundingBox{-0.01, -0.01, -1, 0.01, 1.01, 1};
Physical Curve("outlet") = Curve In BoundingBox{1.99, -0.01, -1, 2.01, 1.01, 1};
Physical Curve("cylinder") = Curve In BoundingBox{0.45, 0.35, -1, 0.75, 0.65, 1};
Mesh.MeshSizeMax = h;
Mesh.MeshSizeFromCurvature = 24;
```

```bash
gmsh plate.geo                       # open the window. press 2 to mesh
gmsh -2 plate.geo -o plate.msh       # no window
gmsh -2 plate.geo -o plate.su2       # SU2 format
gmsh -3 part.step -clmax 2 -o part.msh
```

> [!key]
> **Physical groups** name your boundaries. As soon as you define one, only elements in physical groups are saved. If your solver says a boundary is missing, or there are no cells, you forgot one.

## Control size

```gmsh
// small near the wall, large far away
Field[1] = Distance;
Field[1].CurvesList = {5};
Field[1].Sampling = 200;
Field[2] = Threshold;
Field[2].InField = 1;
Field[2].SizeMin = 0.005;
Field[2].SizeMax = 0.1;
Field[2].DistMin = 0.02;
Field[2].DistMax = 0.5;
// boundary layer in 2-D
Field[3] = BoundaryLayer;
Field[3].CurvesList = {5};
Field[3].Size = 1e-4;
Field[3].Ratio = 1.2;
Field[3].Thickness = 0.02;
Field[3].Quads = 1;
BoundaryLayer Field = 3;
Background Field = 2;
Mesh.MeshSizeExtendFromBoundary = 0;
Mesh.MeshSizeFromPoints = 0;
```

## Structured blocks

```gmsh file=block.geo
Point(1) = {0, 0, 0};  Point(2) = {1, 0, 0};  Point(3) = {1, 0.3, 0};  Point(4) = {0, 0.2, 0};
Line(1) = {1, 2}; Line(2) = {2, 3}; Line(3) = {3, 4}; Line(4) = {4, 1};
Curve Loop(1) = {1, 2, 3, 4};
Plane Surface(1) = {1};
Transfinite Curve {1, 3} = 81;
Transfinite Curve {2} = 61 Using Progression 1.08;
Transfinite Curve {4} = 61 Using Progression 1/1.08;   // this line runs the other way
Transfinite Surface {1};
Recombine Surface {1};                                  // quads
Physical Surface("fluid") = {1};
Physical Curve("wall") = {1};
```

For OpenFOAM, extrude one cell thick, then `gmshToFoam mesh.msh`:

```gmsh
Extrude {0, 0, 0.1} { Surface{1}; Layers{1}; Recombine; }
```

## In Python

This script made a real mesh for this lesson:

```python file=cone_mesh.py
import gmsh, math
gmsh.initialize()
gmsh.option.setNumber("General.Terminal", 0)
gmsh.model.add("cone")
g = gmsh.model.geo
L, a, b, nx, ny, first = 0.4, math.radians(7), math.radians(14), 200, 120, 2e-6
p = [g.addPoint(0.002, 0.002*math.tan(a), 0), g.addPoint(L, L*math.tan(a), 0),
     g.addPoint(L, 0.004 + L*math.tan(b), 0), g.addPoint(0.002, 0.004, 0)]
l = [g.addLine(p[i], p[(i + 1) % 4]) for i in range(4)]
s = g.addPlaneSurface([g.addCurveLoop(l)])
def ratio(H, first, n):
    """Growth ratio so that n cells with the given first height fill H."""
    lo, hi = 1.0 + 1e-9, 2.0
    for _ in range(100):
        r = 0.5*(lo + hi)
        lo, hi = (r, hi) if first*(r**n - 1)/(r - 1) < H else (lo, r)
    return r
H = 0.004 + L*math.tan(b) - L*math.tan(a)
r = ratio(H, first, ny)
g.mesh.setTransfiniteCurve(l[0], nx + 1); g.mesh.setTransfiniteCurve(l[2], nx + 1)
g.mesh.setTransfiniteCurve(l[1], ny + 1, "Progression", r)
g.mesh.setTransfiniteCurve(l[3], ny + 1, "Progression", -r)
g.mesh.setTransfiniteSurface(s); g.mesh.setRecombine(2, s)
g.synchronize()
for name, c in zip(("wall", "outlet", "farfield", "inlet"), l):
    gmsh.model.addPhysicalGroup(1, [c], name=name)
gmsh.model.addPhysicalGroup(2, [s], name="fluid")
gmsh.model.mesh.generate(2)
quads = gmsh.model.mesh.getElementsByType(3)[0]
q = gmsh.model.mesh.getElementQualities(quads, "minSJ")
print(f"growth ratio {r:.3f}, {len(quads)} quads, worst scaled Jacobian {min(q):.3f}")
gmsh.write("cone.su2")
gmsh.finalize()
```

```text
growth ratio 1.064, 24000 quads, worst scaled Jacobian 0.967
```

Growth above 1.2 is too fast: use more cells or a larger first cell.

Other meshers: **snappyHexMesh**, **cfMesh**, **Pointwise/Fidelity**, **GridPro**, **ICEM CFD**, **Salome**, **pyHyp**, **Netgen**, **TetGen**, **MMG** and **refine** (adaption).

## Check yourself

??? Write the Gmsh line that names curve 7 as physical curve `wall`.
~ Physical Curve("wall") = {7};
~ Physical Line("wall") = {7};
! Do not forget the semicolon.

??? Write the shell command that makes a 3-D mesh of `duct.geo` in `duct.msh` without opening the window.
~$ gmsh -3 duct.geo -o duct.msh
~$ gmsh duct.geo -3 -o duct.msh
! `-2` for a surface mesh.

??? Which line turns the triangles of surface 1 into quads?
~ Recombine Surface {1};
~ Recombine Surface{1};
! With a transfinite surface you get a structured grid.

??? First cell $10^{-5}$ m, growth ratio 1.2, 30 cells. How thick is the layer in mm?
= 11.8 ~ 2% mm
! $h\,(r^n-1)/(r-1)$.

??? You set 61 points on opposite sides, but the surface will not become structured. The other pair has 81 and 80 points. What is wrong?
& Transfinite surfaces need the same number of points on opposite sides. 81 and 80 do not match. Set both to the same value. The surface must also have three or four corners, or you must list the corners.
+ Opposite curves must have equal counts
+ Three or four corners, or corners listed
