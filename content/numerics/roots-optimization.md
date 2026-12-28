---
title: Roots and optimization
blurb: Newton's method in one and many dimensions, Jacobians, line search, and gradient-based minimization.
mins: 40
---
## Newton's method

Follow the tangent to zero: $x_{k+1} = x_k - f(x_k)/f'(x_k)$. Near a simple root the number of correct digits **doubles** each time.

```python run
import math
f = lambda M: ((1 + 0.2*M*M)/1.2)**3/M - 4
df = lambda M: ((1 + 0.2*M*M)/1.2)**2 * (M*M - 1)/(1.2*M*M)
x = 2.0
for k in range(6):
    x -= f(x)/df(x)
    print(k + 1, f"{x:.15f}", f"{abs(f(x)):.0e}")
```

| Method | Needs | Order | Safe? |
|---|---|---|---|
| Bisection | a sign change | 1 | always |
| Secant | two points | 1.6 | no |
| Newton | a derivative | 2 | no |
| Brent (`brentq`, `fzero`) | a sign change | up to 1.8 | always |

Newton fails near $f'=0$ or from a bad start. At Mach 1 the area function has zero slope, so do not start there.

## Systems

For $F(x)=0$, solve $J\,\delta = -F$ and set $x \leftarrow x+\delta$, with $J_{ij}=\partial F_i/\partial x_j$.

```python run
import numpy as np

def newton(F, x, tol=1e-10):
    for it in range(30):
        r = F(x)
        if np.linalg.norm(r) < tol:
            return x, it
        J = np.empty((len(r), len(x)))
        for j in range(len(x)):
            h = 1e-7 * max(1, abs(x[j]))
            e = np.zeros(len(x)); e[j] = h
            J[:, j] = (F(x + e) - r) / h
        d = np.linalg.solve(J, -r)
        a = 1.0
        while np.linalg.norm(F(x + a*d)) > (1 - 1e-4*a)*np.linalg.norm(r) and a > 1e-6:
            a /= 2                                  # line search: shorten bad steps
        x = x + a*d
    raise RuntimeError("no convergence")

# strong or weak oblique shock from (beta, M2): Mach 3, 20 degree wedge
g, M, th = 1.4, 3.0, np.radians(20)
def F(v):
    b, M2 = v
    n1 = M*np.sin(b)
    n2 = np.sqrt((1 + 0.2*n1**2)/(1.4*n1**2 - 0.2))
    return np.array([np.tan(th) - 2/np.tan(b)*(n1**2 - 1)/(M**2*(g + np.cos(2*b)) + 2),
                     M2*np.sin(b - th) - n2])
v, it = newton(F, np.array([0.6, 2.0]))
print(np.degrees(v[0]).round(3), v[1].round(4), "in", it, "iterations")
```

An implicit CFD solver is this same loop with a million unknowns. A small time step added to the diagonal plays the part of the line search. That is **pseudo-transient continuation**: the CFL number grows as the residual falls.

**Jacobian-free Newton–Krylov** never forms $J$. GMRES needs only $Jv \approx (F(x+\epsilon v)-F(x))/\epsilon$.

## Derivatives

| Way | Accuracy | Cost for $n$ inputs |
|---|---|---|
| Forward difference | $\sqrt\varepsilon$, 8 digits at best | $n+1$ runs |
| Complex step, $\mathrm{Im}\,f(x+ih)/h$ | full | $n$ complex runs |
| Forward AD | full | about $2n$ runs |
| Reverse AD, adjoint | full | about 4 runs, whatever $n$ is |

```python run
import cmath
f = lambda x: cmath.exp(x)/cmath.sqrt(cmath.sin(x)**3 + cmath.cos(x)**3)
x, exact = 1.5, 4.053427893898621
for h in (1e-4, 1e-8, 1e-12):
    fd = (f(x + h) - f(x)).real/h
    cs = f(x + 1j*h).imag/h
    print(f"h={h:.0e}  forward difference {abs(fd - exact):.0e}  complex step {abs(cs - exact):.0e}")
```

## Minimization

- **Gradient descent** steps downhill. Simple and slow in long valleys.
- **BFGS** builds an estimate of the second derivatives. The default for smooth problems with up to hundreds of variables.
- **SQP** and interior-point methods handle constraints. `SLSQP`, IPOPT and SNOPT do shape and trajectory optimization.
- **Gauss–Newton and Levenberg–Marquardt** are for least squares.
- **Nelder–Mead, genetic algorithms, Bayesian optimization** need no gradient. Use them for noisy or very expensive functions with few variables.

At a constrained optimum the gradient of the objective is a combination of the gradients of the active constraints: $\nabla f + \lambda\nabla g = 0$. See [Design optimization](@design/optimization).

:::challenge python Newton for the temperature
A gas has enthalpy $h(T) = 1000T + 0.1T^2$ J/kg. Write `temperature(h)` that inverts it with Newton's method from a start of 300 K, to a step below 1e-9 K.
---start
def temperature(h):
    T = 300.0
    ...
    return T
---test
for T in (200.0, 300.0, 1500.0, 6000.0):
    h = 1000*T + 0.1*T*T
    assert abs(temperature(h) - T) < 1e-6, f"T = {T} gave {temperature(h)}"
print("enthalpy inverted")
---solution
def temperature(h):
    T = 300.0
    for _ in range(50):
        dT = (1000*T + 0.1*T*T - h)/(1000 + 0.2*T)
        T -= dT
        if abs(dT) < 1e-9:
            break
    return T
:::

## Check yourself

??? One Newton step for $f(x) = x^2 - 2$ from $x = 1$ gives what value?
= 1.5 ~ 0
! $1 - (-1)/2$.

??? Newton's error is $10^{-3}$. About how large is it one step later: give the exponent of ten.
= -6 ~ 0
! Quadratic convergence squares the error, times a constant.

??? In NumPy, write the statement that computes the Newton step `d` from the Jacobian `J` and residual vector `r`.
~ d = np.linalg.solve(J, -r)
~ d = -np.linalg.solve(J, r)
! Then `x = x + d`.

??? You need the gradient of drag with respect to 200 shape variables. Which method costs about the same as a few flow solutions?
- Forward differences
- The complex step
* The adjoint
! The others need about 200 more solutions.

??? A steady solver diverges when you start at CFL 1000 but converges if CFL starts at 5 and grows. Explain with Newton's method.
& A very large CFL makes the implicit step nearly a full Newton step. Far from the solution the linearization is poor and a full step overshoots, for example to negative density. A small CFL adds a large term to the diagonal, which shortens the step and keeps it stable. As the residual falls the linearization improves, so the CFL can grow and quadratic convergence takes over.
+ Large CFL means nearly full Newton steps
+ Newton can diverge far from the solution
+ Small time steps damp the update until the iterate is close
