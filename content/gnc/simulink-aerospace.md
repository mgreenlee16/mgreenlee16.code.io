---
title: Simulink for aerospace
blurb: Aerospace Blockset, lookup tables, Stateflow, code generation, tests, and a design workflow used in industry.
mins: 40
---
> [!warn]
> Block names and commands follow MathWorks' documentation. They were not run for this lesson.

## Aerospace Blockset and Toolbox

| Need | Block or function |
|---|---|
| Equations of motion | 6DOF (Quaternion), 6DOF (Euler Angles), 3DOF (Body Axes) |
| Atmosphere | COESA Atmosphere Model, `atmoscoesa(h)` |
| Gravity, Earth | WGS84 Gravity Model, `gravitywgs84` |
| Wind | Dryden Wind Turbulence Model, Discrete Wind Gust |
| Frames | Direction Cosine Matrix to Quaternions, `angle2dcm`, `dcm2quat`, `quatrotate` |
| Aerodynamics | Aerodynamic Forces and Moments, Digital DATCOM import `datcomimport` |
| Actuators | Second Order Linear Actuator with limits |

```matlab file=conditions.m
h = 0:1000:30000;
[T, a, p, rho] = atmoscoesa(h);
M = 5; q = 0.5*rho.*(M*a).^2;
plot(q/1e3, h/1e3), xlabel('q, kPa'), ylabel('altitude, km')
C = angle2dcm(yaw, pitch, roll);              % default sequence 'ZYX', radians
qbi = dcm2quat(C);                            % scalar first
```

## Lookup tables

Coefficients live in n-D tables over Mach, α, β, control angle:

```matlab run
mach = [0.5 2 4 6]; alpha = 0:4:12;            % deg
CN = [0 .30 .62 .95; 0 .22 .47 .75; 0 .18 .40 .66; 0 .16 .37 .62];   % rows: Mach
[A, M] = meshgrid(alpha, mach);
cn = interp2(A, M, CN, 5, 5.5)
outside = interp2(A, M, CN, 14, 5.5)           % NaN in MATLAB, NA in Octave
```

In the block, set **extrapolation** to `Clip` and add a check that reports when an input leaves the table. Silent linear extrapolation gives believable nonsense.

## Stateflow

For modes: launch, climb, cruise, land, abort. A chart has states with `entry`, `during`, `exit` actions, and transitions `[condition]{action}`:

```text file=chart.txt
state CLIMB
  entry:  thr_cmd = 1.0;
  during: pitch_cmd = pitch_climb;
CLIMB  -> CRUISE   [alt > alt_cmd - 20]
CRUISE -> DESCENT  [dist_to_go < dist_descend]
(any)  -> ABORT    [battery_low || lost_link(5)]
```

The same in C is a `switch` on an `enum`.

## From model to flight

| Step | What runs where |
|---|---|
| MIL, model in the loop | everything in Simulink |
| SIL, software in the loop | generated C code on your computer |
| PIL, processor in the loop | code on the target chip |
| HIL, hardware in the loop | flight computer, simulated plant in real time |

Each step must give the same answer as the last, within a tolerance fixed beforehand.

**Embedded Coder** makes C code. The model needs a fixed-step solver, discrete controller blocks, and defined data types. `slbuild('controller')` starts it. **Simulink Test**, **Requirements** and **Coverage** connect tests with requirements, which certification (DO-178C) asks for.

## Airframe example, end to end

1. Aerodynamic tables from CFD or AVL as `.mat`.
2. 6DOF block + tables + atmosphere: the plant.
3. `trim` and `linmod` or the **Model Linearizer** at a grid of speeds and altitudes.
4. Gains for each point, with `systune` or LQR, then a gain schedule on $\bar q$.
5. Margins at each point, with actuator and delay.
6. Nonlinear Monte Carlo: ±20% on coefficients, mass, wind, sensor errors.
7. Code, SIL, HIL.

:::challenge python Lookup with clipping and a warning flag
Write `lookup(x, xs, ys)`: linear interpolation in the sorted list `xs`, clipped at the ends. Return `(value, outside)`, where `outside` is `True` if `x` was beyond the table.
---start
def lookup(x, xs, ys):
    ...
---test
xs, ys = [0, 2, 6], [1.0, 3.0, 5.0]
assert lookup(1, xs, ys) == (2.0, False)
assert lookup(4, xs, ys) == (4.0, False)
assert lookup(9, xs, ys) == (5.0, True) and lookup(-1, xs, ys) == (1.0, True)
assert lookup(6, xs, ys) == (5.0, False)
print("table works")
---solution
def lookup(x, xs, ys):
    if x < xs[0]:
        return ys[0], True
    if x > xs[-1]:
        return ys[-1], True
    for i in range(len(xs) - 1):
        if x <= xs[i+1]:
            f = (x - xs[i])/(xs[i+1] - xs[i])
            return ys[i] + f*(ys[i+1] - ys[i]), False
:::

## Check yourself

??? What does HIL stand for?
~ hardware in the loop
~ hardware-in-the-loop
! The real flight computer flies a simulated vehicle.

??? In MATLAB, interpolate the table `CN` with grids `A`, `M` at `alpha = 3` and `mach = 2.5`.
~ interp2(A, M, CN, 3, 2.5)
~ cn = interp2(A, M, CN, 3, 2.5)
! For fast repeated use: `griddedInterpolant`.

??? Which solver type must a model have for embedded code?
~ fixed-step
~ fixed step
~ fixed
! Hardware runs at a fixed rate.

??? Write a Stateflow transition condition label that fires when `alt` is above 500.
~ [alt > 500]
~ [alt>500]
! Actions go in curly braces: `[alt > 500]{gear = 0;}`.

??? The generated code in SIL differs from the model by $10^{-6}$. Is that a problem?
& Not necessarily. Single against double precision, a different order of operations and compiler optimization give small differences. Compare with a tolerance chosen beforehand from the needs of the controller, and check that the difference does not grow with time. A growing or sudden difference points to an error such as a wrong type or sample time.
+ Rounding or precision explains small differences
+ Tolerance set beforehand, look for growth
