---
title: Capturing strong shocks
blurb: Conservation, dissipation, carbuncles, shock fitting, and a flux test you can run.
mins: 40
---
## What goes wrong at a strong shock

| Symptom | Cause | Cure |
|---|---|---|
| Negative pressure, NaN | $e=E-\frac12u^2$ is a small difference | positivity fix, lower CFL, more robust flux |
| Wiggles behind the shock | limiter too weak | stronger limiter, characteristic variables |
| Carbuncle | flux with no dissipation on grid-aligned shocks | hybrid flux, H-correction, better mesh |
| Heating with spots and waves | mesh lines cross the shock at an angle | align the mesh |
| Slow drift of the shock | too few iterations, small time step | keep going, higher CFL |

:::lab supersonic {"body":"cyl"}

## Aligned meshes

An error made at the shock is carried by the flow to the stagnation point, and from there around the whole body. So:

1. Solve on a first mesh.
2. Find the shock, for example where $p>1.5\,p_\infty$ first along each wall-normal line.
3. Move the outer boundary to just outside the shock, smooth it, and make a new mesh.
4. Repeat once or twice.

NASA's DPLR has this built in: its [manual](https://ntrs.nasa.gov/citations/20110006930) describes the same steps under grid alignment. In your own code it is one interpolation:

```python run
import numpy as np
# find the shock along each wall-normal line of a structured solution p[i, j], y[i, j]
rng = np.random.default_rng(2)
ni, nj = 6, 80
true = 0.010 + 0.002*np.arange(ni)
y = np.linspace(0, 0.04, nj)[None, :]*np.ones((ni, 1))
p = 1 + 40/(1 + np.exp((y - true[:, None])/2e-4))
j = nj - 1 - np.argmax(p[:, ::-1] > 1.5, axis=1)       # outermost point that feels the shock
shock = y[np.arange(ni), j]
outer = np.convolve(np.pad(1.15*shock, 1, mode="edge"), [.25, .5, .25], "valid")
print("shock ", shock.round(4)); print("new outer boundary", outer.round(4))
```

## Dissipation where you want it

A pressure sensor finds the shock: $\nu=\left|\frac{p_{i+1}-2p_i+p_{i-1}}{p_{i+1}+2p_i+p_{i-1}}\right|$. Common recipes:

- **Hybrid Riemann solver**: HLLC everywhere, HLL or Rusanov on faces near shocks (also on the faces *parallel* to the flow there).
- **Modified Steger–Warming**, used in [DPLR](https://ntrs.nasa.gov/citations/20110006930): low dissipation at walls, original Steger–Warming at shocks.
- **Entropy fix** (Roe): raise small eigenvalues, not in the wall-normal direction inside the boundary layer.

```python run
import numpy as np
g = 1.4
def cons(w): r, u, v, p = w; return np.array([r, r*u, r*v, p/(g - 1) + 0.5*r*(u*u + v*v)])
def flux(w): r, u, v, p = w; E = p/(g - 1) + 0.5*r*(u*u + v*v); return np.array([r*u, r*u*u + p, r*u*v, (E + p)*u])
def hll(L, R):
    al, ar = (g*L[3]/L[0])**.5, (g*R[3]/R[0])**.5
    sl, sr = min(0, L[1] - al, R[1] - ar), max(0, L[1] + al, R[1] + ar)
    return (sr*flux(L) - sl*flux(R) + sl*sr*(cons(R) - cons(L)))/(sr - sl)
# faces that lie ALONG a boundary layer: no normal velocity, equal pressure, different speed and temperature
L, R = np.array([1.0, 0, 5.0, 1.0]), np.array([1.4, 0, 3.0, 1.0])
f = hll(L, R)
print("false transport by HLL across a shear layer: mass %.3f, momentum %.3f, energy %.3f" % (f[0], f[2], f[3]))
```

The exact values are zero. This is why plain HLL gives thick boundary layers and wrong heating, and why you only use it at the shock.

## Fitting instead of capturing

**Shock fitting** makes the shock a moving boundary with the exact Rankine–Hugoniot jump. There is no smearing at all. It is used in direct simulations of receptivity on blunt cones, and in some stability base flows. It only works for simple shock shapes.

## Good practice

- Start: first order, CFL 0.5 to 1, bow shock forms, then second order.
- Use at least 10 to 20 cells in the shock layer outside the boundary layer, usually more like 60.
- Compare the standoff distance with Billig: for a sphere $\Delta/R=0.143\,e^{3.24/M^2}$, for a cylinder $0.386\,e^{4.67/M^2}$.
- Check total enthalpy: in steady inviscid flow of a perfect gas it must be constant everywhere.

:::challenge python Shock sensor
Write `sensor(p)` returning an array of the same length with $\nu_i$ from the formula above at interior points and 0 at both ends.
---start
import numpy as np

def sensor(p):
    ...
---test
p = np.array([1., 1, 1, 10, 10, 10])
s = sensor(p)
assert s is not None and len(s) == 6 and s[0] == s[-1] == 0
assert np.allclose(s[2], 9/13) and np.allclose(s[3], 9/31) and s[1] == 0 and s[4] == 0
print(s.round(3))
---solution
import numpy as np

def sensor(p):
    s = np.zeros(len(p))
    s[1:-1] = np.abs(p[2:] - 2*p[1:-1] + p[:-2])/(p[2:] + 2*p[1:-1] + p[:-2])
    return s
:::

## Check yourself

??? Shock standoff on a sphere of nose radius 10 mm at Mach 6, from Billig's formula, in mm?
= 1.565 ~ 1% mm
! $0.143e^{0.09}=0.1565$.

??? In SU2, which option value picks a flux that keeps contacts sharp and is popular for boundary layers: write the full config line with HLLC.
~ CONV_NUM_METHOD_FLOW= HLLC
! In OpenFOAM's `rhoCentralFoam` you can only choose Kurganov or Tadmor.

??? In NumPy, find for each row of `p` the first column where `p > 2`. Write the expression.
~ np.argmax(p > 2, axis=1)
~ (p > 2).argmax(axis=1)
~ (p > 2).argmax(1)
~ np.argmax(p > 2, 1)
! It returns 0 if the condition is never true, so check for that.

??? Which quantity must be constant along the stagnation line of a steady, inviscid, perfect-gas flow, even through the shock?
* Total enthalpy
- Total pressure
- Entropy
! A plot of it is a quick test of a solution.

??? Your heating on a sphere-cone shows small regular ripples. Pressure looks smooth. What is a likely cause and test?
& The mesh lines cross the bow shock at an angle, so the captured shock steps from cell to cell and sends entropy waves along streamlines into the boundary layer. Align the outer mesh with the shock, and see if the ripples vanish. Also vary the limiter and flux at the shock.
+ Misaligned mesh at the shock creates entropy errors
+ Shock-align the mesh and compare
