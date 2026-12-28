---
title: Interpolation and integration
blurb: Polynomials, splines and Gauss points, and why the choice of points matters more than the degree.
mins: 35
---
## Polynomial interpolation

Through $n+1$ points goes exactly one polynomial of degree $n$. In Lagrange form,

$$p(x) = \sum_j f_j\,\ell_j(x), \qquad \ell_j(x) = \prod_{m\ne j}\frac{x-x_m}{x_j-x_m}$$

With equally spaced points a high degree is a disaster (Runge's phenomenon). With **Chebyshev points**, $x_j=\cos(\pi j/n)$, which crowd toward the ends, it is excellent:

```python run
import numpy as np
from scipy.interpolate import BarycentricInterpolator
f = lambda x: 1/(1 + 25*x**2)
t = np.linspace(-1, 1, 2001)
for n in (10, 20, 40):
    e = np.linspace(-1, 1, n + 1); c = np.cos(np.pi*np.arange(n + 1)/n)
    err = [np.abs(BarycentricInterpolator(x, f(x))(t) - f(t)).max() for x in (e, c)]
    print(f"degree {n}: equal spacing {err[0]:.1e}, Chebyshev {err[1]:.1e}")
```

## Piecewise

In practice use low degrees on many pieces:

| Method | Error | Smooth | Overshoots |
|---|---|---|---|
| Linear | $h^2$ | no | never |
| PCHIP | $h^2$–$h^3$ | first derivative | never |
| Cubic spline | $h^4$ | second derivative | near jumps |

Interpolating in a table: search for the interval, then blend. Pressure and density over altitude vary exponentially, so interpolate their **logarithm**.

## Quadrature

| Rule | Error | Notes |
|---|---|---|
| Trapezoid | $h^2$ | exact for lines. Spectacular for periodic functions |
| Simpson | $h^4$ | needs an even number of intervals |
| Gauss, $n$ points | exact to degree $2n-1$ | best for smooth functions |

```python run
import numpy as np
from scipy.integrate import trapezoid, simpson
f, exact = np.exp, np.e - 1
for n in (4, 8, 16):
    x = np.linspace(0, 1, n + 1)
    print(n, f"trapezoid {abs(trapezoid(f(x), x) - exact):.1e}  simpson {abs(simpson(f(x), x=x) - exact):.1e}")
for n in (2, 3, 4):
    x, w = np.polynomial.legendre.leggauss(n)
    print(n, "Gauss points", f"{abs(0.5*w @ f(0.5*(x + 1)) - exact):.1e}")
```

Four Gauss points beat sixteen Simpson intervals. Gauss points on $[-1,1]$ are how finite elements integrate stiffness matrices: two points are $\pm1/\sqrt3$ with weights 1.

To map to $[a,b]$: $x = \tfrac{b-a}{2}\xi + \tfrac{a+b}{2}$, and multiply the sum by $\tfrac{b-a}{2}$.

> [!aero]
> Forces come from integrating surface pressure and shear. Use the solver's own face areas and values. Interpolating to a line first and then integrating adds an error you do not need.

:::challenge python Gauss quadrature on an interval
Write `gauss(f, a, b, n)`: integrate `f` from `a` to `b` with `n` Gauss–Legendre points. `f` accepts arrays.
---start
import numpy as np

def gauss(f, a, b, n):
    x, w = np.polynomial.legendre.leggauss(n)
    ...
---test
assert abs(gauss(lambda x: x**5, 0, 2, 3) - 64/6) < 1e-12, "3 points are exact for degree 5"
assert abs(gauss(np.sin, 0, np.pi, 6) - 2) < 1e-6
assert abs(gauss(lambda x: 0*x + 3, 1, 4, 1) - 9) < 1e-12
print("Gauss rule works")
---solution
import numpy as np

def gauss(f, a, b, n):
    x, w = np.polynomial.legendre.leggauss(n)
    h = (b - a)/2
    return h*np.sum(w*f(h*x + (a + b)/2))
:::

## Check yourself

??? Up to which polynomial degree are 3 Gauss points exact?
= 5 ~ 0
! $2n - 1$.

??? The trapezoidal rule has an error of 0.004 with 10 intervals. What do you expect with 40?
= 2.5e-4 ~ 2%
! Second order: 16 times smaller.

??? Write the Chebyshev points $\cos(\pi j/n)$ for $j = 0..n$ in NumPy as an array.
~ np.cos(np.pi*np.arange(n + 1)/n)
~ np.cos(np.pi * np.arange(n+1) / n)
~ np.cos(np.linspace(0, np.pi, n + 1))
~ np.cos(np.linspace(0, np.pi, n+1))
! They run from 1 down to −1.

??? You fit a degree-15 polynomial through 16 equally spaced pressure taps. What will go wrong, and what should you do?
& The polynomial will oscillate strongly between the taps, mostly near the ends: Runge's phenomenon, made worse by noise. Use a monotone piecewise interpolant such as PCHIP, or a low-order least-squares fit or smoothing spline.
+ Oscillation near the ends (Runge)
+ Use piecewise or low-order least squares instead
