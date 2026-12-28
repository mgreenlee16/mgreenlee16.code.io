---
title: What changes at high Mach number
blurb: Thin shock layers, hot boundary layers, entropy layers and real gas, with numbers you can compute.
mins: 35
---
## The checklist

"Hypersonic" is not a line at Mach 5. It is the range where several effects grow until you cannot ignore them:

| Effect | What it does | What your code needs |
|---|---|---|
| Thin shock layer | shock lies close to the body | mesh aligned with the shock |
| Viscous interaction | thick boundary layer pushes the flow outward | Navier–Stokes, not Euler plus boundary layer |
| Entropy layer | blunt tips leave hot, slow gas along the wall | fine mesh far behind the nose |
| High temperature | vibration, dissociation, ionization | gas models |
| Low density | slip, then no continuum | slip conditions or DSMC |
| Heating | often sizes the vehicle | wall mesh, low-dissipation flux |

## Temperatures

$$\frac{T_0}{T_\infty}=1+\frac{\gamma-1}{2}M^2$$

```python run
def atmosphere(h):
    """1976 standard atmosphere to 47 km: T in K, p in Pa."""
    layers = ((0, 288.15, -6.5e-3), (11e3, 216.65, 0), (20e3, 216.65, 1e-3), (32e3, 228.65, 2.8e-3), (47e3, 270.65, 0))
    import math
    p, R, g = 101325.0, 287.053, 9.80665
    for (hb, Tb, L), (ht, *_) in zip(layers, layers[1:]):
        z = min(h, ht)
        T = Tb + L*(z - hb)
        p *= math.exp(-g*(z - hb)/(R*Tb)) if L == 0 else (T/Tb)**(-g/(R*L))
        if h <= ht:
            return T, p
for M in (3, 6, 10, 15):
    T, p = atmosphere(30e3)
    T0 = T*(1 + 0.2*M*M)
    print(f"Mach {M:2d} at 30 km: T {T:.0f} K, T0 {T0:6.0f} K (perfect gas), speed {M*(1.4*287.05*T)**0.5:5.0f} m/s")
```

A perfect gas overpredicts these from about 800 K up, because energy goes into vibration (from ~800 K), O₂ dissociation (~2,500 K), N₂ dissociation (~4,000 K) and ionization (~9,000 K). The limits move with pressure.

| $T_0$ | Example | Gas model |
|---|---|---|
| below 800 K | cold tunnels up to Mach 7 | $\gamma=1.4$ |
| 800–2000 K | Mach 5 to 7 flight | $c_p(T)$ |
| 2000–6000 K | Mach 8 to 15 flight, shock tunnels | reactions |
| above | entry | reactions, two temperatures, radiation |

## Mach number independence

As $M\to\infty$, shock angle, pressure coefficient and shape of the flow stop changing. Density cannot rise by more than $\frac{\gamma+1}{\gamma-1}=6$. So $C_p$ and $C_D$ hardly change above Mach 8 or so for blunt bodies.

**Modified Newtonian**: $C_p=C_{p,max}\sin^2\theta$ on faces that see the flow, and 0 in the shadow.

```python run
import numpy as np
def cpmax(M, g=1.4):
    p02 = ((g + 1)**2*M*M/(4*g*M*M - 2*(g - 1)))**(g/(g - 1))*(1 - g + 2*g*M*M)/(g + 1)
    return 2/(g*M*M)*(p02 - 1)
for M in (3, 6, 10, 20):
    print(M, "Cpmax", round(cpmax(M), 3), " sphere drag", round(cpmax(M)/2, 3))
```

Measured sphere drag at high Mach number is about 0.92.

## Viscous interaction

$$\bar\chi=\frac{M^3}{\sqrt{Re_x}}\sqrt{C},\qquad C=\frac{\mu_wT_\infty}{\mu_\infty T_w}$$

Below 1, weak: the displacement effect is small. Above about 3, strong: near a sharp leading edge the pressure can be several times the inviscid value. The boundary layer thickens like $\delta\sim M^2/\sqrt{Re}$.

> [!aero]
> A Mach 6 quiet tunnel runs near $T_0=430$ K, so the free stream is at only 52 K. The gas behaves as a perfect gas with $\gamma=1.4$, but Sutherland's law is at its limit: below about 110 K, stability codes use a corrected law, such as Keyes or a linear one. State which one you use.

:::challenge python Newtonian cone
Write `cone_cd(theta_deg, M)`: the drag coefficient (base area reference) of a sharp cone at zero angle of attack from modified Newtonian theory with the straight-Newton value $C_{p,max}=2$: $C_D=2\sin^2\theta_c$. Then return also the inviscid drag in newtons at `q` Pa for base radius `r`: a tuple `(cd, D)`.
---start
import math

def cone_drag(theta_deg, q, r):
    ...
---test
cd, D = cone_drag(7.0, 20000.0, 0.05)
assert abs(cd - 0.029704) < 1e-5, cd
assert abs(D - cd*20000*math.pi*0.0025) < 1e-9
print(f"Cd {cd:.4f}, drag {D:.2f} N")
---solution
import math

def cone_drag(theta_deg, q, r):
    cd = 2*math.sin(math.radians(theta_deg))**2
    return cd, cd*q*math.pi*r*r
:::

## Check yourself

??? $M=8$, $T_\infty=226$ K, perfect gas. What is $T_0$ in K?
= 3119 ~ 1% K
! With vibration and dissociation the real value is several hundred kelvin lower.

??? What is the largest density ratio across a normal shock for $\gamma=1.4$?
= 6 ~ 0
! With dissociation it can pass 10, which moves the shock closer to the body.

??? $C_{p,max}=1.82$. What $C_p$ does modified Newtonian theory give on a surface inclined at 30° to the flow?
= 0.455 ~ 1%
! $1.82\sin^230°$.

??? $M=10$, $Re_x=10^6$, $C=0.8$. What is $\bar\chi$?
= 0.894 ~ 1%
! Weak interaction.

??? Why can a Mach 6 cold tunnel match Mach and Reynolds number and still differ from flight?
& The total enthalpy is much lower, so there is no vibrational excitation or chemistry, and the ratio of wall to recovery temperature is higher than in flight. This changes boundary-layer thickness, heating and the growth of instabilities. Freestream noise may differ as well, except in a quiet tunnel.
+ Enthalpy and real-gas effects are not matched
+ Wall temperature ratio differs
+ Freestream disturbance level differs
