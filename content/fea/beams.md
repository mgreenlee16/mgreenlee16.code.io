---
title: Beams and frames
blurb: Bending elements with rotations, shear, and a wing spar under distributed lift.
mins: 40
---
## Two unknowns per node

A beam node has a deflection $w$ and a rotation $\theta$. Cubic (Hermite) shape functions give

$$k_e=\frac{EI}{L^3}\begin{bmatrix}12&6L&-12&6L\\6L&4L^2&-6L&2L^2\\-12&-6L&12&-6L\\6L&2L^2&-6L&4L^2\end{bmatrix},\qquad f_e=\frac{qL}{12}\begin{bmatrix}6\\L\\6\\-L\end{bmatrix}$$

These **consistent loads** include end moments. If you only put half of the load at each node, you lose accuracy.

```python run file=spar.py
import numpy as np

def beam(x, EI, q):
    """Cantilever, fixed at x[0]. EI and q are given for each element."""
    n = len(x); K, f = np.zeros((2*n, 2*n)), np.zeros(2*n)
    for e in range(n - 1):
        L = x[e+1] - x[e]; d = slice(2*e, 2*e + 4)
        K[d, d] += EI[e]/L**3*np.array([[12, 6*L, -12, 6*L], [6*L, 4*L*L, -6*L, 2*L*L],
                                        [-12, -6*L, 12, -6*L], [6*L, 2*L*L, -6*L, 4*L*L]])
        f[d] += q[e]*L/12*np.array([6, L, 6, -L])
    u = np.zeros(2*n)
    u[2:] = np.linalg.solve(K[2:, 2:], f[2:])
    R = K[:2] @ u - f[:2]
    return u[::2], u[1::2], R

# check: uniform load on a uniform beam, w = q L^4 / 8 EI
x = np.linspace(0, 2, 3)
w, th, R = beam(x, np.full(2, 1000.0), np.full(2, 50.0))
print("tip", w[-1], "theory", 50*2**4/8/1000, " root moment", R[1], "theory", -50*2**2/2)

# half wing: elliptic lift, tapered box spar
x = np.linspace(0, 1.5, 31); xm = 0.5*(x[1:] + x[:-1])
W = 5.0*9.81*3.5                                       # weight times load factor
q = 0.5*W*4/(np.pi*1.5)*np.sqrt(1 - (xm/1.5)**2)
h = 0.030 - 0.015*xm/1.5                               # spar height
EI = 70e9*0.010*(h**3 - (h - 0.002)**3)/12
w, th, R = beam(x, EI, q)
print(f"spar: tip {w[-1]*1000:.0f} mm, root moment {-R[1]:.1f} N m, root stress {-R[1]*0.015/(EI[0]/70e9)/1e6:.0f} MPa")
```

## Which theory?

| | Euler–Bernoulli | Timoshenko |
|---|---|---|
| Shear deformation | ignored | included |
| Use | $L/h>10$ to 20 | short, sandwich, high modes |
| In software | `B33`, `BEAM3` | `B31`, `B32`, `BEAM188` |

A **frame** element adds axial stiffness, and in 3-D torsion and a second bending plane: 12 unknowns.

## Checked against solid elements

A cantilever 1 × 0.05 × 0.1 m of aluminum (70 GPa) with 1000 N at the tip, run in CalculiX with 40 quadratic bricks:

| | Beam theory | CalculiX, C3D20R |
|---|---|---|
| Tip deflection | 1.143 mm (1.152 with shear) | 1.143 mm |
| Bending stress at 0.2 m | 9.60 MPa | 9.60 MPa |
| Bending stress at the root | 12.00 MPa | 12.36 MPa |

Away from the ends they agree to 0.1%. At the wall, the solid model shows a concentration that depends on the mesh.

:::lab beam

:::challenge python Shear and moment by integration
For a cantilever with distributed load `q` at points `x` (tip last), write `moment(x, q)`: the bending moment array, integrating from the free end twice with the trapezoidal rule. At the tip both shear and moment are zero.
---start
import numpy as np

def moment(x, q):
    ...
---test
x = np.linspace(0, 2, 401)
M = moment(x, np.full(401, 50.0))
assert M is not None and abs(M[0] - 100) < 1e-3 and M[-1] == 0, M[:1]
assert np.allclose(M, 25*(2 - x)**2, atol=1e-3)
print("root moment", M[0].round(3))
---solution
import numpy as np

def moment(x, q):
    n = len(x)
    V, M = np.zeros(n), np.zeros(n)
    for i in range(n - 2, -1, -1):
        h = x[i+1] - x[i]
        V[i] = V[i+1] + 0.5*h*(q[i] + q[i+1])
        M[i] = M[i+1] + 0.5*h*(V[i] + V[i+1])
    return M
:::

## Check yourself

??? Cantilever, $L=1$ m, $EI=2000$ N·m², tip load 60 N. What is the tip deflection in mm?
= 10 ~ 1% mm
! $PL^3/3EI$.

??? You double the height of a rectangular spar. By what factor does its bending stiffness grow?
= 8 ~ 0
! $I=bh^3/12$.

??? How many degrees of freedom does a planar Euler–Bernoulli beam element have in total?
= 4 ~ 0
! $w$ and $\theta$ at both ends.

??? In NumPy, extract all deflections from `u`, which stores `w0, θ0, w1, θ1, …`.
~ u[::2]
~ u[0::2]
! The rotations are `u[1::2]`.

??? When do you replace a beam model with shells or solids?
& When the assumptions of beam theory fail or you need local detail: short or thick parts, open or thin-walled sections with warping and local buckling, holes, joints, load introduction and composites with skins. Keep the beam model to check the global deflection and root moment of the detailed one.
+ Short, thin-walled or detailed geometry
+ Use the beam result as a check
