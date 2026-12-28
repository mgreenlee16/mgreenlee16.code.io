---
title: Meshes, stress and convergence
blurb: Stress concentrations, singularities, mesh studies, and how to know a stress is real.
mins: 35
---
## Does it converge?

A plate of 200 × 200 × 1 mm with a hole of radius 10 mm, pulled with 100 MPa. One quarter is meshed in Gmsh with 6-node triangles and solved in CalculiX:

| Edge at the hole | Nodes | Peak $\sigma_x$ |
|---|---|---|
| 3 mm | 927 | 299.4 MPa |
| 1.5 mm | 1,664 | 306.3 MPa |
| 0.6 mm | 3,236 | 309.0 MPa |
| 0.3 mm | 5,310 | 309.2 MPa |

The last two agree to 0.1%. An infinite plate gives exactly 300 (Kirsch): the finite plate raises it. Notice that the coarsest mesh gives 299.4, "perfect" agreement with theory, **by accident**.

:::lab plate

## Refine where it matters

Mesh size here: small at the hole, growing with distance. In Gmsh:

```gmsh file=hole.geo
SetFactory("OpenCASCADE");
Rectangle(1) = {0, 0, 0, 100, 100};
Disk(2) = {0, 0, 0, 10};
BooleanDifference(3) = { Surface{1}; Delete; }{ Surface{2}; Delete; };
Physical Surface("plate") = {3};
Physical Curve("left")   = Curve In BoundingBox{-0.1, 9, -1, 0.1, 101, 1};
Physical Curve("bottom") = Curve In BoundingBox{9, -0.1, -1, 101, 0.1, 1};
Physical Curve("right")  = Curve In BoundingBox{99.9, -0.1, -1, 100.1, 101, 1};
Field[2] = MathEval;
Field[2].F = "0.6 + 0.09*(Sqrt(x*x+y*y) - 10)";
Background Field = 2;
Mesh.MeshSizeExtendFromBoundary = 0;
Mesh.MeshSizeFromPoints = 0;
Mesh.ElementOrder = 2;
Mesh.SaveGroupsOfNodes = 1;
```

## Singularities

At a **sharp inner corner**, a point load, or the edge of a fixed support, elastic stress is infinite. Refining gives larger numbers forever.

```python run
import numpy as np
# stress near a 270 degree corner grows like r^(-0.4555)
for h in (4, 2, 1, 0.5, 0.25):
    print(f"h = {h:4} mm   peak = {100*(h/4)**-0.4555:6.1f} MPa")
```

What to do:

- Model the real fillet, if that stress matters.
- Read the stress a distance away and use hot-spot extrapolation (welds) or fracture mechanics (cracks, $K_I$).
- Ignore it if it lies at an artificial support, and say so.

## Averaged and unaveraged stress

Stress is computed at Gauss points and extrapolated to nodes, where each element gives a different value. Programs show the **average**. Plot unaveraged stress: large jumps between neighbors mean the mesh is too coarse. The jump is a free error estimate.

## Element quality

| Measure | Aim |
|---|---|
| Aspect ratio | < 5 where stress matters |
| Jacobian ratio | > 0.6 of ideal, never negative |
| Skew, warping | < 45°, < 10° |
| Elements around a 90° fillet | ≥ 6 to 8 quadratic |
| Through thickness in bending | ≥ 2 quadratic or 4 linear |

## Routine check

1. Total reaction = total load.
2. Deformed shape looks like what you expect.
3. Units: with mm use N, MPa, tonne, s. With m use N, Pa, kg, s.
4. Hand calculation within 10 to 20%.
5. Two finer meshes.

> [!warn]
> While making the example above, the edge load was put on the wrong nodes at first, because the second node in a `T3D3` line is the **middle** one. The total came to 5,000 N instead of 10,000 N, and the peak was a believable 145 MPa. Only the load check showed it.

## Check yourself

??? The nominal stress is 80 MPa, the peak at a hole 248 MPa. What is $K_t$?
= 3.1 ~ 1%
! Stress concentration factor.

??? With units of mm, N and tonne, what do you enter for the density of aluminum, 2700 kg/m³?
= 2.7e-9 ~ 1%
! In t/mm³. Entering 2700 makes the structure $10^{12}$ times too heavy.

??? In the Gmsh file, write the line that asks for second-order elements.
~ Mesh.ElementOrder = 2;
! On the command line, `-order 2`.

??? Peak stress at a sharp notch: 210, 290, 400 MPa on meshes halved each time. What does this tell you?
* It is a singularity, and the values mean nothing
- The next mesh will converge
- The material has yielded
! The ratio is constant, about 1.38, as for $r^{-0.46}$.

??? A colleague shows a colorful von Mises plot with a maximum of 500 MPa in red at a bolt hole edge. Name four questions.
& Is the reaction equal to the load? How was the bolt modeled, and is the red spot at a fixed edge or point load, that is, a singularity? What happens on a finer mesh, and with unaveraged stress? Which units and material data, and is 500 MPa above yield so that linear analysis is not valid?
+ Loads and reactions
+ Singularity from the support or load
+ Mesh study or unaveraged stress
+ Units, material, or yield
