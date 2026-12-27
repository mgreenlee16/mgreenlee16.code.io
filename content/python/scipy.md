---
title: SciPy
blurb: ODEs, root finding, optimization, interpolation, sparse matrices and signals, with one worked example of each.
mins: 45
---
## ODEs: solve_ivp

Write the system as first-order equations, $\dot y = f(t, y)$.

```python run fig
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib.pyplot as plt

# ballistic entry of a capsule: altitude and speed, exponential atmosphere
g, beta, H, rho0 = 9.81, 100.0, 7200.0, 1.225
gam = np.radians(-20)

def f(t, y):
    h, V = y
    rho = rho0 * np.exp(-h / H)
    return [V * np.sin(gam), -rho * V**2 / (2 * beta) - g * np.sin(gam)]

def low(t, y): return y[0] - 5e3
low.terminal = True

s = solve_ivp(f, (0, 500), [100e3, 6000.0], events=low, rtol=1e-8, atol=1e-6, dense_output=True)
t = np.linspace(0, s.t[-1], 400)
h, V = s.sol(t)
decel = np.abs(np.gradient(V, t)) / g
print(s.message)
print(f"peak {decel.max():.1f} g at {h[decel.argmax()]/1e3:.1f} km")
print(f"Allen-Eggers: {6000**2*np.sin(-gam)/(2*np.e*H)/g:.1f} g")
fig, ax = plt.subplots(figsize=(5, 3.4))
ax.plot(decel, h/1e3)
ax.set(xlabel="Deceleration (g)", ylabel="Altitude (km)")
```

- `method="RK45"` is the default. For **stiff** problems, such as chemistry or thin layers, use `"Radau"` or `"BDF"`, or `"LSODA"`, which switches by itself.
- `rtol` defaults to 1e-3, which is loose. Set it to 1e-8 for real work.
- An **event** finds when a function crosses zero.

## Roots

```python run
import numpy as np
from scipy.optimize import brentq, root

area = lambda M: ((1 + 0.2*M**2) / 1.2)**3 / M
print(brentq(lambda M: area(M) - 53.18, 1.0001, 20))     # supersonic side
print(brentq(lambda M: area(M) - 53.18, 1e-6, 0.9999))   # subsonic side

s = root(lambda v: [v[0]**2 + v[1]**2 - 4, v[0] - v[1]], [1, 0.5])
print(s.x, s.success)
```

`brentq` needs an interval whose ends have opposite signs, and then it cannot fail. Prefer it to Newton whenever you can bracket the root.

## Optimization and fitting

```python run
import numpy as np
from scipy.optimize import minimize, curve_fit

# best lift-to-drag ratio of a parabolic polar with a limit on cl
r = minimize(lambda x: (0.02 + 0.045*x[0]**2) / x[0], [0.3], bounds=[(0.05, 1.2)])
print(r.x, 1/r.fun)
print("exact", np.sqrt(0.02/0.045))

rng = np.random.default_rng(0)
x = np.linspace(0, 5, 30)
y = 2.5*np.exp(-1.3*x) + 0.4 + 0.02*rng.standard_normal(30)
p, cov = curve_fit(lambda x, a, b, c: a*np.exp(-b*x) + c, x, y, p0=[1, 1, 0])
print(p.round(3), "+/-", np.sqrt(np.diag(cov)).round(3))
```

`minimize` finds a **local** minimum: try several starting points, or `differential_evolution` for a global search. Scale the variables so that each is of order one.

## Interpolation and integration

```python run
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator, RegularGridInterpolator
from scipy.integrate import quad, trapezoid, simpson

x = np.linspace(0, 2*np.pi, 9)
cs = CubicSpline(x, np.sin(x))
print(cs(1.0), cs(1.0, 1))                   # value and first derivative
step = np.array([0, 0, 0, 1, 1, 1.0]); xs = np.arange(6)
print(CubicSpline(xs, step)(2.5).round(3), CubicSpline(xs, step)(1.5).round(3), PchipInterpolator(xs, step)(1.5))
print(quad(lambda t: np.exp(-t*t), 0, np.inf)[0], np.sqrt(np.pi)/2)
table = RegularGridInterpolator(([0, 5, 10], [4, 6, 8]), np.arange(9.0).reshape(3, 3))
print(table([[2.5, 5.0]]))
```

A cubic spline overshoots near jumps. `PchipInterpolator` does not, so use it for data with shocks.

## Sparse systems

```python run
import numpy as np
from scipy.sparse import diags, identity, kron
from scipy.sparse.linalg import spsolve, cg

n = 60
h = 1/(n + 1)
D = diags([1, -2, 1], [-1, 0, 1], shape=(n, n)) / h**2
A = -(kron(D, identity(n)) + kron(identity(n), D)).tocsc()     # 2-D Laplacian
x = np.linspace(h, 1 - h, n)
X, Y = np.meshgrid(x, x)
f = 2*np.pi**2 * np.sin(np.pi*X) * np.sin(np.pi*Y)
u = spsolve(A, f.ravel())
print(A.shape, "nonzeros", A.nnz)
print("max error", np.abs(u - (np.sin(np.pi*X)*np.sin(np.pi*Y)).ravel()).max())
```

A dense matrix of this size would hold 13 million numbers. The sparse one holds about 18 thousand.

| Module | For |
|---|---|
| `scipy.fft`, `scipy.signal` | spectra, filters: see [Signals and spectra](@data/signals) |
| `scipy.linalg` | `expm`, `solve_banded`, `lu_factor`, `solve_continuous_are` |
| `scipy.stats` | distributions, tests |
| `scipy.spatial` | nearest neighbors, triangulation, rotations |
| `scipy.io` | `loadmat` and `savemat` for MATLAB files |
| `scipy.constants` | physical constants |

:::challenge python Solve the Blasius equation
$2f''' + f f'' = 0$ with $f(0)=f'(0)=0$ and $f'(\infty)=1$. Write `wall_shear()`, which returns $f''(0)$ by shooting: integrate to $\eta=10$ with `solve_ivp` and find the right $f''(0)$ with `brentq` between 0.1 and 1.
---start
import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import brentq

def wall_shear():
    ...
---test
s = wall_shear()
assert s is not None, "wall_shear returned nothing"
assert abs(s - 0.332057) < 1e-5, f"got {s}, expected 0.332057"
print("f''(0) =", round(s, 6))
---solution
import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import brentq

def wall_shear():
    def miss(s):
        rhs = lambda e, y: [y[1], y[2], -0.5*y[0]*y[2]]
        sol = solve_ivp(rhs, (0, 10), [0, 0, s], rtol=1e-10, atol=1e-12)
        return sol.y[1, -1] - 1
    return brentq(miss, 0.1, 1)
---hint
The state is $y = [f, f', f'']$. The function given to `brentq` returns how far $f'(10)$ is from 1.
:::

## Check yourself

??? Integrate `f(t, y)` from 0 to 10 with start vector `y0` and relative tolerance 1e-8. Store the result in `sol`.
~ sol = solve_ivp(f, (0, 10), y0, rtol=1e-8)
~ sol = solve_ivp(f, [0, 10], y0, rtol=1e-8)
! `sol.t` has the times, and `sol.y[0]` the first variable at all times.

??? Find the root of `f` between `a` and `b`, where it changes sign. Only the call.
~ brentq(f, a, b)
~ optimize.brentq(f, a, b)
~ scipy.optimize.brentq(f, a, b)
! It keeps the root bracketed at every step.

??? Which `method` string would you pass to `solve_ivp` for a stiff chemistry problem? Give one.
~ "BDF"
~ "Radau"
~ "LSODA"
~ BDF
~ Radau
~ LSODA
! An explicit method would need extremely small steps.

??? Pass the event function `hit` to `solve_ivp` so that the integration stops at it. First, write the statement that marks it as terminal.
~ hit.terminal = True
! Then `solve_ivp(..., events=hit)`. Set `hit.direction = -1` to catch only falling crossings.

??? Your Cp data has a shock. Which interpolator should you use, and why?
& Use `PchipInterpolator`, or linear interpolation. It keeps the data monotone, while a cubic spline overshoots on both sides of the jump and creates pressures that were never measured.
+ PCHIP or linear
+ A cubic spline overshoots near the jump
