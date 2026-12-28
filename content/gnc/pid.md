---
title: PID control
blurb: What each term does, tuning, saturation and windup, and a discrete controller you can put on a board.
mins: 40
---
## Three terms

$$u=K_pe+K_i\int e\,dt+K_d\frac{de}{dt},\qquad e=r-y$$

| Term | Does | Costs |
|---|---|---|
| P | reacts to the error now | steady error on many plants |
| I | removes steady error | less stability, windup |
| D | reacts to the trend, adds damping | amplifies noise |

:::lab pid

## Tuning by hand

1. Set $K_i=K_d=0$. Raise $K_p$ until the response is fast with some overshoot.
2. Add $K_d$ until overshoot is acceptable.
3. Add $K_i$ until steady error disappears fast enough.
4. Check margins and actuator use, not just the plot.

In MATLAB: `C = pidtune(G, 'PID')`, `T = feedback(C*G, 1)`, `step(T)`, `margin(C*G)`.

```matlab run
s = tf('s');
G = 1/(s*(s + 2)*(s + 8));             % a servo with a lag
C = 60 + 8*s/(0.02*s + 1);             % PD with a filter on D
T = feedback(C*G, 1);
[y, t] = step(T, 5);
i10 = find(y > 0.1, 1); i90 = find(y > 0.9, 1);
fprintf('rise %.2f s, overshoot %.1f %%\n', t(i90) - t(i10), 100*(max(y) - 1))
[gm, pm] = margin(C*G);
fprintf('gain margin %.1f dB, phase margin %.0f deg\n', 20*log10(gm), pm)
```

`stepinfo(T)` prints rise time, overshoot and settling time in one go.

## In code

A real controller runs at fixed time steps and has limits:

```c run file=pid.c
#include <stdio.h>

typedef struct {
    float kp, ki, kd;      /* gains */
    float tau;             /* filter time of the derivative, s */
    float umin, umax;      /* actuator limits */
    float integral, d, y_old;
    int started;
} Pid;

float pid_step(Pid *c, float r, float y, float dt)
{
    float e = r - y;
    if (!c->started) { c->y_old = y; c->started = 1; }
    /* derivative of the measurement, not of the error: no kick when r jumps */
    float raw = -(y - c->y_old) / dt;
    c->d += dt / (c->tau + dt) * (raw - c->d);
    c->y_old = y;

    float u = c->kp * e + c->integral + c->kd * c->d;
    float lim = u > c->umax ? c->umax : u < c->umin ? c->umin : u;
    /* anti-windup: integrate only when not pushing further into the limit */
    if (u == lim || (u > lim && e < 0) || (u < lim && e > 0))
        c->integral += c->ki * e * dt;
    return lim;
}

int main(void)
{
    Pid c = { .kp = 4, .ki = 2, .kd = 1.5f, .tau = 0.02f, .umin = -1, .umax = 1 };
    float x = 0, v = 0, dt = 0.01f, peak = 0;
    for (int i = 0; i <= 1500; i++) {
        float u = pid_step(&c, 1.0f, x, dt);
        v += dt * (u - 0.2f);              /* unit mass with a steady push of -0.2 */
        x += dt * v;
        if (x > peak) peak = x;
        if (i % 300 == 0) printf("t = %4.1f  x = %6.3f  u = %6.3f\n", i * dt, x, u);
    }
    printf("overshoot %.0f%%\n", 100 * (peak - 1));
    return 0;
}
```

- **Windup**: while the actuator is at its limit, the integral keeps growing, and later causes a large overshoot. Always prevent it.
- **Derivative kick**: differentiate the measurement, and filter it.
- Sample 20 to 40 times faster than the closed-loop bandwidth.
- Fixed `dt` from a timer. Never assume it: measure it or have the scheduler guarantee it.

:::challenge python Discrete PI with anti-windup
Write a class `PI(kp, ki, dt, lo, hi)` with `step(e)`. Compute `u = kp*e + I` with the current integral `I` (0 at start). Clamp it to `[lo, hi]`. Then add `ki*e*dt` to `I`, but only if `u` was not clamped. Return the clamped value.
---start
class PI:
    def __init__(self, kp, ki, dt, lo, hi):
        ...

    def step(self, e):
        ...
---test
c = PI(2.0, 1.0, 0.1, -1.0, 1.0)
assert c.step(0.1) == 0.2
assert abs(c.step(0.1) - 0.21) < 1e-12
for _ in range(100): assert c.step(5.0) == 1.0
assert abs(c.step(0.0) - 0.02) < 1e-12, "the integral must not wind up"
print("no windup")
---solution
class PI:
    def __init__(self, kp, ki, dt, lo, hi):
        self.kp, self.ki, self.dt, self.lo, self.hi = kp, ki, dt, lo, hi
        self.I = 0.0

    def step(self, e):
        u = self.kp*e + self.I
        out = min(max(u, self.lo), self.hi)
        if out == u:
            self.I += self.ki*e*self.dt
        return out
:::

## Check yourself

??? Which term removes the steady-state error of a constant disturbance?
~ I
~ integral
~ Ki
~ the integral term
! It keeps growing until the error is zero.

??? $G=\dfrac{2}{s+1}$ with a P controller $K_p=9$ and unit feedback. What is the steady-state value for a unit step?
= 0.947 ~ 1%
! $18/(1+18)$.

??? In MATLAB, write the closed loop `T` of controller `C` and plant `G` with unit negative feedback.
~ T = feedback(C*G, 1)
~ T = feedback(G*C, 1)
! `C*G/(1+C*G)` also works but keeps cancelled poles.

??? Write one line of C that adds the integral term: `c->integral` grows by gain `c->ki` times error `e` times `dt`.
~ c->integral += c->ki * e * dt;
~ c->integral += c->ki*e*dt;
~ c->integral = c->integral + c->ki * e * dt;
! `c` is a pointer, so use `->`.

??? A drone climbs well but overshoots by 5 m after long climbs at full throttle. What is wrong, and how do you fix it?
& Integrator windup: at full throttle the output is saturated, but the integral keeps adding error. After reaching the height, it needs a long time to unwind. Stop integrating while saturated, clamp the integral, or use back-calculation. A smoother reference also helps.
+ Integral windup during saturation
+ Conditional integration, clamping or back-calculation
