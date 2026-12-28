---
title: Iterative solvers
blurb: Jacobi, Gauss–Seidel, SOR, conjugate gradients, GMRES, preconditioning and multigrid.
mins: 50
---
## Relaxation

Split off the part that is easy to invert and repeat. For the Poisson equation on a square grid:

| Method | Update of $u_{ij}$ | Sweeps to converge |
|---|---|---|
| Jacobi | average of the old neighbors | $O(N^2)$ |
| Gauss–Seidel | uses new values at once | half of Jacobi |
| SOR | overshoots by $\omega$ | $O(N)$ with the best $\omega$ |
| Multigrid | relaxes on many grids | constant, about 10 cycles |

$N$ is the number of points along one side. The best SOR factor is $\omega = 2/(1+\sin(\pi h))$.

:::lab relax

Relaxation removes **short** waves of error quickly and long waves very slowly. A long wave on a fine grid is a short wave on a coarse one, so **multigrid** passes the residual to coarser grids, fixes the long waves there cheaply, and brings the correction back.

## Krylov methods

These build the answer from $b, Ab, A^2b, \dots$ and need only matrix–vector products.

| Method | Matrix | Note |
|---|---|---|
| CG | symmetric positive definite | about $\sqrt\kappa$ iterations |
| BiCGSTAB | any | fixed memory, bumpy convergence |
| GMRES(m) | any | smooth, stores $m$ vectors, then restarts |

```python run
import numpy as np

def cg(A, b, M=lambda r: r, tol=1e-10):
    x = np.zeros_like(b)
    r = b - A(x)
    z = M(r)
    p, rz = z.copy(), r @ z
    for it in range(1, 10000):
        Ap = A(p)
        a = rz / (p @ Ap)
        x += a * p
        r -= a * Ap
        if np.linalg.norm(r) < tol * np.linalg.norm(b):
            return x, it
        z = M(r)
        rz, old = r @ z, rz
        p = z + (rz / old) * p

for n in (32, 64, 128):
    k = np.exp(3*np.sin(7*np.arange(n + 1)))              # conductivity that varies a lot
    def A(u):
        q = k * np.diff(np.r_[0, u, 0])
        return -np.diff(q)
    d = k[:-1] + k[1:]                                    # diagonal of A
    b = np.ones(n)
    print(n, "plain", cg(A, b)[1], " diagonal preconditioner", cg(A, b, lambda r: r/d)[1])
```

## Preconditioning

Solve $M^{-1}Ax = M^{-1}b$ with an $M$ that is close to $A$ and easy to invert. It matters more than the choice of Krylov method.

| Preconditioner | Where |
|---|---|
| Jacobi, block Jacobi | cheap, parallel, weak |
| ILU(0) | the usual choice for compressible flow (SU2's `ILU`) |
| DILU, DIC | OpenFOAM's defaults with PBiCGStab and PCG |
| Algebraic multigrid (GAMG, hypre) | pressure equations: nearly always the best |
| LU-SGS, line relaxation | implicit compressible solvers with thin wall cells |

> [!aero]
> Boundary-layer cells are a thousand times longer than they are high, so neighbors across the layer are tied together very strongly. Point relaxation then hardly converges. **Line relaxation** solves each wall-normal line exactly with a (block) tridiagonal solver. That is the "LR" in the name of NASA's [DPLR](https://ntrs.nasa.gov/citations/20110006930), data-parallel line relaxation.

## When to stop

Use a relative residual $\|r\|/\|b\|$. Inside an outer nonlinear iteration, one to two orders is usually enough: solving exactly for a wrong linearization is wasted work. OpenFOAM's `relTol 0.1` says just that.

:::challenge python Gauss–Seidel with SOR
Write `sor(u, f, h, w)`: one in-place sweep for $\nabla^2u=f$ over the interior points, in increasing `i` then `j`. The Gauss–Seidel value is $\tfrac14(u_{i-1,j}+u_{i+1,j}+u_{i,j-1}+u_{i,j+1}-h^2f_{ij})$ and the update moves from the old value by `w` times the difference.
---start
import numpy as np

def sor(u, f, h, w):
    ...
---test
def sweeps(w, n=33):
    u = np.zeros((n, n)); u[0] = 1; f = np.zeros((n, n))
    for it in range(1, 3000):
        old = u.copy(); sor(u, f, 1/(n-1), w)
        if np.abs(u - old).max() < 1e-7: return it, u
a, ua = sweeps(1.0); b, ub = sweeps(2/(1 + np.sin(np.pi/32)))
assert abs(ub[16, 16] - 0.25) < 1e-4, "wrong answer at the center"
assert b < a/6, f"with the best w it should be far faster: {a} and {b} sweeps"
print("Gauss-Seidel", a, "sweeps, SOR", b)
---solution
import numpy as np

def sor(u, f, h, w):
    n, m = u.shape
    for i in range(1, n - 1):
        for j in range(1, m - 1):
            gs = 0.25*(u[i-1, j] + u[i+1, j] + u[i, j-1] + u[i, j+1] - h*h*f[i, j])
            u[i, j] += w*(gs - u[i, j])
:::

## Check yourself

??? Jacobi needs 2,000 sweeps on a 50 by 50 grid. About how many on 100 by 100?
= 8000 ~ 10%
! The number grows as $N^2$. Each sweep also costs four times more, so the total is 16 times larger.

??? What is the best SOR factor for a grid with $h = 1/64$?
= 1.906 ~ 0.5%
! $2/(1+\sin(\pi/64))$.

??? Which Krylov method would you use for a symmetric positive definite pressure matrix?
~ CG
~ conjugate gradient
~ conjugate gradients
~ PCG
! OpenFOAM calls the preconditioned version `PCG`. GAMG is usually faster still.

??? With `cg` from `scipy.sparse.linalg`, solve $Ax = b$ with the preconditioner `M`. Store the result and the status in `x, info`.
~ x, info = cg(A, b, M=M)
! `info` is 0 when it converged. Check it.

??? Why does multigrid converge in a number of cycles that does not depend on the mesh?
& Relaxation quickly removes the errors that oscillate from cell to cell. Smooth errors look oscillating on a coarser grid, so each grid level removes its own part of the spectrum. Every wavelength is dealt with on some level in every cycle, whatever the finest mesh is.
+ Relaxation is good at short waves only
+ Long waves become short on coarser grids
+ Every wavelength is reduced on some level in each cycle
