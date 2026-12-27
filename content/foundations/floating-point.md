---
title: Floating point and rounding error
blurb: Why 0.1 + 0.2 is not 0.3, how many digits you really have, and how to avoid losing them.
mins: 40
---
## How a number is stored

A double has 64 bits: 1 for the sign, 11 for the exponent and 52 for the fraction. It stores

$$x = \pm\,1.f \times 2^{e}$$

That gives about 16 significant decimal digits, from about $10^{-308}$ to $10^{308}$. A single has 32 bits and about 7 digits. Numbers that are not sums of powers of two, such as 0.1, are rounded.

```python run
print(0.1 + 0.2)
print(0.1 + 0.2 == 0.3)
print(f"{0.1:.20f}")
import math
print(math.isclose(0.1 + 0.2, 0.3))
```

> [!key]
> Never compare computed floating-point numbers with `==`. Test whether the difference is small compared with the size of the numbers.

:::lab floats

## Machine epsilon

**Machine epsilon** $\varepsilon$ is the gap between 1 and the next number: $2^{-52} \approx 2.2\times10^{-16}$ for doubles, $1.2\times10^{-7}$ for singles. Each operation has a relative error of at most $\varepsilon/2$.

```c run
#include <float.h>
#include <stdio.h>

int main(void)
{
    double eps = 1.0;
    while (1.0 + eps / 2 > 1.0)
        eps /= 2;
    printf("found   %.3e\n", eps);
    printf("float.h %.3e\n", DBL_EPSILON);
    printf("single  %.3e\n", FLT_EPSILON);
    return 0;
}
```

## Cancellation

Subtracting two nearly equal numbers keeps the error and throws away the digits. Take $x^2 - 10^8x + 1 = 0$, whose small root is $10^{-8}$:

```python run
import math
b, c = -1e8, 1.0
d = math.sqrt(b*b - 4*c)
print("textbook:", (-b - d) / 2)
print("stable:  ", 2*c / (-b + d))
```

The textbook formula is wrong in the first digit. The second form multiplies instead of subtracting. Other cures: use `expm1(x)` for $e^x - 1$, `log1p(x)` for $\ln(1+x)$, `hypot(x, y)` for $\sqrt{x^2+y^2}$, and factor $a^2 - b^2$ as $(a-b)(a+b)$.

> [!aero]
> In low-speed flow the pressure changes by a few pascals on a background of 101,325. In single precision that leaves two or three useful digits, so solvers store a **gauge pressure**, relative to a reference, and compute drag from it.

## Adding many numbers

```python run
import numpy as np
x = np.full(10_000_000, 0.1, dtype=np.float32)
print("loop-style sum ", np.cumsum(x)[-1])
print("pairwise sum   ", x.sum())
print("double         ", x.sum(dtype=np.float64))
```

Adding small numbers to a large running total loses their last digits. NumPy's `sum` splits the array in halves to limit that. Kahan summation carries the lost part along. Accumulating in double is usually enough.

A parallel sum adds in a different order each time, so results differ in the last digits between runs or core counts. That is normal. A difference in the *fourth* digit is not.

## Truncation against rounding

A forward difference has truncation error of size $h$ and rounding error of size $\varepsilon/h$. The best step is near $\sqrt{\varepsilon} \approx 10^{-8}$; for a central difference it is near $\varepsilon^{1/3} \approx 10^{-5}$.

```python run
import numpy as np
exact = np.cos(1.0)
print("    h     forward   central")
for k in range(1, 14, 2):
    h = 10.0**-k
    f = (np.sin(1 + h) - np.sin(1)) / h
    c = (np.sin(1 + h) - np.sin(1 - h)) / (2*h)
    print(f"{h:.0e}  {abs(f-exact):.1e}   {abs(c-exact):.1e}")
```

The **complex step** has no subtraction, so $h$ can be $10^{-30}$: $f'(x) \approx \operatorname{Im} f(x + ih)/h$. SU2 uses the same idea to check its adjoint gradients.

## Inf and NaN

`1.0/0.0` is infinity. `0.0/0.0`, `inf - inf` and `sqrt(-1.0)` are NaN, "not a number". NaN spreads through everything it touches, and it is the only value not equal to itself. When a solver prints `nan`, find the *first* place it appears: usually a negative density or pressure under a square root.

```python run
import numpy as np
a = np.array([1.0, np.nan, 3.0])
print(a.sum(), np.nansum(a), np.isnan(a).any(), np.nan == np.nan)
```

Compile C, C++ and Fortran test builds so that they stop at the first bad operation: `gfortran -ffpe-trap=invalid,zero,overflow`, or `feenableexcept` in glibc.

## Single or double

Singles take half the memory and run about twice as fast, and more so on a consumer GPU. Use double for compressible flow, stability analysis and anything with thin boundary-layer cells. Single is often fine for graphics, neural networks and some incompressible flow. SU2 and OpenFOAM offer mixed precision: single for the linear solver, double for the residual.

:::challenge python A safe quadratic solver
Write `roots(a, b, c)` that returns the two real roots of $ax^2+bx+c$ as a tuple `(small, large)` sorted by value, accurate even when $b^2 \gg 4ac$. Assume $a \ne 0$ and real roots.
---start
import math

def roots(a, b, c):
    d = math.sqrt(b*b - 4*a*c)
    # This version loses digits when b*b is much larger than 4*a*c.
    return tuple(sorted(((-b - d)/(2*a), (-b + d)/(2*a))))
---test
for t in [(1,-3,2,1,2),(1,-1e8,1,1e-8,1e8),(1,1e8,1,-1e8,-1e-8),(2,0,-8,-2,2)]:
    r = roots(*t[:3])
    assert abs(r[0]-t[3]) <= 1e-12*abs(t[3]) and abs(r[1]-t[4]) <= 1e-12*abs(t[4]), f"roots{t[:3]} gave {r}"
print("all roots correct")
---solution
import math

def roots(a, b, c):
    d = math.sqrt(b*b - 4*a*c)
    q = -(b + math.copysign(d, b)) / 2      # b and d have the same sign: no cancellation
    x1 = q / a
    x2 = c / q if q != 0 else 0.0
    return tuple(sorted((x1, x2)))
---hint
Compute the root where $-b$ and the square root add. Then use the fact that the product of the roots is $c/a$.
:::

## Check yourself

??? How many significant decimal digits does a double hold, roughly?
= 16 ~ 1
! $2^{-52}$ is about $2.2\times10^{-16}$, so 15 to 17 digits.

??? In Python with `import math`, write the expression that tests whether `a` and `b` are equal within a relative tolerance of 1e-9 (the default).
~ math.isclose(a, b)
~ math.isclose(b, a)
~ math.isclose(a, b, rel_tol=1e-9)
! For arrays use `np.allclose(a, b)`.

??? In C, write the expression that is true only when the double `x` is NaN, using the function from `math.h`.
~ isnan(x)
~ x != x
! `x != x` also works, because NaN is not equal to itself, but `-ffast-math` may remove it.

??? NumPy: compute $e^x - 1$ accurately for a very small `x`.
~ np.expm1(x)
! `np.exp(x) - 1` cancels: for $x = 10^{-17}$ it returns 0.

??? You want $f'(x)$ from a central difference in double precision, and $f$ and $x$ are of order 1. Which power of ten is the best step, roughly? Enter the exponent.
= -5 ~ 1
! Truncation $h^2$ balances rounding $\varepsilon/h$ when $h \approx \varepsilon^{1/3} \approx 6\times10^{-6}$.

??? Your drag changes in the 14th digit when you use 64 cores instead of 32. Explain whether this is a bug.
& It is not a bug. Floating-point addition is not associative, so summing in a different order rounds differently. Differences near 1e-14 are rounding. A difference in the first several digits would point to a real problem such as an unconverged solution or a race.
+ Addition order changes with the number of cores
+ Floating-point addition is not associative, so rounding differs
+ A difference that small is expected; a large one is not
