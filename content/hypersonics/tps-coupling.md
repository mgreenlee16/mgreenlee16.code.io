---
title: Thermal protection and coupling
blurb: Wall temperature in flight, heat conduction into the structure, ablation, and coupling CFD to a solid.
mins: 40
---
## The wall decides part of the flow

Heating depends on wall temperature, and wall temperature depends on heating. Three levels:

1. **Fixed wall**: cold wall 300 K. Simple, highest heating.
2. **Radiation equilibrium**: $q_{conv}=\varepsilon\sigma T_w^4$. Good for insulated surfaces after some seconds.
3. **Conjugate**: solve conduction in the solid together with the flow.

$$q_{conv}(T_w)=\underbrace{\varepsilon\sigma T_w^4}_{\text{radiated}}+\underbrace{-k_s\frac{\partial T}{\partial n}}_{\text{into the solid}}+\underbrace{\dot m\,\Delta h}_{\text{ablation}}$$

## A one-dimensional wall

Implicit conduction in a slab, heated on one side with radiation, insulated at the back:

```python run fig file=wall.py
import numpy as np
import matplotlib.pyplot as plt
from scipy.linalg import solve_banded

def heat_up(L, k, rho, c, h, Taw, t_end, n=60, dt=0.05, eps=0.85, T0=300.0):
    dx, T = L/n, np.full(n + 1, T0)
    cap = rho*c*dx*np.r_[0.5, np.ones(n - 1), 0.5]/dt       # half cells at both ends
    hist = []
    for step in range(int(t_end/dt)):
        for it in range(3):                                 # Newton for the T^4 term
            Tw = T[0] if it == 0 else X[0]
            hr = 4*eps*5.670374e-8*Tw**3
            main = cap + k/dx*np.r_[1, 2*np.ones(n - 1), 1]
            main[0] += h + hr
            rhs = cap*T
            rhs[0] += h*Taw + 3*eps*5.670374e-8*Tw**4
            X = solve_banded((1, 1), np.array([np.r_[0, -k/dx*np.ones(n)], main, np.r_[-k/dx*np.ones(n), 0]]), rhs)
        T = X
        hist.append((T[0], T[-1]))
    return np.array(hist), T

for name, k, rho, c in (("nickel alloy, 3 mm", 20.0, 8200.0, 500.0), ("ceramic tile, 30 mm", 0.08, 144.0, 1000.0)):
    L = 0.003 if "3 mm" in name else 0.03
    H, T = heat_up(L, k, rho, c, h=60.0, Taw=2200.0, t_end=120)
    plt.plot(np.arange(len(H))*0.05, H[:, 0], label=name + ", hot side")
    plt.plot(np.arange(len(H))*0.05, H[:, 1], "--", label=name + ", back")
    print(f"{name}: hot side {H[-1, 0]:.0f} K, back {H[-1, 1]:.0f} K after 2 min")
plt.xlabel("time, s"); plt.ylabel("K"); plt.legend(); plt.show()
```

The tile's surface reaches radiation equilibrium at once and keeps the inside cool. The metal heats through.

## Useful numbers

- Diffusion time $t\approx L^2/\alpha$, $\alpha=k/\rho c$. Aluminum 5 mm: 0.3 s. Tile 30 mm: 1600 s.
- **Biot number** $Bi=hL/k$. Below 0.1 the part has one temperature (lumped).
- **Thin-skin** and **semi-infinite** models turn measured temperatures into heat flux: $q=\sqrt{k\rho c}\,\frac{1}{\sqrt\pi}\int\frac{dT/d\tau}{\sqrt{t-\tau}}d\tau$ (Cook–Felderman). IR thermography and temperature-sensitive paint use this.

:::challenge python Cook–Felderman heat flux
For a semi-infinite wall write `cook_felderman(t, T, krc)`: heat flux at the last time from equally or unequally spaced samples, with `krc` = $\sqrt{k\rho c}$:

$$q_n=\frac{2\sqrt{k\rho c}}{\sqrt\pi}\sum_{i=1}^{n}\frac{T_i-T_{i-1}}{\sqrt{t_n-t_i}+\sqrt{t_n-t_{i-1}}}$$
---start
import numpy as np

def cook_felderman(t, T, krc):
    ...
---test
# constant flux q gives T = T0 + 2 q sqrt(t/pi) / krc
t = np.linspace(0, 2, 2001); krc, q = 540.0, 2.0e4
T = 300 + 2*q*np.sqrt(t/np.pi)/krc
r = cook_felderman(t, T, krc)
assert r is not None and abs(r/q - 1) < 0.01, r
print("recovered", round(r), "W/m2")
---solution
import numpy as np

def cook_felderman(t, T, krc):
    r = np.sqrt(t[-1] - t)
    return 2*krc/np.sqrt(np.pi)*np.sum(np.diff(T)/(r[1:] + r[:-1]))
:::

## Coupling codes

**Loose** coupling: CFD gives $q$ and $h$ to the solid, the solid gives $T_w$ back, every so many steps. Pass $h$ and $T_{aw}$, not only $q$: it is far more stable. **preCICE** is an open library that couples OpenFOAM, SU2, CalculiX, FEniCS and others. In OpenFOAM alone, `chtMultiRegionFoam` does fluid and solid.

Ablation codes: FIAT and CHAR (NASA), PATO (open, OpenFOAM-based), CMA.

## Check yourself

??? Radiation-equilibrium wall temperature for 200 kW/m² and emissivity 0.85, in K?
= 1427 ~ 1% K
! $(q/\varepsilon\sigma)^{1/4}$.

??? A steel skin, 2 mm thick, $k=16$ W/m·K, sees $h=80$ W/m²K. What is the Biot number?
= 0.01 ~ 1%
! One temperature through the thickness is a good model.

??? $\alpha=1\times10^{-5}$ m²/s, $L=4$ mm. What is the diffusion time $L^2/\alpha$ in s?
= 1.6 ~ 1% s
! A test shorter than this can use the semi-infinite model near the surface.

??? Which SciPy function solves the tridiagonal system in this lesson? Write its name.
~ solve_banded
~ scipy.linalg.solve_banded
! The first argument `(1, 1)` gives the number of lower and upper diagonals.

??? Why pass $h$ and $T_{aw}$ from CFD to the thermal model rather than the heat flux $q$ alone?
& The heat flux falls as the wall gets hotter. If $q$ is held fixed during the solid's step, the wall temperature overshoots, and the next flow solution gives too little flux, which makes the exchange oscillate. With $q=h(T_{aw}-T_w)$ the solid sees the feedback at once, so the coupling is stable with larger steps.
+ Flux depends on wall temperature
+ Fixed flux causes overshoot or oscillation
+ $h$ and $T_{aw}$ change slowly
