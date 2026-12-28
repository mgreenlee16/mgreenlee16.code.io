---
title: Trusses
blurb: Two-force members in 2-D, transformation, a complete solver and member forces.
mins: 35
---
## Members at any angle

A truss member only carries axial force. In 2-D each node has two unknowns. With $c=\cos\theta$, $s=\sin\theta$:

$$k_e=\frac{EA}{L}\begin{bmatrix}c^2&cs&-c^2&-cs\\cs&s^2&-cs&-s^2\\-c^2&-cs&c^2&cs\\-cs&-s^2&cs&s^2\end{bmatrix}=\frac{EA}{L}\,b\,b^T,\quad b=\begin{bmatrix}-c\\-s\\c\\s\end{bmatrix}$$

The axial force is $N=\frac{EA}{L}b^Tu_e$. Positive means tension.

:::lab truss

```python run file=truss.py
import numpy as np

def truss(xy, members, EA, fixed, loads):
    """fixed: list of (node, direction). loads: {(node, direction): force}."""
    xy = np.asarray(xy, float); nd = 2*len(xy)
    K, f = np.zeros((nd, nd)), np.zeros(nd)
    B = []
    for i, j in members:
        d = xy[j] - xy[i]; L = np.linalg.norm(d); c, s = d/L
        dof = [2*i, 2*i + 1, 2*j, 2*j + 1]
        b = np.array([-c, -s, c, s])
        K[np.ix_(dof, dof)] += EA/L*np.outer(b, b)
        B.append((dof, EA/L*b))
    for (n, k), v in loads.items(): f[2*n + k] += v
    fix = [2*n + k for n, k in fixed]
    free = np.setdiff1d(np.arange(nd), fix)
    u = np.zeros(nd)
    u[free] = np.linalg.solve(K[np.ix_(free, free)], f[free])
    N = np.array([b @ u[dof] for dof, b in B])
    return u.reshape(-1, 2), N, (K @ u - f)[fix]

xy = [(0, 0), (1, 0), (2, 0), (0.5, 0.8), (1.5, 0.8)]
mem = [(0, 1), (1, 2), (0, 3), (3, 1), (1, 4), (4, 2), (3, 4)]
u, N, R = truss(xy, mem, 1.4e7, [(0, 0), (0, 1), (2, 1)], {(1, 1): -10e3})
for m, n in zip(mem, N): print(m, f"{n:9.0f} N", "tension" if n > 0 else "compression")
print("reactions", R.round(3), " middle moves", (u[1, 1]*1000).round(3), "mm")
```

By hand: each support takes 5 kN, so the diagonal at the support carries $5000/\sin57.99°=5896$ N in compression. The code agrees.

## Sizing

| Check | Rule |
|---|---|
| Stress | $N/A\le\sigma_{allow}$ |
| Buckling, pinned ends | $|N|\le\pi^2EI/L^2$ |
| Mass | $\sum\rho AL$ |

Long thin members in compression fail by **buckling** long before the material yields. A linear truss solver does not tell you. You must check.

A truss is stable only if it has enough members: at least $2n-3$ for a free planar truss with $n$ nodes.

:::challenge python Buckling check
Write `safe(N, L, d, E, sy)` for a solid round member with diameter `d`: return `True` if neither yield (`sy`) nor pinned Euler buckling (compression only) is exceeded.
---start
import math

def safe(N, L, d, E, sy):
    ...
---test
assert safe(5000.0, 1.0, 0.010, 70e9, 270e6) is True, "63.7 MPa in tension is fine"
assert safe(-5000.0, 1.0, 0.010, 70e9, 270e6) is False, "it buckles at 339 N"
assert safe(-300.0, 1.0, 0.010, 70e9, 270e6) is True
assert safe(3e4, 1.0, 0.010, 70e9, 270e6) is False, "382 MPa is above yield"
print("both checks work")
---solution
import math

def safe(N, L, d, E, sy):
    A, I = math.pi*d**2/4, math.pi*d**4/64
    if abs(N)/A > sy:
        return False
    return N >= 0 or -N <= math.pi**2*E*I/L**2
:::

## Check yourself

??? A member runs from (0, 0) to (3, 4) m. What is $\cos\theta$?
= 0.6 ~ 0
! $L=5$.

??? How many unknowns (degrees of freedom) does a planar truss with 12 nodes have before supports?
= 24 ~ 0
! Two at each node.

??? In NumPy, write the matrix $bb^T$ from the vector `b`.
~ np.outer(b, b)
! `b @ b` gives a number.

??? How many members does a stable free planar truss with 9 nodes need, at least?
= 15 ~ 0
! $2n-3$.

??? Your truss solver returns displacements of $10^{12}$ m, and no error. What happened?
& The structure is a mechanism, or supports are missing, so the stiffness matrix is singular. Rounding made it just invertible, and the result is meaningless. Look at the smallest eigenvalue or the condition number, count members and supports, and check for nodes that are not connected.
+ Mechanism or missing support: singular stiffness
+ Check eigenvalues, condition number or connectivity
