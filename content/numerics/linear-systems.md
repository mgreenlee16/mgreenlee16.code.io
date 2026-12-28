---
title: Linear systems
blurb: LU, Cholesky and QR, what the condition number tells you, and why banded and sparse solvers matter.
mins: 40
---
## Everything becomes Ax = b

An implicit CFD step, a static finite element analysis, a least-squares fit and a Newton iteration all end in a linear system. Choosing the right solver decides whether it takes a second or a day.

| Matrix | Factor | Cost | Call |
|---|---|---|---|
| general | LU with pivoting | $\tfrac23n^3$ | `np.linalg.solve` |
| symmetric positive definite | Cholesky, $LL^T$ | $\tfrac13n^3$ | `scipy.linalg.cho_factor` |
| tall (least squares) | QR | $2mn^2$ | `np.linalg.lstsq` |
| tridiagonal | Thomas | $8n$ | `scipy.linalg.solve_banded` |
| sparse, 2-D mesh | sparse LU | about $n^{1.5}$ | `scipy.sparse.linalg.splu` |
| sparse, 3-D mesh | iterative | about $n$ to $n^{1.3}$ | see [Iterative solvers](@numerics/iterative-solvers) |

## LU by hand

Gaussian elimination subtracts multiples of a row to make zeros below the diagonal. Storing the multipliers gives $L$, and what is left is $U$. Then $Ax=b$ is two easy triangular solves: $Ly=b$, $Ux=y$.

```python run
import numpy as np

def lu_solve(A, b):
    A, b = A.astype(float).copy(), b.astype(float).copy()
    n = len(b)
    for k in range(n - 1):
        p = k + np.argmax(np.abs(A[k:, k]))          # partial pivoting
        A[[k, p]], b[[k, p]] = A[[p, k]], b[[p, k]]
        for i in range(k + 1, n):
            m = A[i, k] / A[k, k]
            A[i, k:] -= m * A[k, k:]
            b[i] -= m * b[k]
    x = np.zeros(n)
    for i in range(n - 1, -1, -1):                   # back substitution
        x[i] = (b[i] - A[i, i+1:] @ x[i+1:]) / A[i, i]
    return x

A = np.array([[1e-20, 1.0], [1.0, 1.0]])
b = np.array([1.0, 2.0])
print(lu_solve(A, b))
m = A[1, 0] / A[0, 0]                                 # the same without pivoting
x2 = (b[1] - m*b[0]) / (A[1, 1] - m*A[0, 1])
print([(b[0] - x2) / A[0, 0], x2])
```

Without pivoting the first unknown is completely wrong: 0 instead of 1. Pivoting swaps rows so that no multiplier is larger than one.

## Condition number

$$\frac{\|\delta x\|}{\|x\|} \lesssim \kappa(A)\,\frac{\|\delta b\|}{\|b\|}, \qquad \kappa = \|A\|\,\|A^{-1}\|$$

You lose about $\log_{10}\kappa$ digits. With $\kappa = 10^{12}$ in double precision, four remain. Large values come from mixing units, very stretched cells, nearly dependent columns, or low Mach numbers in compressible equations.

```python run
import numpy as np
for n in (4, 8, 12):
    H = 1 / (np.arange(n)[:, None] + np.arange(n) + 1)      # Hilbert matrix
    x = np.linalg.solve(H, H @ np.ones(n))
    print(n, f"cond {np.linalg.cond(H):.1e}  error {np.abs(x - 1).max():.0e}")
```

A small residual $\|Ax-b\|$ does **not** prove a small error when $\kappa$ is large.

## Factor once, solve many times

Unsteady runs with a constant matrix, and Newton with a frozen Jacobian, should not factor again:

```python run
import numpy as np
from scipy.linalg import lu_factor, lu_solve, solve_banded
A = np.array([[4., -1, 0], [-1, 4, -1], [0, -1, 4]])
f = lu_factor(A)
for b in ([1., 0, 0], [0., 1, 0]):
    print(lu_solve(f, b).round(4))
ab = np.array([[0, -1, -1], [4, 4, 4], [-1, -1, 0.]])       # upper, main, lower
print(solve_banded((1, 1), ab, [1, 2, 3]).round(4))
```

## Fill-in

A sparse matrix's factors are less sparse than the matrix. The order of the unknowns decides how much. Good orderings (minimum degree, nested dissection) keep the 2-D cost low, but in 3-D the factors of a 10-million-cell mesh do not fit in memory. That is why 3-D CFD iterates.

:::challenge python Cholesky factor
Write `chol(A)` for a symmetric positive definite matrix, returning lower triangular $L$ with $LL^T=A$:

$$L_{jj}=\sqrt{A_{jj}-\sum_{k<j}L_{jk}^2},\qquad L_{ij}=\frac{A_{ij}-\sum_{k<j}L_{ik}L_{jk}}{L_{jj}}$$
---start
import numpy as np

def chol(A):
    n = len(A)
    L = np.zeros((n, n))
    ...
    return L
---test
rng = np.random.default_rng(1)
B = rng.random((5, 5))
A = B @ B.T + np.eye(5)
L = chol(A)
assert np.allclose(L @ L.T, A), "L L^T must equal A"
assert np.allclose(L, np.tril(L)), "L must be lower triangular"
assert np.allclose(L, np.linalg.cholesky(A))
print("Cholesky works")
---solution
import numpy as np

def chol(A):
    n = len(A)
    L = np.zeros((n, n))
    for j in range(n):
        L[j, j] = np.sqrt(A[j, j] - L[j, :j] @ L[j, :j])
        for i in range(j + 1, n):
            L[i, j] = (A[i, j] - L[i, :j] @ L[j, :j]) / L[j, j]
    return L
:::

## Check yourself

??? LU of a dense matrix with $n = 1000$ takes 0.02 s. About how long does $n = 10{,}000$ take, in seconds?
= 20 ~ 5% s
! The cost grows as $n^3$, so a thousand times longer.

??? $\kappa(A) = 10^{9}$ and you work in double precision. About how many correct digits remain?
= 7 ~ 15%
! 16 minus 9.

??? Which factorization is made for symmetric positive definite matrices?
~ Cholesky
! It needs half the work of LU and no pivoting.

??? In elimination step `k`, write the Python expression for the multiplier of row `i`.
~ A[i, k] / A[k, k]
! Large multipliers amplify rounding. Pivoting keeps them at or below 1.

??? A residual of $10^{-12}$, but the answer is visibly wrong. How is that possible?
& The matrix is badly conditioned. Then very different vectors give almost the same product with $A$, so a tiny residual still allows a large error, up to about the condition number times the relative residual.
+ The condition number is large
+ Error is bounded by the condition number times the relative residual, not by the residual itself
