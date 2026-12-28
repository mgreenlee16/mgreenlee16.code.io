---
title: Simulink for aerospace
blurb: Aerospace Blockset functions with published values you can reproduce, lookup tables, Stateflow, and testing toward hardware.
mins: 50
verify: docs
---
> [!warn]
> Aerospace Blockset, Aerospace Toolbox and Stateflow were not run here. Names and signatures follow MathWorks' public pages. Those pages print example results, and the script below reproduces them from the equations.

## Blocks and functions

| Need | Block or function |
|---|---|
| Motion | [6DOF (Euler Angles)](https://www.mathworks.com/help/aeroblks/6dofeulerangles.html), [3DOF (Body Axes)](https://www.mathworks.com/help/aeroblks/3dofbodyaxes.html) |
| Atmosphere | [COESA Atmosphere Model](https://www.mathworks.com/help/aeroblks/coesaatmospheremodel.html), [`atmoscoesa`](https://www.mathworks.com/help/aerotbx/ug/atmoscoesa.html) |
| Gravity | [WGS84 Gravity Model](https://www.mathworks.com/help/aeroblks/wgs84gravitymodel.html) |
| Wind | [Dryden Wind Turbulence Model](https://www.mathworks.com/help/aeroblks/drydenwindturbulencemodelcontinuous.html), [Discrete Wind Gust Model](https://www.mathworks.com/help/aeroblks/discretewindgustmodel.html) with a 1-cosine shape |
| Frames | [`angle2dcm`](https://www.mathworks.com/help/aerotbx/ug/angle2dcm.html), [`dcm2quat`](https://www.mathworks.com/help/aerotbx/ug/dcm2quat.html) |
| Aerodynamics | [Aerodynamic Forces and Moments](https://www.mathworks.com/help/aeroblks/aerodynamicforcesandmoments.html), [`datcomimport`](https://www.mathworks.com/help/aerotbx/ug/datcomimport.html) |

```matlab file=conditions.m
h = 0:1000:30000;                      % geopotential height, m
[T, a, p, rho] = atmoscoesa(h);        % K, m/s, Pa, kg/m3
M = 5;  q = 0.5*rho.*(M*a).^2;
plot(q/1e3, h/1e3), xlabel("q, kPa"), ylabel("altitude, km")
yaw = 0.7854;  pitch = 0.1;  roll = 0;
C = angle2dcm(yaw, pitch, roll);       % radians, sequence 'ZYX' by default
qbi = dcm2quat(C);                     % scalar first
```

> [!check]
> Each name in the table links to its page. Compare the names there with the script. The next section tests the conventions.

## Reproduce the published examples

A convention error, such as degrees for radians or a transposed matrix, is the most common mistake here. MathWorks prints results for these functions. This script gets the same numbers from the equations:

```python run file=conventions.py
import numpy as np

def atmosphere(h):                                 # 1976 standard atmosphere, geopotential height below 20 km
    g, R = 9.80665, 287.0531
    if h <= 11000:
        T = 288.15 - 0.0065*h
        p = 101325*(T/288.15)**(g/(0.0065*R))
    else:
        T, p11 = 216.65, 101325*(216.65/288.15)**(g/(0.0065*R))
        p = p11*np.exp(-g*(h - 11000)/(R*T))
    return T, np.sqrt(1.4*R*T), p, p/(R*T)

def dcm(yaw, pitch, roll):                         # from the reference frame to the body
    cy, sy, cp, sp, cr, sr = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch), np.cos(roll), np.sin(roll)
    Rz = np.array([[cy, sy, 0], [-sy, cy, 0], [0, 0, 1]])
    Ry = np.array([[cp, 0, -sp], [0, 1, 0], [sp, 0, cp]])
    Rx = np.array([[1, 0, 0], [0, cr, sr], [0, -sr, cr]])
    return Rx @ Ry @ Rz

for h in (1000, 11000):
    print("atmosphere %5d m: T %.2f  a %.4f  p %.4e  rho %.4f" % (h, *atmosphere(h)))
print("angle2dcm(0.7854, 0.1, 0):")
print(np.round(dcm(0.7854, 0.1, 0.0), 4) + 0.0)
```

| MathWorks prints | Value |
|---|---|
| `atmoscoesa(1000)` | 281.65, 336.4341, 8.9875e4, 1.1116 |
| `atmoscoesa(11000)` | 216.65, 295.0696, 2.2632e4, 0.3639 |
| `angle2dcm(0.7854, 0.1, 0)` | rows 0.7036 0.7036 −0.0998, −0.7071 0.7071 0, 0.0706 0.0706 0.9950 |

The matrix takes a vector **from the reference frame to the body frame**. For the other direction, use its transpose.

> [!check]
> Compare the output with the examples on the [`atmoscoesa`](https://www.mathworks.com/help/aerotbx/ug/atmoscoesa.html) and [`angle2dcm`](https://www.mathworks.com/help/aerotbx/ug/angle2dcm.html) pages.

## Lookup tables

Coefficients live in tables over Mach number, angle of attack and control angle:

```matlab run
mach = [0.5 2 4 6]; alpha = 0:4:12;            % deg
CN = [0 .30 .62 .95; 0 .22 .47 .75; 0 .18 .40 .66; 0 .16 .37 .62];   % rows: Mach
[A, M] = meshgrid(alpha, mach);
cn = interp2(A, M, CN, 5, 5.5)
outside = interp2(A, M, CN, 14, 5.5)           % NaN in MATLAB, NA in Octave
```

In the **n-D Lookup Table** block, two settings decide what happens outside the table:

- **Extrapolation method**: `Clip` holds the last value. `Linear` continues the slope.
- **Diagnostic for out-of-range input**: `None` by default. Set it to `Warning` or `Error`, or the model will leave the table without telling you.

> [!check]
> [n-D Lookup Table](https://www.mathworks.com/help/simulink/slref/ndlookuptable.html) lists both settings. The interpolation above ran in Octave: press Run.

## Stateflow

For modes such as climb, cruise and descent. A chart has states and transitions:

| Part | Written as |
|---|---|
| Action when a state starts | `entry:` or `en:` |
| Action while it is active | `during:` or `du:` |
| Action when it ends | `exit:` or `ex:` |
| Transition | `trigger[condition]{condition action}/transition action` |
| After a time | `after(5, sec)` |

```text
state CLIMB
  en: throttle = 1;
transition CLIMB to CRUISE
  [alt > alt_cmd - 20]
transition CRUISE to RETURN_HOME
  after(5, sec)[link_lost]
```

The same logic in C is a `switch` on an `enum`, so you can test the idea in any language on this site.

> [!check]
> [States](https://www.mathworks.com/help/stateflow/ug/states.html) and [Transitions](https://www.mathworks.com/help/stateflow/ug/transitions.html).

## From model to hardware

| Step | What runs where |
|---|---|
| Model in the loop | everything in Simulink |
| Software in the loop, SIL | generated code, compiled on your computer |
| Processor in the loop, PIL | generated code on the target processor |
| Hardware in the loop, HIL | the real controller, connected to a plant model on a real-time computer |

At each step, run the same test and compare with the step before. HIL lets you test faults that would damage the real vehicle, and lets you start before the vehicle exists.

`slbuild("controller")` generates code. The model needs a fixed-step solver.

> [!check]
> [SIL and PIL](https://www.mathworks.com/help/ecoder/ug/about-sil-and-pil-simulations.html), [HIL](https://www.mathworks.com/discovery/hardware-in-the-loop-hil.html), [slbuild](https://www.mathworks.com/help/simulink/slref/slbuild.html).

## Study a finished model

MathWorks ships complete aircraft models. Open one and trace how atmosphere, aerodynamics, motion and control connect:

- [NASA HL-20 lifting body](https://www.mathworks.com/help/aeroblks/nasa-hl-20-lifting-body-airframe.html): a reentry shape, with coefficients from wind-tunnel tests.
- [1903 Wright Flyer](https://www.mathworks.com/help/aeroblks/1903-wright-flyer.html): unstable in pitch, with a pilot in the loop.

Then build your own in the same order: tables from CFD or [AVL](@design/xfoil-avl), motion, trim, linear models, gains, and a [Monte Carlo test](@gnc/six-dof).

> [!check]
> Both pages show the whole diagram without a license. Compare your own [six-degree-of-freedom code](@gnc/six-dof) with an analytic case before you compare it with a block.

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
! The real controller runs against a simulated plant.

??? In MATLAB, get temperature, speed of sound, pressure and density at 11,000 m as `T, a, p, rho`.
~ [T, a, p, rho] = atmoscoesa(11000)
~ [T,a,p,rho] = atmoscoesa(11000)
! Mind the order: speed of sound comes second.

??? In MATLAB, write the call that turns `yaw`, `pitch` and `roll` into the matrix `C`.
~ C = angle2dcm(yaw, pitch, roll)
~ C = angle2dcm(yaw,pitch,roll)
! In radians, and yaw comes first.

??? In MATLAB, interpolate the table `CN` with grids `A`, `M` at `alpha = 3` and `mach = 2.5`.
~ interp2(A, M, CN, 3, 2.5)
~ cn = interp2(A, M, CN, 3, 2.5)
! For fast repeated use: `griddedInterpolant`.

??? Which solver type must a model have for code generation?
~ fixed-step
~ fixed step
~ fixed
! The code runs at a fixed rate.

??? Write a Stateflow transition condition that fires when `alt` is above 500.
~ [alt > 500]
~ [alt>500]
! Condition actions go in curly braces: `[alt > 500]{gear = 0;}`.

??? Write the Stateflow label for a transition that fires 10 seconds after the state became active.
~ after(10, sec)
~ after(10,sec)
! Add a condition in square brackets if you need one.

??? What does the n-D Lookup Table block report by default when an input leaves the table?
- An error
- A warning
* Nothing
! Change the diagnostic to Warning or Error.

??? The generated code in SIL differs from the model by $10^{-6}$. Is that a problem?
& Not necessarily. Different precision, order of operations and compiler optimization give small differences. Compare with a tolerance chosen beforehand, and check that the difference does not grow with time. A growing or sudden difference points to an error such as a wrong type or sample time.
+ Rounding or precision explains small differences
+ Tolerance set beforehand, look for growth
