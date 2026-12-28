---
title: Trajectories and orbits
blurb: Two-body motion, transfers, entry with heating, and trajectory optimization by collocation.
mins: 45
---
## Orbits

$$\ddot{\mathbf r}=-\frac{\mu}{r^3}\mathbf r,\qquad v^2=\mu\left(\frac2r-\frac1a\right),\qquad T=2\pi\sqrt{a^3/\mu}$$

$\mu_{Earth}=398600.4\text{ km}^3/\text{s}^2$, $R=6378$ km.

:::lab orbit

```python run
import numpy as np
mu, R = 398600.4418, 6378.137
def hohmann(r1, r2):
    a = (r1 + r2)/2
    d1 = np.sqrt(mu*(2/r1 - 1/a)) - np.sqrt(mu/r1)
    d2 = np.sqrt(mu/r2) - np.sqrt(mu*(2/r2 - 1/a))
    return d1, d2, np.pi*np.sqrt(a**3/mu)
d1, d2, t = hohmann(R + 300, 42164)
print(f"300 km to GEO: {d1:.3f} + {d2:.3f} = {d1 + d2:.3f} km/s, {t/3600:.2f} h")
print(f"ISS period {2*np.pi*np.sqrt((R + 420)**3/mu)/60:.1f} min")
```

Integrate orbits with a high-order method (`DOP853`, `ode113`) and check energy, or use a symplectic method for many revolutions. J2, drag and the Moon are the first corrections.

Tools: **GMAT** (NASA, open), **poliastro**-type Python libraries, **Orekit** (Java), **STK** (commercial), **SPICE** for planet positions.

## Entry

Planar motion over a round planet, speed $V$, flight-path angle $\gamma$, height $h$:

$$\dot V=-\frac Dm-g\sin\gamma,\qquad\dot\gamma=\frac{L}{mV}-\left(\frac gV-\frac Vr\right)\cos\gamma,\qquad\dot h=V\sin\gamma$$

```python run fig file=entry.py
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
Rp, g0, H, rho0 = 6.371e6, 9.81, 7200.0, 1.225
def entry(beta, LD, Rn, g0deg, V0=7600.0):
    """beta = m/(Cd A) in kg/m2, LD = lift over drag."""
    def f(t, s):
        V, gam, h, x = s
        rho = rho0*np.exp(-h/H); g = g0*(Rp/(Rp + h))**2
        D = 0.5*rho*V*V/beta
        return [-D - g*np.sin(gam), LD*D/V - (g/V - V/(Rp + h))*np.cos(gam), V*np.sin(gam), V*np.cos(gam)*Rp/(Rp + h)]
    low = lambda t, s: s[2] - 20e3
    low.terminal = True
    s = solve_ivp(f, (0, 4000), [V0, np.radians(g0deg), 120e3, 0], events=low, max_step=2, rtol=1e-8)
    V, h = s.y[0], s.y[2]; rho = rho0*np.exp(-h/H)
    q = 1.7415e-4*np.sqrt(rho/Rn)*V**3/1e4
    n = 0.5*rho*V*V/beta*np.sqrt(1 + LD**2)/9.81
    return s.t, h, V, q, n, s.y[3]
for LD in (0.0, 0.3, 1.0):
    t, h, V, q, n, x = entry(350.0, LD, 1.0, -2.5)
    print(f"L/D {LD}: peak heating {q.max():4.0f} W/cm2 at Mach ~{V[q.argmax()]/300:.0f}, heat load {np.trapezoid(q, t)/1e3:5.1f} kJ/cm2, peak {n.max():4.1f} g, range {x[-1]/1e3:5.0f} km")
    plt.plot(V/1000, h/1000, label=f"L/D = {LD}")
plt.xlabel("speed, km/s"); plt.ylabel("altitude, km"); plt.legend(); plt.show()
```

Lift trades **peak** heating and load for a longer flight and more **total** heat. The classic ballistic result by Allen and Eggers: peak deceleration does not depend on the vehicle, only on speed and angle.

## Optimize a trajectory

**Direct collocation** turns the problem into a nonlinear program: states and controls at the nodes are unknowns, and the ODE becomes equality constraints.

```python run file=colloc.py
import numpy as np
from scipy.optimize import minimize
# move a unit mass from rest at 0 to rest at 1 in one second with least effort. exact: u = 6 - 12 t, cost 12
n = 20; h = 1/n
un = lambda z: (z[:n+1], z[n+1:2*n+2], z[2*n+2:])
def cost(z): u = un(z)[2]; return h/6*np.sum(2*(u[:-1]**2 + u[:-1]*u[1:] + u[1:]**2))
def defects(z):
    x, v, u = un(z)
    return np.r_[x[1:] - x[:-1] - h/2*(v[1:] + v[:-1]), v[1:] - v[:-1] - h/2*(u[1:] + u[:-1]), x[0], v[0], x[-1] - 1, v[-1]]
r = minimize(cost, np.zeros(3*n + 3), constraints={"type": "eq", "fun": defects}, method="SLSQP", options={"maxiter": 200})
u = un(r.x)[2]
print(r.success, "cost", round(r.fun, 4), " u at start and end", u[0].round(3), u[-1].round(3))
```

For real problems: **CasADi** + IPOPT, **Dymos** (NASA, on OpenMDAO), **GPOPS-II**, **POST2**, **OTIS**.

## Check yourself

??? Circular orbit speed at 7000 km radius, in km/s?
= 7.546 ~ 1% km/s
! $\sqrt{\mu/r}$.

??? How long is the period of an orbit with $a=26{,}560$ km, in hours?
= 11.97 ~ 1% h
! GPS satellites: half a sidereal day.

??? In MATLAB, which solver is a good first choice for smooth orbits at tight tolerance?
~ ode113
~ ode89
~ ode78
! Set `RelTol` to about `1e-10`.

??? With `solve_ivp`, an event function `hit` should stop the integration. Write the line that makes it stop.
~ hit.terminal = True
! `hit.direction = -1` triggers only when the value falls.

??? What happens to peak heating and total heat load if you fly a shallower entry with more lift?
* Peak falls, total rises
- Both fall
- Both rise
! This decides whether you use an ablator or reusable tiles.

??? What are "defects" in direct collocation, and why must they be zero?
& The defect is the difference between the state at the end of an interval and the state that integrating the dynamics over that interval gives. If all are zero, the discrete states and controls satisfy the equations of motion to the accuracy of the scheme, so the optimizer has found a flyable trajectory and not just any curve.
+ Mismatch between states and integrated dynamics
+ Zero means the ODE holds along the path
