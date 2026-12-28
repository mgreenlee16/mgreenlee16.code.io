---
title: Models for control
blurb: From an ODE to a transfer function and state space, with poles, zeros, linearization and step responses.
mins: 40
---
## Three ways to write one system

A mass on a spring with a damper, pushed by a force:

$$m\ddot x+c\dot x+kx=F$$

| Form | Here | Good for |
|---|---|---|
| ODE | above | nonlinear simulation |
| Transfer function | $G(s)=\dfrac{X(s)}{F(s)}=\dfrac{1}{ms^2+cs+k}$ | frequency design, one input, one output |
| State space | $\dot x=Ax+Bu,\;y=Cx+Du$ | many inputs, computers, Kalman filters |

$$A=\begin{bmatrix}0&1\\-k/m&-c/m\end{bmatrix},\;B=\begin{bmatrix}0\\1/m\end{bmatrix},\;C=\begin{bmatrix}1&0\end{bmatrix},\;D=0$$

They connect through $G(s)=C(sI-A)^{-1}B+D$. The **poles** of $G$ are the eigenvalues of $A$.

```matlab run
m = 2; c = 1.2; k = 50;
G = tf(1, [m c k])
A = [0 1; -k/m -c/m]; B = [0; 1/m]; C = [1 0];
sys = ss(A, B, C, 0);
pole(G)
eig(A)
[wn, zeta] = damp(G)
```

The same in Python:

```python run
import numpy as np
from scipy import signal
m, c, k = 2.0, 1.2, 50.0
G = signal.TransferFunction([1], [m, c, k])
print("poles", G.poles.round(3))
wn, z = np.sqrt(k/m), c/(2*np.sqrt(k*m))
t, y = signal.step(G, T=np.linspace(0, 10, 2001))
print(f"wn {wn:.2f} rad/s, zeta {z:.3f}")
print(f"final value {y[-1]:.4f} (1/k = {1/k}), overshoot {100*(y.max()*k - 1):.1f}%, formula {100*np.exp(-np.pi*z/np.sqrt(1 - z*z)):.1f}%")
```

## Reading poles

| Pole | Response |
|---|---|
| $-a$ | $e^{-at}$, time constant $1/a$ |
| $-\sigma\pm i\omega_d$ | oscillation at $\omega_d$ that decays with $\sigma=\zeta\omega_n$ |
| on the imaginary axis | never decays |
| right half plane | grows: **unstable** |

Rules for a second-order step: settling time (2%) $\approx4/(\zeta\omega_n)$, overshoot $e^{-\pi\zeta/\sqrt{1-\zeta^2}}$, peak time $\pi/\omega_d$, rise time $\approx1.8/\omega_n$.

A **zero in the right half plane** makes the response start the wrong way. An aircraft's altitude dips first when the elevator commands a climb.

## Linearize

Real systems are nonlinear: $\dot x=f(x,u)$. Find a trim point with $f(x_0,u_0)=0$, then

$$A=\left.\frac{\partial f}{\partial x}\right|_0,\qquad B=\left.\frac{\partial f}{\partial u}\right|_0$$

```python run file=linearize.py
import numpy as np
def linearize(f, x0, u0, h=1e-6):
    """A and B by central differences."""
    x0, u0 = np.atleast_1d(x0).astype(float), np.atleast_1d(u0).astype(float)
    A = np.column_stack([(f(x0 + h*e, u0) - f(x0 - h*e, u0))/(2*h) for e in np.eye(len(x0))])
    B = np.column_stack([(f(x0, u0 + h*e) - f(x0, u0 - h*e))/(2*h) for e in np.eye(len(u0))])
    return A, B
g, l, b = 9.81, 0.5, 0.1
pend = lambda x, u: np.array([x[1], -g/l*np.sin(x[0]) - b*x[1] + u[0]])
for name, th in (("hanging", 0.0), ("upright", np.pi)):
    A, B = linearize(pend, [th, 0], [0])
    print(name, "eigenvalues", np.linalg.eigvals(A).round(3))
```

In MATLAB, [`linmod`](https://www.mathworks.com/help/simulink/slref/linmod.html) linearizes a Simulink model, and [`jacobian`](https://www.mathworks.com/help/symbolic/sym.jacobian.html) differentiates symbolic equations.

:::challenge python Step response numbers
Write `step_info(t, y)` returning `(overshoot_percent, settling_time)`. Use the last value as the final value. Settling time is the first time after which `y` stays within 2% of it.
---start
import numpy as np

def step_info(t, y):
    ...
---test
t = np.linspace(0, 20, 20001); z, w = 0.3, 2.0; wd = w*np.sqrt(1 - z*z)
y = 1 - np.exp(-z*w*t)*(np.cos(wd*t) + z/np.sqrt(1 - z*z)*np.sin(wd*t))
os, ts = step_info(t, y)
assert abs(os - 37.23) < 0.1, os
k = np.flatnonzero(abs(y - y[-1]) > 0.02*abs(y[-1]))[-1]
assert abs(ts - t[k + 1]) < 2e-3, ts
print(f"overshoot {os:.1f}%, settles in {ts:.2f} s")
---solution
import numpy as np

def step_info(t, y):
    end = y[-1]
    outside = np.flatnonzero(np.abs(y - end) > 0.02*abs(end))
    ts = t[outside[-1] + 1] if len(outside) else t[0]
    return 100*(y.max() - end)/end, ts
:::

## Check yourself

??? In MATLAB, create $G(s)=\dfrac{5}{s^2+2s+5}$ in the variable `G`.
~ G = tf(5, [1 2 5])
~ G = tf([5], [1 2 5])
~ G = tf(5, [1, 2, 5])
! Coefficients in falling powers of $s$.

??? What is $\zeta$ for $s^2+2s+5$?
= 0.447 ~ 1%
! $\omega_n=\sqrt5$, $2\zeta\omega_n=2$.

??? Estimate the 2% settling time for poles at $-0.8\pm3i$, in seconds.
= 5 ~ 1% s
! $4/0.8$.

??? In MATLAB, write the command that builds a state-space model `sys` from matrices `A`, `B`, `C`, `D`.
~ sys = ss(A, B, C, D)
! `tf(sys)` converts to a transfer function.

??? In MATLAB, plot the step response of `sys`.
~ step(sys)
! `stepinfo(sys)` gives the numbers.

??? Why can a linear controller fly a nonlinear aircraft?
& Near a trim point the nonlinear dynamics are well approximated by their linearization, and feedback keeps deviations small, so the approximation stays valid. Over the flight envelope the linear model changes, so gains are scheduled with dynamic pressure or Mach number, and the design is checked in the nonlinear simulation.
+ Small deviations around trim, kept small by feedback
+ Gain scheduling over the envelope
+ Verify with the nonlinear model
