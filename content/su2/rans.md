---
title: Viscous and turbulent flow in SU2
blurb: Laminar and turbulent plates checked against theory, models, transition, and wall output.
mins: 40
---
## From Euler to RANS

Change the solver, the wall and the model:

```su2
SOLVER= RANS
KIND_TURB_MODEL= SA
SA_OPTIONS= NEGATIVE

INIT_OPTION= REYNOLDS
REYNOLDS_NUMBER= 5e6
REYNOLDS_LENGTH= 1.0
FREESTREAM_TEMPERATURE= 300

MARKER_HEATFLUX= ( wall, 0.0 )

CONV_NUM_METHOD_TURB= SCALAR_UPWIND
MUSCL_TURB= NO
TIME_DISCRE_TURB= EULER_IMPLICIT
CFL_REDUCTION_TURB= 1.0
```

For SST: `KIND_TURB_MODEL= SST`, `SST_OPTIONS= V2003m`, and set `FREESTREAM_TURBULENCEINTENSITY` and `FREESTREAM_TURB2LAMVISCRATIO`.

Laminar: `SOLVER= NAVIER_STOKES`, `KIND_TURB_MODEL= NONE`.

:::lab su2-builder

## Checks

All of these ran with SU2 8.3.0 and the builder's files. Skin friction is compared at several stations:

| Case | Compared with | Difference |
|---|---|---|
| Laminar plate, $M=0.2$ | Blasius, $0.664/\sqrt{Re_x}$ | about 5% |
| Turbulent plate, SA | $0.026/Re_x^{1/7}$ | 5 to 10% |
| 15° wedge, $M=3$, Euler | oblique shock theory, 2.822 | 0.04% |
| 20° wedge, $M=6$, Euler | theory, 9.246 | 0.07% |

The meshes are small so that they run in a minute on a laptop. Refine them, and the plate improves.

## Wall data

`surface.csv` with `WRT_RESTART_COMPACT= NO` has pressure, temperature, `Skin_Friction_Coefficient_x`, `Heat_Flux` and `Y_Plus`:

```python run
import csv, io
text = '''"PointID","x","y","Pressure","Temperature","Skin_Friction_Coefficient_x","Heat_Flux","Y_Plus"
12, 0.25, 0.0, 0.7143, 1.0, 0.00425, 0.0, 0.31
19, 0.50, 0.0, 0.7143, 1.0, 0.00301, 0.0, 0.24
'''
rows = list(csv.DictReader(io.StringIO(text), skipinitialspace=True))     # open("surface.csv") in real life
for r in rows:
    x, cf = float(r["x"]), float(r["Skin_Friction_Coefficient_x"])
    print(x, cf, f"{cf/(0.664/(1e5*x)**0.5) - 1:+.1%} from Blasius")
```

In scaled runs, pressures and heat fluxes are scaled too. Turn them into coefficients before you compare.

## Transition

- `KIND_TRANS_MODEL= LM` is the Langtry–Menter $\gamma$–$Re_\theta$ model. It was calibrated at low speed.
- SA with the BCM option (`SA_OPTIONS= BCM`) is an algebraic version.
- For hypersonic second-mode transition neither is suitable. Impose the location or use stability analysis.

## Tips

- Start SA runs at CFL 5 to 10, with first-order turbulence convection.
- Plot $y^+$ every time.
- Use `CONV_FIELD= ( LIFT, DRAG )` with `CONV_CAUCHY_ELEMS= 100` and `CONV_CAUCHY_EPS= 1E-6` to stop when the coefficients settle.

:::challenge python Compare with Blasius
Write `blasius_error(x, cf, Re)`: the largest relative difference between the computed `cf` and $0.664/\sqrt{Re\,x}$ over arrays, using only points with `x > 0.2` to leave out the leading edge.
---start
import numpy as np

def blasius_error(x, cf, Re):
    ...
---test
x = np.array([0.01, 0.3, 0.6, 0.9])
cf = 0.664/np.sqrt(1e5*x)*np.array([2, 1.05, 1.02, 0.97])
e = blasius_error(x, cf, 1e5)
assert e is not None and abs(e - 0.05) < 1e-9, e
print("largest difference", round(100*e, 2), "%")
---solution
import numpy as np

def blasius_error(x, cf, Re):
    k = x > 0.2
    ref = 0.664/np.sqrt(Re*x[k])
    return np.abs(cf[k]/ref - 1).max()
:::

## Check yourself

??? Write the config line for a turbulent, Reynolds-averaged solution.
~ SOLVER= RANS
! Then choose `KIND_TURB_MODEL`.

??? Write the line for an adiabatic wall called `wall`.
~ MARKER_HEATFLUX= ( wall, 0.0 )
~ MARKER_HEATFLUX= ( wall, 0 )
~ MARKER_HEATFLUX= (wall, 0.0)
! Zero heat flux.

??? At $Re_x=2.5\times10^5$, what is the laminar skin friction coefficient?
= 1.328e-3 ~ 1%
! $0.664/500$.

??? And the turbulent one at $Re_x=5\times10^6$ from $0.026/Re_x^{1/7}$?
= 2.87e-3 ~ 1%
! Several times the laminar value of 0.0003 at that station.

??? Your SA solution of a plate shows laminar-looking skin friction over the first 10% and then jumps up. Is that natural transition?
& No. SA is meant for fully turbulent flow. At low local Reynolds numbers its turbulent viscosity needs some distance to grow, so there is a numerical laminar zone whose length depends on freestream values and the mesh. It must not be read as a prediction of transition.
+ Not physical transition
+ Depends on freestream turbulence values and mesh
