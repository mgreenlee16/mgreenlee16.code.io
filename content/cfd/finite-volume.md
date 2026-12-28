---
title: The finite-volume method
blurb: Cells, faces, fluxes and gradients on any mesh, and the data structure inside OpenFOAM and SU2.
mins: 45
---
## Balance each cell

$$\frac{dU_i}{dt}=-\frac{1}{V_i}\sum_{f}F_f\cdot n_f\,A_f$$

What leaves one cell through a face enters the next, so the total is conserved **exactly**, however coarse the mesh is. Everything else in the method is about finding good face values $F_f$.

## Faces, not cells

An unstructured solver stores, for each internal face, an **owner** cell, a **neighbor** cell and an area vector $S_f$ that points from owner to neighbor. The residual is one loop over faces:

```python run
import numpy as np

# a square of 2 x 2 unit cells: cells 0 1 / 2 3. internal faces only
owner = np.array([0, 2, 0, 1])
neigh = np.array([1, 3, 2, 3])
S = np.array([[1, 0], [1, 0], [0, 1], [0, 1]], float)
flux = np.array([2., 1., .5, .5])             # flux through each face, owner to neighbor
res = np.zeros(4)
np.add.at(res, owner, flux)
np.add.at(res, neigh, -flux)
print(res, "total", res.sum())
```

For closed cells $\sum_fS_f=0$. If it is not, uniform flow creates a false source. Good mesh checkers test it.

## Two terms, two problems

**Convection** needs the value at the face from the right side: upwinding, see [Advection schemes](@cfd/advection).

**Diffusion** needs the gradient normal to the face. When the line between cell centers $d$ is parallel to $S_f$ it is easy:

$$(\nabla\phi)_f\cdot S_f\approx|S_f|\frac{\phi_N-\phi_P}{|d|}$$

If they are not parallel (**non-orthogonality**), a correction from the interpolated gradient is added. That is why solvers complain above about 70 degrees.

## Gradients

Second-order schemes need cell gradients.

- **Green–Gauss**: $\nabla\phi=\frac1V\sum_f\phi_fS_f$. Simple. Inexact on skewed cells.
- **Least squares**: fit a plane to the neighbors. Exact for linear fields on any mesh.

```python run
import numpy as np

def lsq_gradient(xc, phi, nb):
    """Gradient at cell 0 from neighbors nb, weighted by 1/distance."""
    d = xc[nb] - xc[0]
    w = 1/np.linalg.norm(d, axis=1)
    return np.linalg.lstsq(d*w[:, None], (phi[nb] - phi[0])*w, rcond=None)[0]

xc = np.array([[0, 0], [1.1, 0.2], [-0.8, 0.5], [0.1, -1.3], [0.4, 0.9]])
phi = 3 + 2*xc[:, 0] - 5*xc[:, 1]
print(lsq_gradient(xc, phi, [1, 2, 3, 4]).round(10))
```

The gradient then carries values from the cell center to the face: $\phi_f=\phi_P+\psi\,\nabla\phi\cdot(x_f-x_P)$, with a limiter $\psi$.

## Cell- or vertex-centered

| | Cell-centered | Vertex-centered |
|---|---|---|
| Unknowns at | cell centers | mesh points, on a dual mesh |
| Codes | OpenFOAM, Fluent, DPLR, US3D, Eilmer | SU2, FUN3D, CFX |
| On tetrahedra | more unknowns, about 6 times | fewer, with more neighbors |

## A complete example

One-dimensional conduction with a jump in conductivity. The **harmonic mean** at the face gives the exact flux:

```python run
import numpy as np
n = 10; dx = 1/n
k = np.where((np.arange(n) + .5)*dx < 0.5, 1.0, 100.0)
kf = 2*k[:-1]*k[1:]/(k[:-1] + k[1:])
A = np.zeros((n, n)); b = np.zeros(n)
for f in range(n - 1):                         # internal faces
    c = kf[f]/dx
    A[f, f] += c; A[f, f+1] -= c; A[f+1, f+1] += c; A[f+1, f] -= c
A[0, 0] += 2*k[0]/dx; b[0] += 2*k[0]/dx*1.0    # T = 1 on the left wall
A[-1, -1] += 2*k[-1]/dx                        # T = 0 on the right wall
T = np.linalg.solve(A, b)
print("flux", 2*k[0]/dx*(1 - T[0]), " exact", 1/(0.5/1 + 0.5/100))
```

:::challenge python Green–Gauss gradient
Write `green_gauss(phi, owner, neigh, S, V, bphi, bown, bS)`. Internal face values are the plain average of owner and neighbor. Boundary faces have given values `bphi`, owner cells `bown` and outward area vectors `bS`. Return an array (cells, 2).
---start
import numpy as np

def green_gauss(phi, owner, neigh, S, V, bphi, bown, bS):
    g = np.zeros((len(phi), 2))
    ...
    return g
---test
# a row of 3 unit cells, phi = 4x + 1
phi = np.array([3., 7., 11.]); o, e = np.array([0, 1]), np.array([1, 2])
S = np.array([[1., 0], [1, 0]]); V = np.ones(3)
xb = np.array([0, 3, .5, 1.5, 2.5, .5, 1.5, 2.5])
bown = np.array([0, 2, 0, 1, 2, 0, 1, 2])
bS = np.array([[-1., 0], [1, 0], [0, 1], [0, 1], [0, 1], [0, -1], [0, -1], [0, -1]])
g = green_gauss(phi, o, e, S, V, 4*xb + 1, bown, bS)
assert np.allclose(g, [[4, 0]]*3), g
print("exact for a linear field")
---solution
import numpy as np

def green_gauss(phi, owner, neigh, S, V, bphi, bown, bS):
    g = np.zeros((len(phi), 2))
    f = 0.5*(phi[owner] + phi[neigh])[:, None]*S
    np.add.at(g, owner, f)
    np.add.at(g, neigh, -f)
    np.add.at(g, bown, bphi[:, None]*bS)
    return g/V[:, None]
:::

## Check yourself

??? With NumPy, add the array `flux` to `res` at the cells in `owner`, counting repeated cells correctly.
~ np.add.at(res, owner, flux)
~ res += np.bincount(owner, flux, len(res))
! `res[owner] += flux` keeps only the last of the repeated entries.

??? Two cells have conductivities 1 and 100 W/m·K and equal size. What is the harmonic mean at the face?
= 1.98 ~ 1%
! $2\cdot1\cdot100/101$. The insulator controls the flux. The plain average, 50.5, would be far too large.

??? What must the sum of the outward area vectors of a closed cell be?
= 0 ~ 0
! Otherwise a uniform pressure pushes the gas.

??? Which mesh property makes the simple face-normal gradient wrong?
- High aspect ratio
* Non-orthogonality
- Small volume
! The line between centers is then not parallel to the face normal.

??? Why does a finite-volume scheme give the right shock position even on a coarse mesh?
& Each face flux is subtracted from one cell and added to its neighbor, so mass, momentum and energy are conserved exactly over any group of cells. The jump across the smeared shock then satisfies the Rankine–Hugoniot conditions, which fix its speed and strength.
+ Fluxes cancel in pairs, so conservation is exact
+ Conservation across the jump gives the Rankine–Hugoniot conditions
