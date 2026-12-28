---
title: Verification, validation and uncertainty
blurb: Prove that the code is right, the mesh is fine enough and the model fits the experiment.
mins: 45
---
## Two different questions

- **Verification**: am I solving the equations right? Mathematics.
- **Validation**: am I solving the right equations? Physics, against experiment.

Verify first. Agreement with an experiment on one coarse mesh may be two errors that cancel.

| Error | How to measure |
|---|---|
| Coding | exact or manufactured solutions, observed order |
| Discretization | grid refinement, GCI |
| Iterative | converge further and compare |
| Round-off | change precision |
| Model | compare with experiments |
| Input | spread the uncertain inputs |

## Grid convergence

With three meshes refined by a constant ratio $r$, finest first:

$$p=\frac{\ln\left(\frac{f_3-f_2}{f_2-f_1}\right)}{\ln r},\qquad f_{exact}\approx f_1+\frac{f_1-f_2}{r^p-1},\qquad GCI=1.25\,\frac{|(f_1-f_2)/f_1|}{r^p-1}$$

:::lab gci

```python run
import numpy as np
def gci(f1, f2, f3, r, Fs=1.25):
    p = np.log((f3 - f2)/(f2 - f1))/np.log(r)
    ext = f1 + (f1 - f2)/(r**p - 1)
    return p, ext, Fs*abs((f1 - f2)/f1)/(r**p - 1), Fs*abs((f2 - f3)/f2)/(r**p - 1)
p, ext, g1, g2 = gci(0.012310, 0.012380, 0.012640, 2)
print(f"order {p:.2f}, extrapolated {ext:.6f}, GCI fine {g1:.2%}, medium {g2:.2%}")
print("asymptotic range check, should be near 1:", round(g2/(2**p*g1), 3))
```

Rules: refine all directions, keep the topology, use $r\ge1.3$, and converge the iterations to well below the difference between the meshes. If $p$ comes out negative or far above the formal order, the meshes are too coarse. Say so instead of quoting a GCI.

## Manufactured solutions

No exact solution? Choose one. Pick a smooth $u$, put it into the equation, and add what is left over as a source term. Then the code must reproduce your $u$ with the right order.

```python run
import sympy as sp
x, t, nu = sp.symbols("x t nu")
u = sp.sin(sp.pi*x)*sp.exp(-t)
src = sp.simplify(sp.diff(u, t) + u*sp.diff(u, x) - nu*sp.diff(u, x, 2))
print("source =", src)
print(sp.ccode(src))
```

## Useful exact solutions

| Case | Checks |
|---|---|
| Uniform flow on a bad mesh | freestream preservation |
| Isentropic vortex | order of the convective scheme |
| Sod, Shu–Osher | shocks, contacts |
| Oblique shock, Prandtl–Meyer, Taylor–Maccoll cone | supersonic pressure |
| Blasius, compressible similarity | viscous terms, heating |
| Couette with heat | viscous energy terms |

## Validation

Use experiments with documented conditions and uncertainty. For high speed: NASA's Turbulence Modeling Resource, the NPARC archive, HIFiRE-1, the CUBRC LENS double cone and hollow cylinder flare, quiet-tunnel cone data. For low speed: the AIAA drag and high-lift prediction workshops, the backward-facing step.

Compare error with uncertainty: $E=S-D$ and $u_{val}=\sqrt{u_{num}^2+u_{input}^2+u_D^2}$. If $|E|<u_{val}$, the agreement is as good as you can judge. If it is larger, the model is wrong by about $E$.

> [!key]
> A result without an uncertainty is an opinion. Write "$C_D=0.0123\pm0.0002$ (grid), SST model, fully turbulent".

## Checklist for a report

- Geometry, reference area, freestream state, wall condition
- Code and version, equations, flux, limiter, order, turbulence model
- Mesh size, $y^+$, growth, pictures
- Convergence of residuals and outputs
- Three meshes with observed order and GCI
- Comparison with theory or experiment, with error bars

:::challenge python Observed order without a constant ratio
With refinement ratios $r_{21}$ and $r_{32}$ that differ, solve for $p$ by fixed-point iteration (ASME): $p=\dfrac{|\ln|e_{32}/e_{21}|+q(p)|}{\ln r_{21}}$, $q(p)=\ln\dfrac{r_{21}^p-1}{r_{32}^p-1}$, with $e_{32}=f_3-f_2$ and $e_{21}=f_2-f_1$. Assume both differences have the same sign.
---start
import math

def order(f1, f2, f3, r21, r32):
    p = 1.0
    ...
    return p
---test
f = lambda h: 2 + 0.3*h**2
assert abs(order(f(1), f(1.5), f(1.5*1.3), 1.5, 1.3) - 2) < 1e-6
f = lambda h: 1 - 0.1*h**1.4
assert abs(order(f(1), f(2), f(4), 2, 2) - 1.4) < 1e-6
print("observed order works")
---solution
import math

def order(f1, f2, f3, r21, r32):
    p, e = 1.0, abs(math.log(abs((f3 - f2)/(f2 - f1))))
    s = math.log(abs((f3 - f2)/(f2 - f1)))
    for _ in range(200):
        q = math.log((r21**p - 1)/(r32**p - 1))
        p = abs(s + q)/math.log(r21)
    return p
:::

## Check yourself

??? $f_1=10.10$, $f_2=10.40$, $f_3=11.60$ with $r=2$. What is the observed order?
= 2 ~ 1%
! $\ln(1.2/0.3)/\ln2$.

??? For the same values, what is the extrapolated answer?
= 10.0 ~ 0.1%
! $10.10+(10.10-10.40)/3$.

??? What is the fine-grid GCI in percent, with safety factor 1.25?
= 1.238 ~ 1% %
! $1.25\cdot(0.3/10.1)/3$.

??? "Our CFD agrees with the experiment within 2%, so the grid is fine enough." What is wrong with this?
& Agreement at one mesh does not show that the numerical error is small, because it can cancel a modeling or experimental error. Only refining the mesh shows the discretization error. The order is verification first, then validation.
+ Errors can cancel
+ Grid error must be shown by refinement
+ Verification comes before validation

??? Name the method: you choose a solution, compute the source term that makes it exact, and measure the order of accuracy.
~ method of manufactured solutions
~ manufactured solutions
~ MMS
~ the method of manufactured solutions
! It tests every term of a code, including ones with no known exact flow.
