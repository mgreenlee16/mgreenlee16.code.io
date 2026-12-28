---
title: ODE integrators
blurb: Euler, Runge–Kutta, multistep and implicit methods, adaptive steps, stiffness and symplectic schemes.
mins: 45
---
## The families

For $\dot y=f(t,y)$ with step $h$:

| Method | Formula | Order | Stable for $\dot y=\lambda y$ when |
|---|---|---|---|
| Forward Euler | $y_{n+1}=y_n+hf_n$ | 1 | $\lvert1+h\lambda\rvert\le1$ |
| RK2 (Heun) | average of two slopes | 2 | $-2\le h\lambda\le0$ |
| RK4 | four slopes, weights 1 2 2 1 | 4 | $-2.785\le h\lambda\le0$ |
| Backward Euler | $y_{n+1}=y_n+hf_{n+1}$ | 1 | always, for decay |
| Trapezoidal | $y_n+\tfrac h2(f_n+f_{n+1})$ | 2 | always, for decay |
| BDF2 | $\tfrac{3y_{n+1}-4y_n+y_{n-1}}{2h}=f_{n+1}$ | 2 | always, for decay |

:::lab ode

## Measure the order

```python run
import numpy as np

def euler(f, y, t, h): return y + h*f(t, y)
def rk4(f, y, t, h):
    k1 = f(t, y); k2 = f(t + h/2, y + h/2*k1)
    k3 = f(t + h/2, y + h/2*k2); k4 = f(t + h, y + h*k3)
    return y + h/6*(k1 + 2*k2 + 2*k3 + k4)

f, exact = lambda t, y: -2*t*y, np.exp(-1)
for name, step in (("euler", euler), ("rk4", rk4)):
    e = []
    for n in (20, 40, 80):
        y, h = 1.0, 1/n
        for i in range(n): y = step(f, y, i*h, h)
        e.append(abs(y - exact))
    print(name, [f"{x:.1e}" for x in e], "order", round(float(np.log2(e[1]/e[2])), 2))
```

> [!key]
> Halve the step and look at the error ratio: 2 for first order, 4 for second, 16 for fourth. If it is not what the method promises, there is a bug.

## Adaptive steps

Methods such as Dormand–Prince (`RK45`, `ode45`) compute a fourth- and a fifth-order answer from the same slopes. The difference estimates the error, and the step changes to keep it at the tolerance:

$$h_{new}=0.9\,h\left(\frac{tol}{err}\right)^{1/5}$$

## Stiffness

A problem is **stiff** when a fast mode that has already died away still limits the step of an explicit method. Reacting flow, boundary-layer cells and actuator dynamics are typical.

```python run
import numpy as np
from scipy.integrate import solve_ivp
f = lambda t, y: [-1000*(y[0] - np.cos(t))]
for m in ("RK45", "BDF", "Radau"):
    s = solve_ivp(f, (0, 10), [0], method=m, rtol=1e-5)
    print(f"{m:6s} {s.t.size:5d} steps, {s.nfev:6d} calls")
```

The solution is as smooth as a cosine, but RK45 must still take thousands of steps. **Implicit** methods evaluate $f$ at the new time, solve an equation for it, and stay stable. **L-stable** methods (backward Euler, BDF2, SDIRK) also damp the fast modes completely. The trapezoidal rule does not: it lets them ring.

**IMEX** and **operator splitting** treat the stiff part implicitly and the rest explicitly: chemistry implicit, transport explicit.

## Long runs: keep the energy

For orbits and structures, ordinary methods slowly gain or lose energy. **Symplectic** methods do not drift. Leapfrog (velocity Verlet) costs one force call per step:

```python run
import numpy as np
def acc(r): return -r/np.linalg.norm(r)**3
def energy(r, v): return 0.5*v@v - 1/np.linalg.norm(r)

r, v = np.array([1.0, 0]), np.array([0, 1.0]); h = 0.05
E0 = energy(r, v); a = acc(r)
for _ in range(20000):
    v += h/2*a; r += h*v; a = acc(r); v += h/2*a
print(f"leapfrog, 159 orbits: relative energy error {abs(energy(r, v)/E0 - 1):.0e}")
r, v = np.array([1.0, 0]), np.array([0, 1.0])
for _ in range(20000):
    r, v = r + h*v, v + h*acc(r)
print(f"forward Euler: radius has grown to {np.linalg.norm(r):.1f}")
```

For high accuracy over a moderate time, a high-order adaptive method (DOP853, `ode89`) is still better.

:::challenge python Backward Euler for a linear system
Write `beuler(A, y, h, n)`: take `n` backward Euler steps for $\dot y=Ay$, that is $(I-hA)y_{k+1}=y_k$.
---start
import numpy as np

def beuler(A, y, h, n):
    ...
---test
A = np.array([[-1.0, 0], [0, -1e4]])
y = beuler(A, np.array([1.0, 1.0]), 0.01, 100)
assert y is not None and abs(y[0] - 1.01**-100) < 1e-12, "slow mode"
assert abs(y[1]) < 1e-12, "the fast mode must die out"
print("stable with a step 50 times above the explicit limit")
---solution
import numpy as np

def beuler(A, y, h, n):
    M = np.eye(len(y)) - h*np.asarray(A)
    for _ in range(n):
        y = np.linalg.solve(M, y)
    return y
:::

## Check yourself

??? What is the largest stable step for forward Euler on $\dot y = -50y$?
= 0.04 ~ 1%
! $h \le 2/50$.

??? A method's error is $3.2\times10^{-4}$ with step $h$ and $4.0\times10^{-5}$ with $h/2$. What is its order?
= 3 ~ 1%
! $\log_2 8$.

??? Write the Python line that takes one forward Euler step, updating `y`, with the function `f(t, y)`.
~ y = y + h*f(t, y)
~ y += h*f(t, y)
! For a NumPy array, `+=` changes it in place, including any other name for the same array.

??? Write the last line of RK4, updating `y` from the slopes `k1` to `k4`.
~ y = y + h/6*(k1 + 2*k2 + 2*k3 + k4)
~ y += h/6*(k1 + 2*k2 + 2*k3 + k4)
~ return y + h/6*(k1 + 2*k2 + 2*k3 + k4)
! The weights add up to 6.

??? How do you recognize a stiff problem in practice?
& An explicit adaptive solver takes far more steps than the smoothness of the solution calls for, and loosening the tolerance hardly helps, because stability limits the step and not accuracy. The eigenvalues of the Jacobian have very different sizes. An implicit solver such as BDF needs far fewer steps.
+ Step size is limited by stability, not accuracy
+ Widely different time scales or eigenvalues
+ An implicit method is much cheaper
