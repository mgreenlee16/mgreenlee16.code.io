---
title: High-resolution schemes
blurb: MUSCL, WENO and TVD time stepping, and when higher order pays off.
mins: 40
---
## MUSCL

Rebuild a straight line in each cell, limit its slope, and feed the two face values to a Riemann solver:

$$q_L=q_i+\tfrac{\phi}{4}\left[(1-\kappa)\Delta^-+(1+\kappa)\Delta^+\right]$$

$\kappa=-1$ is linear upwind, $\kappa=0$ Fromm, $\kappa=1/3$ third order in 1-D. Rebuild the **primitive** variables, or **characteristic** ones for the cleanest strong shocks.

If the rebuilt density or pressure is negative, fall back to first order at that face. Every robust code has such a safeguard.

## WENO

Weighted essentially non-oscillatory schemes compute several stencils and weight them by smoothness $\beta_k$, so a stencil that crosses a jump gets almost no weight:

$$\omega_k=\frac{\alpha_k}{\sum\alpha},\qquad\alpha_k=\frac{d_k}{(\varepsilon+\beta_k)^2},\qquad d=(0.1,0.6,0.3)$$

```python run
import numpy as np

def weno5(a, b, c, d, e):
    """Left-biased face value at i+1/2 from cells i-2 .. i+2."""
    q0 = (2*a - 7*b + 11*c)/6
    q1 = (-b + 5*c + 2*d)/6
    q2 = (2*c + 5*d - e)/6
    b0 = 13/12*(a - 2*b + c)**2 + 0.25*(a - 4*b + 3*c)**2
    b1 = 13/12*(b - 2*c + d)**2 + 0.25*(b - d)**2
    b2 = 13/12*(c - 2*d + e)**2 + 0.25*(3*c - 4*d + e)**2
    w = [k/(1e-6 + s)**2 for k, s in ((.1, b0), (.6, b1), (.3, b2))]
    return (w[0]*q0 + w[1]*q1 + w[2]*q2)/sum(w)

def rhs(u, h):
    f = weno5(*[np.roll(u, s) for s in (2, 1, 0, -1, -2)])
    return -(f - np.roll(f, 1))/h

def advect(n, ic):
    xe = np.linspace(0, 1, n + 1); h = 1/n
    u = ic(xe); u0 = u.copy()
    steps = int(np.ceil(1/(0.4*h**(5/3)))) if ic is smooth else int(np.ceil(1/(0.4*h)))
    dt = 1/steps
    for _ in range(steps):                                    # third-order SSP Runge-Kutta
        a = u + dt*rhs(u, h)
        b = 0.75*u + 0.25*(a + dt*rhs(a, h))
        u = u/3 + 2/3*(b + dt*rhs(b, h))
    return np.abs(u - u0).mean(), u

smooth = lambda xe: -np.diff(np.cos(2*np.pi*xe))/(2*np.pi*np.diff(xe))          # exact cell averages
step = lambda xe: ((xe[:-1] > 0.3) & (xe[:-1] < 0.7)).astype(float)
e = [advect(n, smooth)[0] for n in (16, 32, 64)]
print("smooth wave, order", np.log2(np.array(e[:-1])/e[1:]).round(1))
err, u = advect(100, step)
print(f"square wave, range {u.min():.4f} to {u.max():.4f}")
```

WENO5 is about fifth order in smooth flow and nearly free of oscillation at jumps. TENO and WENO-Z are sharper versions.

## Time stepping that keeps limiters honest

A limited space scheme proves "no new extremes" only for forward Euler. **SSP** (strong stability preserving) Runge–Kutta methods are averages of Euler steps, so they keep the property:

$$u^{(1)}=u^n+\Delta tL(u^n),\qquad u^{n+1}=\tfrac12u^n+\tfrac12\left(u^{(1)}+\Delta tL(u^{(1)})\right)$$

## When is higher order worth it?

| Goal | Good choice |
|---|---|
| Steady pressure, forces | second-order finite volume |
| Heating | second order, low-dissipation flux, very good wall mesh |
| Transition, receptivity, noise, LES | 4th to 6th order, low dissipation |
| Strong shocks plus turbulence | hybrid: central or compact in smooth flow, WENO at shocks |

At a shock every scheme is **first order** in practice. High order pays only where the flow is smooth and waves travel far. A shock sensor, such as Ducros', which compares compression with vorticity, tells the hybrid scheme where to switch:

$$\Phi=\frac{(\nabla\cdot u)^2}{(\nabla\cdot u)^2+|\nabla\times u|^2+\epsilon}$$

:::challenge python SSP-RK3 step
Write `ssp3(u, L, dt)`, the third-order method used above, for any right-hand side function `L(u)`.
---start
def ssp3(u, L, dt):
    ...
---test
import math
def err(n):
    u = 1.0
    for _ in range(n): u = ssp3(u, lambda u: -u, 1/n)
    return abs(u - math.exp(-1))
assert ssp3(1.0, lambda u: 0*u, 0.1) == 1.0
assert abs(math.log2(err(20)/err(40)) - 3) < 0.1, "should be third order"
print("third order")
---solution
def ssp3(u, L, dt):
    a = u + dt*L(u)
    b = 0.75*u + 0.25*(a + dt*L(a))
    return u/3 + 2/3*(b + dt*L(b))
:::

## Check yourself

??? What are the ideal WENO5 weights for smooth flow? Give the middle one.
= 0.6 ~ 0
! 0.1, 0.6 and 0.3 together make the fifth-order scheme.

??? Which $\kappa$ in MUSCL gives the third-order one-dimensional formula?
= 0.3333 ~ 1%
! $\kappa=1/3$.

??? In smooth flow, a second-order and a fifth-order scheme both have an error of 1% on the same mesh. You double the points. By how many times is the fifth-order error smaller than the second-order one now?
= 8 ~ 1%
! 32 against 4.

??? Write the last stage of the two-stage SSP Runge–Kutta method in Python, from the old value `u`, the first stage `a` and the function `L`.
~ u = 0.5*u + 0.5*(a + dt*L(a))
~ u = 0.5*(u + a + dt*L(a))
~ 0.5*u + 0.5*(a + dt*L(a))
~ 0.5*(u + a + dt*L(a))
! It is the average of the old state and two Euler steps.

??? You want to compute the growth of second-mode waves through a boundary layer. Why is a standard second-order limited scheme a poor choice?
& The waves are small, short and travel many wavelengths. A second-order upwind scheme damps them numerically, and the limiter treats every crest as an extreme and flattens it, so growth is underpredicted. Use a high-order, low-dissipation scheme with enough points per wavelength, and apply shock capturing only at the shock.
+ Numerical dissipation damps small waves over many wavelengths
+ Limiters clip the peaks
+ Use high-order low-dissipation schemes with shock capturing only where needed
