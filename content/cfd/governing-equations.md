---
title: The governing equations
blurb: Navier–Stokes in the form solvers use, what each term does, and which simplifications you may make.
mins: 40
---
## Conservation form

Mass, momentum and energy in a fixed volume change only through its surface:

$$\frac{\partial}{\partial t}\int_VU\,dV+\oint_S(F_c-F_v)\cdot n\,dS=0$$

$$U=\begin{bmatrix}\rho\\\rho\mathbf u\\\rho E\end{bmatrix},\quad F_c\cdot n=\begin{bmatrix}\rho u_n\\\rho\mathbf u\,u_n+p\,\mathbf n\\(\rho E+p)u_n\end{bmatrix},\quad F_v\cdot n=\begin{bmatrix}0\\\tau\cdot\mathbf n\\\mathbf u\cdot\tau\cdot\mathbf n-\mathbf q\cdot\mathbf n\end{bmatrix}$$

with $\tau=\mu\left(\nabla\mathbf u+\nabla\mathbf u^T-\tfrac23(\nabla\cdot\mathbf u)I\right)$, $\mathbf q=-k\nabla T$, $p=\rho RT$, and $E=e+\tfrac12|\mathbf u|^2$.

> [!key]
> Use the **conservative** variables $\rho,\rho\mathbf u,\rho E$ for flow with shocks. A scheme in conservation form gives the right shock speed and strength. One written for $\rho,u,p$ generally does not.

```python run
import numpy as np
g, R = 1.4, 287.05
def cons(rho, u, v, p): return np.array([rho, rho*u, rho*v, p/(g - 1) + 0.5*rho*(u*u + v*v)])
def prim(U):
    rho, u, v = U[0], U[1]/U[0], U[2]/U[0]
    return rho, u, v, (g - 1)*(U[3] - 0.5*rho*(u*u + v*v))
M, T, p = 6, 52.8, 600.0
a = np.sqrt(g*R*T); rho = p/(R*T)
U = cons(rho, M*a, 0, p)
print(U.round(4))
print(np.allclose(prim(U), (rho, M*a, 0, p)))
print("share of the energy that is kinetic:", (0.5*rho*(M*a)**2/U[3]).round(3))
```

At Mach 6 most of the energy is kinetic. The pressure is a small difference of two large numbers, which is why codes at high Mach number sometimes give negative pressures.

## The dimensionless groups

| Number | Ratio | Tells you |
|---|---|---|
| $M=u/a$ | speed to sound | shocks, compressibility |
| $Re=\rho uL/\mu$ | inertia to viscosity | boundary-layer thickness, transition |
| $Pr=\mu c_p/k$ | momentum to heat diffusion | 0.72 for air |
| $Kn=\lambda/L$ | mean free path to size | is it a continuum? |
| $T_w/T_{aw}$ | wall temperature ratio | heating, stability |
| $Da$ | flow time to reaction time | frozen, finite-rate, equilibrium |

## Simplifications

| Keep | Name | Use |
|---|---|---|
| all terms, all scales | DNS | research |
| large eddies | LES | separated flow, noise |
| averages | RANS | everyday design |
| thin-layer or parabolized terms | PNS, boundary-layer equations | long slender bodies, fast |
| no viscosity | Euler | pressure, waves |
| no vorticity | potential, panel methods | early subsonic design |
| pressure from local angle only | Newtonian | hypersonic estimates |

## Types of equation

- **Hyperbolic** (Euler, supersonic): signals travel along characteristics. March downstream. Shocks form.
- **Parabolic** (boundary layer, unsteady heat): marches in one direction and smooths.
- **Elliptic** (steady subsonic pressure): everything affects everything. Iterate.

The type decides how many boundary conditions you may set: see [Boundary conditions](@cfd/boundary-conditions).

:::challenge python Viscous stress tensor
Write `stress(G, mu)`: given the 3 by 3 velocity gradient $G_{ij}=\partial u_i/\partial x_j$, return $\tau$ for a Newtonian gas with zero bulk viscosity.
---start
import numpy as np

def stress(G, mu):
    ...
---test
G = np.zeros((3, 3)); G[0, 1] = 100.
t = stress(G, 2e-5)
assert t is not None and np.allclose(t[0, 1], 2e-3) and np.allclose(t, t.T), "simple shear"
assert np.allclose(stress(np.eye(3), 1.0), 0), "pure expansion has no viscous stress"
assert abs(np.trace(stress(np.random.default_rng(0).random((3, 3)), 1.0))) < 1e-12
print("stress tensor works")
---solution
import numpy as np

def stress(G, mu):
    return mu*(G + G.T - 2/3*np.trace(G)*np.eye(3))
:::

## Check yourself

??? $\rho = 0.04$ kg/m³, $u = 870$ m/s, $p = 600$ Pa, $\gamma = 1.4$. What is $\rho E$ in J/m³?
= 16638 ~ 1% J/m³
! $600/0.4+\tfrac12\cdot0.04\cdot870^2 = 1500+15138$.

??? In Python, write the pressure from `rho`, `u`, total energy per volume `rhoE` and `g`, in one dimension.
~ (g - 1)*(rhoE - 0.5*rho*u**2)
~ (g - 1)*(rhoE - 0.5*rho*u*u)
~ (g - 1)*(rhoE - rho*u**2/2)
! Internal energy is what is left after the kinetic part.

??? How many equations does a 3-D compressible laminar solver for a perfect gas advance in each cell?
= 5 ~ 0
! Mass, three momentum components and energy.

??? Your lab needs heating on a sharp cone at Mach 6 with a fully attached laminar boundary layer. Is Euler enough? Explain what you would solve.
& No. Euler has no viscosity and no heat conduction, so it cannot give wall heating or skin friction. Solve the laminar Navier–Stokes equations, or the parabolized or thin-layer form since the flow is attached and slender, with a mesh that resolves the wall gradient.
+ Euler has no wall heat flux
+ Laminar Navier–Stokes, or PNS or thin-layer equations
+ The wall gradient must be resolved
