---
title: The Euler equations and Riemann solvers
blurb: Characteristics, the shock tube, and how Roe, HLLC, AUSM and Rusanov fluxes work and fail.
mins: 50
---
## Waves

In one dimension the Euler equations carry three waves, with speeds $u-a$, $u$ and $u+a$: two sound waves and a contact. Two different states that meet at a face form a **Riemann problem**, and it breaks up into these waves:

1. left wave: shock or expansion,
2. contact: density jumps, pressure and velocity do not,
3. right wave: shock or expansion.

:::lab sod

## Exact solution

Find the pressure $p^*$ between the waves from one nonlinear equation:

```python run
import numpy as np
from scipy.optimize import brentq

def star(rl, ul, pl, rr, ur, pr, g=1.4):
    al, ar = np.sqrt(g*pl/rl), np.sqrt(g*pr/rr)
    def f(p, r0, p0, a0):
        if p > p0:                                                    # shock
            return (p - p0)*np.sqrt(2/((g + 1)*r0)/(p + (g - 1)/(g + 1)*p0))
        return 2*a0/(g - 1)*((p/p0)**((g - 1)/(2*g)) - 1)              # expansion
    p = brentq(lambda p: f(p, rl, pl, al) + f(p, rr, pr, ar) + ur - ul, 1e-10, 100*max(pl, pr))
    return p, 0.5*(ul + ur) + 0.5*(f(p, rr, pr, ar) - f(p, rl, pl, al))

print("Sod: p* = %.5f, u* = %.5f" % star(1, 0, 1, 0.125, 0, 0.1))
```

Godunov's method solves this at every face. Practical codes use cheaper approximations.

## Approximate fluxes

| Flux | Idea | Strong | Weak |
|---|---|---|---|
| Rusanov (local Lax–Friedrichs) | largest wave speed as viscosity | robust | very diffusive in boundary layers |
| HLL | two waves | positive, simple | smears contacts and shear layers |
| HLLC | adds the contact | sharp boundary layers | carbuncle at strong shocks |
| Roe | linearized waves | very sharp | needs an entropy fix, can give negative density, carbuncle |
| AUSM family | splits convection and pressure | good for heating, low diffusion | small pressure wiggles |
| Steger–Warming, modified | flux splitting | used in [DPLR](https://ntrs.nasa.gov/citations/20110006930) for hypersonic flow | original form too diffusive at walls |

```python run
import numpy as np
g = 1.4
def F(r, u, p):
    E = p/(g - 1) + 0.5*r*u*u
    return np.array([r, r*u, E]), np.array([r*u, r*u*u + p, (E + p)*u])

def rusanov(L, R):
    (ql, fl), (qr, fr) = F(*L), F(*R)
    s = max(abs(L[1]) + np.sqrt(g*L[2]/L[0]), abs(R[1]) + np.sqrt(g*R[2]/R[0]))
    return 0.5*(fl + fr) - 0.5*s*(qr - ql)

def hllc(L, R):
    (ql, fl), (qr, fr) = F(*L), F(*R)
    al, ar = np.sqrt(g*L[2]/L[0]), np.sqrt(g*R[2]/R[0])
    sl, sr = min(L[1] - al, R[1] - ar), max(L[1] + al, R[1] + ar)
    sm = (R[2] - L[2] + L[0]*L[1]*(sl - L[1]) - R[0]*R[1]*(sr - R[1]))/(L[0]*(sl - L[1]) - R[0]*(sr - R[1]))
    if sl >= 0: return fl
    if sr <= 0: return fr
    (r, u, p), q, f, s = ((L, ql, fl, sl) if sm >= 0 else (R, qr, fr, sr))
    c = r*(s - u)/(s - sm)
    qs = c*np.array([1, sm, q[2]/r + (sm - u)*(sm + p/(r*(s - u)))])
    return f + s*(qs - q)

# a stationary contact, like the density jump through a cold boundary layer
L, R = (1.0, 0.0, 1.0), (0.2, 0.0, 1.0)
print("mass flux, Rusanov:", rusanov(L, R)[0].round(4))
print("mass flux, HLLC:   ", hllc(L, R)[0].round(4) + 0)
```

The exact mass flux is zero. Rusanov leaks mass and heat through a layer at rest, so it overstates boundary-layer thickness. That is why heating needs a contact-preserving flux.

## The carbuncle

Behind a strong bow shock aligned with the mesh, sharp fluxes (Roe, HLLC) can grow a false bump on the stagnation line. It ruins stagnation heating. Cures: a mesh aligned with the shock but with slightly more dissipation there, a hybrid flux that switches to HLL inside shocks, AUSM+up or AUSMPW+, or a larger entropy fix. More in [Capturing strong shocks](@hypersonics/shock-capturing).

:::challenge python HLL flux
Write `hll(ql, qr, fl, fr, sl, sr)` for arrays of conserved variables and fluxes: $F_L$ if $s_L\ge0$, $F_R$ if $s_R\le0$, otherwise

$$F=\frac{s_RF_L-s_LF_R+s_Ls_R(q_R-q_L)}{s_R-s_L}$$
---start
import numpy as np

def hll(ql, qr, fl, fr, sl, sr):
    ...
---test
a, b = np.array([1., 0, 2.5]), np.array([.125, 0, .25])
fa, fb = np.array([0., 1, 0]), np.array([0, .1, 0])
assert np.allclose(hll(a, a, fa, fa, -1.2, 1.2), fa), "consistency"
assert np.allclose(hll(a, b, fa, fb, 0.1, 2), fa) and np.allclose(hll(a, b, fa, fb, -2, -0.1), fb)
assert np.allclose(hll(a, b, fa, fb, -1.0, 1.0), [0.4375, 0.55, 1.125])
print("HLL works")
---solution
import numpy as np

def hll(ql, qr, fl, fr, sl, sr):
    if sl >= 0:
        return fl
    if sr <= 0:
        return fr
    return (sr*fl - sl*fr + sl*sr*(qr - ql))/(sr - sl)
:::

## Check yourself

??? Across a contact, which two quantities do not change? Type them in the order velocity symbol, pressure symbol, separated by a space.
~ u p
~ u, p
~ p u
! Density and temperature jump.

??? In supersonic flow to the right through a face, what is the HLLC flux?
* The flux of the left state
- The average of both fluxes
- The flux of the right state
! All waves move right, so nothing on the right can influence the face.

??? Left state: $u = 100$ m/s, $a = 340$ m/s. Right state: $u = 50$ m/s, $a = 300$ m/s. What wave speed does Rusanov use, in m/s?
= 440 ~ 0 m/s
! The larger of 440 and 350.

??? Write in Python the simple estimate of the left wave speed `sl` from `ul`, `al`, `ur`, `ar`.
~ sl = min(ul - al, ur - ar)
~ min(ul - al, ur - ar)
! Its partner is `max(ul + al, ur + ar)`.

??? Your Mach 8 blunt-body heating has a spike at the stagnation point and the shock has a dent there. Name the problem and list two fixes.
& It is the carbuncle, a numerical instability of low-dissipation fluxes at strong grid-aligned shocks. Use a hybrid flux or a carbuncle-free one such as HLLE++ or AUSMPW+ near the shock, raise the entropy fix, align the mesh with the shock and avoid high aspect ratio cells there, and check with another flux.
+ Named the carbuncle
+ More dissipation at the shock, or another flux
+ Mesh alignment or cell aspect ratio
