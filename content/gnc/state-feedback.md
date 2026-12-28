---
title: State feedback and LQR
blurb: Controllability, pole placement, optimal gains, integral action and observers.
mins: 45
---
## Move every pole

With all states known, $u=-Kx+K_rr$ gives $\dot x=(A-BK)x$. If the system is **controllable**, you can put the poles anywhere:

$$\operatorname{rank}\begin{bmatrix}B&AB&\cdots&A^{n-1}B\end{bmatrix}=n$$

```matlab run
% inverted pendulum on a cart: x, xdot, theta, thetadot
M = 0.5; m = 0.2; l = 0.3; g = 9.81;
A = [0 1 0 0; 0 0 -m*g/M 0; 0 0 0 1; 0 0 (M + m)*g/(M*l) 0];
B = [0; 1/M; 0; -1/(M*l)];
rank(ctrb(A, B))
K = place(A, B, [-3 -3.5 -4 -4.5])
eig(A - B*K)'
```

## LQR

Where should the poles go? LQR lets you say what matters instead, and minimizes

$$J=\int_0^\infty x^TQx+u^TRu\;dt,\qquad K=R^{-1}B^TP,\qquad A^TP+PA-PBR^{-1}B^TP+Q=0$$

**Bryson's rule** for a start: $Q_{ii}=1/(\text{largest acceptable }x_i)^2$, $R_{jj}=1/(\text{largest acceptable }u_j)^2$.

:::lab lqr

```python run file=lqr.py
import numpy as np
from scipy.linalg import solve_continuous_are
from scipy.integrate import solve_ivp

def lqr(A, B, Q, R):
    P = solve_continuous_are(A, B, Q, R)
    return np.linalg.solve(R, B.T @ P)

M, m, l, g = 0.5, 0.2, 0.3, 9.81
A = np.array([[0, 1, 0, 0], [0, 0, -m*g/M, 0], [0, 0, 0, 1], [0, 0, (M + m)*g/(M*l), 0]])
B = np.array([[0], [1/M], [0], [-1/(M*l)]])
Q = np.diag([1/0.2**2, 0, 1/0.1**2, 0])             # 20 cm and 0.1 rad are acceptable
for umax in (2.0, 20.0):
    K = lqr(A, B, Q, np.array([[1/umax**2]]))
    def f(t, z):                                     # the full nonlinear pendulum
        x, v, th, w = z
        u = -(K @ z)[0]
        a = (u + m*np.sin(th)*(l*w*w - g*np.cos(th)))/(M + m*np.sin(th)**2)
        return [v, a, w, (g*np.sin(th) - a*np.cos(th))/l]
    s = solve_ivp(f, (0, 6), [0, 0, 0.3, 0], max_step=0.01)
    u = -(K @ s.y)[0]
    print(f"umax {umax:4.0f}: K = {K.round(1)[0]}, largest force {abs(u).max():.1f} N, cart moves {abs(s.y[0]).max():.2f} m, end angle {s.y[2, -1]:.4f}")
```

The force passes 2 N even with `umax = 2`. The weights express a preference, not a limit. If the limit is hard, simulate it, or use model predictive control.

In MATLAB: `K = lqr(A, B, Q, R)`, discrete: `dlqr`.

LQR with all states has excellent margins (at least 60° and a factor from ½ to infinity). They are **not** guaranteed once an observer estimates the states.

## No steady error

Plain state feedback has no integral. Add the integral of the tracking error as a state:

$$\dot x_I=r-Cx,\qquad u=-Kx-K_Ix_I$$

Build the larger $A$ and $B$ and use LQR on it.

## Observers

If you measure only $y=Cx$, estimate the rest:

$$\dot{\hat x}=A\hat x+Bu+L(y-C\hat x)$$

$L$ comes from the dual problem: `L = place(A', C', poles)'`. Make the observer 3 to 6 times faster than the controller. **Separation principle**: for linear systems, poles of controller and observer can be designed separately. The best $L$ for given noise is the [Kalman filter](@gnc/estimation).

:::challenge python Controllability
Write `ctrb(A, B)` returning the controllability matrix, and `controllable(A, B)` returning `True` or `False`.
---start
import numpy as np

def ctrb(A, B):
    ...

def controllable(A, B):
    ...
---test
A = np.array([[0., 1], [-2, -3]]); B = np.array([[0.], [1]])
assert np.allclose(ctrb(A, B), [[0, 1], [1, -3]])
assert controllable(A, B)
assert not controllable(np.diag([1., 2]), np.array([[1.], [0]]))
print("ok")
---solution
import numpy as np

def ctrb(A, B):
    cols = [B]
    for _ in range(len(A) - 1):
        cols.append(A @ cols[-1])
    return np.hstack(cols)

def controllable(A, B):
    return bool(np.linalg.matrix_rank(ctrb(A, B)) == len(A))
:::

## Check yourself

??? In MATLAB, compute the LQR gain `K` from `A`, `B`, `Q`, `R`.
~ K = lqr(A, B, Q, R)
! The control law is `u = -K*x`.

??? $\dot x=x+u$. What gain $k$ in $u=-kx$ puts the pole at $-4$?
= 5 ~ 0
! $1-k=-4$.

??? In MATLAB, write the observer gain `L` with poles in the vector `p`, by duality with `place`.
~ L = place(A', C', p)'
~ L = place(A',C',p)'
~ L = place(A.', C.', p).'
! Transpose the inputs and the result.

??? The largest acceptable state deviation is 0.05 rad. What does Bryson's rule give for its entry in $Q$?
= 400 ~ 1%
! $1/0.05^2$.

??? You raise $R$ by 100. What happens?
* Smaller control effort and a slower response
- A faster response
- The closed loop becomes unstable
! Control has become more expensive in the cost.

??? Explain why LQR still needs simulation with limits, delays and errors in the model.
& LQR assumes a perfect linear model with all states measured and unlimited actuators. Real loops have saturation, rate limits, delays, noise and unmodeled dynamics. The guaranteed margins hold only at the plant input for that model and vanish with an observer. So check with a nonlinear simulation, margins, and Monte Carlo runs.
+ Assumes a perfect linear model and full state
+ Actuator limits, delays or noise not included
+ Test in nonlinear or Monte Carlo simulation
