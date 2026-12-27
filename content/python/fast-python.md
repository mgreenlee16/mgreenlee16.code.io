---
title: Making Python fast
blurb: Measure first, then vectorize, compile with Numba, call C or Fortran, or use the GPU.
mins: 40
---
## Measure first

```python
import cProfile
cProfile.run("main()", sort="cumtime")
```

In a notebook, `%timeit f(x)` times a line and `%%prun` profiles a cell. `line_profiler` shows the time for each line, and `py-spy` attaches to a program that is already running. Usually one loop takes 90% of the time. Fix that one only.

## The same sweep, three ways

```python run
import time
import numpy as np

def loops(u):
    v = u.copy()
    for i in range(1, u.shape[0] - 1):
        for j in range(1, u.shape[1] - 1):
            v[i, j] = 0.25 * (u[i-1, j] + u[i+1, j] + u[i, j-1] + u[i, j+1])
    return v

def slices(u):
    v = u.copy()
    v[1:-1, 1:-1] = 0.25 * (u[:-2, 1:-1] + u[2:, 1:-1] + u[1:-1, :-2] + u[1:-1, 2:])
    return v

u = np.random.default_rng(0).random((300, 300))
t = time.perf_counter(); a = loops(u); t1 = time.perf_counter() - t
t = time.perf_counter()
for _ in range(20): b = slices(u)
t2 = (time.perf_counter() - t) / 20
print("same answer:", np.allclose(a, b))
print("slices are more than 20 times faster:", t1 / t2 > 20)
```

## Vectorizing: common patterns

| Loop | NumPy |
|---|---|
| neighbors | slices `u[2:] - u[:-2]`, or `np.roll` if periodic |
| `if` inside | `np.where(cond, a, b)` |
| running total | `np.cumsum` |
| largest so far | `np.maximum.accumulate` |
| add into bins | `np.add.at(r, idx, flux)` or `np.bincount(idx, flux, n)` |
| sums of products | `np.einsum("ij,ij->i", a, b)` |

```python run
import numpy as np
owner = np.array([0, 0, 1, 2]); neigh = np.array([1, 2, 3, 3]); flux = np.array([1., 2., 3., 4.])
r = np.bincount(owner, flux, 4) - np.bincount(neigh, flux, 4)
print(r, r.sum())
```

That is the flux sum of an unstructured finite-volume solver with no Python loop. The total is zero, so it is conservative.

> [!warn]
> `r[owner] += flux` is wrong when an index repeats: only the last addition counts. Use `np.add.at` or `np.bincount`.

## Numba

Some loops cannot be written with slices: Gauss–Seidel uses values it has just updated. Numba compiles them.

```python
import numba as nb

@nb.njit(cache=True)
def gauss_seidel(u, f, h, sweeps):
    for _ in range(sweeps):
        for i in range(1, u.shape[0] - 1):
            for j in range(1, u.shape[1] - 1):
                u[i, j] = 0.25 * (u[i-1, j] + u[i+1, j] + u[i, j-1] + u[i, j+1] + h*h*f[i, j])
    return u
```

The first call takes a second or two to compile. After that it runs like C. Inside `@njit` use plain loops, numbers and NumPy arrays. `@njit(parallel=True)` with `nb.prange` uses all cores.

## Calling compiled code

- **ctypes**, built in: load a C shared library.
- **f2py**, part of NumPy: `python -m numpy.f2py -c flux.f90 -m flux` makes a Fortran routine importable.
- **pybind11** or **nanobind**: wrap C++ classes.
- **Cython**: Python with C types.

```c file=axpy.c
/* gcc -O3 -shared -fPIC axpy.c -o libaxpy.so */
void axpy(int n, double a, const double *x, double *y)
{
    for (int i = 0; i < n; i++) y[i] += a * x[i];
}
```

```python
import ctypes, numpy as np
lib = ctypes.CDLL("./libaxpy.so")
P = np.ctypeslib.ndpointer(dtype=np.float64, flags="C_CONTIGUOUS")
lib.axpy.argtypes = [ctypes.c_int, ctypes.c_double, P, P]
lib.axpy.restype = None
x, y = np.ones(5), np.zeros(5)
lib.axpy(5, 2.0, x, y)
```

## JAX, CuPy, PyTorch

`jax.numpy` looks like NumPy but compiles, runs on GPUs and **differentiates**: `jax.grad(f)` returns the gradient of a whole simulation. CuPy is NumPy on an NVIDIA GPU. JAX arrays cannot be changed in place: `u = u.at[0].set(1.0)`. JAX uses single precision unless you turn on `jax_enable_x64`.

## Many runs in parallel

Different cases are independent, so run them in separate processes:

```python
from concurrent.futures import ProcessPoolExecutor
with ProcessPoolExecutor(8) as ex:
    results = list(ex.map(run_case, cases))
```

Threads help only when the work releases Python's global lock, as NumPy and file reading do.

:::challenge python Sum fluxes without a loop
Write `residual(owner, neigh, flux, n)`: add each flux to its owner cell and subtract it from its neighbor cell, for `n` cells, with no Python loop.
---start
import numpy as np

def residual(owner, neigh, flux, n):
    ...
---test
o, e = np.array([0, 0, 0, 1]), np.array([1, 2, 3, 3])
f = np.array([1., 10., 100., 1000.])
r = residual(o, e, f, 5)
assert r is not None and np.allclose(r, [111, 999, -10, -1100, 0]), r
rng = np.random.default_rng(0)
o, e, f = rng.integers(0, 50, 1000), rng.integers(0, 50, 1000), rng.random(1000)
assert abs(residual(o, e, f, 50).sum()) < 1e-9
print("conservative and loop-free")
---solution
import numpy as np

def residual(owner, neigh, flux, n):
    return np.bincount(owner, flux, n) - np.bincount(neigh, flux, n)
---hint
`np.bincount(idx, weights, minlength)` adds up the weights that share an index.
:::

## Check yourself

??? Write the decorator that compiles a function with Numba in no-Python mode, given `import numba as nb`.
~ @nb.njit
~ @nb.njit()
~ @nb.jit(nopython=True)
! Add `cache=True` to keep the compiled code between runs.

??? Without a loop, give `a` where `mask` is true and `b` elsewhere.
~ np.where(mask, a, b)
! Both `a` and `b` are computed in full, so guard against dividing by zero.

??? `idx = [0, 0]`, `f = [1, 1]`, `r = zeros(1)`. After `r[idx] += f`, what is `r[0]`?
= 1 ~ 0
! Repeated indices are not accumulated. `np.add.at(r, idx, f)` gives 2.

??? With JAX imported as `jax`, write the expression for the function that computes the gradient of `loss`.
~ jax.grad(loss)
! It returns a new function: `jax.grad(loss)(x)`.

??? Your script takes an hour. What should you do before rewriting anything?
& Profile it, for example with cProfile or line_profiler, to find where the time goes. Then improve only the slowest part, check that the answer has not changed, and measure again.
+ Measure with a profiler
+ Change only the part that dominates
+ Check that the results stay the same
