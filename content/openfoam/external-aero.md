---
title: External aerodynamics
blurb: Flow over a cylinder, a flat plate and an airfoil with turbulence models, forces and y+.
mins: 50
---
## The recipe

1. Mesh with a far boundary, wall spacing for the wanted $y^+$.
2. `U`, `p`, `nut`, and `k`, `omega` or `nuTilda` in `0/`.
3. Model in `constant/turbulenceProperties`.
4. `forceCoeffs`, `yPlus` and `wallShearStress` in `controlDict`.
5. `simpleFoam`. Watch forces, not only residuals.

## Laminar cylinder, $Re=100$

:::lab foam-builder {"kind":"cylinder"}

The builder's case, run on v2412 with `pimpleFoam`, gives $St=fD/U=0.166$ and a mean $C_D$ of 1.37. Published values are about 0.164 to 0.167 and 1.33 to 1.36.

```python run
import numpy as np
# the frequency from a lift history, as you would read it from postProcessing/forces/0/coefficient.dat
t = np.arange(0, 60, 0.05)
cl = 0.33*np.sin(2*np.pi*0.166*t)*(1 - np.exp(-t/8)) + 0.002*np.sin(9*t)
c = cl[t > 20] - cl[t > 20].mean()
f = np.fft.rfftfreq(8*c.size, 0.05)
print("St =", f[np.argmax(np.abs(np.fft.rfft(c*np.hanning(c.size), 8*c.size)))].round(4))
```

## Turbulent plate

:::lab foam-builder {"kind":"plate"}

| Mesh | $y^+$ | $C_D$ |
|---|---|---|
| Resolved wall | 1.1 | 0.00345 |
| Wall functions | 54 | 0.00349 |

Both results are from v2412 runs with the SST model at $Re_L=5\times10^6$. The one-seventh-power estimate $0.031/Re^{1/7}$ is 0.0034.

## Turbulence files

```foam file=constant/turbulenceProperties
simulationType  RAS;
RAS
{
    RASModel        kOmegaSST;
    turbulence      on;
    printCoeffs     on;
}
```

| Field at the wall | $y^+\approx1$ | $y^+>30$ |
|---|---|---|
| `k` | `fixedValue` 1e-12, or `kLowReWallFunction` | `kqRWallFunction` |
| `omega` | `omegaWallFunction` | `omegaWallFunction` |
| `nut` | `nutLowReWallFunction`, or `calculated 0` | `nutkWallFunction` |
| `nuTilda` (SA) | `fixedValue 0` | `fixedValue 0` |

## An airfoil, and a warning

`$FOAM_TUTORIALS/incompressible/simpleFoam/airFoil2D` runs in seconds. With `forceCoeffs` and `yPlus` added, a v2412 run gives:

```text
chord 35.05 m, alpha 8.0 degrees, Re 9.1e7
Cl = 0.924   Cd = 0.0315
patch walls y+ : min = 1028, max = 13070, average = 7186
```

The lift looks fine. The **drag** is about four times what an attached airfoil at this Reynolds number should have, and $y^+=7186$ explains part of it: the wall function is far outside its range, and there are only 78 cells around the airfoil.

> [!key]
> Tutorials show how to set up a run. They are not validated solutions. Always work out the Reynolds number and $y^+$ of what you copied.

## Angle of attack

Turn the **flow**, not the mesh, and turn the force directions with it:

```python run
import math
U, a = 30, math.radians(5)
print(f"U        ({U*math.cos(a):.4f} {U*math.sin(a):.4f} 0)")
print(f"dragDir  ({math.cos(a):.5f} {math.sin(a):.5f} 0)")
print(f"liftDir  ({-math.sin(a):.5f} {math.cos(a):.5f} 0)")
k = 1.5*(U*0.001)**2; nut = 1.5e-5*5
print(f"k {k:.2e}  omega {k/nut:.3g}")
```

:::challenge python Polar from result files
Each run folder holds a `coefficient.dat`: comment lines start with `#`, then rows with time, Cd, Cl separated by tabs or spaces. Write `mean_tail(text, col, frac)`: the mean of column `col` over the last `frac` of the rows.
---start
def mean_tail(text, col, frac):
    ...
---test
t = "# Force coefficients\n# Time\tCd\tCl\n" + "\n".join(f"{i}\t{0.02 + (i < 50)}\t{0.5}" for i in range(100)) + "\n"
assert abs(mean_tail(t, 1, 0.5) - 0.02) < 1e-12
assert mean_tail(t, 2, 0.1) == 0.5
print("averages only the converged part")
---solution
def mean_tail(text, col, frac):
    rows = [l.split() for l in text.splitlines() if l.strip() and not l.startswith("#")]
    n = max(1, round(frac*len(rows)))
    tail = [float(r[col]) for r in rows[-n:]]
    return sum(tail)/len(tail)
:::

## Check yourself

??? A cylinder of 20 mm sheds at 166 Hz in a flow of 20 m/s. What is the Strouhal number?
= 0.166 ~ 1%
! $fD/U$.

??? A 2-D mesh has a chord of 0.5 m and is 0.02 m thick. What `Aref` do you give?
= 0.01 ~ 0
! Chord times thickness of the mesh in the empty direction. Forgetting this is the most common reason for coefficients that are wrong by a round factor.

??? After a `simpleFoam` run, write the command that computes `yPlus` from the latest time only.
~$ simpleFoam -postProcess -func yPlus -latestTime
! `postProcess -func yPlus` alone does not load the turbulence model.

??? For $U=40$ m/s, $I=0.5\%$, $\nu=1.5\times10^{-5}$ and $\nu_t/\nu=2$: what is $\omega$ at the inlet, in 1/s?
= 2000 ~ 1%
! $k=1.5\cdot0.2^2=0.06$ and $\omega=0.06/3\times10^{-5}$.

??? Your airfoil run has flat residuals at 1e-5 and $C_L$ still climbs slowly. What do you do?
& Keep running and judge by the force history, since circulation takes long to develop with a far boundary. Check that the residual control does not stop the run too early, tighten the linear solver tolerances, and only stop when the forces change by less than you need over several hundred iterations.
+ Judge by the forces, continue the run
+ Tighten or remove early stopping criteria
