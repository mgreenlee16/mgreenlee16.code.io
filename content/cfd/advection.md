---
title: Advection schemes
blurb: Upwind, central, Lax–Wendroff and limited schemes on the simplest equation. Where every CFD choice starts.
mins: 40
---
## One equation, every difficulty

$$u_t+a\,u_x=0$$

The exact solution just moves. Any change in shape is numerical error. In finite-volume form:

$$u_i^{n+1}=u_i^n-c\,(u_{i+1/2}-u_{i-1/2}), \qquad c=\frac{a\Delta t}{\Delta x}$$

:::lab advection

| Scheme, for $a>0$ | Face value $u_{i+1/2}$ | Order | Character |
|---|---|---|---|
| Upwind | $u_i$ | 1 | smears, never wiggles |
| Central | $\tfrac12(u_i+u_{i+1})$ | 2 | wiggles |
| Lax–Wendroff | $u_i+\tfrac{1-c}{2}(u_{i+1}-u_i)$ | 2 | wiggles behind jumps |
| Linear upwind | $u_i+\tfrac12(u_i-u_{i-1})$ | 2 | small overshoots |
| QUICK, $\kappa=1/3$ | parabola through three cells | 3 | small overshoots |
| MUSCL with limiter | $u_i+\tfrac12\psi(r)(u_{i+1}-u_i)$ | 2, 1 at peaks | sharp, no wiggles |

**Godunov's theorem**: a *linear* scheme that never creates new extremes is at most first order. The way out is a **nonlinear** scheme that looks at the solution: a limiter.

## Try it

```python run
import numpy as np

def run(scheme, n=100, c=0.5, turns=1):
    x = (np.arange(n) + .5)/n
    u = np.where(abs(x - 0.5) < 0.15, 1.0, 0.0); u0 = u.copy()
    for _ in range(int(round(turns*n/c))):
        d = np.roll(u, -1) - u                       # u[i+1] - u[i]
        b = u - np.roll(u, 1)                        # u[i] - u[i-1]
        with np.errstate(divide="ignore", invalid="ignore"):
            r = np.where(d != 0, b/d, 0)
        psi = {"upwind": 0*r, "lax-wendroff": 1 + 0*r,
               "minmod": np.clip(r, 0, 1),
               "van leer": (r + abs(r))/(1 + abs(r)),
               "superbee": np.maximum(0, np.maximum(np.minimum(2*r, 1), np.minimum(r, 2)))}[scheme]
        f = u + 0.5*(1 - c)*psi*d
        u = u - c*(f - np.roll(f, 1))
    return u, np.abs(u - u0).mean()

for s in ("upwind", "lax-wendroff", "minmod", "van leer", "superbee"):
    u, e = run(s)
    print(f"{s:13s} error {e:.4f}   range {u.min():6.3f} to {u.max():.3f}")
```

Only Lax–Wendroff leaves the range 0 to 1. A negative density or mass fraction would crash a real solver.

## Limiters

$r=\dfrac{u_i-u_{i-1}}{u_{i+1}-u_i}$ compares neighboring slopes. Smooth flow has $r\approx1$ and a peak has $r<0$.

- **Minmod**: the most careful, smears the most.
- **Van Leer, van Albada**: smooth, good default.
- **Superbee**: sharpest, turns smooth waves into stairs.
- **Venkatakrishnan, Barth–Jespersen**: versions for unstructured meshes. Venkatakrishnan is smooth enough for steady convergence.

> [!warn]
> A limiter that keeps switching stops the residual from falling. If a steady run stalls after two or three orders, try a smoother limiter or freeze it.

:::challenge python Van Albada limiter
Write `van_albada(r)` for arrays: $\psi=\dfrac{r^2+r}{r^2+1}$ for $r>0$, otherwise 0.
---start
import numpy as np

def van_albada(r):
    ...
---test
r = np.array([-3., 0, 0.5, 1, 4])
p = van_albada(r)
assert p is not None and np.allclose(p, [0, 0, 0.6, 1, 20/17]), p
x = np.linspace(0.1, 10, 50)
assert np.allclose(van_albada(x)/x, van_albada(1/x)), "it must be symmetric"
print("limiter works")
---solution
import numpy as np

def van_albada(r):
    return np.where(r > 0, (r*r + r)/(r*r + 1), 0.0)
:::

## Check yourself

??? $u_{i-1}=1$, $u_i=2$, $u_{i+1}=4$. What is $r$ in cell $i$?
= 0.5 ~ 1%
! $(2-1)/(4-2)$.

??? With minmod, $r=0.5$, $c=0$, $u_i=2$ and $u_{i+1}=4$, what is the face value?
= 2.5 ~ 1%
! $2+\tfrac12\cdot0.5\cdot2$.

??? Write the NumPy expression for minmod, $\max(0,\min(1,r))$, of the array `r`.
~ np.clip(r, 0, 1)
~ np.maximum(0, np.minimum(1, r))
~ np.maximum(0, np.minimum(r, 1))
! `np.clip` limits to a range.

??? Write the periodic first-order upwind update for positive speed with `np.roll` and Courant number `c`.
~ u = u - c*(u - np.roll(u, 1))
~ u -= c*(u - np.roll(u, 1))
! With `c = 1` it is exact.

??? A labmate says: "Second order always beats first order, so I turned the limiter off for my Mach 6 case." Reply.
& At a shock an unlimited second-order scheme makes over- and undershoots, which can give negative pressure or density and crash the run or pollute the solution. By Godunov's theorem a linear scheme above first order cannot avoid that. The limiter keeps second order in smooth regions and drops to first order only at jumps.
+ Unlimited schemes oscillate at shocks
+ Godunov's theorem
+ Limiters keep second order away from jumps
