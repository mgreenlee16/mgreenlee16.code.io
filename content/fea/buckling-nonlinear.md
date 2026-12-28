---
title: Buckling, plasticity and contact
blurb: Linear buckling, knockdown factors, Newton iterations, yield, large deflection and contact.
mins: 45
---
## Linear buckling

Compression softens a structure. With the geometric stiffness $K_G$ of a reference load, find the factor $\lambda$ where stiffness is lost:

$$(K+\lambda K_G)\phi=0$$

```python run file=buckle.py
import numpy as np
from scipy.linalg import eigh

def column(n, L, EI, ends):
    l = L/n; N = 2*(n + 1); K, G = np.zeros((N, N)), np.zeros((N, N))
    ke = EI/l**3*np.array([[12, 6*l, -12, 6*l], [6*l, 4*l*l, -6*l, 2*l*l], [-12, -6*l, 12, -6*l], [6*l, 2*l*l, -6*l, 4*l*l]])
    ge = 1/(30*l)*np.array([[36, 3*l, -36, 3*l], [3*l, 4*l*l, -3*l, -l*l], [-36, -3*l, 36, -3*l], [3*l, -l*l, -3*l, 4*l*l]])
    for e in range(n):
        d = slice(2*e, 2*e + 4); K[d, d] += ke; G[d, d] += ge
    fixed = {"pinned-pinned": [0, N - 2], "fixed-free": [0, 1], "fixed-fixed": [0, 1, N - 2, N - 1]}[ends]
    f = np.setdiff1d(np.arange(N), fixed)
    mu = eigh(G[np.ix_(f, f)], K[np.ix_(f, f)], eigvals_only=True)      # G is only semi-definite here
    return 1/mu[-1]

EI, L = 70e9*0.02*0.01**3/12, 1.0
for ends, k in (("pinned-pinned", 1), ("fixed-free", 2), ("fixed-fixed", 0.5)):
    print(f"{ends:14s} {column(8, L, EI, ends):8.1f} N   Euler {np.pi**2*EI/(k*L)**2:8.1f} N")
```

CalculiX with solid elements gives 288.7 N for the fixed–free case. See [Plane stress and solid elements](@fea/continuum) for the mesh that gave 1 N.

> [!warn]
> Linear buckling is an **upper bound**. Thin cylinders and domes buckle at 20 to 60% of it because of small dents. Multiply by a knockdown factor (NASA SP-8007 for cylinders), or run a nonlinear analysis with imperfections, often a scaled buckling mode.

## Nonlinear problems

| Source | Example |
|---|---|
| Geometry | large deflection, membrane stiffening, buckling |
| Material | plasticity, rubber, creep |
| Contact | bolts, bearings, landing gear |

The load is applied in **increments**. In each, Newton's method brings the out-of-balance force to zero: $K_T\Delta u=f_{ext}-f_{int}(u)$.

```python run
import numpy as np
# a shallow two-bar arch that snaps through: force against displacement
EA, a, h = 1e6, 1.0, 0.1
L0 = np.hypot(a, h)
def internal(w):                       # downward displacement w of the top
    z = h - w; L = np.hypot(a, z)
    return 2*EA*(L0 - L)/L0*z/L
w, path = 0.0, []
for P in np.linspace(0, 300, 7):
    for it in range(50):
        r = P - internal(w)
        if abs(r) < 1e-8: break
        k = (internal(w + 1e-7) - internal(w - 1e-7))/2e-7
        w += r/k
    path.append((P, w))
print([f"{p:.0f} N: {1000*w:.1f} mm" for p, w in path])
ws = np.linspace(0, 0.1, 1001); print("limit load", max(internal(x) for x in ws).round(0), "N")
```

Above the limit load no equilibrium exists nearby, and load control jumps or diverges. Use **displacement control** or **arc-length** (Riks) methods to follow the path.

## Plasticity

Give **true** stress and plastic strain:

$$\sigma_{true}=\sigma_{eng}(1+\varepsilon_{eng}),\qquad\varepsilon_{pl}=\ln(1+\varepsilon_{eng})-\frac{\sigma_{true}}{E}$$

The von Mises criterion says when yielding starts. A return-mapping algorithm brings the stress back to the yield surface.

## When Newton does not converge

1. Smaller first increment, automatic stepping.
2. Is a part free to move before contact closes? Add a weak spring or displacement control.
3. Contact: finer slave surface, a softer penalty, rounded corners.
4. Check material curves for a falling part.
5. Plot the last converged step: it shows what goes wrong.

:::challenge python One-dimensional plasticity
Write `stress(strains, E, sy, H)`: the stress history for a list of total strains, with isotropic hardening. Use the return mapping: trial stress $\sigma^{tr}=E(\varepsilon-\varepsilon_p)$. If $|\sigma^{tr}|>\sigma_y+H\alpha$, then $\Delta\gamma=\frac{|\sigma^{tr}|-\sigma_y-H\alpha}{E+H}$, and update $\varepsilon_p$ (with the sign of the trial stress) and $\alpha$.
---start
def stress(strains, E, sy, H):
    ep = alpha = 0.0
    out = []
    ...
    return out
---test
E, sy, H = 200e3, 250.0, 2000.0
s = stress([0.001, 0.01, 0.0087], E, sy, H)
assert len(s) == 3 and abs(s[0] - 200) < 1e-9, "elastic at first"
e1 = (250 + H*0.01)/(1 + H/E)
assert abs(s[1] - e1) < 1e-6, s[1]
assert abs(s[2] - (s[1] - 0.0013*E)) < 1e-6, "unloading is elastic"
print([round(x, 1) for x in s])
---solution
def stress(strains, E, sy, H):
    ep = alpha = 0.0
    out = []
    for e in strains:
        s = E*(e - ep)
        over = abs(s) - sy - H*alpha
        if over > 0:
            dg = over/(E + H)
            sign = 1 if s > 0 else -1
            ep += sign*dg
            alpha += dg
            s -= E*dg*sign
        out.append(s)
    return out
:::

## Check yourself

??? A pinned column buckles at 4 kN. What load does it carry if both ends are clamped, in kN?
= 16 ~ 0 kN
! The effective length halves.

??? Linear buckling gives a factor of 3.2 for a thin cylinder, and the knockdown factor is 0.35. What is the real margin factor?
= 1.12 ~ 1%
! Barely enough.

??? Engineering stress 400 MPa at 5% engineering strain. What is the true stress in MPa?
= 420 ~ 0.1% MPa
! Valid until necking starts.

??? In CalculiX or Abaqus, write the keyword line that starts a step with large deformation.
~ *STEP, NLGEOM
~ *STEP, NLGEOM=YES
~ *STEP,NLGEOM
! In Ansys: `NLGEOM,ON`, or "Large Deflection: On".

??? Which control method follows a snap-through path past the limit load?
~ arc-length
~ arc length
~ Riks
~ arc-length method
~ displacement control
! In Abaqus: `*STATIC, RIKS`.

??? Why does a thin plate under pressure deflect less than linear theory predicts once the deflection exceeds its thickness?
& The deflection stretches the middle surface, and the resulting membrane tension carries part of the load. Linear analysis writes equilibrium on the undeformed shape and misses this stiffening. Turn on large-deflection analysis.
+ Membrane tension develops
+ Needs geometric nonlinearity
