---
title: Plotting in MATLAB
blurb: Line plots, log axes, tiled figures, contours and export for reports.
mins: 30
---
## Lines

```matlab run fig
M = linspace(1, 6, 200);
p = 1 + 2.8/2.4*(M.^2 - 1);
r = 2.4*M.^2./(0.4*M.^2 + 2);
plot(M, p, 'b-', M, r, 'r--', 'LineWidth', 1.5)
xlabel('Mach number')
ylabel('Ratio across a normal shock')
legend('p_2/p_1', '\rho_2/\rho_1', 'Location', 'northwest')
grid on
```

The style text joins a color (`r g b k c m`), a marker (`o x + s d ^`) and a line (`-`, `--`, `:`, `-.`). `'ko'` is black circles with no line, the usual style for measurements.

| Command | Draws |
|---|---|
| `semilogy`, `semilogx`, `loglog` | log axes |
| `errorbar(x, y, e, 'o')` | uncertainty |
| `contourf(X, Y, Z, 20)`, `pcolor`, `surf` | fields |
| `quiver(X, Y, U, V)`, `streamline` | vectors |
| `histogram(x)`, `bar(x)` | counts |
| `yline(1, '--')`, `xline(x0)` | reference lines |

`hold on` adds to the same axes and `hold off` starts over. `figure` opens a new window.

## Several plots

```matlab run fig
it = 1:2000;
subplot(1, 2, 1)
semilogy(it, 10.^(-it/330))
xlabel('Iteration'), ylabel('Residual'), grid on
subplot(1, 2, 2)
plot(it, 0.0123*(1 - exp(-it/250)))
xlabel('Iteration'), ylabel('C_D'), grid on
```

In MATLAB prefer `tiledlayout(1, 2, 'TileSpacing', 'compact')` with `nexttile`, which wastes less space.

## Fields

```matlab run fig
[X, Y] = meshgrid(linspace(-2, 2, 160), linspace(-1.5, 1.5, 120));
R2 = X.^2 + Y.^2;
u = 1 - (X.^2 - Y.^2)./R2.^2;
v = -2*X.*Y./R2.^2;
cp = 1 - u.^2 - v.^2;
cp(R2 < 1) = NaN;
contourf(X, Y, cp, linspace(-3, 1, 21), 'LineStyle', 'none')
axis equal tight
colorbar
title('C_p, potential flow past a cylinder')
```

`axis equal` keeps shapes true. `colormap(parula)` or `viridis`, not `jet`. `caxis([lo hi])`, or `clim` in new versions, fixes the color range so that two plots can be compared.

## Export

```matlab
f = figure('Units', 'inches', 'Position', [1 1 3.25 2.4]);
plot(M, p)
set(gca, 'FontSize', 9, 'FontName', 'Times')
exportgraphics(f, 'shock.pdf', 'ContentType', 'vector')   % MATLAB
print -dpdf shock.pdf                                     % Octave, older MATLAB
```

Make the figure the size it will be on the page. For math labels: `xlabel('$x/L$', 'Interpreter', 'latex')`.

`animatedline` with `drawnow` shows a live residual. `VideoWriter` saves a movie.

## Check yourself

??? Plot `res` against `it` with a logarithmic y-axis.
~ semilogy(it, res)
! `semilogx` and `loglog` are its partners.

??? Plot `y` against `x` as black circles with no connecting line.
~ plot(x, y, 'ko')
~ plot(x, y, "ko")
~ plot(x, y, 'ok')
! Measurements as symbols, theory as lines.

??? Write the command that lets the next `plot` add to the current axes.
~ hold on
! Turn it off again with `hold off`.

??? Make one unit in x as long as one unit in y.
~ axis equal
! Needed for any picture of geometry.

??? Draw a filled contour plot of `P` over `X` and `Y` with 30 levels.
~ contourf(X, Y, P, 30)
! `X` and `Y` come from `meshgrid`.
