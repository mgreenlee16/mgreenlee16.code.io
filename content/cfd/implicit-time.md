---
title: Implicit time stepping and convergence
blurb: Local time steps, implicit solvers, CFL ramps, dual time, and how to judge a residual plot.
mins: 40
---
## Steady problems

To reach a steady state, march in **pseudo-time** until nothing changes. Time accuracy does not matter, so:

- **Local time stepping**: every cell uses its own largest step.
- **Implicit** steps: a CFL of 10 to 10,000 instead of 1.
- **Multigrid**: waves cross coarse grids faster.

$$\left(\frac{V}{\Delta t}I+\frac{\partial R}{\partial U}\right)\Delta U=-R(U^n)$$

$R$ is the residual. When it is zero, the left side does not matter: a crude Jacobian changes the speed, not the answer. As $\Delta t\to\infty$ this becomes Newton's method.

```python run
import numpy as np
# steady Burgers: (u^2/2)_x = nu u_xx, u(0) = 1, u(1) = -1. a standing shock layer
n, nu = 80, 0.02
h = 1/n
def R(u):
    w = np.r_[2 - u[0], u, -2 - u[-1]]                       # ghost cells
    l, r = w[:-1], w[1:]
    f = 0.25*(l*l + r*r) - 0.5*np.maximum(abs(l), abs(r))*(r - l) - nu*(r - l)/h
    return np.diff(f)/h
def jac(u):
    J, r0 = np.empty((n, n)), R(u)
    for j in range(n):
        v = u.copy(); v[j] += 1e-7
        J[:, j] = (R(v) - r0)/1e-7
    return J
def solve(cfl0, ramp):
    u = np.linspace(1, -1, n); r0 = np.linalg.norm(R(u)); cfl = cfl0
    for it in range(1, 3000):
        u = u + np.linalg.solve(np.eye(n)/(cfl*h) + jac(u), -R(u))
        res = np.linalg.norm(R(u))/r0
        if res < 1e-10: return it
        if ramp: cfl = cfl0/res
for c, r in ((1, False), (10, False), (100, False), (1, True)):
    print(f"CFL {c:4d}{' ramped with the residual' if r else ''}: {solve(c, r)} iterations")
```

## Solvers you will meet

| Method | Used in |
|---|---|
| Point implicit, for sources only | chemistry, turbulence |
| LU-SGS | many structured codes |
| Line relaxation | [DPLR](https://ntrs.nasa.gov/citations/20110006930) |
| Krylov (FGMRES) with ILU | SU2 |
| Newton–Krylov | high-order codes |

## Choosing the CFL

Start at 1 to 5 for hypersonic flow, from a first-order solution if needed. Ramp up as the residual falls. If the run dies in the first iterations, the start is too violent: begin with uniform flow and a thin slow layer at the wall, use first order, a robust flux, and small CFL, then switch.

## Is it converged?

> [!key]
> Three signs together: residuals have dropped by at least 4 to 6 orders or hit machine zero, the quantities you want (drag, heating) have stopped changing, and mass, momentum and energy balance over the domain.

| Pattern | Likely cause |
|---|---|
| Falls, then flat after 2–3 orders | limiter ringing, or real unsteadiness |
| Regular oscillation | shedding, a trapped wave, CFL too high |
| Sudden jump to NaN | negative pressure or density, a bad cell |
| Slow fall, forces still moving | subsonic pocket or thin wall cells: raise CFL, use multigrid or lines |

Heating converges much later than pressure. Watch it, not just lift.

## Unsteady problems

**Dual time stepping**: at each physical step, solve the BDF2 equations by iterating in pseudo-time. Drop the inner residual at least two or three orders. Choose the physical step from the physics: 50 to 100 steps per shedding period.

:::challenge python Local time step
Write `local_dt(u, v, a, dx, dy, cfl)` for arrays: $\Delta t=\dfrac{\mathrm{CFL}}{(|u|+a)/\Delta x+(|v|+a)/\Delta y}$.
---start
import numpy as np

def local_dt(u, v, a, dx, dy, cfl):
    ...
---test
d = local_dt(np.array([900., -900]), np.zeros(2), np.array([100., 100]), 1e-3, 1e-5, 10)
assert d is not None and np.allclose(d, 10/(1e6 + 1e7)), d
print("local steps work")
---solution
import numpy as np

def local_dt(u, v, a, dx, dy, cfl):
    return cfl/((abs(u) + a)/dx + (abs(v) + a)/dy)
:::

## Check yourself

??? A residual falls from 3e-1 to 3e-7. By how many orders of magnitude did it drop?
= 6 ~ 0
! Judge it together with the forces and heating.

??? A cylinder sheds at 40 Hz. With 80 steps per period, what physical time step do you choose, in seconds?
= 3.125e-4 ~ 1% s
! $1/(40\times80)$.

??? In SU2, write the config line that sets a CFL number of 5.
~ CFL_NUMBER= 5
~ CFL_NUMBER= 5.0
~ CFL_NUMBER=5
! Adaptation is turned on with `CFL_ADAPT= YES`.

??? If the implicit matrix is only approximate, does the converged steady solution change?
- Yes, it becomes first order
* No, only the convergence speed changes
- Only for viscous flow
! The answer is defined by $R(U)=0$. The matrix only decides the path.

??? The drag has been flat for 2,000 iterations, but the residual has dropped only two orders. What do you do before you use the result?
& Check whether the wall quantities of interest, especially heating, are also flat, and check the mass and energy balance. Look at where the residual is large: a limiter flickering at the shock is less serious than a separated region. Try a smoother limiter, a lower CFL or a time-accurate run to see whether the flow is really unsteady.
+ Check other outputs and the balances
+ Locate the residual in space
+ Try another limiter or CFL, or an unsteady run
