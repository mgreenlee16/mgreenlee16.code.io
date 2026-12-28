---
title: Incompressible flow and pressure–velocity coupling
blurb: SIMPLE, PISO and projection methods, Rhie–Chow, and a solver for the lid-driven cavity.
mins: 45
---
## Pressure has no equation of its own

For incompressible flow $\nabla\cdot\mathbf u=0$ and

$$\frac{\partial\mathbf u}{\partial t}+\nabla\cdot(\mathbf{uu})=-\nabla p+\nu\nabla^2\mathbf u$$

There is no $\partial p/\partial t$. Pressure is whatever keeps the velocity free of divergence. Taking the divergence gives a **Poisson equation** for it, which takes most of the time.

## The projection method

1. Step the momentum equation without pressure: $\mathbf u^*$.
2. Solve $\nabla^2p=\dfrac{1}{\Delta t}\nabla\cdot\mathbf u^*$.
3. Correct: $\mathbf u=\mathbf u^*-\Delta t\,\nabla p$.

:::lab cavity

```python run
import numpy as np
n, Re = 32, 100                       # MAC grid: p in centers, u and v on faces
h, dt = 1/n, 0.2*min(1/n, Re/(4*n*n))*2
u, v = np.zeros((n + 1, n + 2)), np.zeros((n + 2, n + 1))
# exact solver for the discrete Poisson equation with zero slope at the walls
K = 2*np.eye(n) - np.eye(n, k=1) - np.eye(n, k=-1); K[0, 0] = K[-1, -1] = 1
lam, Q = np.linalg.eigh(K/h**2)
den = lam[:, None] + lam; den[0, 0] = 1
def poisson(d):
    e = Q.T @ -d @ Q/den; e[0, 0] = 0
    return Q @ e @ Q.T
for step in range(6000):
    u[:, 0], u[:, -1] = -u[:, 1], 2 - u[:, -2]          # no slip, moving lid
    v[0], v[-1] = -v[1], -v[-2]
    uc, vc = 0.5*(u[1:, 1:-1] + u[:-1, 1:-1]), 0.5*(v[1:-1, 1:] + v[1:-1, :-1])
    uv = 0.25*(u[:, 1:] + u[:, :-1])*(v[1:] + v[:-1])   # at corners
    lap = lambda a: (a[2:, 1:-1] + a[:-2, 1:-1] + a[1:-1, 2:] + a[1:-1, :-2] - 4*a[1:-1, 1:-1])/h**2
    du = -np.diff(uc**2, axis=0)/h - np.diff(uv, axis=1)[1:-1]/h + lap(u)/Re
    dv = -np.diff(vc**2, axis=1)/h - np.diff(uv, axis=0)[:, 1:-1]/h + lap(v)/Re
    old = u.copy()
    u[1:-1, 1:-1] += dt*du; v[1:-1, 1:-1] += dt*dv
    div = np.diff(u[:, 1:-1], axis=0)/h + np.diff(v[1:-1], axis=1)/h
    p = poisson(div/dt)
    u[1:-1, 1:-1] -= dt*np.diff(p, axis=0)/h
    v[1:-1, 1:-1] -= dt*np.diff(p, axis=1)/h
    if step > 100 and abs(u[1:-1, 1:-1] - old[1:-1, 1:-1]).max() < 1e-7: break
div = np.diff(u[:, 1:-1], axis=0)/h + np.diff(v[1:-1], axis=1)/h
mid = u[n//2, 1:-1]
print("largest divergence %.0e" % abs(div).max())
print("lowest u on the center line %.4f   (Ghia et al.: -0.2109)" % mid.min())
```

## Steady: SIMPLE

SIMPLE guesses a pressure, solves momentum, corrects pressure and velocity, and repeats with **under-relaxation**. **PISO** does two or more pressure corrections per time step for unsteady flow. **PIMPLE** wraps PISO in outer SIMPLE loops so that the Courant number can exceed 1.

| OpenFOAM solver | Algorithm |
|---|---|
| `simpleFoam` | SIMPLE, steady |
| `pisoFoam`, `icoFoam` | PISO, unsteady, $Co<1$ |
| `pimpleFoam` | PIMPLE, unsteady, larger steps |

Typical relaxation: 0.3 for $p$ and 0.7 for $U$ in SIMPLE, or 1.0 and 0.9 with SIMPLEC.

## Checkerboards

If $u$ and $p$ sit at the same points and you use central differences, a pressure that alternates 100, 0, 100, 0 looks uniform to the momentum equation. Two cures: a **staggered grid**, as above, or **Rhie–Chow** interpolation, which adds a small pressure-smoothing term to the face fluxes. All general codes with cell-centered storage use Rhie–Chow.

## When is incompressible allowed?

Below about Mach 0.3 the density changes by less than 5%. **Density-based** solvers become slow and inaccurate there unless they are preconditioned, because sound is so much faster than the flow. **Pressure-based** solvers have the opposite problem at high Mach number.

## Check yourself

??? In the projection method, write the velocity correction in Python for one component, given the gradient `dpdx`.
~ u = u - dt*dpdx
~ u -= dt*dpdx
! After it, the discrete divergence is zero to the tolerance of the Poisson solve.

??? Which OpenFOAM solver would you use for steady incompressible turbulent flow over a car?
~ simpleFoam
! In the newest foundation versions it is `foamRun -solver incompressibleFluid`.

??? In `fvSolution`, inside `relaxationFactors` and `fields`, write the entry that sets the factor for pressure to 0.3.
~ p 0.3;
! `U 0.7;` goes under `equations`.

??? For $\gamma=1.4$, by how many percent does density differ from its stagnation value at Mach 0.3?
= 4.4 ~ 3% %
! $1-(1+0.2\cdot0.09)^{-2.5}$.

??? What is a checkerboard pressure field and what prevents it?
& An unphysical pressure that alternates from cell to cell. With central differences on a collocated grid, the gradient at a cell uses only its two neighbors, so the alternation is invisible. A staggered grid or Rhie–Chow interpolation couples neighboring pressures and removes it.
+ Alternating values that central differences cannot see
+ Staggered grid or Rhie–Chow
