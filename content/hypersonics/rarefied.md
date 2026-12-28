---
title: Rarefied flow and DSMC
blurb: When Navier–Stokes fails, slip conditions, and how Direct Simulation Monte Carlo works.
mins: 40
---
## Is it a gas or a swarm?

$$Kn=\frac{\lambda}{L}\approx1.26\sqrt\gamma\,\frac{M}{Re}$$

| $Kn$ | Regime | Method |
|---|---|---|
| < 0.01 | continuum | Navier–Stokes |
| 0.01–0.1 | slip | Navier–Stokes with slip walls |
| 0.1–10 | transitional | DSMC, Boltzmann models |
| > 10 | free molecular | analytic, ray tracing |

:::lab knudsen

Use the right length. **Local** $Kn_{GLL}=\frac{\lambda}{Q}\left|\frac{dQ}{dl}\right|$ can exceed 0.05 inside shocks, at sharp leading edges and in wakes, even if the body is in continuum flow.

```python run
import math
def mean_free_path(T, p, mu):
    return mu/p*math.sqrt(math.pi*287.05*T/2)
mu = lambda T: 1.458e-6*T**1.5/(T + 110.4)
for h, T, p in ((30, 226.5, 1197.0), (60, 247.0, 21.96), (80, 198.6, 1.052), (100, 195.1, 0.0320)):
    lam = mean_free_path(T, p, mu(T))
    print(f"{h:3d} km  lambda {lam:9.2e} m   Kn of a 1 cm nose {lam/0.01:8.2e}")
```

## Slip

At moderate $Kn$ the gas at the wall is not at rest and not at the wall temperature (Maxwell, Smoluchowski):

$$u_s=\frac{2-\sigma}{\sigma}\lambda\frac{\partial u}{\partial y},\qquad T_s-T_w=\frac{2-\alpha}{\alpha}\frac{2\gamma}{\gamma+1}\frac{\lambda}{Pr}\frac{\partial T}{\partial y}$$

$\sigma$ and $\alpha$ are accommodation coefficients, near 1 for technical surfaces.

## DSMC

Direct Simulation Monte Carlo (Bird) moves particles, each standing for $10^{10}$ to $10^{20}$ molecules, and lets pairs collide at random with the correct rate:

1. Move particles for $\Delta t$, reflect them at walls.
2. Sort them into cells.
3. Collide random pairs in each cell.
4. Average to get density, velocity and temperature.

Rules: cells smaller than $\lambda$, time step smaller than the collision time, 20 or more particles per cell. Noise falls as $1/\sqrt{\text{samples}}$.

```python run
import numpy as np
rng = np.random.default_rng(1)
# relaxation of a gas with two very different directions of thermal motion, hard spheres, one cell
n, k_m = 20000, 296.8
v = rng.normal(0, np.sqrt(k_m*np.array([3000.0, 300.0, 300.0])), (n, 3))
def temps(v): return ((v - v.mean(0))**2).mean(0)/k_m
print("start", temps(v).round())
grmax = 6000.0
for step in range(1, 5):
    m = n//4                                                # candidate pairs in this step
    perm = rng.permutation(n)[:2*m].reshape(m, 2)
    g = v[perm[:, 0]] - v[perm[:, 1]]
    gr = np.linalg.norm(g, axis=1)
    hit = rng.random(m) < gr/grmax                          # accept in proportion to relative speed
    i, j = perm[hit].T
    c = 2*rng.random(hit.sum()) - 1; ph = 2*np.pi*rng.random(hit.sum()); s = np.sqrt(1 - c*c)
    new = gr[hit, None]*np.c_[c, s*np.cos(ph), s*np.sin(ph)]  # any direction is equally likely
    cm = 0.5*(v[i] + v[j])
    v[i], v[j] = cm + new/2, cm - new/2
    if step % 2 == 0: print("step", step, temps(v).round())
print("energy is kept: mean temperature", temps(v).mean().round())
```

The three temperatures move toward one value. That is equilibration by collisions, from first principles.

## Codes

- **SPARTA** (Sandia): open, parallel, GPU. Input looks like LAMMPS.
- **dsmcFoam+** in hyStrath, **MONACO**, **DAC** (NASA), Bird's **DS2V**.
- **Hybrid** methods use Navier–Stokes where $Kn_{GLL}<0.05$ and DSMC elsewhere.

```text file=in.sphere
seed            12345
dimension       2
global          nrho 1.0e20 fnum 5.0e16 gridcut 0.0
boundary        o ar p
create_box      -0.3 0.5 0.0 0.4 -0.5 0.5
create_grid     160 80 1
species         air.species N2 O2
mixture         air N2 frac 0.79
mixture         air O2 frac 0.21
mixture         air vstream 7500.0 0 0 temp 200.0
collide         vss air air.vss
surf_collide    1 diffuse 300.0 1.0
timestep        1.0e-7
run             5000
```

This input shows the form only. It was not run, and it has no body yet.

## Check yourself

??? $M=10$, $Re=5000$ based on the nose radius. Estimate $Kn$.
= 2.98e-3 ~ 2%
! $1.26\sqrt{1.4}\cdot10/5000$. Continuum on that scale.

??? You take 4 times as many samples in DSMC. By what factor does the noise fall?
= 2 ~ 0
! Square root of the number of samples.

??? How large may a DSMC cell be, compared with the mean free path $\lambda$?
* Smaller than about $\lambda$
- About ten times $\lambda$
- It does not matter
! Larger cells let molecules collide that are too far apart, which acts like extra viscosity and heat conduction.

??? With NumPy's generator `rng`, draw an array of 3 normal velocity components for `n` particles with standard deviation `s`. Write the expression.
~ rng.normal(0, s, (n, 3))
~ rng.normal(0.0, s, (n, 3))
~ rng.normal(0, s, size=(n, 3))
~ s*rng.standard_normal((n, 3))
! $s=\sqrt{kT/m}$.

??? A vehicle has $Kn=0.001$ based on its length. Why might you still need slip or DSMC somewhere?
& The local length scale can be much smaller: at sharp leading edges, at the shoulder expansion, inside the shock, and in the low-density wake. There the gradient-length Knudsen number can pass 0.05, so heating at a sharp nose or base flow may be wrong with no-slip Navier–Stokes.
+ Local Knudsen number depends on local gradients
+ Example such as sharp edge or wake
