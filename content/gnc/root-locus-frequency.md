---
title: Root locus and frequency response
blurb: See how gain moves poles, read margins from a Bode plot, and design lead and lag compensators.
mins: 45
---
## Root locus

With gain $K$ in the loop, the closed-loop poles solve $1+KG(s)=0$. The root locus shows their paths as $K$ grows.

- Branches start at open-loop poles and end at zeros or infinity.
- On the real axis: to the left of an odd number of poles and zeros.
- Asymptote angles: $(2k+1)180°/(n-m)$, center $\dfrac{\sum p-\sum z}{n-m}$.

:::lab rootlocus

```matlab run
s = tf('s');
G = 1/(s*(s + 1)*(s + 5));
for K = [1 5 30 40]
  p = pole(feedback(K*G, 1));
  fprintf('K = %2d  poles: %s\n', K, sprintf('%6.2f%+.2fi  ', [real(p) imag(p)]'));
end
[gm, pm, wg, wp] = margin(G);
fprintf('unstable above K = %.1f, at %.2f rad/s\n', gm, wg)
```

`rlocus(G)` draws it, and `[K, p] = rlocfind(G)` lets you click a point.

## Bode and margins

For a sine input, the steady output is a sine with gain $|G(i\omega)|$ and phase $\angle G(i\omega)$.

- **Gain margin**: how much gain you can add before the loop is unstable. Read it where the phase is −180°.
- **Phase margin**: how much more lag the loop tolerates. Read it where the gain is 0 dB.
- Aim for 6 dB and 45° or more.
- For second-order loops, $\zeta\approx PM/100$, and bandwidth is near the gain crossover.

A **delay** $\tau$ takes away phase: $\omega\tau\cdot57.3°$. At 20 rad/s, 20 ms costs 23°.

```python run fig
import numpy as np
import matplotlib.pyplot as plt
w = np.logspace(-2, 2, 4000); s = 1j*w
G = lambda s: 1/(s*(s + 1)*(s + 5))
def margins(L):
    mag, ph = 20*np.log10(abs(L)), np.degrees(np.unwrap(np.angle(L)))
    i, j = np.argmax(mag < 0), np.argmax(ph < -180)
    return w[i], 180 + ph[i], -mag[j]
K = 8
lead = (s/1.0 + 1)/(s/12 + 1)
for name, L in (("gain only", K*G(s)), ("with lead", K*lead*G(s))):
    wc, pm, gm = margins(L)
    print(f"{name}: crossover {wc:.2f} rad/s, phase margin {pm:.0f} deg, gain margin {gm:.1f} dB")
    plt.semilogx(w, np.degrees(np.unwrap(np.angle(L))), label=name)
plt.axhline(-180, color="k", lw=0.8); plt.xlabel("rad/s"); plt.ylabel("phase, deg"); plt.legend(); plt.show()
```

## Compensators

| | Form | Gives |
|---|---|---|
| Lead | $\dfrac{s/z+1}{s/p+1},\ z<p$ | phase near $\sqrt{zp}$: more margin, faster |
| Lag | $\dfrac{s+z}{s+p},\ z>p$ | more gain at low frequency: less steady error |
| Notch | $\dfrac{s^2+2\zeta_1\omega s+\omega^2}{s^2+2\zeta_2\omega s+\omega^2}$ | removes a structural resonance |

Maximum phase of a lead with $\alpha=p/z$: $\sin\phi_{max}=\dfrac{\alpha-1}{\alpha+1}$.

## Nyquist and sensitivity

$Z=N+P$: unstable closed-loop poles = clockwise encirclements of −1 + unstable open-loop poles. Use it for unstable plants, where margins on a Bode plot can mislead.

Sensitivity $S=\dfrac{1}{1+L}$ tells how disturbances get through. The peak $M_s=\max|S|$ is one over the smallest distance to −1. Keep $M_s<2$.

## Check yourself

??? $G=\dfrac{1}{s(s+1)(s+5)}$. At what gain $K$ does the closed loop reach the stability limit?
= 30 ~ 1%
! $s^3+6s^2+5s+K$: stable while $6\cdot5>K$ (Routh).

??? In MATLAB, get gain and phase margin of `L` into `gm` and `pm`.
~ [gm, pm] = margin(L)
~ [gm,pm] = margin(L)
! `gm` is a factor, not dB. Use `20*log10(gm)`.

??? Crossover at 15 rad/s, delay 30 ms. How many degrees of phase margin does the delay cost?
= 25.8 ~ 1% deg
! $15\cdot0.03\cdot57.3$.

??? A lead with $z=2$, $p=18$. What is the largest phase it adds, in degrees?
= 53.1 ~ 1% deg
! $\alpha=9$: $\arcsin(0.8)$.

??? In MATLAB, write the lead compensator $C(s)=\dfrac{s/2+1}{s/18+1}$, given `s = tf('s')`.
~ C = (s/2 + 1)/(s/18 + 1)
~ C = tf([1/2 1], [1/18 1])
~ C = (s/2+1)/(s/18+1)
! `bode(C)` shows its hump at 6 rad/s.

??? A flexible wing mode at 40 rad/s sits 10 dB above zero in your loop gain. What do you do?
& The mode crosses 0 dB with uncertain phase, so the loop may be unstable there. Reduce the loop gain at that frequency with a notch filter or roll-off below about −10 dB, taking care of the phase lag the filter adds at crossover, or place sensors where the mode is not seen. Allow for the uncertainty of the mode's frequency.
+ Gain-stabilize with notch or roll-off
+ The filter costs phase at crossover
+ Mode frequency is uncertain, so use a wide notch
