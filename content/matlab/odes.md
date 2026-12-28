---
title: ODEs in MATLAB
blurb: ode45 and its relatives, options, events, stiff problems and boundary value problems.
mins: 40
---
## State form

Every solver wants $\dot y = f(t, y)$ with `y` a **column** vector. Turn higher derivatives into extra states. For a mass on a spring, $m\ddot x + c\dot x + kx = 0$, let $y_1 = x$ and $y_2 = \dot x$:

```matlab run
m = 1; c = 0.4; k = 4;
f = @(t, y) [y(2); -(c*y(2) + k*y(1))/m];
[t, y] = ode45(f, [0 10], [1; 0]);
size(y, 2)
wn = sqrt(k/m); z = c/(2*sqrt(k*m)); wd = wn*sqrt(1 - z^2);
exact = exp(-z*wn*10)*(cos(wd*10) + z/sqrt(1 - z^2)*sin(wd*10));
opt = odeset('RelTol', 1e-9, 'AbsTol', 1e-11);
[t, y] = ode45(f, [0 10], [1; 0], opt);
fprintf('x(10) = %.6f, exact %.6f\n', y(end, 1), exact);
```

`y` has one **row** per time and one **column** per state: `plot(t, y(:, 1))` is position.

| Solver | Use |
|---|---|
| `ode45` | first choice |
| `ode113`, `ode89` | smooth problems, tight tolerances, orbits |
| `ode15s` | stiff: chemistry, circuits, controllers with fast poles |
| `ode23t`, `ode23tb` | moderately stiff |
| `bvp4c`, `bvp5c` | conditions at both ends |

> [!warn]
> The default `RelTol` is 1e-3. That is fine for a sketch and not for a result. Tighten it until the answer stops changing.

If `ode45` crawls, the problem is probably **stiff**: a very fast part has died away but still limits the step. Switch to `ode15s`.

## Events

```matlab run
function dy = ball(t, y)
    dy = [y(2); -9.81 - 0.02*y(2)*abs(y(2))];
end
function [value, stop, dir] = ground(t, y)
    value = y(1);     % look for height = 0
    stop = 1;         % stop there
    dir = -1;         % only on the way down
end
opt = odeset('Events', @ground, 'RelTol', 1e-8);
[t, y, te, ye] = ode45(@ball, [0 100], [0.001; 50], opt);
fprintf('lands at t = %.3f s with v = %.2f m/s\n', te(end), ye(end, 2));
```

To pass parameters, wrap the function: `@(t, y) ball(t, y, k)`.

## Shooting: the Blasius boundary layer

```matlab run
function r = miss(s)
    opt = odeset('RelTol', 1e-9, 'AbsTol', 1e-11);
    [~, y] = ode45(@(e, y) [y(2); y(3); -0.5*y(1)*y(3)], [0 10], [0; 0; s], opt);
    r = y(end, 2) - 1;
end
s = fzero(@miss, [0.1 1]);
fprintf('f''''(0) = %.6f, so Cf*sqrt(Re) = %.4f\n', s, 2*s);
```

Guess the unknown wall value, integrate, and let `fzero` correct it. The same method, with more unknowns and `fsolve`, solves the compressible similarity equations: see [Similarity profiles](@hypersonics/similarity-profiles).

## Fixed steps

Real-time code and Simulink models often use fixed-step RK4. Write it once:

```matlab run
function y = rk4(f, t, y, h)
    k1 = f(t, y);
    k2 = f(t + h/2, y + h/2*k1);
    k3 = f(t + h/2, y + h/2*k2);
    k4 = f(t + h, y + h*k3);
    y = y + h/6*(k1 + 2*k2 + 2*k3 + k4);
end
for n = [10 20 40]
    y = 1; h = 1/n;
    for i = 1:n
        y = rk4(@(t, y) -y, (i-1)*h, y, h);
    end
    fprintf('%3d steps, error %.2e\n', n, abs(y - exp(-1)));
end
```

The error falls 16 times when the step is halved: fourth order.

:::challenge matlab Pendulum period
A pendulum obeys $\ddot\theta = -\frac{g}{L}\sin\theta$ with $g=9.81$, $L=1$. Released from rest at 90 degrees, find its period with an event at $\theta = 0$, the quarter period. Print it with 4 decimals.
---start
function [v, stop, dir] = bottom(t, y)
    v = y(1); stop = 1; dir = 0;
end
% define f, set the options and solve
---expect
2.3678
---solution
function [v, stop, dir] = bottom(t, y)
    v = y(1); stop = 1; dir = 0;
end
f = @(t, y) [y(2); -9.81*sin(y(1))];
opt = odeset('Events', @bottom, 'RelTol', 1e-10, 'AbsTol', 1e-12);
[t, y, te] = ode45(f, [0 10], [pi/2; 0], opt);
fprintf('%.4f\n', 4*te(1));
---hint
The time from release to the lowest point is a quarter of the period.
:::

## Check yourself

??? Write the anonymous function `f` for $\dot y_1 = y_2$, $\dot y_2 = -9 y_1$, as `ode45` needs it.
~ f = @(t, y) [y(2); -9*y(1)];
~ f = @(t, x) [x(2); -9*x(1)];
! The semicolon makes the column vector.

??? Integrate `f` from 0 to 20 from the start vector `y0`, storing times in `t` and states in `y`.
~ [t, y] = ode45(f, [0 20], y0);
~ [t, y] = ode45(f, [0, 20], y0);
~ [t,y] = ode45(f,[0 20],y0);
! Give more than two times, such as `linspace(0, 20, 500)`, to choose the output points.

??? Create an options structure `opt` with a relative tolerance of 1e-8.
~ opt = odeset('RelTol', 1e-8);
~ opt = odeset("RelTol", 1e-8);
! Pass it as the fourth argument.

??? `ode45` takes millions of steps on a combustion problem. Which solver do you try next?
~ ode15s
~ ode23s
~ ode23tb
! The problem is stiff, so an implicit solver can take far larger steps.

??? After `[t, y] = ode45(...)`, write the expression for the final value of the second state.
~ y(end, 2)
! Rows are times, columns are states.
