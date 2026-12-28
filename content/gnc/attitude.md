---
title: Attitude and rotations
blurb: Direction cosines, Euler angles, quaternions, rigid-body dynamics and an attitude controller.
mins: 45
---
## Describing orientation

| | Numbers | Trouble |
|---|---|---|
| Rotation matrix | 9 | must stay orthogonal |
| Euler angles 3-2-1 (yaw ψ, pitch θ, roll φ) | 3 | **gimbal lock** at θ = ±90° |
| Quaternion | 4 | $q$ and $-q$ are the same, must have length 1 |

> [!warn]
> Conventions kill projects. Write down: which frame to which frame, scalar first or last, active or passive. SciPy stores **scalar last**. MATLAB's Aerospace Toolbox stores scalar **first**.

Inertial to body for 3-2-1 angles: $C=R_1(\phi)R_2(\theta)R_3(\psi)$.

```python run file=attitude.py
import numpy as np
from scipy.spatial.transform import Rotation

def dcm321(psi, th, phi):
    """Rotates vectors from the reference frame into the body frame."""
    c, s = np.cos, np.sin
    R3 = np.array([[c(psi), s(psi), 0], [-s(psi), c(psi), 0], [0, 0, 1]])
    R2 = np.array([[c(th), 0, -s(th)], [0, 1, 0], [s(th), 0, c(th)]])
    R1 = np.array([[1, 0, 0], [0, c(phi), s(phi)], [0, -s(phi), c(phi)]])
    return R1 @ R2 @ R3

ang = np.radians([30, 10, -20])
C = dcm321(*ang)
body_to_ref = Rotation.from_euler("ZYX", ang)            # capital letters: turn about the moving axes
print("same as SciPy:", np.allclose(C.T, body_to_ref.as_matrix()))
print("gravity in the body frame", (C @ [0, 0, 9.81]).round(3))
print("quaternion, scalar last  ", body_to_ref.as_quat().round(4))
print("back to angles", np.degrees(body_to_ref.as_euler("ZYX")).round(6))
```

## Motion

Quaternion kinematics (scalar first, body rates $\omega$):

$$\dot q=\tfrac12\,q\otimes\begin{bmatrix}0\\\omega\end{bmatrix}$$

Euler's equations: $I\dot\omega=\tau-\omega\times I\omega$. Spinning about the axis with the **middle** moment of inertia is unstable.

:::lab attitude

```python run file=tumble.py
import numpy as np
from scipy.integrate import solve_ivp

def qmul(a, b):
    w, v, x, u = a[0], a[1:], b[0], b[1:]
    return np.r_[w*x - v @ u, w*u + x*v + np.cross(v, u)]

I = np.diag([1.0, 2.0, 3.0])
def rhs(t, s, torque=lambda q, w: np.zeros(3)):
    q, w = s[:4]/np.linalg.norm(s[:4]), s[4:]
    return np.r_[0.5*qmul(q, np.r_[0, w]), np.linalg.solve(I, torque(q, w) - np.cross(w, I @ w))]

s = solve_ivp(rhs, (0, 60), [1, 0, 0, 0, 0.01, 1, 0.01], rtol=1e-10, atol=1e-12)
w = s.y[4:]
E, H = 0.5*(w*(I @ w)).sum(0), np.linalg.norm(I @ w, axis=0)
print("middle axis rate goes from", w[1, 0], "to", w[1].min().round(3))
print("energy drift %.1e, momentum drift %.1e" % (abs(E/E[0] - 1).max(), abs(H/H[0] - 1).max()))

# attitude control: point back to the reference from a large error
def control(q, w, kp=2.0, kd=4.0):
    return -kp*np.sign(q[0])*q[1:] - kd*w
q0 = np.r_[np.cos(1.4), np.sin(1.4)*np.array([1, 2, -1])/6**0.5]
s = solve_ivp(lambda t, y: rhs(t, y, control), (0, 30), np.r_[q0, 0, 0, 0], rtol=1e-8)
print(f"start {np.degrees(2.8):.0f} deg off, end {np.degrees(2*np.arcsin(min(1, np.linalg.norm(s.y[1:4, -1])))):.3f} deg off")
```

The `sign(q[0])` makes the vehicle turn the short way. Without it, it may take the long way around (**unwinding**).

## Sensors

Gyros drift. Accelerometers feel gravity minus acceleration. Magnetometers feel nearby steel. Star trackers and sun sensors give absolute directions. **TRIAD** makes an attitude from two directions, and **QUEST** or Davenport's q-method from many. A **MEKF** (multiplicative extended Kalman filter) fuses them.

:::challenge python Rotate a vector with a quaternion
Write `rotate(q, v)` with scalar-first unit quaternion `q`: $v'=q\otimes v\otimes q^*$. Use $v'=v+2w(\mathbf u\times v)+2\,\mathbf u\times(\mathbf u\times v)$, where $q=(w,\mathbf u)$.
---start
import numpy as np

def rotate(q, v):
    ...
---test
h = np.pi/4
r = rotate(np.array([np.cos(h), 0, 0, np.sin(h)]), np.array([1.0, 0, 0]))
assert r is not None and np.allclose(r, [0, 1, 0]), r
q = np.array([.5, .5, .5, .5])
assert np.allclose(rotate(q, np.array([1.0, 2, 3])), [3, 1, 2])
assert np.allclose(rotate(-q, np.array([1.0, 2, 3])), [3, 1, 2]), "q and -q are the same rotation"
print(r.round(12))
---solution
import numpy as np

def rotate(q, v):
    w, u = q[0], q[1:]
    t = 2*np.cross(u, v)
    return v + w*t + np.cross(u, t)
:::

## Check yourself

??? A rotation of 60° about the z axis. What is the scalar part of its quaternion?
= 0.866 ~ 1%
! $\cos30°$.

??? At which pitch angle, in degrees, does the 3-2-1 sequence hit gimbal lock?
= 90 ~ 0 deg
! Also at −90°. Yaw and roll then turn about the same axis.

??? In SciPy, make a rotation from a quaternion `q` in scalar-last order. Write the call with `Rotation`.
~ Rotation.from_quat(q)
~ R = Rotation.from_quat(q)
! New versions accept `scalar_first=True`.

??? Write Euler's rotational equation as NumPy: `wdot` from diagonal or full `I`, torque `tau`, rate `w`.
~ wdot = np.linalg.solve(I, tau - np.cross(w, I @ w))
~ np.linalg.solve(I, tau - np.cross(w, I @ w))
~ wdot = np.linalg.inv(I) @ (tau - np.cross(w, I @ w))
! The cross term is the gyroscopic torque.

??? Spin about which principal axis is unstable?
* The one with the middle moment of inertia
- The one with the largest
- The one with the smallest
! Throw a phone or a tennis racket to see it.

??? Why do flight codes integrate quaternions and only show Euler angles?
& Euler angle rates contain $1/\cos\theta$ and blow up at 90° pitch, and they need trigonometric functions. Quaternion kinematics are linear in $q$ with no singularity, and normalization is simple. Euler angles are easier for people to read, so they are used for display and commands.
+ Euler angles have a singularity
+ Quaternion equations are smooth, cheap, easy to normalize
