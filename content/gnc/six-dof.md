---
title: Six-degree-of-freedom simulation
blurb: Build a flight simulator: frames, forces, moments, trim, and the short period and phugoid modes.
mins: 55
---
## States

Twelve (thirteen with a quaternion): position, body velocity $(u,v,w)$, attitude, body rates $(p,q,r)$.

$$\dot{\mathbf V}_b=\frac{\mathbf F_b}{m}-\boldsymbol\omega\times\mathbf V_b,\qquad I\dot{\boldsymbol\omega}=\mathbf M_b-\boldsymbol\omega\times I\boldsymbol\omega,\qquad\dot{\mathbf r}=C^T\mathbf V_b,\qquad\dot q=\tfrac12q\otimes\omega$$

Forces in body axes: aerodynamics, thrust, and gravity turned into the body frame.

$$\alpha=\operatorname{atan2}(w,u),\qquad\beta=\arcsin(v/V),\qquad \bar q=\tfrac12\rho V^2$$

## A small UAV

```python run fig file=sixdof.py
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.optimize import fsolve

m, S, c, b, g, rho = 5.0, 0.55, 0.28, 2.0, 9.81, 1.225
I = np.array([[0.35, 0, -0.02], [0, 0.40, 0], [-0.02, 0, 0.70]])
Iinv = np.linalg.inv(I)

def aero(V, al, be, w, de, da, dr):
    p, q, r = w[0]*b/(2*V), w[1]*c/(2*V), w[2]*b/(2*V)          # rates without units
    CL = 0.28 + 4.8*al + 7.0*q + 0.4*de
    CD = 0.025 + 0.045*CL**2
    Cm = 0.04 - 0.9*al - 14.0*q - 1.1*de
    CY = -0.35*be + 0.17*dr
    Cl = -0.08*be - 0.50*p + 0.12*r + 0.16*da
    Cn = 0.07*be - 0.03*p - 0.12*r - 0.07*dr
    return CL, CD, CY, Cl, Cm, Cn

def rhs(t, s, ctrl):
    v, q, w = s[3:6], s[6:10]/np.linalg.norm(s[6:10]), s[10:13]
    T, de, da, dr = ctrl(t, s)
    V = np.linalg.norm(v); al, be = np.arctan2(v[2], v[0]), np.arcsin(v[1]/V)
    CL, CD, CY, Cl, Cm, Cn = aero(V, al, be, w, de, da, dr)
    Q = 0.5*rho*V*V*S
    F = Q*np.array([-CD*np.cos(al) + CL*np.sin(al), CY, -CD*np.sin(al) - CL*np.cos(al)]) + [T, 0, 0]
    M = Q*np.array([b*Cl, c*Cm, b*Cn])
    a, x, y, z = q
    C = np.array([[1 - 2*(y*y + z*z), 2*(x*y + a*z), 2*(x*z - a*y)],     # NED to body
                  [2*(x*y - a*z), 1 - 2*(x*x + z*z), 2*(y*z + a*x)],
                  [2*(x*z + a*y), 2*(y*z - a*x), 1 - 2*(x*x + y*y)]])
    qd = 0.5*np.array([-x*w[0] - y*w[1] - z*w[2], a*w[0] + y*w[2] - z*w[1], a*w[1] - x*w[2] + z*w[0], a*w[2] + x*w[1] - y*w[0]])
    return np.r_[C.T @ v, F/m + g*C[:, 2] - np.cross(w, v), qd, Iinv @ (M - np.cross(w, I @ w))]

# trim: level flight at 20 m/s
def state(V, al):
    return np.r_[0, 0, -100, V*np.cos(al), 0, V*np.sin(al), np.cos(al/2), 0, np.sin(al/2), 0, 0, 0, 0]
def residual(z):
    al, T, de = z
    d = rhs(0, state(20.0, al), lambda t, s: (T, de, 0, 0))
    return [d[3], d[5], d[11]]
al, T, de = fsolve(residual, [0.05, 5, 0])
print(f"trim at 20 m/s: alpha {np.degrees(al):.2f} deg, thrust {T:.2f} N, elevator {np.degrees(de):.2f} deg")

# linearize the longitudinal motion and look at its modes
idx = [3, 5, 11]                                     # u, w, q, and pitch angle through the quaternion
def lon(z):                                          # z = du, dw, q, dtheta
    s = state(20.0, al); s[3] += z[0]; s[5] += z[1]; s[11] = z[2]
    s[6], s[8] = np.cos((al + z[3])/2), np.sin((al + z[3])/2)
    return np.r_[rhs(0, s, lambda t, s: (T, de, 0, 0))[idx], z[2]]
A = np.column_stack([(lon(1e-5*e) - lon(-1e-5*e))/2e-5 for e in np.eye(4)])
for e in np.linalg.eigvals(A):
    if e.imag > 0: print(f"mode: {abs(e):.2f} rad/s, damping {-e.real/abs(e):.2f}, period {2*np.pi/e.imag:.1f} s")

# elevator pulse, then hands off
pulse = lambda t, s: (T, de - (0.05 if 1 < t < 1.5 else 0), 0, 0)
s = solve_ivp(rhs, (0, 60), state(20.0, al), args=(pulse,), max_step=0.05, rtol=1e-7)
plt.plot(s.t, np.linalg.norm(s.y[3:6], axis=0), label="speed, m/s"); plt.plot(s.t, -s.y[2] - 100, label="height change, m")
plt.xlabel("time, s"); plt.legend(); plt.show()
```

The two longitudinal modes: the fast, well-damped **short period**, and the slow **phugoid**, which trades speed for height. Lanchester's estimate for the phugoid period, $\sqrt2\pi V/g=9.1$ s, is a rough guide: the full model gives 11.6 s.

## Lateral modes

**Roll subsidence** (fast), **Dutch roll** (oscillation in yaw and roll), **spiral** (slow, may be unstable).

## Checks for a new simulation

1. No forces: energy and momentum are constant.
2. Drop: $z=\frac12gt^2$.
3. Trimmed flight stays trimmed.
4. Mode frequencies agree with hand formulas.
5. Halve the time step: same answer.
6. Compare with NASA's [check cases for 6-DOF simulations](https://nescacademy.nasa.gov/flightsim/2015): a dropped sphere, a tumbling brick and more, with data files from several tools.

**Aerodynamic data** come from tables over Mach, α, β: from CFD, AVL, tunnel tests, DATCOM. Interpolate linearly, and check that you never leave the table.

:::challenge python Air data
Write `air_data(vb, wind_b, rho)`: returns `(V, alpha, beta, qbar)` from body velocity and wind (both in body axes, m/s). Use the velocity relative to the air.
---start
import numpy as np

def air_data(vb, wind_b, rho):
    ...
---test
V, a, b, q = air_data(np.array([20.0, 0, 2.0]), np.zeros(3), 1.225)
assert abs(V - 20.0997) < 1e-3 and abs(np.degrees(a) - 5.7106) < 1e-3 and b == 0
V, a, b, q = air_data(np.array([20.0, 0, 0]), np.array([-5.0, 2.0, 0]), 1.0)
assert abs(V - 629**.5) < 1e-9 and abs(q - 314.5) < 1e-9 and b < 0
print(round(V, 2), round(np.degrees(b), 2))
---solution
import numpy as np

def air_data(vb, wind_b, rho):
    u, v, w = vb - wind_b
    V = np.sqrt(u*u + v*v + w*w)
    return V, np.arctan2(w, u), np.arcsin(v/V), 0.5*rho*V*V
:::

## Check yourself

??? $u=30$, $w=3$ m/s. What is $\alpha$ in degrees?
= 5.71 ~ 1% deg
! $\operatorname{atan2}(3,30)$.

??? In NumPy, write the acceleration `vdot` in body axes from total force `F`, mass `m`, rate `w` and velocity `v`.
~ vdot = F/m - np.cross(w, v)
~ F/m - np.cross(w, v)
! The cross product comes from the turning frame.

??? Estimate the phugoid period at 50 m/s in seconds.
= 22.6 ~ 2% s
! $\sqrt2\pi V/g$.

??? Which mode is fast, heavily damped, and mostly changes angle of attack?
~ short period
~ the short period
~ short-period mode
! The phugoid changes speed and height at nearly constant angle of attack.

??? Your new 6-DOF gains energy in free flight without forces. Where do you look?
& First the time integration: reduce the step and see if the drift falls with the expected order. If not, look for a wrong sign in the $\omega\times$ terms, an unnormalized quaternion, a rotation matrix used in the wrong direction, or an inertia matrix that is not symmetric.
+ Check step size and order of integration
+ Sign of cross terms, quaternion norm or rotation direction
