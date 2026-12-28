---
title: Uncertainty
blurb: Bias, precision, propagation by formula and Monte Carlo, and reporting results that hold up.
mins: 40
---
## Two kinds

| | Random | Systematic (bias) |
|---|---|---|
| Repeating the test | scatters | same error every time |
| Averaging | helps: $s/\sqrt n$ | does not help |
| Found by | statistics | calibration, other methods |

Combine independent parts by root sum of squares. Expanded uncertainty: $U_{95}\approx2u$.

## Propagation

$$u_y^2=\sum_i\left(\frac{\partial y}{\partial x_i}u_i\right)^2$$

For products and powers, use relative values: if $y=x_1^ax_2^b$ then $\left(\frac{u_y}{y}\right)^2=\left(a\frac{u_1}{x_1}\right)^2+\left(b\frac{u_2}{x_2}\right)^2$.

:::lab montecarlo

```python run file=propagate.py
import numpy as np
def propagate(f, x, u, h=1e-6):
    """Linear propagation. Returns the value, its standard uncertainty and the share of each input."""
    x, u = np.array(x, float), np.array(u, float)
    d = np.array([(f(*(x + e)) - f(*(x - e)))/(2*e.sum()) for e in np.diag(h*np.maximum(abs(x), 1))])
    parts = (d*u)**2
    return f(*x), np.sqrt(parts.sum()), parts/parts.sum()
# heat flux from a thin film: q = 2 sqrt(k rho c / pi) dT / sqrt(t), for a constant flux
q = lambda krc, dT, t: krc*dT*np.sqrt(np.pi)/(2*np.sqrt(t))
x, u = [540.0, 8.0, 0.05], [27.0, 0.15, 0.0005]
v, s, share = propagate(q, x, u)
print(f"linear:      {v:.0f} +/- {2*s:.0f} W/m2 (95%)")
for n, p in zip(("sqrt(k rho c)", "temperature", "time"), share): print(f"  {n:14s} {p:5.1%}")
rng = np.random.default_rng(0)
mc = q(*(rng.normal(a, b, 200000) for a, b in zip(x, u)))
print(f"Monte Carlo: {mc.mean():.0f}, 95% from {np.percentile(mc, 2.5):.0f} to {np.percentile(mc, 97.5):.0f}")
```

Improve the largest part first. Here a better material property helps, and a better clock does nothing.

**Monte Carlo** handles strong nonlinearity and any distribution. For costly codes use Latin hypercube samples, polynomial chaos, or a surrogate.

## Reporting

- $q=17.1\pm1.8$ kW/m² (95%). One or two digits in the uncertainty, and the value to the same place.
- Say what is included.
- **Repeat runs** on another day after a new setup: the best check of your estimate.
- For CFD: grid (GCI), iteration, input uncertainty, model form. See [Verification](@cfd/verification).

Validation compares the difference $E=S-D$ with $u_{val}=\sqrt{u_{num}^2+u_{input}^2+u_D^2}$. If $|E|<U_{val}$, you cannot tell model error from noise.

:::challenge python Mean with a confidence interval
Write `mean_ci(x)`: mean and 95% half width $t_{0.975,n-1}\,s/\sqrt n$, using `scipy.stats.t.ppf`.
---start
import numpy as np
from scipy import stats

def mean_ci(x):
    ...
---test
m, h = mean_ci([10.1, 9.9, 10.3, 9.7])
assert abs(m - 10) < 1e-12 and abs(h - 0.41090) < 1e-4, h
print(f"{m:.2f} +/- {h:.2f}")
---solution
import numpy as np
from scipy import stats

def mean_ci(x):
    x = np.asarray(x, float)
    n = len(x)
    return x.mean(), stats.t.ppf(0.975, n - 1)*x.std(ddof=1)/np.sqrt(n)
:::

## Check yourself

??? $q=\frac12\rho V^2$, with 1% uncertainty in $\rho$ and 2% in $V$. What is the relative uncertainty of $q$ in percent?
= 4.12 ~ 1% %
! $\sqrt{1^2+(2\cdot2)^2}$.

??? Standard deviation 0.6, 36 samples. What is the standard uncertainty of the mean?
= 0.1 ~ 0
! Only for independent samples.

??? In NumPy, write the sample standard deviation of `x` with $n-1$ in the denominator.
~ x.std(ddof=1)
~ np.std(x, ddof=1)
! The default `ddof=0` is too small. MATLAB's `std` uses $n-1$.

??? A pressure transducer reads 2% high because of an old calibration. You average 10,000 samples. How large is that error now, in percent?
= 2 ~ 0 %
! Averaging does not touch a bias.

??? CFD gives 5.2, the test 5.6 ± 0.5, and the numerical uncertainty is ±0.1. Is the CFD validated?
& The difference of 0.4 is smaller than the validation uncertainty of about 0.51, so the test cannot show a model error. The model is consistent with the data at the level of about 0.5 (9%), not better. To make a sharper statement you need a more accurate experiment.
+ Compare the difference with combined uncertainty
+ Validated only to the level of that uncertainty
