---
title: OpenVSP
blurb: NASA's parametric aircraft geometry tool, with VSPAERO and a Python interface.
mins: 30
---
> [!warn]
> OpenVSP was not run for this lesson. The steps and script follow its public documentation. Names of parameters change between versions: check them in the program.

## Ten minutes to an airplane

**OpenVSP** (Vehicle Sketch Pad) describes aircraft with aircraft words: span, sweep, taper, twist, airfoil. Free and open source, from openvsp.org.

1. **Geom Browser**: choose `WING`, Add. **Plan** tab: span, root and tip chord, sweep, dihedral. **Airfoil** tab: NACA four-digit or a `.dat` file.
2. Add `FUSELAGE`, `POD`, `PROP`, a second `WING` with a vertical dihedral for the tail.
3. **XForm** tab: position. Attach parts to a parent so that they move together.
4. **Sub-surfaces**: control surfaces for VSPAERO.
5. **Analysis** menu: Comp Geom (wetted area, volume), Mass Prop, Wave Drag, Parasite Drag, VSPAERO.

## VSPAERO

Two methods: vortex lattice (thin surfaces) and panel. Good for lift, induced drag, stability derivatives, control power and propeller effects. No stall, no viscous drag except estimates, no shocks.

- Set reference area, span, chord and the moment point at the center of gravity.
- Refine `Num_W` and `Num_U`, and cluster at tips and leading edges.
- Check: $C_{L\alpha}$ against $\dfrac{2\pi AR}{2+\sqrt{4+AR^2}}$ for a straight wing, and span efficiency between about 0.88 and 1.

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

## The Python API

```python file=wing_study.py
import openvsp as vsp
for sweep in (0, 15, 30):
    vsp.ClearVSPModel()
    w = vsp.AddGeom("WING")
    vsp.SetParmVal(w, "Span", "XSec_1", 1.0)
    vsp.SetParmVal(w, "Root_Chord", "XSec_1", 0.30)
    vsp.SetParmVal(w, "Tip_Chord", "XSec_1", 0.15)
    vsp.SetParmVal(w, "Sweep", "XSec_1", sweep)
    vsp.Update()
    vsp.WriteVSPFile(f"wing_{sweep}.vsp3")
    vsp.ExportFile(f"wing_{sweep}.stl", vsp.SET_ALL, vsp.EXPORT_STL)
    vsp.SetAnalysisInputDefaults("VSPAEROComputeGeometry")
    vsp.ExecAnalysis("VSPAEROComputeGeometry")
    name = "VSPAEROSweep"
    vsp.SetAnalysisInputDefaults(name)
    vsp.SetDoubleAnalysisInput(name, "AlphaStart", (0.0,))
    vsp.SetDoubleAnalysisInput(name, "AlphaEnd", (6.0,))
    vsp.SetIntAnalysisInput(name, "AlphaNpts", (4,))
    vsp.ExecAnalysis(name)
```

The file `*.polar` holds the coefficients as text.

## Where it goes next

Export STEP for CAD, STL or Cart3D `.tri` for CFD, `.vsp3` into your repository as the single source of the shape.

> [!aero]
> For high-speed shapes, use **BODYOFREVOLUTION**, conformal thermal-protection layers, and the wave-drag tool. For hypersonic loads export a surface mesh and apply Newtonian theory, as in [What changes at high Mach number](@hypersonics/what-changes).

## Check yourself

??? Write the API line that adds a wing and keeps its ID in `w`.
~ w = vsp.AddGeom("WING")
~ w = vsp.AddGeom("WING", "")
~ w = vsp.AddGeom('WING')
! Then `vsp.Update()` after you change parameters.

??? Which effect can VSPAERO's vortex lattice not predict?
* Stall
- Induced drag
- Lift curve slope
! It is an inviscid, attached-flow method.

??? $AR=6$, straight wing, incompressible. What does the formula $\frac{2\pi AR}{2+\sqrt{4+AR^2}}$ give, per radian?
= 4.53 ~ 1%
! $37.70/(2+6.325)$.

??? Which file extension do OpenVSP models have?
~ .vsp3
~ vsp3
! It is XML text, so Git can track it.

??? Your VSPAERO result shows span efficiency $e=1.15$ for a flat wing. Is this possible?
& No. A planar wing cannot exceed 1. Likely causes: wrong reference span or area, too few panels at the tips, near-field drag integration instead of the Trefftz plane, or unconverged wake iterations. Nonplanar wings with winglets or biplanes can exceed 1.
+ Planar wing limit is 1
+ Check reference values, panels, or drag method
