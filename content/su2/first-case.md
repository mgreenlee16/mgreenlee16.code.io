---
title: Your first SU2 case
blurb: Install SU2, make a NACA 0012 mesh with 20 lines of Python, and run a transonic airfoil.
mins: 45
---
## What it is

SU2 is a free, open-source C++ code from Stanford and a wide community, made for aerodynamic analysis and **design**. One config file, one mesh file, one program:

| Program | Does |
|---|---|
| `SU2_CFD` | the solver, also adjoints |
| `SU2_DEF` | moves the mesh |
| `SU2_DOT` | turns surface sensitivities into gradients |
| `SU2_SOL` | writes output files from a restart |
| `shape_optimization.py` | runs all of them in a loop |

## Install

Download the binaries for your system from the project's GitHub releases page, unpack them, and add the folder to your path:

```bash
unzip SU2-v8.3.0-linux64.zip -d ~/su2
echo 'export SU2_RUN=~/su2/bin' >> ~/.bashrc
echo 'export PATH=$SU2_RUN:$PATH' >> ~/.bashrc
echo 'export PYTHONPATH=$SU2_RUN:$PYTHONPATH' >> ~/.bashrc
SU2_CFD --help
```

Building from source uses Meson: `./meson.py build -Denable-autodiff=true --prefix=$HOME/su2` and `./ninja -C build install`.

## A mesh from Python

The `.su2` format is plain text: elements, points, markers. This makes an O-mesh with 200 by 60 points:

```python run file=mesh.py
import numpy as np

ni, nj, R = 200, 60, 30.0                          # around, outward, farfield radius
t = 2*np.pi*np.arange(ni)/ni
xc = 0.5*(1 + np.cos(t))
yt = 0.6*(0.2969*np.sqrt(xc) - 0.1260*xc - 0.3516*xc**2 + 0.2843*xc**3 - 0.1036*xc**4)
yc = np.where(t <= np.pi, yt, -yt)
s = np.linspace(0, 1, nj)[:, None]
s = (np.exp(7.5*s) - 1)/(np.exp(7.5) - 1)          # small cells at the airfoil
X = (1 - s)*xc + s*(0.5 + R*np.cos(t))
Y = (1 - s)*yc + s*R*np.sin(t)

with open("mesh.su2", "w") as f:
    f.write(f"NDIME= 2\nNELEM= {ni*(nj - 1)}\n")
    for j in range(nj - 1):
        for i in range(ni):
            k = (i + 1) % ni
            f.write(f"9 {j*ni + i} {(j + 1)*ni + i} {(j + 1)*ni + k} {j*ni + k}\n")
    f.write(f"NPOIN= {ni*nj}\n")
    for x, y in zip(X.ravel(), Y.ravel()):
        f.write(f"{x:.15g} {y:.15g}\n")
    f.write("NMARK= 2\n")
    for tag, j in (("airfoil", 0), ("farfield", nj - 1)):
        f.write(f"MARKER_TAG= {tag}\nMARKER_ELEMS= {ni}\n")
        for i in range(ni):
            f.write(f"3 {j*ni + i} {j*ni + (i + 1) % ni}\n")
print(open("mesh.su2").read(60))
```

Each element line starts with a VTK type: 3 line, 5 triangle, 9 quadrilateral, 10 tetrahedron, 12 hexahedron, 13 prism, 14 pyramid. Numbers start at 0.

## The config file

```su2 file=euler.cfg
SOLVER= EULER
MACH_NUMBER= 0.8
AOA= 1.25
FREESTREAM_PRESSURE= 101325.0
FREESTREAM_TEMPERATURE= 288.15

REF_LENGTH= 1.0
REF_AREA= 1.0
REF_ORIGIN_MOMENT_X= 0.25
REF_ORIGIN_MOMENT_Y= 0.0
REF_ORIGIN_MOMENT_Z= 0.0

MARKER_EULER= ( airfoil )
MARKER_FAR= ( farfield )
MARKER_PLOTTING= ( airfoil )
MARKER_MONITORING= ( airfoil )

NUM_METHOD_GRAD= WEIGHTED_LEAST_SQUARES
CONV_NUM_METHOD_FLOW= JST
JST_SENSOR_COEFF= ( 0.5, 0.02 )
TIME_DISCRE_FLOW= EULER_IMPLICIT
CFL_NUMBER= 20
LINEAR_SOLVER= FGMRES
LINEAR_SOLVER_PREC= ILU
LINEAR_SOLVER_ERROR= 1E-4
LINEAR_SOLVER_ITER= 10

ITER= 2000
CONV_FIELD= RMS_DENSITY
CONV_RESIDUAL_MINVAL= -8

MESH_FILENAME= mesh.su2
SCREEN_OUTPUT= ( INNER_ITER, RMS_DENSITY, LIFT, DRAG )
OUTPUT_FILES= ( RESTART, PARAVIEW, SURFACE_CSV )
```

```bash
SU2_CFD euler.cfg
mpirun -n 4 SU2_CFD euler.cfg      # in parallel
```

## The result

With SU2 8.3.0, 11,800 cells, under a minute on one core:

| Case | $C_L$ | $C_D$ | Compare with |
|---|---|---|---|
| $M=0.3$, $\alpha=4°$ | 0.501 | 0.00045 | theory: about 0.50, and drag exactly 0 |
| $M=0.8$, $\alpha=1.25°$ | 0.312 | 0.0207 | fine-mesh results: about 0.35 and 0.023 |

At Mach 0.3, inviscid drag must be zero. The 4.5 counts that remain are **numerical** and tell you the size of the mesh error. At Mach 0.8, lift is 11% low: this mesh is too coarse at the shocks and the trailing edge. A refinement study would show it.

## Read the outputs

- `history.csv`: residuals and coefficients by iteration. Add `HISTORY_OUTPUT= ( ITER, RMS_RES, AERO_COEFF )`.
- `surface.csv`, `vol_solution.vtu`, `restart.dat`.
- Residuals are **logarithms** to base 10: −8 means $10^{-8}$. Look at the drop from the start, not at the number.

## Check yourself

??? Write the command that runs `case.cfg` on 8 processes.
~$ mpirun -n 8 SU2_CFD case.cfg
~$ mpirun -np 8 SU2_CFD case.cfg
! On a cluster, `srun SU2_CFD case.cfg`.

??? Write the config line that sets an angle of attack of 2.5 degrees.
~ AOA= 2.5
~ AOA=2.5
! Lines starting with `%` are comments.

??? Write the config line that makes the marker `airfoil` an inviscid wall.
~ MARKER_EULER= ( airfoil )
~ MARKER_EULER= (airfoil)
! For viscous flow it is `MARKER_HEATFLUX= ( airfoil, 0.0 )` or `MARKER_ISOTHERMAL`.

??? What VTK type number do quadrilaterals have in the mesh file?
= 9 ~ 0
! Triangles are 5.

??? `rms[Rho]` starts at −2.4 and ends at −8.1. By how many orders did the residual fall?
= 5.7 ~ 1%
! The values are already logarithms.

??? Inviscid subsonic flow gives $C_D=0.0012$. What does this number mean, and how do you lower it?
& D'Alembert says the drag must be zero, so it is purely numerical error: entropy made by dissipation, mostly at the leading and trailing edge. Refine the mesh there, use a second-order scheme with less dissipation, move the farfield out and converge fully.
+ Exact value is zero, so it is discretization error
+ Refine or reduce dissipation
