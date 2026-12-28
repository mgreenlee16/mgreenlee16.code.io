---
title: Finite differences
blurb: Derive stencils of any order from Taylor series, handle boundaries, and check the order.
mins: 40
---
## From Taylor series

$$u_{i\pm1}=u_i\pm hu'+\tfrac{h^2}{2}u''\pm\tfrac{h^3}{6}u'''+\dots$$

Subtract, add, and combine:

| Derivative | Stencil | Error |
|---|---|---|
| $u'$ forward | $(u_{i+1}-u_i)/h$ | $h$ |
| $u'$ central | $(u_{i+1}-u_{i-1})/2h$ | $h^2$ |
| $u'$ central, wide | $(-u_{i+2}+8u_{i+1}-8u_{i-1}+u_{i-2})/12h$ | $h^4$ |
| $u'$ one-sided, at a wall | $(-3u_0+4u_1-u_2)/2h$ | $h^2$ |
| $u''$ central | $(u_{i+1}-2u_i+u_{i-1})/h^2$ | $h^2$ |

## Any stencil

For points at offsets $s_j$ (in units of $h$) and derivative $d$, the weights satisfy $\sum_j w_js_j^k = k!\,\delta_{kd}$:

```python run
import numpy as np
from math import factorial

def weights(s, d):
    s = np.asarray(s, float)
    n = len(s)
    b = np.zeros(n); b[d] = factorial(d)
    return np.linalg.solve(s**np.arange(n)[:, None], b)

print(weights([-1, 0, 1], 2))
print(weights([0, 1, 2], 1))
print((12*weights([-2, -1, 0, 1, 2], 1)).round(10) + 0)
```

This also works on uneven spacing, such as a boundary layer.

## A boundary value problem

$u''=-\pi^2\sin\pi x$ with $u(0)=0$ and $u'(1)=-\pi$. The exact solution is $\sin\pi x$.

```python run
import numpy as np

def solve(n):
    x = np.linspace(0, 1, n + 1); h = x[1]
    A = np.zeros((n + 1, n + 1)); b = -np.pi**2*np.sin(np.pi*x)
    A[0, 0] = 1; b[0] = 0                                   # fixed value
    for i in range(1, n):
        A[i, i-1:i+2] = np.array([1, -2, 1])/h**2
    A[n, n-2:] = np.array([1, -4, 3])/(2*h); b[n] = -np.pi  # fixed slope, one-sided
    return np.abs(np.linalg.solve(A, b) - np.sin(np.pi*x)).max()

e = [solve(n) for n in (20, 40, 80)]
print([f"{x:.2e}" for x in e], "order", np.log2(e[1]/e[2]).round(2))
```

If you used a first-order slope at the wall, the whole solution would drop to first order. Boundaries matter.

## Stretched grids

Put a smooth map $x=x(\xi)$ with uniform $\xi$, and use the chain rule:

$$\frac{\partial u}{\partial x}=\frac{u_\xi}{x_\xi}$$

A common wall clustering is $y=H\left(1-\dfrac{\tanh\beta(1-\eta)}{\tanh\beta}\right)$. The metrics $x_\xi$ must be computed with the same stencils as the solution, otherwise uniform flow does not stay uniform.

## Compact schemes

Padé schemes tie neighbors' derivatives together: $\tfrac14u'_{i-1}+u'_i+\tfrac14u'_{i+1}=\tfrac{3}{4h}(u_{i+1}-u_{i-1})$ is fourth order with three points. Each derivative costs a tridiagonal solve. They resolve short waves much better, which is why direct simulations of transition use them.

:::challenge python Wall heat flux
Given temperatures at the wall and the first two points at distances `y1` and `y2` (uneven), write `wall_flux(T0, T1, T2, y1, y2, k)` returning $-k\,\partial T/\partial y$ at the wall with second-order accuracy. It must be exact for parabolas.
---start
def wall_flux(T0, T1, T2, y1, y2, k):
    ...
---test
T = lambda y: 300 + 5e5*y - 3e8*y*y
q = wall_flux(T(0), T(1e-4), T(2.5e-4), 1e-4, 2.5e-4, 0.03)
assert q is not None and abs(q + 0.03*5e5) < 1e-6, q
print("exact for a parabola")
---solution
def wall_flux(T0, T1, T2, y1, y2, k):
    a, b = (T1 - T0)/y1, (T2 - T0)/y2
    slope = (a*y2 - b*y1)/(y2 - y1)
    return -k*slope
---hint
With $T=T_0+sy+cy^2$, the quantity $(T_1-T_0)/y_1$ equals $s+cy_1$. Do the same for point 2 and eliminate $c$.
:::

## Check yourself

??? $u = x^3$. What does the central difference give for $u'$ at $x = 1$ with $h = 0.1$?
= 3.01 ~ 0.01%
! $(1.331-0.729)/0.2$. The error is $h^2u'''/6 = 0.01$.

??? Write in NumPy the central second derivative of `u` at all interior points, with spacing `h`.
~ (u[2:] - 2*u[1:-1] + u[:-2])/h**2
~ (u[:-2] - 2*u[1:-1] + u[2:])/h**2
~ np.diff(u, 2)/h**2
! `np.diff(u, 2)` gives the same three-point sum.

??? What is the second-order one-sided formula for $u'$ at point 0? Give the coefficient of $u_1$ when the formula is written over $2h$.
= 4 ~ 0
! $(-3u_0+4u_1-u_2)/2h$.

??? The truncation error of a scheme is $\tfrac{h^2}{6}u'''$. Halving $h$ reduces the error by what factor?
= 4 ~ 0
! Second order.

??? A code should be second order but shows order 1.0. Where do you look first?
& At the boundaries: a first-order one-sided difference or a misplaced boundary value lowers the global order. Then at the metrics on a stretched grid, a flux limiter that is active in smooth flow, iterative error that is not small enough, or time error that dominates.
+ Boundary treatment
+ One other: limiter, metrics, incomplete convergence, or time step error
