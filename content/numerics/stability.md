---
title: Stability, CFL and dispersion
blurb: Von Neumann analysis, why time steps are limited, and what schemes do to waves.
mins: 40
---
## Three ideas

- **Consistency**: the scheme tends to the equation as $h\to0$.
- **Stability**: errors do not grow.
- **Convergence**: the numerical solution tends to the exact one.

**Lax's theorem**: for a linear, well-posed problem, a consistent scheme converges if and only if it is stable.

## Von Neumann analysis

Insert one wave, $u_j^n=G^ne^{ij\theta}$ with $\theta=k\Delta x$, and find the amplification factor $G$. Stable means $|G|\le1$ for every $\theta$.

For upwind advection, $u_j^{n+1}=u_j^n-c(u_j^n-u_{j-1}^n)$ with $c=a\Delta t/\Delta x$:

$$G=1-c\left(1-e^{-i\theta}\right), \qquad |G|\le1 \iff 0\le c\le1$$

:::lab amplification

```python run
import numpy as np
th = np.linspace(0, np.pi, 721)
E = np.exp(1j*th)
S = {"upwind": lambda c: 1 - c*(1 - 1/E),
     "central + Euler": lambda c: 1 - c/2*(E - 1/E),
     "Lax-Wendroff": lambda c: 1 - c/2*(E - 1/E) + c*c/2*(E - 2 + 1/E)}
def rk(z, p): return sum(z**k/np.prod(np.arange(1, k + 1)) for k in range(p + 1))
S["central + RK4"] = lambda c: rk(-c/2*(E - 1/E), 4)
for name, G in S.items():
    ok = [c for c in np.arange(0.01, 3.5, 0.01) if np.abs(G(c)).max() < 1 + 1e-10]
    print(f"{name:16s}", f"stable up to c = {max(ok):.2f}" if ok else "never stable")
```

| Problem | Explicit limit |
|---|---|
| advection | $\Delta t\le C\,\Delta x/\lvert a\rvert$ |
| compressible flow | $\Delta t\le C\,\Delta x/(\lvert u\rvert+a)$ |
| diffusion | $\Delta t\le\Delta x^2/(2d\,\nu)$ in $d$ dimensions |

The **CFL condition** has a simple meaning: in one step a wave must not travel farther than the stencil can see.

> [!aero]
> With a wall cell of 1 μm and a sound speed of 300 m/s, an explicit step is at most about 3 ns. A flow that takes 1 ms needs 300,000 steps. That is why wall-resolved compressible codes are implicit.

## Diffusion and dispersion

The leading error term says how a scheme misbehaves. Upwind really solves

$$u_t+au_x=\tfrac{a\Delta x}{2}(1-c)\,u_{xx}+\dots$$

- An **even** derivative means **dissipation**: waves shrink and shocks smear. First-order schemes.
- An **odd** derivative means **dispersion**: waves travel at the wrong speed and jumps get wiggles. Second-order central schemes.

**Modified wavenumber** measures this. The central difference sees $k'\Delta x=\sin(k\Delta x)$. For 1% error, second order needs about 26 points per wavelength, fourth order about 10, and a sixth-order compact scheme about 5 or 6. For second-mode waves, 2 to 3 boundary-layer thicknesses long, that decides the mesh.

:::challenge python Points per wavelength
For the fourth-order central scheme, $k'\Delta x=\tfrac{8\sin\theta-\sin2\theta}{6}$. Write `ppw(tol)`: the smallest number of points per wavelength, $2\pi/\theta$, for which the relative error $1-k'/k$ is below `tol`.
---start
import numpy as np
from scipy.optimize import brentq

def ppw(tol):
    ...
---test
n = ppw(0.01)
assert n is not None and abs(n - 8.5) < 0.2, f"got {n}, expected about 8.5"
assert abs(ppw(0.001)/n - 10**0.25) < 0.05, "fourth order: 10 times smaller error needs 1.78 times the points"
print("points per wavelength for 1%:", round(n, 2))
---solution
import numpy as np
from scipy.optimize import brentq

def ppw(tol):
    err = lambda t: 1 - (8*np.sin(t) - np.sin(2*t))/(6*t) - tol
    return 2*np.pi/brentq(err, 1e-3, 3)
:::

## Check yourself

??? A flow has $u = 900$ m/s, $a = 150$ m/s and $\Delta x = 0.5$ mm. What is the time step at CFL 0.5, in seconds?
= 2.381e-7 ~ 1% s
! $0.5\times5\times10^{-4}/1050$.

??? In 2-D with $\Delta x = \Delta y = 0.01$ and $\nu = 0.1$, what is the largest stable explicit diffusion step?
= 2.5e-4 ~ 1%
! $\Delta x^2/(4\nu)$.

??? You halve the mesh size of an explicit viscous solver where diffusion sets the limit. In 3-D, how many times more work is a run to the same time?
= 32 ~ 0
! 8 times the cells and 4 times the steps.

??? What is $|G|$ for upwind with $c = 0.5$ at the shortest wave, $\theta = \pi$?
= 0 ~ 0.001
! $1 - 0.5\times2$. The shortest wave vanishes in one step.

??? Central differences in space with forward Euler in time are unconditionally unstable for advection, yet central differences with RK4 are stable. Explain.
& Central differencing of advection has purely imaginary eigenvalues. Forward Euler's stability region touches the imaginary axis only at the origin, so every wave grows. RK4's region contains a piece of the imaginary axis, up to about 2.83, so it is stable for CFL numbers up to that value.
+ The eigenvalues are purely imaginary
+ Forward Euler's region does not include the imaginary axis
+ RK4's region does, up to about 2.8
