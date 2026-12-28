---
title: Heat transfer and thermal stress
blurb: Conduction with finite elements, transient steps, thermal expansion, and a hot leading edge.
mins: 35
---
## Same method, other unknown

| Structures | Heat |
|---|---|
| displacement | temperature |
| strain | temperature gradient |
| stress | heat flux |
| force | heat flow |
| $K$ stiffness | $K$ conductance |
| $M$ mass | $C$ heat capacity |

$$C\dot T+KT=Q,\qquad\left(\tfrac{C}{\Delta t}+K\right)T^{n+1}=\tfrac{C}{\Delta t}T^n+Q^{n+1}$$

Convection adds $\int hN^TN\,dA$ to $K$ and $\int hT_\infty N\,dA$ to $Q$. Radiation is nonlinear.

```python run file=fin.py
import numpy as np
def fin(n, L, k, A, P, h, Tb, Tinf):
    """Cooling fin with linear elements. The tip is insulated."""
    l = L/n; K, Q = np.zeros((n + 1, n + 1)), np.zeros(n + 1)
    for e in range(n):
        K[e:e+2, e:e+2] += k*A/l*np.array([[1, -1], [-1, 1]]) + h*P*l/6*np.array([[2, 1], [1, 2]])
        Q[e:e+2] += h*P*l*Tinf/2
    T = np.empty(n + 1); T[0] = Tb
    T[1:] = np.linalg.solve(K[1:, 1:], Q[1:] - K[1:, 0]*Tb)
    return T, K[0] @ T - Q[0]                       # temperatures, heat into the base
k, h, L, w, t = 180.0, 50.0, 0.05, 0.1, 0.002
T, q = fin(10, L, k, w*t, 2*(w + t), h, 400.0, 300.0)
m = np.sqrt(h*2*(w + t)/(k*w*t))
print(f"tip {T[-1]:.2f} K (exact {300 + 100/np.cosh(m*L):.2f}), heat {q:.3f} W (exact {np.sqrt(h*2*(w+t)*k*w*t)*100*np.tanh(m*L):.3f})")
```

## Thermal stress

A bar held at both ends and heated by $\Delta T$ cannot expand:

$$\sigma=-E\alpha\Delta T$$

```python run
for name, E, a, sy in (("Al 6061-T6", 69e9, 23.6e-6, 276e6), ("Ti-6Al-4V", 114e9, 8.6e-6, 880e6), ("Inconel 718", 200e9, 13e-6, 1030e6)):
    print(f"{name:12s} {E*a*100/1e6:5.0f} MPa per 100 K,  yields after {sy/(E*a):4.0f} K (cold strength)")
```

Free to expand, there is no stress. In a plate with a **temperature gradient** through the thickness, held flat: $\sigma=\frac{E\alpha\Delta T}{2(1-\nu)}$.

In finite elements: solve temperature first, then apply $\varepsilon_{th}=\alpha(T-T_{ref})$ as a load. **Sequential** coupling is enough if deformation does not change the heat flow.

## In CalculiX

```inp file=heat.inp
*INCLUDE, INPUT=mesh.inp
*MATERIAL, NAME=INCONEL
*CONDUCTIVITY
11.4, 293.
21.3, 973.
*SPECIFIC HEAT
435.
*DENSITY
8190.
*ELASTIC
200.E9, 0.29
*EXPANSION, ZERO=293.
13.E-6
*SOLID SECTION, ELSET=EALL, MATERIAL=INCONEL
*PHYSICAL CONSTANTS, ABSOLUTE ZERO=0., STEFAN BOLTZMANN=5.670E-8
*INITIAL CONDITIONS, TYPE=TEMPERATURE
NALL, 293.
*BOUNDARY
NFIX, 1, 3
*STEP, INC=500
*COUPLED TEMPERATURE-DISPLACEMENT
0.1, 30.
*DFLUX
SHOT, S, 4.E5
*RADIATE
SHOT, RCR, 293., 0.85
*NODE FILE
U, NT
*EL FILE
S
*END STEP
```

This deck shows the keywords. Surface and set names must match your mesh, and it was not run for this lesson.

> [!aero]
> A sharp hot leading edge conducts heat away from the stagnation point. Conductivity matters as much as temperature limit. Ultra-high-temperature ceramics (ZrB₂–SiC) conduct well for a ceramic. Their weakness is thermal shock: $R=\frac{\sigma_f(1-\nu)k}{E\alpha}$.

:::challenge python Implicit time step
Write `step(C, K, T, Q, dt)`: one backward Euler step of $C\dot T+KT=Q$.
---start
import numpy as np

def step(C, K, T, Q, dt):
    ...
---test
C, K = np.diag([2.0, 1.0]), np.array([[3.0, -1], [-1, 1]])
T = np.array([1.0, 0.0]); Q = np.array([1.0, 0.0])
T1 = step(C, K, T, Q, 0.1)
assert T1 is not None and np.allclose((C/0.1 + K) @ T1, C @ T/0.1 + Q)
for _ in range(500): T = step(C, K, T, Q, 1.0)
assert np.allclose(K @ T, Q), "it must reach steady state"
print("steady state", T.round(4))
---solution
import numpy as np

def step(C, K, T, Q, dt):
    return np.linalg.solve(C/dt + K, C @ T/dt + Q)
:::

## Check yourself

??? Steel, $E=200$ GPa, $\alpha=12\times10^{-6}$/K, held rigidly and heated by 50 K. What compressive stress arises, in MPa?
= 120 ~ 1% MPa
! It does not depend on length or area.

??? A free aluminum panel, 1 m long, heats by 150 K. How much longer does it get, in mm? Use $23.6\times10^{-6}$/K.
= 3.54 ~ 1% mm
! That is why hot structures have slotted holes and sliding joints.

??? In a CalculiX deck, write the keyword line that begins the thermal expansion data with reference temperature 293.
~ *EXPANSION, ZERO=293.
~ *EXPANSION, ZERO=293
~ *EXPANSION,ZERO=293.
! Without `ZERO` the reference is 0.

??? A part has uniform temperature 500 K and no supports that block it, one material. What is the thermal stress in MPa?
= 0 ~ 0
! Stress needs constraint, a gradient, or different materials.

??? When must temperature and deformation be solved together instead of one after the other?
& When deformation changes the heat flow: contact opening and closing, large shape changes that alter radiation or aerodynamic heating, friction, or heat from rapid plastic work. Otherwise solve temperature first and use it as a load.
+ Deformation or contact changes the heat path
+ Heat created by mechanical work, or changed aerodynamic heating
