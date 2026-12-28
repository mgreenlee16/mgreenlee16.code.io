---
title: Boundary conditions
blurb: How many conditions each boundary needs, walls, inflow, outflow and symmetry, and the usual mistakes.
mins: 35
---
## Count the waves

For the Euler equations, set as many conditions as there are waves **entering** the domain. In 3-D there are five waves, with speeds $u_n-a$, $u_n$ (three times) and $u_n+a$.

| Boundary | Conditions to set | Typical |
|---|---|---|
| Supersonic inflow | 5 | everything |
| Supersonic outflow | 0 | extrapolate everything |
| Subsonic inflow | 4 | total pressure, total temperature, direction |
| Subsonic outflow | 1 | static pressure |
| Slip wall, symmetry | 1 | $u_n=0$ |
| No-slip wall | | $\mathbf u=0$, plus $T$ or $q$ |

> [!warn]
> Setting pressure at a supersonic outflow is wrong: no signal can travel upstream from there. Leaving it free at a subsonic outflow is also wrong: the solution drifts.

**Farfield** conditions use Riemann invariants $R^\pm=u_n\pm\frac{2a}{\gamma-1}$ and decide for each face which wave enters. Put a subsonic farfield 20 to 100 chords away, or add a vortex correction.

## Walls

| Wall | Temperature | Use |
|---|---|---|
| Isothermal | $T=T_w$ | cold tunnel models, short tests |
| Adiabatic | $\partial T/\partial n=0$ | long flights, low speed |
| Radiative equilibrium | $q=\varepsilon\sigma T_w^4$ | hypersonic flight surfaces |
| Conjugate | solves the solid too | coupled heating |
| Wall function | shear from the log law | $y^+$ from 30 to 300 |
| Slip, with temperature jump | Maxwell, Smoluchowski | slightly rarefied |

> [!aero]
> A Mach 6 tunnel model starts at about 300 K. With a total temperature of 430 K, $T_w/T_0\approx0.7$. In flight at the same Mach number the ratio is far lower. The wall temperature ratio changes boundary-layer thickness, separation and the growth of the second mode, so always state it.

```python run
import numpy as np
from scipy.optimize import brentq
sig, eps = 5.670374e-8, 0.85
def wall_temperature(q300, Taw):
    """Balance heating q = h (Taw - Tw) against radiation. q300 is the heating of a 300 K wall."""
    h = q300/(Taw - 300)
    return brentq(lambda T: h*(Taw - T) - eps*sig*T**4, 100, Taw)
for q in (1e4, 1e5, 1e6):
    T = wall_temperature(q, 3000)
    print(f"cold-wall heating {q/1e4:6.0f} W/cm2 -> wall at {T:.0f} K")
```

## Turbulence at the inlet

Two-equation models need $k$ and $\omega$ (or $\varepsilon$, or $\nu_t$):

$$k=\tfrac32(UI)^2,\qquad\omega=\frac{\rho k}{\mu\,(\mu_t/\mu)}$$

For external flow use intensity $I$ of 0.1% to 1% and viscosity ratio 1 to 10. For Spalart–Allmaras, $\tilde\nu/\nu=3$ to 5. For pipes, $I\approx0.16Re^{-1/8}$.

## Ghost cells

Most codes apply conditions by filling cells outside the domain. For a wall at the face between cell 1 and ghost 0:

- no slip: $u_0=-u_1$,
- slip: mirror the normal velocity, copy the rest,
- isothermal: $T_0=2T_w-T_1$ (watch that it stays positive),
- adiabatic: $T_0=T_1$, $p_0=p_1$.

:::challenge python Reflect at a slip wall
Write `slip_ghost(rho, u, v, p, nx, ny)`: the ghost state for a slip wall with unit normal (nx, ny). Remove twice the normal velocity. Return a tuple in the same order.
---start
def slip_ghost(rho, u, v, p, nx, ny):
    ...
---test
r = slip_ghost(1.2, 300., 50., 1e5, 0., 1.)
assert r == (1.2, 300., -50., 1e5), r
s = 2**-0.5
rho, u, v, p = slip_ghost(1., 100., 0., 1., s, s)
assert abs(u) < 1e-9 and abs(v + 100) < 1e-9
assert abs((100 + u)*s + (0 + v)*s) < 1e-9, "the average has no normal velocity"
print("nothing goes through the wall")
---solution
def slip_ghost(rho, u, v, p, nx, ny):
    un = u*nx + v*ny
    return rho, u - 2*un*nx, v - 2*un*ny, p
:::

## Check yourself

??? How many conditions do you set at a supersonic outflow?
= 0 ~ 0
! Everything is extrapolated from inside.

??? How many at a subsonic outflow of the 3-D Euler equations?
= 1 ~ 0
! Only $u_n-a$ points inward. Static pressure is the usual choice.

??? $U = 50$ m/s with a turbulence intensity of 1%. What is $k$ in m²/s²?
= 0.375 ~ 1% m²/s²
! $1.5\times0.5^2$.

??? In OpenFOAM, write the two entries of a wall patch in `0/U` for no slip: the type line only.
~ type noSlip;
! The older form is `type fixedValue; value uniform (0 0 0);`.

??? In SU2, set a wall marker `cone` as isothermal at 300 K. Write the line.
~ MARKER_ISOTHERMAL= ( cone, 300.0 )
~ MARKER_ISOTHERMAL= ( cone, 300 )
~ MARKER_ISOTHERMAL= (cone, 300.0)
! An adiabatic wall is `MARKER_HEATFLUX= ( cone, 0.0 )`.

??? A wing at Mach 0.8 has a farfield boundary only 5 chords away, and the lift is 3% too high compared with 50 chords. Why?
& The lifting wing induces velocities that die off slowly, like a vortex. Forcing freestream values close to the wing changes the effective angle of attack and the circulation. Move the boundary farther out or use a farfield condition with a point-vortex correction, and show that the answer no longer changes.
+ The disturbance of the wing has not died out at the boundary
+ Increase the distance or correct the farfield, and test the sensitivity
