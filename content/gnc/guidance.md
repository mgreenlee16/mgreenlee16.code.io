---
title: Guidance
blurb: From waypoints to entry: path following, minimum-energy rendezvous, soft landing and energy management.
mins: 40
---
## Who does what

- **Navigation**: where am I? ([estimation](@gnc/estimation))
- **Guidance**: where should I go, and how do I accelerate to get there?
- **Control**: move the surfaces so that it happens. ([PID](@gnc/pid))

Each outer loop runs 3 to 10 times slower than the loop inside it.

## Follow a path

Pure pursuit and the L1 method steer toward a point on the path a distance $L_1$ ahead. The lateral acceleration is

$$a=\frac{2V^2}{L_1}\sin\eta$$

with $\eta$ the angle between velocity and the line to that point. PX4 and ArduPilot use this family.

```python run fig file=follow.py
import numpy as np
import matplotlib.pyplot as plt
V, L1, dt, g = 18.0, 40.0, 0.05, 9.81
wp = np.array([[0.0, 0], [300, 0], [300, 200], [0, 200]])
p, chi, leg, path, bank = np.array([-20.0, 40]), 0.0, 0, [], []
for _ in range(1000):
    a, b = wp[leg], wp[leg + 1]
    d = (b - a)/np.linalg.norm(b - a)
    along = (p - a) @ d
    cross = d[0]*(p - a)[1] - d[1]*(p - a)[0]
    ahead = np.sqrt(max(L1**2 - cross**2, (0.5*L1)**2))
    target = a + d*(along + ahead)
    eta = np.arctan2(*(target - p)[::-1]) - chi
    eta = np.clip((eta + np.pi) % (2*np.pi) - np.pi, -np.pi/2, np.pi/2)
    acc = np.clip(2*V*V/L1*np.sin(eta), -g*np.tan(np.radians(40)), g*np.tan(np.radians(40)))
    chi += acc/V*dt; p = p + V*dt*np.array([np.cos(chi), np.sin(chi)])
    path.append(p); bank.append(np.degrees(np.arctan(acc/g)))
    if along > np.linalg.norm(b - a) - L1/2:
        leg += 1
        if leg == len(wp) - 1: break
path = np.array(path)
print(f"{len(path)*dt:.1f} s, largest bank {max(map(abs, bank)):.0f} deg, y error in the middle of leg 1: {np.interp(200, path[:200, 0], path[:200, 1]):.2f} m")
plt.plot(*wp.T, "o--"); plt.plot(*path.T); plt.axis("equal"); plt.xlabel("x, m"); plt.ylabel("y, m"); plt.show()
```

## Arrive at a place, at a time, at a velocity

To meet a target position $r_f$ and velocity $v_f$ after $t_{go}$, with gravity $g$, minimizing $\int a^2dt$:

$$a=\frac{6(r_f-r)}{t_{go}^2}-\frac{4v+2v_f}{t_{go}}-g$$

Versions of this law landed Apollo, and are used for rendezvous and planetary landing (E-guidance, ZEM/ZEV).

```python run file=lander.py
import numpy as np
g = np.array([0, -1.62])                              # Moon
r, v, dt, tgo = np.array([-400.0, 500]), np.array([30.0, -20]), 0.05, 45.0
dv = amax = 0.0
while tgo > 0.2:
    a = 6*(0 - r)/tgo**2 - (4*v + 0)/tgo - g          # land at the origin at rest
    r, v = r + v*dt + 0.5*(a + g)*dt*dt, v + (a + g)*dt
    dv += np.linalg.norm(a)*dt; amax = max(amax, np.linalg.norm(a)); tgo -= dt
print("position left", r.round(2), "m, velocity left", v.round(2), "m/s")
print(f"delta-v {dv:.0f} m/s, largest acceleration {amax:.2f} m/s2")
```

Real landers add limits: thrust, tilt, glide slope. **Convex optimization** (lossless convexification) solves that on board. Tools: CVXPY, ECOS.

## Entry

A returning vehicle controls **energy** by bank angle: the vertical part of lift $L\cos\sigma$ sets the drag it feels, and bank reversals keep the heading. It must stay inside a corridor of heating, load and dynamic pressure:

$$\dot q=k\sqrt{\rho/R_n}V^3\le\dot q_{max},\qquad n=\frac{\sqrt{L^2+D^2}}{mg}\le n_{max},\qquad\bar q\le\bar q_{max}$$

See [Trajectories](@gnc/trajectories) for an entry simulation.

> [!warn]
> Guidance work for some vehicles is export-controlled (ITAR). Keep class and hobby projects on open topics, and ask before you publish work from a sponsored project.

:::challenge python Minimum-energy command
Write `command(r, v, rf, vf, tgo, g)` returning the acceleration from the formula above for NumPy arrays.
---start
import numpy as np

def command(r, v, rf, vf, tgo, g):
    ...
---test
z = np.zeros(2); g = np.array([0, -9.81])
assert np.allclose(command(z, z, z, z, 5.0, g), [0, 9.81]), "hover needs exactly gravity"
r, v, rf, vf, T = np.array([100.0, 50]), np.array([-5.0, 0]), np.array([0.0, 10]), np.array([0.0, -1]), 10.0
n = 4000; dt = T/n
for i in range(n - 1):
    a = command(r, v, rf, vf, T - i*dt, g) + g
    r, v = r + v*dt + a*dt*dt/2, v + a*dt
assert np.allclose(r, rf, atol=0.05) and np.allclose(v, vf, atol=0.05), (r, v)
print("arrived at", r.round(2), "with", v.round(2))
---solution
import numpy as np

def command(r, v, rf, vf, tgo, g):
    return 6*(rf - r)/tgo**2 - (4*v + 2*vf)/tgo - g
:::

## Check yourself

??? $V=20$ m/s, $L_1=50$ m, $\eta=15°$. What lateral acceleration does the L1 law command, in m/s²?
= 4.14 ~ 1% m/s²
! $2\cdot400/50\cdot\sin15°$.

??? What bank angle gives a lateral acceleration of 5 m/s² in a level turn, in degrees?
= 27 ~ 1% deg
! $\tan\phi=a/g$.

??? Write the Python expression that wraps an angle `e` in radians to $[-\pi,\pi)$.
~ (e + np.pi) % (2*np.pi) - np.pi
~ (e + math.pi) % (2*math.pi) - math.pi
~ (e + pi) % (2*pi) - pi
! Forgetting this makes vehicles turn the long way at north.

??? Which quantity does an entry vehicle steer with to control its drag, without moving its trim angle of attack?
~ bank angle
~ bank
! Its sign controls heading.

??? Why must the guidance loop be slower than the attitude loop?
& Guidance commands acceleration and assumes the vehicle achieves it at once. If the inner loop is not several times faster, its lag appears in the outer loop, costs phase margin and leads to oscillation. Separating time scales by three to ten lets you design each loop on its own.
+ Outer loop assumes the inner one follows quickly
+ Too little separation removes phase margin
