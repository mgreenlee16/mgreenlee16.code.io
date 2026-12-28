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

A nickel plate, 40 × 40 × 5 mm, starts at 293 K. Its top gets 400 kW/m² for 30 s and radiates. The bottom is held in place and insulated. This script writes the mesh and the sets:

```python file=mesh.py
# a plate 40 x 40 x 5 mm, heated on the top face, held at the bottom
nx, ny, nz = 8, 8, 4
X, Y, Z = 0.040, 0.040, 0.005
node = lambda i, j, k: 1 + i + (nx + 1)*(j + (ny + 1)*k)
elem = lambda i, j, k: 1 + i + nx*(j + ny*k)
with open("mesh.inp", "w") as f:
    f.write("*NODE, NSET=NALL\n")
    for k in range(nz + 1):
        for j in range(ny + 1):
            for i in range(nx + 1):
                f.write(f"{node(i, j, k)}, {X*i/nx:.6f}, {Y*j/ny:.6f}, {Z*k/nz:.6f}\n")
    f.write("*ELEMENT, TYPE=C3D8, ELSET=EALL\n")
    for k in range(nz):
        for j in range(ny):
            for i in range(nx):
                a = [node(i, j, k), node(i+1, j, k), node(i+1, j+1, k), node(i, j+1, k)]
                f.write(", ".join(map(str, [elem(i, j, k)] + a + [n + (nx+1)*(ny+1) for n in a])) + "\n")
    f.write("*NSET, NSET=NFIX\n" + "".join(f"{node(i, j, 0)},\n" for j in range(ny+1) for i in range(nx+1)))
    f.write("*NSET, NSET=NTOP\n" + "".join(f"{node(i, j, nz)},\n" for j in range(ny+1) for i in range(nx+1)))
    f.write("*ELSET, ELSET=ETOP\n" + "".join(f"{elem(i, j, nz-1)},\n" for j in range(ny) for i in range(nx)))
```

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
ETOP, S2, 4.E5
*RADIATE
ETOP, R2, 293., 0.85
*NODE PRINT, NSET=NTOP
NT
*NODE FILE
U, NT
*EL FILE
S
*END STEP
```

```bash
python mesh.py
ccx heat
```

- `S2` and `R2` name **face 2** of each element in the set `ETOP`: a heat flux and radiation. For these bricks, face 2 is the top.
- Radiation needs `*PHYSICAL CONSTANTS`, and temperatures in kelvin.

CalculiX gave a top temperature of 972 to 973 K after 30 s. A separate one-dimensional calculation, which you can run, agrees:

```python run file=plate1d.py
import numpy as np
from scipy.integrate import solve_ivp
rho, cp, d, q, eps, sb, Ta = 8190.0, 435.0, 0.005, 4e5, 0.85, 5.670e-8, 293.0
n = 50; dx = d/n
k = lambda T: 11.4 + (T - 293)*(21.3 - 11.4)/(973 - 293)
def rhs(t, T):
    flux = np.zeros(n + 1)                              # upward positive, cell 0 at the bottom
    flux[1:-1] = -k(0.5*(T[1:] + T[:-1]))*np.diff(T)/dx
    top = T[-1] + (T[-1] - T[-2])/2
    flux[-1] = -(q - eps*sb*(top**4 - Ta**4))
    return -np.diff(flux)/(rho*cp*dx)
T = solve_ivp(rhs, (0, 30), np.full(n, Ta), method="BDF", rtol=1e-7, atol=1e-5).y[:, -1]
print(f"after 30 s: top {T[-1] + (T[-1] - T[-2])/2:.1f} K, bottom {T[0]:.1f} K")
```

> [!check]
> Press Run, then run the deck with [CalculiX](@fea/calculix). With smaller time steps CalculiX gave 975 K. The keywords are in the [CalculiX manual](https://www.dhondt.de/).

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
