---
title: Statistics and regression
blurb: Fits, residuals, confidence bands, outliers, design of experiments and curve fitting.
mins: 40
---
## Least squares

$$\min_\beta\|X\beta-y\|^2,\qquad\operatorname{cov}\beta=s^2(X^TX)^{-1}$$

```python run fig file=fit.py
import numpy as np
import matplotlib.pyplot as plt
from scipy import stats
alpha = np.array([-4, -2, 0, 2, 4, 6, 8.0])
CL = np.array([-0.205, 0.012, 0.226, 0.431, 0.655, 0.852, 1.069])
X = np.c_[np.ones_like(alpha), alpha]
beta, *_ = np.linalg.lstsq(X, CL, rcond=None)
r = CL - X @ beta
dof = len(CL) - 2
s2 = r @ r/dof
cov = s2*np.linalg.inv(X.T @ X)
t = stats.t.ppf(0.975, dof)
print(f"slope {beta[1]:.4f} +/- {t*np.sqrt(cov[1, 1]):.4f} per deg = {np.degrees(beta[1]):.2f} per rad")
print(f"zero-lift angle {-beta[0]/beta[1]:.2f} deg,  R^2 = {1 - r @ r/((CL - CL.mean())**2).sum():.5f}")
a = np.linspace(-5, 9, 50); A = np.c_[np.ones_like(a), a]
band = t*np.sqrt(np.einsum("ij,jk,ik->i", A, cov, A))
plt.plot(alpha, CL, "o"); plt.plot(a, A @ beta); plt.fill_between(a, A @ beta - band, A @ beta + band, alpha=0.3)
plt.xlabel("alpha, deg"); plt.ylabel("CL"); plt.show()
```

> [!key]
> **Plot the residuals.** They should look like noise. A curve or a funnel means that the model is wrong. $R^2$ near 1 does not prove a good model.

`np.polyfit`, MATLAB's `polyfit`, `fitlm` and backslash do the same.

## Nonlinear fits

```python run
import numpy as np
from scipy.optimize import curve_fit
rng = np.random.default_rng(5)
f = np.linspace(100, 600, 101)                                   # kHz
peak = lambda f, A, f0, w, c: A*np.exp(-0.5*((f - f0)/w)**2) + c
y = peak(f, 2.0, 270, 25, 0.3) + rng.normal(0, 0.05, f.size)
p, C = curve_fit(peak, f, y, p0=[y.max(), f[y.argmax()], 30, 0])
print("start at the highest point:", p.round(2), "+/-", np.sqrt(np.diag(C)).round(2))
p, C = curve_fit(peak, f, y, p0=[1, 550, 10, 0], maxfev=5000)
print("start far away:            ", p.round(2))
```

The second start never saw the peak: moving it a little changes nothing there. Take start values from the data: the highest point, or the frequency from an FFT.

## Outliers

Never delete a point because it is inconvenient. Find the cause. If you use a rule (3σ, Chauvenet), state it before you look. Robust fits, `loss="soft_l1"` in `least_squares`, reduce the influence of outliers.

## Design of experiments

- **Randomize** the order of runs, so that drift does not look like an effect.
- **Repeat** some points.
- **Factorial** designs change several factors together and show interactions, with fewer runs than one at a time.
- **Latin hypercube** for computer experiments: `scipy.stats.qmc.LatinHypercube`.

## Tests

A $t$-test asks if two means differ. A small $p$-value says that the data would be surprising if there were no difference. It is not the probability that you are right. Report the **size** of the effect with its interval.

:::challenge python Fit a power law
Data follow $y=ax^n$. Write `power_law(x, y)` returning `(a, n)` from a straight-line fit of the logarithms.
---start
import numpy as np

def power_law(x, y):
    ...
---test
x = np.array([1., 2, 4, 8])
a, n = power_law(x, 3*x**-0.5)
assert abs(a - 3) < 1e-12 and abs(n + 0.5) < 1e-12
print(f"y = {a:.2f} x^{n:.2f}")
---solution
import numpy as np

def power_law(x, y):
    n, la = np.polyfit(np.log(x), np.log(y), 1)
    return np.exp(la), n
:::

## Check yourself

??? In NumPy, fit a second-degree polynomial to `x`, `y` and store the coefficients in `c`.
~ c = np.polyfit(x, y, 2)
! `np.polyval(c, x)` evaluates it. Same names in MATLAB.

??? In MATLAB, solve the least-squares problem $X\beta\approx y$ with one operator.
~ beta = X\y
~ b = X\y
~ X\y
! It uses a QR factorization.

??? Errors of 0.08, 0.021 and 0.0052 on meshes with sizes 4, 2, 1. What order does a log-log fit give?
= 1.97 ~ 2%
! Nearly second order.

??? With SciPy, fit the function `f` to `t`, `y` starting at `[1, 2]`. Store parameters and covariance in `p, C`.
~ p, C = curve_fit(f, t, y, p0=[1, 2])
~ p, C = scipy.optimize.curve_fit(f, t, y, p0=[1, 2])
~ p, C = curve_fit(f, t, y, [1, 2])
! Standard errors: `np.sqrt(np.diag(C))`.

??? A sixth-degree polynomial goes through all seven points of a lift curve with $R^2=1$. Is that good?
& No. With seven points it has as many parameters as data, so it fits the noise exactly and has no degrees of freedom left to judge the error. It will oscillate between points and explode outside. Use the straight line that physics suggests, look at residuals, and test on points not used for the fit.
+ As many parameters as points: overfitting
+ Test on other data or use the physical model
