---
title: Heat flux
blurb: Stagnation-point and flat-plate formulas, what heating depends on, and how to get it right in CFD.
mins: 45
---
## The hardest number

Pressure comes out right almost by itself. Heating needs the slope of temperature in a layer a fraction of a millimeter thick, and that slope is sensitive to everything.

$$q_w=k\left.\frac{\partial T}{\partial y}\right|_w,\qquad St=\frac{q_w}{\rho_eu_e(h_{aw}-h_w)}$$

## Stagnation point

**Sutton–Graves**, for a cold wall on Earth, with SI units:

$$q_s=1.7415\times10^{-4}\sqrt{\frac{\rho_\infty}{R_n}}\;V^3$$

Heating falls with $1/\sqrt{R_n}$: that is why entry vehicles are blunt. **Fay–Riddell** includes wall temperature and composition. For a perfect gas:

$$q_s=0.763\,Pr^{-0.6}(\rho_e\mu_e)^{0.4}(\rho_w\mu_w)^{0.1}\sqrt{\frac{du_e}{dx}}\,c_p(T_0-T_w),\qquad \frac{du_e}{dx}=\frac1{R_n}\sqrt{\frac{2(p_e-p_\infty)}{\rho_e}}$$

```python run
import math
R, cp = 287.05, 1004.7
mu = lambda T: 1.458e-6*T**1.5/(T + 110.4)
def fay_riddell(M, p0, T0, Tw, Rn):
    T = T0/(1 + 0.2*M*M); p = p0/(1 + 0.2*M*M)**3.5
    pe = p*(1.2*M*M)**3.5*(6/(7*M*M - 1))**2.5          # Rayleigh pitot
    re, rw = pe/(R*T0), pe/(R*Tw)
    K = math.sqrt(2*(pe - p)/re)/Rn
    return 0.763*0.72**-0.6*(re*mu(T0))**0.4*(rw*mu(Tw))**0.1*math.sqrt(K)*cp*(T0 - Tw)
q = fay_riddell(6, 1.0e6, 430, 300, 0.005)
print(f"Mach 6 tunnel, 5 mm nose: {q/1e3:.1f} kW/m2")
rho, V = 0.0184, 3000
for Rn in (0.01, 0.1, 1.0):
    print(f"30 km, 3 km/s, nose {Rn:4} m: {1.7415e-4*math.sqrt(rho/Rn)*V**3/1e4:7.0f} W/cm2")
```

## Flat plates and cones

**Reference temperature** (Eckert), laminar:

$$\frac{T^*}{T_e}=0.5+0.5\frac{T_w}{T_e}+0.22\,r\,\frac{\gamma-1}{2}M_e^2,\qquad c_f=\frac{0.664}{\sqrt{Re_x^*}}\frac{\rho^*}{\rho_e},\qquad St=\frac{c_f}{2}Pr^{-2/3}$$

For a sharp **cone**, laminar heating is $\sqrt3$ times the plate at the same local conditions and distance. For turbulent flow use about 1.1 to 1.18 and van Driest II.

```python run
import math
mu = lambda T: 1.458e-6*T**1.5/(T + 110.4)
def plate_heating(Me, Te, pe, Tw, x, cone=False):
    r = 0.72**0.5
    Taw = Te*(1 + r*0.2*Me*Me)
    Ts = Te*(0.5 + 0.5*Tw/Te + 0.22*r*0.2*Me*Me)
    ue, re, rs = Me*math.sqrt(1.4*287.05*Te), pe/(287.05*Te), pe/(287.05*Ts)
    cf = 0.664/math.sqrt(rs*ue*x/mu(Ts))*rs/re*(math.sqrt(3) if cone else 1)
    return cf/2*0.72**(-2/3)*re*ue*1004.7*(Taw - Tw)
for x in (0.1, 0.2, 0.4):
    print(f"x = {x} m: {plate_heating(5.5, 60, 1000, 300, x, True):6.0f} W/m2")
```

## In CFD

> [!key]
> 1. First cell: wall $y^+\le0.3$ or cell Reynolds number $\rho_wa_w\Delta y/\mu_w\le1$.
> 2. At least 30 to 50 points in the boundary layer, growth below 1.15.
> 3. Low-dissipation flux in the layer, no limiter activity there.
> 4. Converge heating itself. It lags behind pressure.
> 5. Three meshes, changing the wall spacing separately too.
> 6. State $T_w$, transport model, $Pr$, laminar or turbulent.

:::lab yplus

Differences that are not errors: Sutherland against kinetic theory viscosity (1 to 5%), catalytic against non-catalytic wall (up to a factor of 2 in dissociated flow), and turbulence models (10 to 30%).

:::challenge python Which nose radius?
With Sutton–Graves, write `nose_radius(qmax, rho, V)`: the smallest nose radius in meters that keeps stagnation heating at or below `qmax` (W/m²).
---start
def nose_radius(qmax, rho, V):
    ...
---test
Rn = nose_radius(1e6, 0.0184, 2000.0)
q = 1.7415e-4*(0.0184/Rn)**0.5*2000.0**3
assert abs(q - 1e6) < 1e-3, q
assert abs(nose_radius(2e6, 0.0184, 2000.0)/Rn - 0.25) < 1e-12, "twice the limit, a quarter of the radius"
print(f"{Rn*1000:.1f} mm")
---solution
def nose_radius(qmax, rho, V):
    return rho*(1.7415e-4*V**3/qmax)**2
:::

## Check yourself

??? The nose radius grows from 2 cm to 8 cm. By what factor does the stagnation heating change?
= 0.5 ~ 0
! $1/\sqrt4$.

??? Speed rises by 10% at the same density. By how many percent does Sutton–Graves heating rise?
= 33.1 ~ 1% %
! $1.1^3$.

??? Laminar plate heating is 2 kW/m² at $x=0.1$ m. What is it at 0.4 m with the same edge flow, in kW/m²?
= 1 ~ 0
! It falls with $1/\sqrt x$.

??? By what factor is laminar heating on a sharp cone larger than on a plate at the same $x$ and edge conditions?
= 1.732 ~ 0.1%
! The layer is spread around a growing circumference and stays thinner.

??? Write a Python expression for the wall heat flux into the wall from `k`, wall temperature `Tw`, and the first cell center temperature `T1` at distance `y1` (first order).
~ k*(T1 - Tw)/y1
~ k * (T1 - Tw) / y1
! Good solvers use more points or the exact viscous flux of the scheme.

??? You halve only the wall spacing, and heating goes up 12%. What does this say, and what next?
& The first mesh did not resolve the thermal gradient at the wall, so the earlier value cannot be trusted. Halve the spacing again, and check that the number of points and the growth ratio in the layer are good too. Continue until the change is below the accuracy you need, then do the full refinement study.
+ Wall spacing was not fine enough
+ Refine again until the change is small
