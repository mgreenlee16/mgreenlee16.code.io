---
title: Turbulence modeling
blurb: RANS, LES and DNS, the common models, y+, wall functions and high-speed corrections.
mins: 50
---
## Three levels

| | Resolves | Cost for a wing | Use |
|---|---|---|---|
| RANS | nothing, models all | hours on a cluster | design |
| DES, wall-modeled LES | large eddies away from walls | days to weeks | stall, noise, separation |
| Wall-resolved LES | large eddies everywhere | grows as $Re^{1.9}$ | low Reynolds number |
| DNS | everything | grows as $Re^{2.6}$ or more | physics |

Averaging the equations leaves the **Reynolds stresses** $-\overline{\rho u'v'}$ unknown. The **Boussinesq** idea models them as an extra viscosity $\mu_t$.

## Models

| Model | Equations | Good | Weak |
|---|---|---|---|
| Spalart–Allmaras | 1 | attached external flow, robust | free shear, large separation |
| $k$–$\varepsilon$ | 2 | free shear, internal flow with wall functions | adverse pressure gradient |
| $k$–$\omega$ (Wilcox) | 2 | near walls | sensitive to freestream $\omega$ |
| $k$–$\omega$ SST (Menter) | 2 | separation onset, the default for aerodynamics | reattachment, corner flow |
| $\gamma$–$Re_\theta$ | +2 | low-speed transition | not made for hypersonic modes |
| Reynolds stress | 7 | swirl, corners | cost, stability |

## The wall

$$y^+=\frac{\rho u_\tau y}{\mu},\qquad u_\tau=\sqrt{\tau_w/\rho}$$

:::lab wall

- $y^+<5$, viscous sublayer: $u^+=y^+$
- $y^+>30$, log layer: $u^+=\frac{1}{0.41}\ln y^++5.0$

**Resolve the wall** with a first cell at $y^+\approx1$ (0.3 or less for heating), a growth ratio of at most 1.2, and 20 to 40 cells in the layer. Or use a **wall function** with $y^+$ from 30 to 300, which saves cells and cannot predict separation or heating well. In between, 5 to 30, is the worst place for a standard wall function.

:::lab yplus

```python run
import numpy as np
def first_cell(yplus, U, L, rho, mu):
    Re = rho*U*L/mu
    cf = 0.026/Re**(1/7)
    ut = np.sqrt(0.5*cf)*U
    return yplus*mu/(rho*ut), Re, 0.16*L/Re**(1/7)
y, Re, d = first_cell(1, 60, 1.0, 1.225, 1.81e-5)
n = np.log(1 + d*(1.2 - 1)/y)/np.log(1.2)
print(f"Re {Re:.2e}, first cell {y*1e6:.1f} um, layer {d*1e3:.1f} mm, about {n:.0f} cells at ratio 1.2")
```

## High speed

- Velocity profiles follow the log law after the **van Driest** transformation $u_{vD}=\int\sqrt{\rho/\rho_w}\,du$. For cold walls newer forms (Trettel–Larsson, Griffin) work better.
- Skin friction: **van Driest II** is the reference for flat plates and cones.
- Models use a constant **turbulent Prandtl number**, 0.9. It is one of the largest uncertainties in heating.
- Shock–boundary-layer interactions: RANS usually gets the separation length wrong, and the peak heating with it. Differences of 20 to 50% between models are common.
- Always say if the flow is laminar, turbulent or tripped. Turbulent heating is three to eight times laminar.

> [!warn]
> A RANS model does **not** predict natural transition. If you run SST from the nose, it will be turbulent almost from the nose. Set transition from the experiment, from correlations, or from stability analysis.

## LES in one minute

Resolve the large eddies and model the small ones (Smagorinsky, WALE, or numerical dissipation). Needs low-dissipation schemes, small time steps, realistic inflow turbulence, and wall cells of $\Delta x^+\approx50$, $\Delta y^+\approx1$, $\Delta z^+\approx15$. Check that 80% of the kinetic energy is resolved.

:::challenge python Friction velocity from the log law
Given the speed `U` at height `y`, density and viscosity, write `utau(U, y, rho, mu)`, solving $U/u_\tau=\frac{1}{0.41}\ln\frac{\rho u_\tau y}{\mu}+5.0$. This is what a wall function does.
---start
import numpy as np
from scipy.optimize import brentq

def utau(U, y, rho, mu):
    ...
---test
rho, mu, ut, y = 1.2, 1.8e-5, 1.5, 2e-3
U = ut*(np.log(rho*ut*y/mu)/0.41 + 5)
r = utau(U, y, rho, mu)
assert r is not None and abs(r - ut) < 1e-8, r
print("u_tau =", round(r, 6), " y+ =", round(rho*r*y/mu))
---solution
import numpy as np
from scipy.optimize import brentq

def utau(U, y, rho, mu):
    f = lambda t: U/t - np.log(rho*t*y/mu)/0.41 - 5
    return brentq(f, 1e-3*U, U)
---hint
The function falls as $u_\tau$ grows, and the root lies between a small fraction of `U` and `U`.
:::

## Check yourself

??? $\tau_w = 2.0$ Pa, $\rho = 1.2$ kg/m³, $\mu = 1.8\times10^{-5}$ Pa·s. What wall distance has $y^+=1$, in micrometers?
= 11.62 ~ 1% μm
! $u_\tau=1.291$ m/s, $y=\mu/(\rho u_\tau)$.

??? What is $u^+$ at $y^+=100$ from the log law with $\kappa=0.41$ and $B=5.0$?
= 16.23 ~ 1%
! $\ln(100)/0.41+5$.

??? In OpenFOAM's `constant/turbulenceProperties`, inside the `RAS` block, write the entry that chooses the SST model.
~ RASModel kOmegaSST;
~ model kOmegaSST;
! Also `turbulence on;` and `simulationType RAS;` outside the block.

??? In an SU2 RANS case, write the line that selects the Spalart–Allmaras model.
~ KIND_TURB_MODEL= SA
~ KIND_TURB_MODEL=SA
! Options such as negative or edwards go in `SA_OPTIONS`.

??? Your first cell has $y^+=12$ with a standard wall function. What is the problem, and what are your two options?
& It lies in the buffer layer, where neither the linear law nor the log law holds, so the wall shear is wrong. Either refine until $y^+$ is about 1 and integrate to the wall, or coarsen so that $y^+$ is above 30. An all-y+ blended treatment reduces the error but is still weakest there.
+ The buffer layer fits neither law
+ Refine to about 1, or coarsen to above 30

??? RANS of a Mach 6 cone predicts heating five times above the measurement on the front half and agrees on the back half. What is the likely explanation?
& The boundary layer in the experiment is laminar on the front half and turns turbulent farther back, while the model is turbulent from the nose. Run laminar up to the measured transition location, or show laminar and turbulent results as bounds.
+ The model is turbulent from the start while the flow is laminar
+ Impose transition or give laminar and turbulent bounds
