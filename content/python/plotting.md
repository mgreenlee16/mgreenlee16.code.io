---
title: Plotting with Matplotlib
blurb: Figures for papers and reports. Lines, contours, logs, vectors, and settings that make them readable.
mins: 40
---
## Figure and axes

Always create a figure and axes and call methods on them. The short `plt.plot` style works for a quick look but gets confusing with more than one panel.

```python run fig
import numpy as np
import matplotlib.pyplot as plt

M = np.linspace(1, 8, 200)
p2 = 1 + 2.8/2.4 * (M**2 - 1)
r2 = 2.4*M**2 / (0.4*M**2 + 2)

fig, ax = plt.subplots(figsize=(5.5, 3.6))
ax.plot(M, p2, label=r"$p_2/p_1$")
ax.plot(M, r2, "--", label=r"$\rho_2/\rho_1$")
ax.set_xlabel("Mach number")
ax.set_ylabel("Ratio across a normal shock")
ax.set_yscale("log")
ax.legend()
ax.grid(alpha=0.3)
```

To keep it: `fig.savefig("shock.pdf", bbox_inches="tight")`. Use PDF or SVG for line plots in papers and PNG at 300 dpi for images.

| Call | Draws |
|---|---|
| `ax.plot(x, y, "o-", color=..., lw=2)` | lines and markers |
| `ax.scatter(x, y, c=z)` | points colored by a value |
| `ax.errorbar(x, y, yerr=e, fmt="o")` | data with uncertainty |
| `ax.semilogy`, `ax.loglog` | log axes |
| `ax.fill_between(x, lo, hi, alpha=0.2)` | a band |
| `ax.axhline(1)`, `ax.axvline(x0)` | reference lines |
| `ax.annotate("shock", xy=..., xytext=..., arrowprops=...)` | a label with an arrow |
| `ax.hist(x, bins=30)` | histogram |

## Several panels

```python run fig
import numpy as np
import matplotlib.pyplot as plt

it = np.arange(1, 2001)
rng = np.random.default_rng(1)
fig, (a, b) = plt.subplots(1, 2, figsize=(8, 3.2), layout="constrained")
a.semilogy(it, 10**(-it/330) * np.exp(0.2*rng.standard_normal(it.size)), lw=0.8)
a.set(xlabel="Iteration", ylabel="Density residual", title="Convergence")
b.plot(it, 0.0123 * (1 - np.exp(-it/250)))
b.axhline(0.0123, color="gray", ls=":")
b.set(xlabel="Iteration", ylabel="$C_D$", title="Drag settles first")
```

`layout="constrained"` keeps the labels from overlapping.

## Fields

```python run fig
import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(-2, 2, 200)
y = np.linspace(-1.5, 1.5, 150)
X, Y = np.meshgrid(x, y)
R2 = X**2 + Y**2
u = 1 - (X**2 - Y**2) / R2**2
v = -2*X*Y / R2**2
cp = np.where(R2 < 1, np.nan, 1 - u**2 - v**2)

fig, ax = plt.subplots(figsize=(6, 4))
c = ax.contourf(X, Y, cp, np.linspace(-3, 1, 21), cmap="viridis")
fig.colorbar(c, label="$C_p$")
ax.streamplot(x, y, np.where(R2 < 1, np.nan, u), v, color="white", linewidth=0.6, density=0.8)
ax.add_patch(plt.Circle((0, 0), 1, color="0.8"))
ax.set_aspect("equal")
ax.set(xlabel="x/a", ylabel="y/a")
```

- `contourf` for smooth fields, `pcolormesh` to see each cell, `tricontourf(x, y, z)` for unstructured points.
- `ax.set_aspect("equal")` keeps shapes true. A cylinder must look round.
- Use `viridis`, `inferno` or `cividis`. The old `jet` map creates edges that are not in the data and fails for colorblind readers. For values around zero use `RdBu_r` with symmetric limits.

## Settings for papers

```python
plt.rcParams.update({
    "figure.figsize": (3.25, 2.4),     # one column of an AIAA paper, in inches
    "font.size": 9,
    "font.family": "serif",
    "mathtext.fontset": "cm",
    "axes.grid": True, "grid.alpha": 0.3,
    "savefig.dpi": 300, "savefig.bbox": "tight",
})
```

Set the figure size to the size it will have on the page, so that 9-point text really is 9-point. Label axes with units. Compare data as **symbols** and computation as **lines**.

For interactive plots use Plotly. For 3-D fields use [ParaView](@design/paraview) or PyVista.

## Check yourself

??? Create a figure `fig` and one axes `ax` that is 6 by 4 inches, using `plt`.
~ fig, ax = plt.subplots(figsize=(6, 4))
! `plt.subplots(2, 3)` would return an array of axes.

??? On the axes `ax`, plot `res` against `it` with a logarithmic y-axis, in one call.
~ ax.semilogy(it, res)
! Or `ax.plot(it, res)` and then `ax.set_yscale("log")`.

??? Save `fig` as `cp.pdf` with tight margins.
~ fig.savefig("cp.pdf", bbox_inches="tight")
! Vector formats stay sharp at any zoom.

??? Make sure one unit in x is as long as one unit in y on `ax`.
~ ax.set_aspect("equal")
~ ax.axis("equal")
! Otherwise a cylinder looks like an ellipse.

??? Plot measurements `x`, `y` with vertical error bars `e` as circles with no line, on `ax`.
~ ax.errorbar(x, y, yerr=e, fmt="o")
~ ax.errorbar(x, y, e, fmt="o")
! Say in the caption what the bars mean: one standard deviation, or 95%.

??? Give two reasons not to use the `jet` color map.
& Its brightness does not rise steadily, so it creates bright bands that look like features which are not in the data. It is also hard to read for people with red-green color blindness and in gray print.
+ Uneven brightness makes false edges
+ It is not safe for colorblind readers or gray print
