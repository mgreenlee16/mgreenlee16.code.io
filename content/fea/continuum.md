---
title: Plane stress and solid elements
blurb: Isoparametric elements, Gauss integration, a Q4 code, locking, hourglassing, and the right element choice.
mins: 50
---
## Strain and stress in 2-D

$$\varepsilon=\begin{bmatrix}u_{,x}\\v_{,y}\\u_{,y}+v_{,x}\end{bmatrix}=B\,u_e,\qquad\sigma=D\varepsilon,\qquad k_e=\int_AB^TDB\,t\,dA$$

$$D_{\text{plane stress}}=\frac{E}{1-\nu^2}\begin{bmatrix}1&\nu&0\\\nu&1&0\\0&0&\frac{1-\nu}{2}\end{bmatrix}$$

**Plane stress**: thin plates, $\sigma_z=0$. **Plane strain**: long bodies, $\varepsilon_z=0$.

## The four-node element

Every element is mapped to a square $-1\le\xi,\eta\le1$ with $N_i=\tfrac14(1+\xi\xi_i)(1+\eta\eta_i)$. The Jacobian $J=\partial x/\partial\xi$ converts derivatives and area:

```python run file=q4.py
import numpy as np

XI = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]])

def q4(xy, D, t, points=2):
    """Stiffness of a 4-node element. xy: corners counterclockwise."""
    g = {1: ([0], [2]), 2: ([-3**-.5, 3**-.5], [1, 1])}[points]
    k = np.zeros((8, 8))
    for a, wa in zip(*g):
        for b, wb in zip(*g):
            dN = 0.25*np.array([XI[:, 0]*(1 + b*XI[:, 1]), XI[:, 1]*(1 + a*XI[:, 0])])
            J = dN @ xy
            dN = np.linalg.solve(J, dN)                       # derivatives in x and y
            B = np.zeros((3, 8))
            B[0, ::2] = dN[0]; B[1, 1::2] = dN[1]; B[2, ::2] = dN[1]; B[2, 1::2] = dN[0]
            k += wa*wb*np.linalg.det(J)*t*B.T @ D @ B
    return k

def plane_stress(E, nu):
    return E/(1 - nu**2)*np.array([[1, nu, 0], [nu, 1, 0], [0, 0, (1 - nu)/2]])

def cantilever(nx, ny, L=1.0, H=0.1, t=0.05, E=70e9, nu=0.33, P=-1000.0, points=2):
    X, Y = np.meshgrid(np.linspace(0, L, nx + 1), np.linspace(0, H, ny + 1), indexing="ij")
    xy = np.c_[X.ravel(), Y.ravel()]; id = lambda i, j: i*(ny + 1) + j
    K = np.zeros((2*len(xy),)*2); D = plane_stress(E, nu)
    for i in range(nx):
        for j in range(ny):
            n = [id(i, j), id(i+1, j), id(i+1, j+1), id(i, j+1)]
            d = np.ravel([[2*k, 2*k + 1] for k in n])
            K[np.ix_(d, d)] += q4(xy[n], D, t, points)
    f = np.zeros(len(K)); w = np.ones(ny + 1); w[[0, -1]] = 0.5
    f[2*np.arange(id(nx, 0), id(nx, ny) + 1) + 1] = P*w/ny
    u = np.zeros(len(K)); s = 2*(ny + 1)
    u[s:] = np.linalg.solve(K[s:, s:], f[s:])
    return -u[2*id(nx, 0) + 1]

print("eigenvalues of k that are zero: full", (abs(np.linalg.eigvalsh(q4(0.5*(XI + 1.0), plane_stress(1, .3), 1))) < 1e-12).sum(),
      " reduced", (abs(np.linalg.eigvalsh(q4(0.5*(XI + 1.0), plane_stress(1, .3), 1, 1))) < 1e-12).sum())
print("theory 1.152 mm")
for nx, ny in ((10, 1), (20, 2), (40, 4), (80, 8)):
    print(f"{nx:3d} x {ny}: {cantilever(nx, ny)*1000:.3f} mm")
```

## Locking and hourglassing

- **Shear locking**: low-order elements in bending are far too stiff, as the first row shows. Fully integrated Q4 and 8-node bricks do this. Three-node triangles and four-node tetrahedra are even worse.
- **Volumetric locking**: nearly incompressible materials ($\nu\to0.5$, rubber, plastic flow).
- **Hourglassing**: with one Gauss point, some deformations cost no energy. A healthy 2-D element has 3 zero eigenvalues (rigid motions). The reduced one has 5.

A real example. A slender column of 20 bricks `C3D20R`, **one** element across the section, in CalculiX's buckling analysis:

| Element, mesh across | Buckling load | Theory: 287.9 N |
|---|---|---|
| C3D20R, 1 × 1 | **1.0 N** | wrong by 300 times |
| C3D20, 1 × 1 | 290.6 N | +0.9% |
| C3D20R, 2 × 2 | 288.7 N | +0.3% |

Its static deflection had looked fine. The false modes appeared only in the eigenvalue analysis.

## What to choose

| Shape | Element |
|---|---|
| Solid, can be swept | quadratic brick (`C3D20R` with ≥ 2 across, `SOLID186`) |
| Solid, complex | **10-node** tetrahedron (`C3D10`, `SOLID187`), never 4-node for stress |
| Thin walls | shells (`S8R`, `S4R`, `SHELL181`), thickness/length < 1/10 |
| Slender members | beams |
| Incompressible | hybrid or reduced |

:::challenge python Von Mises stress
Write `mises(sx, sy, txy)` for plane stress, for numbers or arrays: $\sqrt{\sigma_x^2-\sigma_x\sigma_y+\sigma_y^2+3\tau^2}$.
---start
import numpy as np

def mises(sx, sy, txy):
    ...
---test
assert abs(mises(100.0, 0.0, 0.0) - 100) < 1e-12
assert abs(mises(0.0, 0.0, 100.0) - 173.205) < 1e-3
assert np.allclose(mises(np.array([50.0, 80]), np.array([50.0, -80]), 0.0), [50, 138.564], atol=1e-3)
print("von Mises works")
---solution
import numpy as np

def mises(sx, sy, txy):
    return np.sqrt(sx**2 - sx*sy + sy**2 + 3*txy**2)
:::

## Check yourself

??? $\sigma_x=120$, $\sigma_y=40$, $\tau_{xy}=30$ MPa. What is the von Mises stress in MPa?
= 117.9 ~ 1% MPa
! $\sqrt{14400-4800+1600+2700}$.

??? In NumPy, write the integrand $B^TDB$.
~ B.T @ D @ B
! The result is symmetric because D is.

??? How many zero eigenvalues should the stiffness matrix of an unsupported 3-D element have?
= 6 ~ 0
! Three translations and three rotations. More means hourglass modes.

??? A CAD part with fillets is meshed automatically with 4-node tetrahedra. What do you change first?
* Switch to 10-node tetrahedra
- Make the time step smaller
- Use plane stress
! 4-node tetrahedra have constant strain and lock in bending.

??? Your buckling load is 200 times lower than Euler's formula, but the static deflection is right. Explain.
& Reduced integration with too few elements across the section allows hourglass modes: patterns with no strain energy at the Gauss points. In a static run the load does not excite them, but an eigenvalue analysis finds them as the lowest modes. Plot the mode shape, and use full integration or two or more elements through the thickness.
+ Hourglass modes from reduced integration
+ Look at the mode shape
+ Full integration or more elements across
