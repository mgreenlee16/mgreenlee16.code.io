---
title: NumPy
blurb: Arrays, vectorized math, broadcasting and masks. The base of everything numerical in Python.
mins: 50
---
## Arrays instead of loops

```python run
import numpy as np
M = np.linspace(1, 6, 6)
T0_T = 1 + 0.2 * M**2                 # acts on every element
print(M)
print(T0_T)
print(M.shape, M.dtype, M.size)
```

One line replaces a loop, and the loop runs in compiled C, about 50 times faster.

| Create | Result |
|---|---|
| `np.array([1., 2.])` | from a list |
| `np.zeros((ny, nx))`, `np.ones`, `np.full(shape, v)` | filled |
| `np.arange(0, 1, 0.1)` | by step. The end is left out |
| `np.linspace(0, 1, 11)` | by count. The end is included |
| `np.eye(3)`, `np.diag(v)` | matrices |
| `np.zeros_like(u)` | same shape and type |
| `np.random.default_rng(0)` | a random generator with a seed |

## Indexing

```python run
import numpy as np
A = np.arange(12).reshape(3, 4)
print(A)
print(A[1, 2], A[0], A[:, 1])
print(A[1:, ::2])
x = np.array([3.0, -1.0, 4.0, -5.0])
print(x[x > 0], np.where(x < 0, 0, x))
x[x < 0] = 0
print(x, x[[0, 2]])
```

> [!warn]
> A slice is a **view**: it shares memory with the original. `b = u[1:-1]; b[:] = 0` changes `u`. Use `u[1:-1].copy()` when you need an independent array. Masks and index lists make copies.

`*` is elementwise. The matrix product is `@`.

## Finite differences without loops

```python run
import numpy as np
x = np.linspace(0, np.pi, 101)
u = np.sin(x)
h = x[1] - x[0]
dudx = (u[2:] - u[:-2]) / (2*h)             # central difference at interior points
print(np.abs(dudx - np.cos(x[1:-1])).max())
print(np.abs(np.gradient(u, x, edge_order=2) - np.cos(x)).max())
print(np.trapezoid(u, x))
```

`u[2:]` is $u_{i+1}$ and `u[:-2]` is $u_{i-1}$ for the interior points. Learn this pattern: it is most of explicit CFD.

## Axes and reductions

```python run
import numpy as np
p = np.array([[1.0, 2.0, 3.0],
              [4.0, 5.0, 6.0]])
print(p.sum(), p.sum(axis=0), p.sum(axis=1))
print(p.mean(axis=1, keepdims=True))
print(p.argmax(), np.unravel_index(p.argmax(), p.shape))
print(np.linalg.norm(p), p.std(ddof=1).round(4))
```

`axis=0` moves down the rows and gives one result per column. The axis you name is the one that disappears.

## Broadcasting

Arrays of different shapes combine if, counting from the **last** dimension, each pair is equal or one of them is 1.

```python run
import numpy as np
x = np.linspace(0, 1, 4)             # shape (4,)
y = np.linspace(0, 2, 3)[:, None]    # shape (3, 1)
print((x + 10*y).shape)
print(x + 10*y)
data = np.array([[1., 200.], [3., 400.]])
print((data - data.mean(axis=0)) / data.std(axis=0))
```

`None` in an index adds a dimension of length 1. `X, Y = np.meshgrid(x, y)` builds full 2-D coordinates.

## Linear algebra

```python run
import numpy as np
A = np.array([[4., -1., 0.], [-1., 4., -1.], [0., -1., 4.]])
b = np.array([1., 2., 3.])
x = np.linalg.solve(A, b)
print(x, np.allclose(A @ x, b))
print(np.linalg.eigvalsh(A))
print(np.linalg.cond(A).round(3))
c, *_ = np.linalg.lstsq(np.c_[np.ones(4), [0, 2, 4, 6]], [0.1, 0.31, 0.52, 0.69], rcond=None)
print(c)
```

Use `solve`, never `inv(A) @ b`. For symmetric matrices use `eigh` or `eigvalsh`.

## A whole solver in ten lines

```python run fig
import numpy as np
import matplotlib.pyplot as plt
n = 41
T = np.zeros((n, n))
T[-1, :] = 1.0                                   # hot top wall
for it in range(5000):
    new = 0.25 * (T[1:-1, 2:] + T[1:-1, :-2] + T[2:, 1:-1] + T[:-2, 1:-1])
    change = np.abs(new - T[1:-1, 1:-1]).max()
    T[1:-1, 1:-1] = new
    if change < 1e-6:
        break
print(it, "iterations, center", T[n//2, n//2].round(4))
fig, ax = plt.subplots(figsize=(4.6, 3.8))
c = ax.contourf(T, 20, cmap="inferno")
fig.colorbar(c, label="T")
ax.set_aspect("equal")
```

The exact center value is 0.25, by symmetry.

:::challenge python Upwind advection
Write `advect(u, c, steps)`: move the periodic array `u` with first-order upwind for positive speed, $u_i^{n+1} = u_i^n - c\,(u_i^n-u_{i-1}^n)$. Use `np.roll` and no loop over cells. Do not change the input.
---start
import numpy as np

def advect(u, c, steps):
    ...
---test
u0 = np.array([0., 1., 0., 0.])
keep = u0.copy()
assert np.allclose(advect(u0, 1.0, 1), [0, 0, 1, 0]), "with c = 1 the pulse moves exactly one cell"
assert np.allclose(advect(u0, 0.5, 1), [0, .5, .5, 0]), "with c = 0.5 it is shared"
assert abs(advect(u0, 0.3, 50).sum() - 1) < 1e-12, "the total is conserved"
assert np.array_equal(u0, keep), "the input must not change"
print("upwind works")
---solution
import numpy as np

def advect(u, c, steps):
    u = u.copy()
    for _ in range(steps):
        u = u - c * (u - np.roll(u, 1))
    return u
---hint
`np.roll(u, 1)` shifts right, so element `i` becomes `u[i-1]`.
:::

## Check yourself

??? With `np`, make an array of zeros called `U` with shape 4 by `nx`.
~ U = np.zeros((4, nx))
~ U = np.zeros([4, nx])
! The shape is one argument, a tuple, so there are two pairs of brackets.

??? Write the central second difference of `u` at the interior points, $u_{i+1}-2u_i+u_{i-1}$, with slices. No spaces needed.
~ u[2:] - 2*u[1:-1] + u[:-2]
~ u[:-2] - 2*u[1:-1] + u[2:]
~ u[2:] + u[:-2] - 2*u[1:-1]
! All three slices have length n − 2.

??? Write the matrix product of `A` and `B`.
~ A @ B
~ np.matmul(A, B)
~ A.dot(B)
~ np.dot(A, B)
! `A * B` multiplies element by element.

??? Set every value of `p` below `pmin` to `pmin`, using a mask.
~ p[p < pmin] = pmin
~ p[p<=pmin] = pmin
! `np.maximum(p, pmin)` returns a new array instead.

??? Array `a` has shape (5, 1) and `b` has shape (3,). How many elements does `a + b` have?
= 15 ~ 0
! The shapes broadcast to (5, 3).

??? Solve $Ax = b$ for `x` with NumPy. Write the whole assignment.
~ x = np.linalg.solve(A, b)
! Faster and more accurate than forming the inverse.
