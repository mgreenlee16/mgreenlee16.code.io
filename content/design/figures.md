---
title: Figures and data for papers
blurb: Matplotlib settings for publication, honest axes, error bars, and figures you can rebuild.
mins: 30
---
## One style file

```python run fig file=figure.py
import numpy as np
import matplotlib.pyplot as plt
plt.rcParams.update({
    "figure.figsize": (3.4, 2.5),          # inches: one journal column
    "font.size": 8, "axes.labelsize": 8, "legend.fontsize": 7,
    "axes.spines.top": False, "axes.spines.right": False,
    "lines.linewidth": 1.2, "savefig.dpi": 600, "savefig.bbox": "tight",
})
rng = np.random.default_rng(3)
x = np.linspace(0.1, 0.4, 8)
theory = 2.1*np.sqrt(0.1/x)
test = theory*(1 + rng.normal(0, 0.04, 8))
fig, ax = plt.subplots()
ax.plot(x, theory, color="#1f5fa8", label="Similarity solution")
ax.errorbar(x, test, yerr=0.08*test, fmt="o", ms=3.5, lw=0.8, capsize=2, color="#b3541e", label="Simulated test data, ±8%")
ax.set(xlabel="$x$ (m)", ylabel=r"$q_w$ (kW/m$^2$)", ylim=(0, None))
ax.legend(frameon=False)
fig.savefig("heating.pdf")                 # vector: sharp at any size
plt.show()
```

## Rules

1. **Vector** formats (PDF, SVG, EPS) for lines. PNG at 300 to 600 dpi for images.
2. Make the figure at its final size. Do not shrink a large one: text becomes tiny.
3. Units on every axis. Variables in italics.
4. Direct labels on lines beat a legend when there is room.
5. **Lines** for computations and theory, **symbols** for measurements.
6. Error bars, and say what they are: 95% interval, one standard deviation, or sensor specification.
7. Colors that work in gray and for color-blind readers, plus different markers or dashes.
8. Never two y-axes. Use two panels.

| Data | Plot |
|---|---|
| Order of accuracy | log-log with a reference slope |
| Spectra | log power against frequency |
| Fields | contour, equal axes, `pcolormesh` for raw cells |
| $N$ factors, stability maps | contours with labeled levels |

## Many panels

```python run fig
import numpy as np
import matplotlib.pyplot as plt
h = np.array([1, 0.5, 0.25, 0.125])
fig, ax = plt.subplots(1, 2, figsize=(6.6, 2.6), constrained_layout=True)
for p, m, e in ((1, "o", 0.08*h), (2, "s", 0.05*h**2)):
    ax[0].loglog(h, e, m + "-", ms=4, label=f"order {p}")
ax[0].set(xlabel="mesh size", ylabel="error"); ax[0].legend(frameon=False)
X, Y = np.meshgrid(np.linspace(0, 2, 60), np.linspace(0, 1, 40))
c = ax[1].pcolormesh(X, Y, np.tanh((Y - 0.4*X)*8), cmap="viridis", shading="auto")
ax[1].set(xlabel="$x$", ylabel="$y$", aspect="equal"); fig.colorbar(c, ax=ax[1], label="value", shrink=0.8)
for a, s in zip(ax, "ab"): a.text(-0.15, 1.03, f"({s})", transform=a.transAxes, weight="bold")
plt.show()
```

## Rebuild with one command

Keep raw data, a script for each figure, and a `Makefile`:

```make
figs/heating.pdf: scripts/heating.py data/run12.csv
	python scripts/heating.py
all: figs/heating.pdf figs/spectra.pdf
```

In MATLAB: `exportgraphics(gcf, 'heating.pdf', 'ContentType', 'vector')`.

## Check yourself

??? In matplotlib, save the current figure as a vector PDF named `cp.pdf` with tight borders.
~ plt.savefig("cp.pdf", bbox_inches="tight")
~ plt.savefig('cp.pdf', bbox_inches='tight')
~ fig.savefig("cp.pdf", bbox_inches="tight")
~ fig.savefig('cp.pdf', bbox_inches='tight')
! Save before `plt.show()`, or the file may be empty.

??? In MATLAB, export the current figure to `cp.pdf` as vector graphics.
~ exportgraphics(gcf, 'cp.pdf', 'ContentType', 'vector')
~ exportgraphics(gcf, "cp.pdf", "ContentType", "vector")
~ exportgraphics(gcf,'cp.pdf','ContentType','vector')
! Older versions: `print -dpdf cp`.

??? In matplotlib, plot `x`, `y` with error bars `e` as circles without a line.
~ plt.errorbar(x, y, yerr=e, fmt="o")
~ plt.errorbar(x, y, yerr=e, fmt='o')
~ ax.errorbar(x, y, yerr=e, fmt="o")
~ plt.errorbar(x, y, e, fmt="o")
! State in the caption what the bars mean.

??? A single-column figure is 3.4 inches wide. How many pixels wide is it at 600 dpi?
= 2040 ~ 0
! For line art, use vector graphics and forget about pixels.

??? A plot compares CFD and test on a y-axis from 0.95 to 1.00, with no error bars. Name two problems.
& The narrow axis makes a small difference look large, or hides that everything is within a few percent. Without error bars the reader cannot tell whether the difference matters. Show the uncertainty of the test and the numerical error of the CFD, and choose or state the axis range openly.
+ Truncated axis exaggerates
+ No uncertainty shown
