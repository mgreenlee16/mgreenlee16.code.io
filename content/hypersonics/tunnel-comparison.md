---
title: Comparing with wind-tunnel data
blurb: Freestream from stagnation conditions, matching what was measured, spectra, and honest error bars.
mins: 40
---
## Simulate the experiment, not the drawing

| Question | Why |
|---|---|
| Which $p_0$, $T_0$, at which time in the run? | They fall during the run |
| Measured Mach number? | Depends on nozzle boundary layer and $Re$ |
| Wall temperature, along $x$? | It changes heating and stability. Metal and plastic parts differ |
| Angle of attack and its error? | 0.1° moves transition on a cone |
| Real nose radius? | "Sharp" is often 0.1 to 0.2 mm |
| Quiet or noisy? | $N$ at transition |
| What does the sensor average over? | Area and bandwidth |

```python run file=freestream.py
import math
def mu(T, law="sutherland"):
    if law == "keyes":                       # better for air below about 110 K
        return 1.488e-6*math.sqrt(T)/(1 + 122.1/T*10**(-5/T))
    return 1.458e-6*T**1.5/(T + 110.4)
def freestream(M, p0, T0, law="sutherland"):
    f = 1 + 0.2*M*M
    T, p = T0/f, p0/f**3.5
    rho, u = p/(287.05*T), M*math.sqrt(1.4*287.05*T)
    return dict(T=T, p=p, rho=rho, u=u, Re_per_m=rho*u/mu(T, law))
for law in ("sutherland", "keyes"):
    s = freestream(6.0, 1.0e6, 430.0, law)
    print(f"{law:10s} T {s['T']:.1f} K  p {s['p']:.0f} Pa  u {s['u']:.0f} m/s  Re/m {s['Re_per_m']:.3e}")
```

The viscosity law alone changes the unit Reynolds number by 10%. Say which one you used.

## How sure is the condition?

```python run
import numpy as np
rng = np.random.default_rng(0)
n = 200000
M  = rng.normal(6.0, 0.03, n); p0 = rng.normal(1.0e6, 1.0e4, n); T0 = rng.normal(430, 6, n)
f = 1 + 0.2*M*M; T = T0/f; p = p0/f**3.5
re = p/(287.05*T)*M*np.sqrt(1.4*287.05*T)/(1.458e-6*T**1.5/(T + 110.4))
for k, v in (("p", p), ("T", T), ("Re/m", re)):
    print(f"{k:5s} {v.mean():.4g}  +/- {v.std()/v.mean():.1%}")
```

Half a percent in Mach number gives about 3% in static pressure.

## Spectra

:::lab psd

- Compare **peak frequency** first. It tests boundary-layer thickness.
- Normalize pressure by the local mean or edge pressure.
- Correct for sensor size: a 1 mm sensor averages over a 3 mm wave and shows about 80 to 85% of the amplitude.
- Computed $N$ factors give **relative** growth. To compare amplitudes, anchor them at one sensor and compare growth between sensors.

## Images

Turn the solution into what the camera sees: schlieren shows $\partial\rho/\partial y$ integrated along the line of sight. For an axisymmetric flow, integrate through the cone before you compare.

:::challenge python Growth between two sensors
Two sensors at `x1` and `x2` have spectra `P1` and `P2` (power, Pa²/Hz) at the same frequencies. Write `growth(P1, P2, x1, x2)`: the spatial amplitude growth rate $-\alpha_i=\dfrac{\ln(A_2/A_1)}{x_2-x_1}$. Remember that power is amplitude squared.
---start
import numpy as np

def growth(P1, P2, x1, x2):
    ...
---test
P1 = np.array([1e-4, 4e-4]); a = np.array([10.0, 30.0])
P2 = P1*np.exp(2*a*0.05)
r = growth(P1, P2, 0.30, 0.35)
assert r is not None and np.allclose(r, a), r
print("growth rates", r.round(3), "1/m")
---solution
import numpy as np

def growth(P1, P2, x1, x2):
    return 0.5*np.log(P2/P1)/(x2 - x1)
:::

## Report

Put these in every comparison: conditions with uncertainty, wall temperature, code, version and flux, mesh and refinement error, laminar or turbulent, viscosity law, and what you did **not** match.

## Check yourself

??? $p_0=900$ kPa, $M=6$. What is the static pressure in Pa?
= 570 ~ 1% Pa
! Divide by $8.2^{3.5}$.

??? A spectrum's power rises by a factor of 100 between two sensors. By what factor does the amplitude rise?
= 10 ~ 0
! Then $\Delta N=\ln10=2.3$.

??? Your computed second-mode peak is 260 kHz, and the measured one is 235 kHz. By about how many percent is the computed boundary layer too thin?
= 9.6 ~ 6% %
! $f\propto1/\delta$, so $235/260=0.904$.

??? With SciPy, estimate the power spectral density of `p` sampled at `fs` with segments of 4096. Write the line that returns `f, P`.
~ f, P = welch(p, fs, nperseg=4096)
~ f, P = signal.welch(p, fs, nperseg=4096)
~ f, P = scipy.signal.welch(p, fs, nperseg=4096)
~ f, P = welch(p, fs=fs, nperseg=4096)
~ f, P = signal.welch(p, fs=fs, nperseg=4096)
! It averages over overlapping windows.

??? Peak frequency in the experiment is 10% lower than computed on a cone. List the checks in a sensible order.
& Frequency scales with edge velocity over boundary-layer thickness, so check what sets thickness: the wall temperature used, the stagnation pressure and temperature at the time of the measurement, Mach number, viscosity law, and distance from the tip including nose radius. Then angle of attack, using sensors on opposite sides, then the mesh and mean-flow convergence.
+ Frequency depends on boundary-layer thickness
+ Wall temperature, stagnation conditions, viscosity or position
+ Angle of attack or mesh
