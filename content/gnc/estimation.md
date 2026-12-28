---
title: Estimation and Kalman filters
blurb: Combine a model with noisy sensors: linear and extended Kalman filters, tuning and consistency checks.
mins: 50
---
## Two sources of truth

A model predicts well for a short time and then drifts. A sensor is noisy but does not drift. The Kalman filter weighs them by their uncertainty.

**Predict**

$$\hat x^-=F\hat x+Gu,\qquad P^-=FPF^T+Q$$

**Update**

$$K=P^-H^T(HP^-H^T+R)^{-1},\quad\hat x=\hat x^-+K(z-H\hat x^-),\quad P=(I-KH)P^-$$

$P$: uncertainty of the estimate. $Q$: how wrong the model can be in one step. $R$: noise of the sensor.

:::lab kalman

```python run file=kf.py
import numpy as np

class Kalman:
    def __init__(self, F, H, Q, R, x, P):
        self.F, self.H, self.Q, self.R, self.x, self.P = F, H, Q, R, x, P
    def predict(self, u=0.0):
        self.x = self.F @ self.x + u
        self.P = self.F @ self.P @ self.F.T + self.Q
    def update(self, z):
        S = self.H @ self.P @ self.H.T + self.R
        K = np.linalg.solve(S, self.H @ self.P).T
        y = z - self.H @ self.x                              # innovation
        self.x = self.x + K @ y
        J = np.eye(len(self.x)) - K @ self.H
        self.P = J @ self.P @ J.T + K @ self.R @ K.T         # Joseph form: stays symmetric
        return y @ np.linalg.solve(S, y)                     # should average the number of sensors

# altitude and climb rate from a barometer (1.5 m noise) and an accelerometer
rng = np.random.default_rng(4)
dt, n = 0.05, 1200
F, G = np.array([[1, dt], [0, 1]]), np.array([dt*dt/2, dt])
kf = Kalman(F, np.array([[1.0, 0]]), 0.3**2*np.outer(G, G), np.array([[1.5**2]]), np.zeros(2), np.diag([25.0, 4]))
h = v = 0.0; err, nis = [], []
for i in range(n):
    a = 2*np.sin(0.3*i*dt)
    h += dt*v + a*dt*dt/2; v += a*dt
    kf.predict(G*(a + 0.3*rng.normal()))
    nis.append(kf.update(np.array([h + 1.5*rng.normal()])))
    err.append(kf.x - [h, v])
e = np.array(err[200:])
print("RMS error: altitude %.2f m, climb rate %.2f m/s" % tuple(np.sqrt((e**2).mean(0))))
print("filter believes:    %.2f m,            %.2f m/s" % tuple(np.sqrt(np.diag(kf.P))))
print("mean normalized innovation squared %.2f (should be near 1)" % np.mean(nis[200:]))
```

## Is the filter honest?

1. Innovations should be zero on average and uncorrelated.
2. The mean of $y^TS^{-1}y$ should equal the number of measurements. Much larger: the filter is **overconfident**. Raise $Q$ or $R$.
3. True errors stay inside $\pm2\sigma$ about 95% of the time.

$R$ comes from a static test of the sensor. $Q$ is what you tune.

## Nonlinear systems

| Filter | Idea |
|---|---|
| **EKF** | propagate with $f(x)$, use Jacobians for $P$ and $K$ |
| **UKF** | send a few chosen points through $f$. No Jacobians |
| **Particle** | thousands of samples. Any distribution, much work |
| **Error-state EKF** | estimates the small error of an INS. Standard for attitude |

```python run
import numpy as np
# position fix from ranges to three beacons, extended Kalman filter update repeated with new data
rng = np.random.default_rng(0)
beacons = np.array([[0.0, 0], [100, 0], [0, 80]])
truth, x, P, R = np.array([35.0, 25]), np.array([60.0, 60]), np.eye(2)*900, np.eye(3)*0.5**2
for k in range(6):
    z = np.linalg.norm(beacons - truth, axis=1) + 0.5*rng.normal(size=3)
    d = x - beacons; r = np.linalg.norm(d, axis=1)
    H = d/r[:, None]                                # Jacobian of the ranges
    K = P @ H.T @ np.linalg.inv(H @ P @ H.T + R)
    x = x + K @ (z - r); P = (np.eye(2) - K @ H) @ P
    print(k, x.round(2), "sigma", np.sqrt(np.diag(P)).round(2))
```

After six updates the estimate is still 1 m off, while the filter claims 0.2 m. The first step was linearized at the wrong place, and the filter became sure of a wrong answer. Start with a decent guess, repeat the first update at the improved position (**iterated EKF**), or use a UKF.

## Simple alternative

The **complementary filter** mixes gyro and accelerometer: `angle = 0.98*(angle + gyro*dt) + 0.02*accel_angle`. One line, good enough for many small UAVs.

:::challenge python Scalar Kalman filter
Write `kf1(z, q, r, x0, p0)`: estimates for a constant that wanders slowly ($F=H=1$). For each measurement predict (`p += q`), then update. Return the list of estimates.
---start
def kf1(z, q, r, x0, p0):
    ...
---test
e = kf1([1.0, 1.0], 0.0, 1.0, 0.0, 1.0)
assert abs(e[0] - 0.5) < 1e-12 and abs(e[1] - 2/3) < 1e-12, e
import random
random.seed(1)
e = kf1([5 + random.gauss(0, 1) for _ in range(500)], 0.0, 1.0, 0.0, 100.0)
assert abs(e[-1] - 5) < 0.15
print("with q = 0 it is a running mean:", round(e[-1], 3))
---solution
def kf1(z, q, r, x0, p0):
    x, p, out = x0, p0, []
    for m in z:
        p += q
        k = p/(p + r)
        x += k*(m - x)
        p *= 1 - k
        out.append(x)
    return out
:::

## Check yourself

??? Prior variance 4, measurement variance 1, scalar with $H=1$. What is the Kalman gain?
= 0.8 ~ 1%
! $4/(4+1)$.

??? And the variance after the update?
= 0.8 ~ 1%
! $(1-0.8)\cdot4$.

??? In NumPy, write the covariance prediction line for `P`, `F`, `Q`.
~ P = F @ P @ F.T + Q
! In MATLAB: `P = F*P*F' + Q`.

??? In MATLAB, write the state update `x` from gain `K`, measurement `z` and matrix `H`.
~ x = x + K*(z - H*x)
~ x = x + K*(z-H*x)
! $z-Hx$ is the innovation.

??? Your filter ignores the sensor after some minutes and drifts away. What happened?
* $Q$ is too small, so $P$ and the gain went to almost zero
- $R$ is too small
- The sample rate is too high
! The filter is too sure of its model.

??? The mean normalized innovation squared is 9 with one sensor. What does that say, and what do you try?
& The innovations are about three times larger than the filter expects, so it is overconfident. The sensor noise may be larger than $R$, the model may be worse than $Q$ says, or there is a bias or a wrong sign or time stamp. Check raw data for bias and delay, measure $R$ in a static test, then raise $Q$ until the statistic is near one.
+ Filter is overconfident: errors three times what it expects
+ Check bias, delay or model errors
+ Raise $Q$ or $R$
