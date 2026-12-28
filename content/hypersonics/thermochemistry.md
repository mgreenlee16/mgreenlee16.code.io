---
title: High-temperature gas and nonequilibrium
blurb: Vibration, dissociation, two temperatures, reaction rates, and the models codes offer.
mins: 45
---
## Energy finds new places

$$e=\tfrac52RT+\underbrace{\frac{R\theta_v}{e^{\theta_v/T}-1}}_{\text{vibration}}+\text{chemistry}+\text{electrons}$$

with $\theta_v=3395$ K for N₂ and 2239 K for O₂.

```python run
import numpy as np
R, th = 287.05, {"N2": (0.767, 3395.0, 296.8), "O2": (0.233, 2239.0, 259.8)}
def cp(T):
    c = 3.5*R
    for y, t, r in th.values():
        x = t/T
        c += y*r*x*x*np.exp(x)/np.expm1(x)**2
    return c
for T in (300, 600, 1000, 2000):
    c = cp(T); print(f"{T:5d} K  cp {c:6.0f} J/kgK  gamma {c/(c - R):.3f}")
```

## How wrong is a perfect gas?

A normal shock at Mach 15, 250 K and 1 kPa: perfect gas against chemical equilibrium, computed with Cantera's NASA-9 air model.

```python check file=eqshock.py
import cantera as ct
import numpy as np

gas = ct.Solution("airNASA9.yaml")
air = "N2:0.79, O2:0.21"
gas.TPX = 250.0, 1000.0, air
r1, h1, p1 = gas.density, gas.enthalpy_mass, gas.P
u1 = 15*(1.4*ct.gas_constant/gas.mean_molecular_weight*250)**0.5
eps = 0.1                                          # rho1 / rho2, solved by iteration
for _ in range(100):
    p2 = p1 + r1*u1**2*(1 - eps)
    h2 = h1 + 0.5*u1**2*(1 - eps**2)
    gas.HP = h2, p2
    gas.equilibrate("HP")
    new = r1/gas.density
    if abs(new - eps) < 1e-10: break
    eps = new
print(f"perfect gas: T2 = {250*(7*225 - 1)*(225 + 5)/(36*225):6.0f} K, density ratio {6*225/230:.2f}")
print(f"equilibrium: T2 = {gas.T:6.0f} K, density ratio {1/eps:.2f}")
print({s: round(float(gas[s].X[0]), 3) for s in ("N2", "O2", "N", "O", "NO")})
```

Pressure hardly changes. Temperature is about half, and density about double, so the shock moves closer to the body.

## Equilibrium, frozen, or in between?

Damköhler number: $Da=\dfrac{\text{flow time}}{\text{reaction time}}$.

- $Da\gg1$: **equilibrium**. Low altitude, large bodies.
- $Da\ll1$: **frozen**. High altitude, small models, nozzle expansions.
- $Da\approx1$: **finite rate**. You must solve species equations.

Two-body reactions scale with $\rho L$ (**binary scaling**), so a small model at higher density can reproduce a large vehicle.

:::lab relaxation

## Two temperatures

Behind a shock, translation and rotation adjust within a few collisions, and vibration needs thousands. **Park's model** uses $T_{tr}$ and $T_{ve}$. Landau–Teller relaxation:

$$\frac{de_v}{dt}=\frac{e_v^*(T)-e_v}{\tau},\qquad p\,\tau=\exp\left[A\left(T^{-1/3}-0.015\mu^{1/4}\right)-18.42\right]\text{ atm·s},\quad A=1.16\times10^{-3}\mu^{1/2}\theta_v^{4/3}$$

(Millikan and White). Dissociation in Park's model is controlled by $T_a=\sqrt{T_{tr}T_{ve}}$.

```python run
import numpy as np
def tau_mw(T, p, th=3395.0, m=14.0):
    """Millikan-White relaxation time in s. p in Pa, reduced mass m in g/mol."""
    A = 1.16e-3*m**0.5*th**(4/3)
    return np.exp(A*(T**(-1/3) - 0.015*m**0.25) - 18.42)/(p/101325)
for T in (2000, 5000, 10000):
    print(f"N2 at {T:5d} K, 0.1 atm: {tau_mw(T, 10132.5)*1e6:9.3g} us")
```

## Reactions

Five-species air: N₂, O₂, NO, N, O, with 17 reactions. Rates have the form $k_f=CT^ne^{-\theta/T}$. The system is **stiff**: use implicit chemistry. Above about 9,000 K add ions and electrons (7 or 11 species).

**Walls**: a *non-catalytic* wall lets atoms go by. A *fully catalytic* wall makes them recombine, and their energy heats the wall. Heating can differ by a factor of two.

| Library | Used with |
|---|---|
| Cantera | Python, equilibrium, kinetics, 0-D and 1-D |
| Mutation++ | SU2-NEMO, plasma, transport |
| NASA CEA | equilibrium, rockets |
| Gas models of Eilmer, DPLR, LAURA, US3D | built in |

## Check yourself

??? What is the characteristic vibrational temperature of O₂ in K?
= 2239 ~ 2% K
! Vibration contributes noticeably from about a third of that.

??? In Park's two-temperature model, $T_{tr}=9000$ K and $T_{ve}=4000$ K. What temperature controls dissociation, in K?
= 6000 ~ 1% K
! The geometric mean.

??? With Cantera, write the call that brings `gas` to chemical equilibrium at constant enthalpy and pressure.
~ gas.equilibrate("HP")
~ gas.equilibrate('HP')
! `"TP"` keeps temperature and pressure.

??? With Cantera, set `gas` to 3000 K, 10,000 Pa and the composition string `air`.
~ gas.TPX = 3000, 1e4, air
~ gas.TPX = 3000, 10000, air
~ gas.TPX = 3000.0, 1e4, air
~ gas.TPX = 3000.0, 10000.0, air
! Use `TPY` for mass fractions.

??? A nozzle flow expands so quickly that the composition of the reservoir is kept. What is this flow called?
~ frozen
~ chemically frozen
~ frozen flow
! In shock tunnels, vibration often freezes too, so the free stream is not in equilibrium.

??? Does your Mach 6 cold-tunnel cone need any of this? Justify with numbers.
& No. The highest temperature is the stagnation temperature of about 430 K. Vibration of oxygen starts to matter near 800 K, and dissociation above 2000 K. At 430 K the change of specific heat is below 2%, so a calorically perfect gas is accurate. The low static temperature near 50 K matters more, for the viscosity law.
+ Highest temperature is about the stagnation temperature
+ Far below the vibration threshold
+ Low-temperature viscosity deserves attention instead
