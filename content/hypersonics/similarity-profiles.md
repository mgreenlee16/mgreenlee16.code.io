---
title: Similarity profiles
blurb: Solve the compressible boundary layer for any Mach number and wall temperature: your reference for CFD and the base flow for stability.
mins: 45
---
## From PDEs to ODEs

For a flat plate or sharp cone with constant edge conditions, the Illingworth (Lees–Dorodnitsyn) variables

$$\eta=\frac{u_e}{\sqrt{2\xi}}\int_0^y\rho\,dy,\qquad \xi=\rho_e\mu_eu_ex$$

turn the boundary-layer equations into

$$(Cf'')'+ff''=0,\qquad \left(\frac{C}{Pr}g'\right)'+fg'+C(\gamma-1)M_e^2f''^2=0$$

with $f'=u/u_e$, $g=T/T_e$, and $C=\rho\mu/\rho_e\mu_e$. Walls: $f=f'=0$ and either $g=T_w/T_e$ or $g'=0$. Far away $f'=g=1$.

:::lab similarity

## Solve it

```python run fig file=similarity.py
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_bvp

g, Pr = 1.4, 0.72

def mean_flow(M, Te, Tw=None, eta_max=8):
    """Similar compressible flat-plate layer, scaled with edge values. Tw/Te, or None for adiabatic."""
    s = 110.4/Te
    mu = lambda T: T**1.5*(1 + s)/(T + s)
    e = np.linspace(0, eta_max, 201)
    q = np.array([e - 1 + np.exp(-e), 1 - np.exp(-e), 0.5*np.exp(-e), 1 + 0*e, 0*e])
    for m in np.linspace(0, M, 2 + int(M)):                       # climb in Mach number
        def rhs(e, q):
            f, u, a, T, b = q                                     # a = C f'', b = C/Pr T'
            C = mu(np.maximum(T, 0.05))/np.maximum(T, 0.05)
            return np.array([u, a/C, -f*a/C, b*Pr/C, -f*b*Pr/C - (g - 1)*m*m*a*a/C])
        wall = 1 if Tw is None else 1 + (Tw - 1)*m/max(M, 1e-9)
        bc = lambda l, r: np.array([l[0], l[1], r[1] - 1, r[3] - 1, l[4] if Tw is None else l[3] - wall])
        sol = solve_bvp(rhs, bc, e, q, tol=1e-8 if m == M else 1e-3, max_nodes=20000)
        assert sol.success, sol.message
        e, q = sol.x, sol.y
    e = np.linspace(0, eta_max, 4001); q = sol.sol(e)
    y = np.sqrt(2)*np.r_[0, np.cumsum(0.5*(q[3][1:] + q[3][:-1])*np.diff(e))]     # y / sqrt(nu_e x / u_e)
    return y, q

y, q = mean_flow(0.01, 300.0)
print("Blasius check: f''(0) =", (q[2][0]).round(5), "(exact 0.46960)")
for Tw, name in ((None, "adiabatic wall"), (300/52, "wall at 300 K")):
    y, q = mean_flow(6, 52.0, Tw)
    print(f"{name}: wall T/Te {q[3][0]:.2f}, delta99 {np.interp(0.99, q[1], y):.1f}, cf sqrt(Rex) {np.sqrt(2)*q[2][0]:.3f}")
    plt.plot(q[1], y, label="u, " + name)
    plt.plot(q[3]/10, y, "--", label="T/10, " + name)
plt.ylim(0, 30); plt.xlabel("u/ue,  T/(10 Te)"); plt.ylabel("y / sqrt(nu x / u)"); plt.legend()
plt.show()
```

At Mach 6 the layer is about **four times** thicker than Blasius's 4.9, since the hot gas inside is thin. The adiabatic wall value is the recovery temperature.

## Use it to check CFD

Compare at a few stations, away from the leading edge:

1. Take edge values just outside the boundary layer, not the free stream.
2. Scale your profile: $y\sqrt{u_e/(\nu_ex)}$, $u/u_e$, $T/T_e$.
3. Compare the profile, then $c_f\sqrt{Re_x}$ and $St\sqrt{Re_x}$, then the **second derivatives**.

For a cone use the **Mangler** transformation: the same profile with $x$ replaced by $x/3$. So $\delta$ is $\sqrt3$ times thinner, and $c_f$ and $St$ are $\sqrt3$ times larger.

## The generalized inflection point

Inviscid instability needs a point where $\frac{d}{dy}\left(\rho\frac{du}{dy}\right)=0$ inside the layer. Adiabatic supersonic layers always have one. Cooling the wall weakens the first mode, but the **second mode grows more** with cooling.

```python run
import numpy as np
# locate it from any profile: arrays y, u, T
y = np.linspace(0, 20, 2001)
u = np.tanh(y/6); T = 1 + 5*(1 - u**2) + 1.5*(1 - u)
s = np.gradient(np.gradient(u, y)/T, y)
k = np.flatnonzero(np.diff(np.sign(s[5:-5]))) + 5
print("generalized inflection at y =", y[k].round(2), "where u =", u[k].round(3))
```

:::challenge python Turn wall slope into heating
The solver gives $b_w=\frac{C}{Pr}g'$ at the wall. Then $St\sqrt{Re_x}=\dfrac{b_w}{\sqrt2\,(g_{aw}-g_w)}$, where heat flux into the wall is positive. Write `stanton(bw, gaw, gw, Rex, cone=False)`, with the factor $\sqrt3$ for a cone.
---start
import math

def stanton(bw, gaw, gw, Rex, cone=False):
    ...
---test
s = stanton(0.6, 7.1, 5.8, 1e6)
assert abs(s - 0.6/(2**.5*1.3)/1000) < 1e-12, s
assert abs(stanton(0.6, 7.1, 5.8, 1e6, True)/s - 3**.5) < 1e-12
print(f"St = {s:.2e}")
---solution
import math

def stanton(bw, gaw, gw, Rex, cone=False):
    st = bw/(math.sqrt(2)*(gaw - gw))/math.sqrt(Rex)
    return st*math.sqrt(3) if cone else st
:::

## Check yourself

??? $u_e=870$ m/s, $\nu_e=8\times10^{-5}$ m²/s, $x=0.3$ m. The solver gives $\delta_{99}=18$ in similarity units. How thick is the layer on a plate, in mm?
= 2.99 ~ 1% mm
! $18\sqrt{\nu_ex/u_e}$.

??? And on a sharp cone with the same edge values, in mm?
= 1.726 ~ 1% mm
! Divide by $\sqrt3$.

??? In SciPy, which function solves this two-point boundary value problem? Write its name only.
~ solve_bvp
~ scipy.integrate.solve_bvp
! In MATLAB it is `bvp4c` or `bvp5c`.

??? Write the boundary-condition line for an adiabatic wall in terms of $g$: type the condition at the wall as `g'(0) = ...`.
~ g'(0) = 0
~ 0
! No heat flows.

??? Why must you compare second derivatives of $u$ and $T$, and not just the profiles, before a stability calculation?
& The stability equations contain first and second wall-normal derivatives of the mean flow, and the generalized inflection point depends on them. A profile that looks right on a plot can have noisy or kinked derivatives from the mesh, the limiter or interpolation, which changes growth rates strongly.
+ Second derivatives appear in the stability equations
+ They amplify small errors of mesh, limiter or interpolation
