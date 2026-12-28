---
title: Fluent for supersonic and hypersonic flow
blurb: Two cases you can check by hand, Ansys' own hypersonic settings, start-up, heating, and the capsule tutorial.
mins: 50
verify: docs
---
> [!warn]
> Not run here. The settings are those Ansys publishes in its hypersonic best practices and its reentry tutorial. The numbers to compare with are calculated on this page, so you can check those now.

## Start with cases you can check

Ansys publishes a **verification manual**: small cases with ready case files and a target value. Three of them are ideal for a first supersonic run, because you can calculate the answer yourself:

| Case | Flow | Compare |
|---|---|---|
| VMFL045 | Mach 2.5 over a 15° ramp, 289 K | oblique shock |
| VMFL051 | Mach 2.5 around a 15° corner, 300 K | expansion fan. Target Mach number 3.237 |
| VMFL046 | nozzle with a normal shock, area ratio 3 | nozzle theory |

```python run file=targets.py
import numpy as np
from scipy.optimize import brentq
g = 1.4
def shock_angle(M, theta):
    f = lambda b: np.arctan(2/np.tan(b)*(M**2*np.sin(b)**2 - 1)/(M**2*(g + np.cos(2*b)) + 2)) - theta
    return brentq(f, np.arcsin(1/M) + 1e-9, np.radians(64))
M, th = 2.5, np.radians(15)
b = shock_angle(M, th); Mn = M*np.sin(b)
M2 = np.sqrt((1 + 0.2*Mn**2)/(g*Mn**2 - 0.2))/np.sin(b - th)
print(f"VMFL045  shock angle {np.degrees(b):.2f} deg, p2/p1 = {1 + 2*g/(g+1)*(Mn**2 - 1):.3f}, M2 = {M2:.3f}")
nu = lambda M: np.sqrt(6)*np.arctan(np.sqrt((M*M - 1)/6)) - np.arctan(np.sqrt(M*M - 1))
M3 = brentq(lambda m: nu(m) - nu(M) - th, M, 10)
print(f"VMFL051  Mach after the corner {M3:.3f}")
```

The second line gives Ansys' target. Fluent's own published result is 3.2316, about 0.2% low.

> [!check]
> [Fluid Dynamics Verification Manual](https://ansyshelp.ansys.com/public/Views/Secured/corp/v261/en/pdf/Ansys_Fluid_Dynamics_Verification_Manual.pdf): search for VMFL045 and VMFL051. It links to the project files, which need a Fluent license to run.

## Choose the gas model by temperature

Ansys' advice depends on how hot the gas gets:

| Highest temperature | Energy | Gas |
|---|---|---|
| below 1,000 K | one temperature | air without reactions, $c_p$ from NASA 9-coefficient polynomials, viscosity and conductivity from kinetic theory |
| 1,000 to 10,000 K | two temperatures | `air-5species-park93`, volumetric reactions |
| above 10,000 K | two temperatures | `air-11species-park93` or `air-11species-gupta` |

"Two temperatures" means that translation and rotation share one temperature, and vibration and electrons another.

```python run
# first guess: total temperature with constant cp. The real gas is cooler where it dissociates
for name, M, T in (("cold tunnel", 6, 55), ("flight", 6, 225), ("capsule tutorial", 17, 250)):
    print(f"{name:17s} Mach {M:2d}: T0 = {T*(1 + 0.2*M*M):6.0f} K")
```

> [!check]
> [Hypersonic best practices](https://ansyshelp.ansys.com/public/Views/Secured/corp/v261/en/flu_ug/flu_ug_hsn_best_practice.html) has the temperature ranges and the material names.

## Solver settings

From the same guide:

- **Density-based, implicit.**
- Turn on **High-Speed Numerics**.
- **Green–Gauss node-based** gradients on unstructured or skewed meshes.
- For reacting flow, the chemistry solver **None – Direct Source**.
- Look at the **solution limits**. The default upper limit for static temperature is **5,000 K**, which cuts off real temperatures in entry flow. The lower limit is 1 K.
- Operating pressure 0.

**Flux.** Roe-FDS is the default and is recommended for most cases. AUSM resolves contacts and shocks exactly and is less prone to the **carbuncle**, a false bulge in a strong bow shock.

> [!check]
> [Best practices](https://ansyshelp.ansys.com/public/Views/Secured/corp/v261/en/flu_ug/flu_ug_hsn_best_practice.html), [solution limits](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/flu_ug_sec_solve_limit.html), [flux types](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/flu_ug_sec_change_courant_1.html). The carbuncle appears in this site's own test in [Capturing strong shocks](@hypersonics/shock-capturing).

## Getting it started

A uniform start at high Mach number is a violent beginning. **FMG** (full multigrid) first solves an inviscid flow on coarse levels:

1. Standard initialization from the farfield.
2. FMG: 5 levels by default, 3 or 4 for meshes under 100,000 cells. Its Courant number is 0.75 by default. For hypersonic flow use 0.5 or 0.25.
3. Look at the field before you go on.
4. Iterate. If it diverges, in this order:

| Change | From | To |
|---|---|---|
| Courant number | 5 | 1 |
| Positivity rate limit | 0.2 | 0.1 or 0.05 |
| High Order Term Relaxation | off | on |
| Order | second | first, then second again |

```scheme
/solve/initialize/set-fmg-initialization
/solve/initialize/fmg-initialization yes
```

> [!check]
> [Best practices](https://ansyshelp.ansys.com/public/Views/Secured/corp/v261/en/flu_ug/flu_ug_hsn_best_practice.html) for steps 1 to 4, and [FMG initialization](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/flu_ug/flu_ug_sec_fmg_multigrid.html) for how it works.

## Heating

- Aim for $y^+$ of about 1, and 10 to 20 cells across the boundary layer.
- Fluent counts heat **out of** the domain as negative. A wall that is being heated by the flow shows a negative heat flux.
- The *surface heat transfer coefficient* divides by the difference between wall temperature and **one constant reference temperature**, set under Reference Values. At high speed the driving temperature is the adiabatic wall temperature, not the freestream:

```python run
# the same heat flux into the wall, two reference temperatures
M, T, Tw, q = 6, 220.0, 300.0, 5.0e4
Taw = T*(1 + 0.88*0.2*M*M)
for name, ref in (("freestream", T), ("adiabatic wall", Taw)):
    print(f"{name:15s} T_ref {ref:6.0f} K   h = {q/(ref - Tw):8.1f} W/m2K")
```

With the freestream temperature the coefficient is negative, which makes no physical sense. Report the heat flux in W/m², or set the reference temperature yourself and say so.

> [!check]
> [Field variable definitions](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/flu_ug_fvdefs.html): look up "Surface Heat Transfer Coef." and "Total Surface Heat Flux". Compare your first heating result with [a similarity solution](@hypersonics/heat-flux).

## Adaption

Refining the mesh at the shock is built in: under the predefined **Aerodynamics** criteria, choose Shock Indicator, density-based. Start with a **maximum refinement level of 2**.

```scheme
/mesh/adapt/predefined-criteria/aerodynamics/shock-indicator/density-based
```

> [!check]
> [Adapting the mesh](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/flu_ug/flu_ug_adapt_refine-coarsen.html).

## Practice: the reentry capsule tutorial

This is Ansys' complete hypersonic example, with files (`reentry_capsule.zip`). It needs a license for the extra high-speed features. The case:

| Quantity | Value |
|---|---|
| Mach number, angle of attack | 17, −25° |
| Pressure, temperature | 25 Pa, 250 K, about 50 km altitude |
| Wall | 1,500 K |
| Mesh | 30 layers, first height 0.001 (in the tutorial's length unit), polyhedra |
| Flux | AUSM, second order for the flow, first order for turbulence |
| Upper temperature limit | raised to 20,000 K |
| FMG | 3 levels, Courant number 0.25 |
| Iterations | 500 |

Before you run it, calculate what you can:

```python run file=capsule.py
import math
g, M, p, T = 1.4, 17.0, 25.0, 250.0
a = math.radians(25)
pitot = (((g+1)*M)**2/(4*g*M*M - 2*(g-1)))**(g/(g-1))*(1 - g + 2*g*M*M)/(g+1)
print(f"speed {M*math.sqrt(g*287.05*T):.0f} m/s")
print(f"stagnation pressure, ideal gas: {pitot*p:.0f} Pa")
rho, V = p/(287.05*T), M*math.sqrt(g*287.05*T)
for ratio in (6, 10, 14):                            # density ratio across the shock
    print(f"  density ratio {ratio:2d}: {p + rho*V*V*(1 - 0.5/ratio):.0f} Pa")
print(f"force directions: ({math.cos(a):.7f}, {-math.sin(a):.7f}) and ({math.sin(a):.7f}, {math.cos(a):.7f})")
```

The last line gives the force vectors the tutorial asks you to type for drag and lift. The lines in between show why stagnation pressure is a good check: chemistry raises the density ratio across the shock from 6 to perhaps 10 or more, but the pressure changes by only a few percent. A solution far from this range has a setup error.

> [!check]
> [Modeling Hypersonic Flow](https://ansyshelp.ansys.com/public/Views/Secured/corp/v261/en/flu_tg/flu_tg_reentry_capsule.html): every setting in the table is there. The pressure formula is momentum across the shock, then slow flow behind it: $p_0\approx p_1+\rho_1V^2\left(1-\frac{1}{2}\frac{\rho_1}{\rho_2}\right)$.

## Check yourself

??? Which solver type does Ansys recommend for hypersonic flow in Fluent?
~ density-based implicit
~ density-based
~ density based
~ density-based, implicit
! With High-Speed Numerics turned on.

??? Write the text command that runs full multigrid initialization, answering yes.
~ /solve/initialize/fmg-initialization yes
~ solve/initialize/fmg-initialization yes
! Run a standard initialization first.

??? Mach 2.5 flow turns around a convex 15° corner. What is the Mach number afterwards?
= 3.237 ~ 0.5%
! Ansys' target for VMFL051. $\nu(3.237)=\nu(2.5)+15°$.

??? What is Fluent's default upper limit for static temperature, in K?
= 5000 ~ 0 K
! Raise it for entry flow. The capsule tutorial uses 20,000 K.

??? The gas reaches 4,000 K. Which material name does Ansys suggest?
~ air-5species-park93
! With the two-temperature model and volumetric reactions.

??? $M=7$, $T_\infty=230$ K, turbulent recovery factor 0.89. What is the adiabatic wall temperature, in K?
= 2236 ~ 1% K
! $230(1+0.89\cdot9.8)$.

??? A hypersonic run diverges at Courant number 5. Which value do you try next?
= 1 ~ 0
! Then lower the positivity rate limit.

??? The drag direction for $\alpha=-25°$: what is its $y$ component?
= -0.4226 ~ 0.5%
! $\sin(-25°)$.

??? Fluent keeps printing that the temperature is limited in 200 cells after 3,000 iterations. What does it mean, and what do you do?
& The solution in these cells has hit one of the solution limits, so the result there is set by the limit and not by the equations. First check whether the limit itself is wrong, such as 5,000 K in entry flow. If it is not, find the cells, look at the mesh there, lower the Courant number, and accept the solution only when no cells are limited.
+ The limit, not physics, sets the value there
+ Check whether the limit is too low for this flow
+ Otherwise locate the cells and fix mesh or numerics
