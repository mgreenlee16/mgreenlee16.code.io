---
title: OpenVSP
blurb: NASA's parametric aircraft geometry tool, its Python interface, and hand checks for its aerodynamics.
mins: 35
verify: docs
---
> [!warn]
> OpenVSP was not run here. The program is free, so you can check every line yourself. The Python calls are those in the official API documentation, linked below. The wing formulas on this page run in your browser.

## What it is

**OpenVSP** describes an aircraft with aircraft words: span, sweep, taper, airfoil. It is free, open source, and saves models as `.vsp3` files. You add components, such as `WING`, `FUSELAGE` and `POD`, and change their parameters. Each component has a position and a rotation in the group called `XForm`.

> [!check]
> Download it from [openvsp.org](https://openvsp.org/), add a wing and a fuselage, and save. The [Python API pages](https://openvsp.org/pyapi_docs/latest/groups/FileIO.html) use the same component names.

## The Python API

```python file=wing.py
import openvsp as vsp

vsp.ClearVSPModel()
wing = vsp.AddGeom("WING")
vsp.SetGeomName(wing, "MainWing")
vsp.SetParmValUpdate(wing, "TotalArea", "WingGeom", 10.0)
vsp.SetParmValUpdate(wing, "X_Rel_Location", "XForm", 2.5)

body = vsp.AddGeom("FUSELAGE")
vsp.Update()

vsp.WriteVSPFile("aircraft.vsp3", vsp.SET_ALL)
vsp.ExportFile("aircraft.stl", vsp.SET_ALL, vsp.EXPORT_STL)
```

| Call | Does |
|---|---|
| `AddGeom("WING")` | adds a component and returns its ID |
| `SetParmValUpdate(id, parameter, group, value)` | changes a value and updates the model |
| `Update()` | rebuilds the model after changes |
| `WriteVSPFile(name, SET_ALL)` | saves the model |
| `ExportFile(name, SET_ALL, EXPORT_STL)` | writes a mesh for CFD |

A parameter always belongs to a **group**. A wrong group name is the most common error, so look both names up in the program or in the examples.

> [!check]
> [File functions](https://openvsp.org/pyapi_docs/latest/groups/FileIO.html), [VSPAERO functions](https://openvsp.org/pyapi_docs/latest/groups/VSPAERO.html) and the [workshop slides on the Python API](https://openvsp.org/wiki/lib/exe/fetch.php?media=workshop23%3A2023_vspws_python_api_and_vspscript.pdf), which list over 30 example scripts.

## Analyses

An analysis has a name, inputs, and a result with an ID:

```python file=analysis.py
name = "VSPAEROComputeGeometry"
vsp.SetVSPAERORefWingID(wing)                       # reference area, span and chord from this wing
vsp.SetAnalysisInputDefaults(name)
result = vsp.ExecAnalysis(name)
```

`SetDoubleAnalysisInput` and `SetIntAnalysisInput` change an input, and always take a **list**. The next analysis in the usual order is `VSPAEROSweep`, which runs the angles of attack.

> [!check]
> [Analysis functions](https://openvsp.org/pyapi_docs/latest/groups/Analysis.html), and [OpenVSP's own test script](https://github.com/OpenVSP/OpenVSP/blob/main/examples/scripts/TestAnalysisVSPAERO.vspscript), which runs the geometry step and then a sweep, with all input names.

## Know the answer first

VSPAERO is an inviscid method, so compare it with wing theory: a formula for the lift slope, and Prandtl's lifting line for the span efficiency $e$.

```python run
import numpy as np
def lift_slope(AR, sweep_half_deg=0.0, M=0.0, kappa=1.0):
    """Helmbold / DATCOM formula, per radian. Subsonic."""
    b2 = 1 - M*M
    return 2*np.pi*AR/(2 + np.sqrt(4 + AR**2*b2/kappa**2*(1 + np.tan(np.radians(sweep_half_deg))**2/b2)))
def lifting_line(AR, taper=1.0, n=60, a0=2*np.pi):
    """Prandtl's lifting line for a straight tapered wing: slope and span efficiency."""
    th = np.pi*(np.arange(1, n + 1) - 0.5)/(2*n); k = 2*np.arange(1, n + 1) - 1
    c = 1 - (1 - taper)*np.cos(th); mean = (1 + taper)/2
    mu = c/mean/AR*a0/4                                      # c a0 / 4 b
    A = np.linalg.solve(np.sin(np.outer(th, k))*(k*mu[:, None] + np.sin(th)[:, None]), mu*np.sin(th))
    return np.pi*AR*A[0], 1/np.sum(k*(A/A[0])**2)
for AR in (4, 8, 16):
    a, e = lifting_line(AR)
    print(f"AR {AR:2d}: formula {lift_slope(AR):.3f}, lifting line {a:.3f} per rad, e = {e:.3f}")
print("best taper for AR 8:", max(np.arange(0.1, 1.01, 0.05), key=lambda t: lifting_line(8, t)[1]).round(2))
```

A flat wing cannot have $e>1$. If your program reports more, look at the reference span and area first.

> [!check]
> Press Run. The formula and the lifting line are independent and differ by a few percent. The same wing in [AVL](@design/xfoil-avl) gives a third answer.

## Check yourself

??? Write the API line that adds a wing and keeps its ID in `w`.
~ w = vsp.AddGeom("WING")
~ w = vsp.AddGeom("WING", "")
~ w = vsp.AddGeom('WING')
! Then `vsp.Update()` after you change parameters.

??? Write the API line that sets the `TotalArea` of wing `w`, in group `WingGeom`, to 12 and updates the model.
~ vsp.SetParmValUpdate(w, "TotalArea", "WingGeom", 12)
~ vsp.SetParmValUpdate(w, "TotalArea", "WingGeom", 12.0)
! Parameter first, then its group.

??? Write the API line that runs the analysis `VSPAEROSweep` and keeps the result ID in `r`.
~ r = vsp.ExecAnalysis("VSPAEROSweep")
~ r = vsp.ExecAnalysis('VSPAEROSweep')
! Set its inputs before.

??? $AR=6$, straight wing, incompressible. What does the formula $\frac{2\pi AR}{2+\sqrt{4+AR^2}}$ give, per radian?
= 4.53 ~ 1%
! $37.70/(2+6.325)$.

??? Which file extension do OpenVSP models have?
~ .vsp3
~ vsp3

??? Which effect can an inviscid vortex lattice not predict?
* Stall
- Induced drag
- Lift curve slope
! Stall is separation, which needs viscosity.

??? Your result shows span efficiency $e=1.15$ for a flat wing. Is this possible?
& No. A planar wing cannot exceed 1. Check the reference span and area, the number of panels toward the tips, and how the drag is calculated. Nonplanar wings, for example with winglets, can exceed 1.
+ Planar wing limit is 1
+ Check reference values, panels, or drag method
