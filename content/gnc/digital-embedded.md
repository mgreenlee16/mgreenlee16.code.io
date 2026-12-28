---
title: Digital control and embedded code
blurb: Sampling, discretization, filters, fixed-rate loops, and how a flight controller's code is built.
mins: 45
---
## From $s$ to $z$

A computer reads, computes and writes every $T$ seconds. $z=e^{sT}$, and poles must lie **inside the unit circle**.

| Method | Replace $s$ by | |
|---|---|---|
| Forward Euler | $\frac{z-1}{T}$ | simple, can be unstable |
| Backward Euler | $\frac{z-1}{Tz}$ | stable |
| **Tustin** (bilinear) | $\frac2T\frac{z-1}{z+1}$ | good for controllers and filters |
| Zero-order hold | exact for held inputs | good for plants |

```matlab run
s = tf('s');
C = (0.5*s + 1)/(0.05*s + 1);
Cd = c2d(C, 0.01, 'tustin');
[num, den] = tfdata(Cd, 'v')
```

That gives the difference equation $u_k=-a_1u_{k-1}+b_0e_k+b_1e_{k-1}$: one line of C.

The hold adds a delay of about $T/2$, and computing adds more. At crossover $\omega_c$ this costs $\omega_c\,1.5T\cdot57.3°$ of phase when you write the output one sample later.

## Filters

A first-order low-pass: $y_k=y_{k-1}+\alpha(x_k-y_{k-1})$ with $\alpha=\dfrac{T}{\tau+T}$. Second-order filters (**biquads**) for notches:

```python run
import numpy as np
from scipy import signal
fs = 1000.0
b, a = signal.iirnotch(120, Q=5, fs=fs)
print("b =", b.round(5), " a =", a.round(5))
t = np.arange(2000)/fs
x = np.sin(2*np.pi*5*t) + 0.5*np.sin(2*np.pi*120*t)
s1 = s2 = 0.0; y = np.empty_like(x)
for k, v in enumerate(x):                  # direct form II transposed, as you would write it in C
    y[k] = b[0]*v + s1
    s1 = b[1]*v - a[1]*y[k] + s2
    s2 = b[2]*v - a[2]*y[k]
print("left at 120 Hz:", abs(np.fft.rfft(y[1000:])[120]*2/1000).round(4), " kept at 5 Hz:", abs(np.fft.rfft(y[1000:])[5]*2/1000).round(4))
```

**Aliasing**: a vibration at 480 Hz sampled at 500 Hz looks like 20 Hz. Only an **analog** filter before the converter, or fast sampling with digital filtering, prevents this.

## A fixed-rate loop

```c run file=loop.c
#include <stdio.h>
#include <stdint.h>
#include <stdbool.h>

/* hardware layer: replaced by drivers on the real board */
static uint32_t now_us = 0;
static uint32_t micros(void) { return now_us += 37; }
static float read_gyro(void) { return 0.1f; }
static void write_servo(float cmd) { (void)cmd; }

#define PERIOD_US 2000u                      /* 500 Hz */

typedef struct { float b0, b1, a1, e1, u1; } Lead;

static float lead_step(Lead *c, float e)
{
    float u = -c->a1 * c->u1 + c->b0 * e + c->b1 * c->e1;
    c->e1 = e; c->u1 = u;
    return u;
}

static inline float clampf(float x, float lo, float hi)
{
    return x < lo ? lo : x > hi ? hi : x;
}

int main(void)
{
    Lead c = { .b0 = 9.1818f, .b1 = -9.0f, .a1 = -0.81818f };
    uint32_t next = micros(), overruns = 0, steps = 0;
    while (steps < 1000) {                   /* on the board: while (true) */
        uint32_t t = micros();
        if ((int32_t)(t - next) < 0) continue;       /* correct even when the counter wraps */
        if (t - next > PERIOD_US) overruns++;
        next += PERIOD_US;                   /* not t + PERIOD: that would drift */
        write_servo(clampf(lead_step(&c, 0.0f - read_gyro()), -1.0f, 1.0f));
        steps++;
    }
    printf("%u steps in %.3f s, %u overruns\n", (unsigned)steps, now_us * 1e-6, (unsigned)overruns);
    return 0;
}
```

Rules for flight code:

- No `malloc` after start, no unbounded loops, no recursion (**MISRA C**, NASA/JPL's "Power of 10").
- `volatile` for variables shared with interrupts. Keep interrupts short.
- Use `float` constants (`0.1f`): `double` is slow on small chips.
- **Watchdog**: resets the processor if the loop hangs.
- Check every sensor value: range, age, NaN.
- Safe state on lost link.

## Platforms

Arduino and ESP32 to learn, STM32 for real boards, Raspberry Pi for Linux jobs. **PX4** and **ArduPilot** are complete open autopilots with simulators (SITL). **ROS 2** connects programs on robots. Buses: UART, I²C, SPI, CAN. Real-time systems: FreeRTOS, NuttX, Zephyr.

:::challenge c Low-pass filter
Write `float lowpass(float *state, float x, float alpha)`: update `*state` by `alpha*(x - *state)` and return the new state.
---start
#include <stdio.h>

float lowpass(float *state, float x, float alpha)
{
    /* your code */
}

int main(void)
{
    float s = 0;
    for (int i = 0; i < 3; i++) printf("%.3f ", lowpass(&s, 1.0f, 0.5f));
    printf("%.3f\n", s);
    return 0;
}
---expect
0.500 0.750 0.875 0.875
---solution
#include <stdio.h>

float lowpass(float *state, float x, float alpha)
{
    *state += alpha * (x - *state);
    return *state;
}

int main(void)
{
    float s = 0;
    for (int i = 0; i < 3; i++) printf("%.3f ", lowpass(&s, 1.0f, 0.5f));
    printf("%.3f\n", s);
    return 0;
}
:::

## Check yourself

??? A continuous pole at $s=-20$, $T=0.01$ s. Where is it in the $z$ plane?
= 0.8187 ~ 1%
! $e^{-0.2}$.

??? In MATLAB, discretize `C` with sample time `Ts` by Tustin's method into `Cd`.
~ Cd = c2d(C, Ts, 'tustin')
~ Cd = c2d(C, Ts, "tustin")
! The default is `'zoh'`.

??? You sample at 200 Hz. A motor vibrates at 190 Hz. At what frequency does it appear, in Hz?
= 10 ~ 0 Hz
! $|190-200|$.

??? In C, declare a flag `ready` that an interrupt sets and the main loop reads. Use type `bool`.
~ volatile bool ready;
~ volatile bool ready = false;
~ static volatile bool ready;
~ static volatile bool ready = false;
! Without `volatile` the compiler may read it only once.

??? Time constant 50 ms, sample time 5 ms. What is $\alpha=T/(\tau+T)$?
= 0.0909 ~ 1%
! Smaller α filters more and lags more.

??? Why is `delay(2)` at the end of a loop a poor way to get 500 Hz?
& The loop time becomes 2 ms plus the time of the computation, which also varies, so the rate is lower and jitters, and gains tuned for a fixed step are wrong. Nothing else can run during the delay. Schedule against an absolute time that advances by the period, or use a timer interrupt or RTOS task, and count overruns.
+ Period becomes delay plus compute time, with jitter
+ Use a timer or absolute schedule
