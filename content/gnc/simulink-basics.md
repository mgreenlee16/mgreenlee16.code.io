---
title: Simulink basics
blurb: Blocks, solvers, algebraic loops and scripts, with a block-diagram simulator to practice on here.
mins: 50
verify: docs
---
> [!warn]
> Simulink cannot run on this website. Commands and settings follow MathWorks' public documentation, linked in each section. The simulator below is this site's own: it uses the same ideas for common blocks, and its results are tested against exact solutions.

## Draw the equation

Rule: **solve for the highest derivative, then integrate**. For $m\ddot x=F-c\dot x-kx$:

1. Two **Integrator** blocks in a row: $\ddot x\to\dot x\to x$.
2. A **Sum** block makes $F-c\dot x-kx$.
3. A **Gain** $1/m$ gives $\ddot x$.
4. **Gain** blocks $c$ and $k$ bring signals back.

:::lab blocks

Try: start from "Mass, spring and damper", change the damping, and compare with $\zeta=\frac{c}{2\sqrt{km}}$. Then build the feedback loop yourself from the empty canvas.

> [!check]
> With $m=1$, $k=4$ and $c=2$ you have $\omega_n=2$ and $\zeta=0.5$, so a step overshoots by $e^{-\pi\zeta/\sqrt{1-\zeta^2}}=16.3\%$. Read the overshoot off the plot.

## Fast work

| Do | Keys |
|---|---|
| Add a block | double-click the canvas and type its name |
| Run | Ctrl+T or F5 |
| Stop | Ctrl+Shift+T |
| Update the diagram, which checks sizes and types | Ctrl+D |
| Make a subsystem from the selected blocks | Ctrl+G |

On a Mac, use Command in place of Ctrl.

> [!check]
> [Keyboard shortcuts and mouse actions](https://www.mathworks.com/help/simulink/ug/summary-of-mouse-and-keyboard-actions.html).

## Solvers

A new model lets Simulink choose: the default solver is **auto**. It picks by looking at the model:

| Model | auto picks, with variable step |
|---|---|
| not stiff | `ode45` |
| stiff | `ode15s` |
| differential-algebraic | `ode23t` |
| no continuous states | discrete |

With a **fixed step** there is no error control: the step is yours to choose. `ode4` is classical Runge–Kutta. Code generation for hardware needs a fixed step.

The default **relative tolerance** is `1e-3`, which means about 0.1% error in each step. To test a result, tighten the tolerance and see whether the answer moves:

```python run file=tolerance.py
import numpy as np
from scipy.integrate import solve_ivp
f = lambda t, y: [y[1], -4*y[0] - 0.2*y[1]]             # a lightly damped oscillator
w = np.sqrt(4 - 0.01)
exact = np.exp(-3)*(np.cos(30*w) + 0.1/w*np.sin(30*w))
for tol in (1e-3, 1e-4, 1e-6):
    y = solve_ivp(f, (0, 30), [1, 0], rtol=tol, atol=tol*1e-3).y[0, -1]
    print(f"relative tolerance {tol:.0e}: error {abs(y - exact):.1e}")
```

**Max step size** limits how far a variable-step solver may jump. When the state is at rest, the solver takes long steps and can jump over a short pulse:

```python run file=pulse.py
from scipy.integrate import solve_ivp
f = lambda t, y: [(1.0 if 50.0 < t < 50.2 else 0.0) - 0.01*y[0]]    # a pulse of 0.2 s
for limit in (float("inf"), 0.1):
    s = solve_ivp(f, (0, 60), [0.0], max_step=limit)
    print(f"max step {limit}: final value {s.y[0, -1]:.4f} after {len(s.t)} points")
```

The first run never sees the pulse. This is Python's solver, not Simulink's, but both choose the step from an estimated error, so test your own model the same way.

> [!check]
> [Choose a solver](https://www.mathworks.com/help/simulink/ug/choose-a-solver.html), [Fixed-step solvers](https://www.mathworks.com/help/simulink/ug/fixed-step-solvers-in-simulink.html), [Solver settings](https://www.mathworks.com/help/simulink/gui/solver.html). Press Run for both experiments.

## Algebraic loops

An **algebraic loop** is a signal that depends on itself at the same instant. It appears when a loop has only blocks with **direct feedthrough**: the output needs the input of the same moment.

| Direct feedthrough | Breaks the loop |
|---|---|
| Gain, Sum, Product | Integrator |
| Transfer Fcn with equal orders above and below | Transfer Fcn with a lower order above |
| State-Space with $D\ne0$ | State-Space with $D=0$, Unit Delay |

Example: $x=u-x$. Simulink must solve it at every step and finds $x=u/2$. Better: solve it by hand and draw $x=u/2$. A Unit Delay also removes the loop, but it changes the dynamics. Models with algebraic loops cannot be turned into code.

> [!check]
> [Algebraic loop concepts](https://www.mathworks.com/help/simulink/ug/algebraic-loops.html) has this same example.

## PID Controller block

- It has a **filter** on the derivative: $\dfrac{N}{1+N/s}$, with $N=100$ by default. That is a pole at $s=-N$.
- Turn on output saturation, and choose **anti-windup**: back-calculation or clamping.
- For back-calculation, a starting value for the coefficient $K_b$ is $I$, or $\sqrt{I\,D}$ when there is a derivative term.

> [!check]
> [PID Controller](https://www.mathworks.com/help/simulink/slref/pidcontroller.html) and the [anti-windup example](https://www.mathworks.com/help/simulink/slref/anti-windup-control-using-a-pid-controller.html). You can see windup happen in this site's [PID lesson](@gnc/pid).

## Drive it from MATLAB

`sim` runs a model. Settings you pass by name apply to that run only:

```matlab
out = sim("msd", StopTime="10");
```

To change variables as well, describe each run in a `SimulationInput`:

```matlab file=run_msd.m
damping = [0.5 2 8];
for i = numel(damping):-1:1
    in(i) = Simulink.SimulationInput("msd");
    in(i) = setVariable(in(i), "c", damping(i));
    in(i) = setModelParameter(in(i), StopTime="10", RelTol="1e-6");
end
out = sim(in);                          % or parsim(in) to run in parallel
for i = 1:numel(out)
    if ~isempty(out(i).ErrorMessage), warning(out(i).ErrorMessage), end
end
```

With an array of inputs, an error in one run does not stop the others. So look at `ErrorMessage` yourself.

You can also build models by command:

```matlab file=build_loop.m
new_system("loop"); open_system("loop")
add_block("simulink/Sources/Step", "loop/Ref")
add_block("simulink/Math Operations/Sum", "loop/Err", Inputs="+-")
add_block("simulink/Math Operations/Gain", "loop/K", Gain="4")
add_block("simulink/Continuous/Transfer Fcn", "loop/G", Numerator="[1]", Denominator="[1 2 0]")
add_block("simulink/Sinks/Scope", "loop/Scope")
Simulink.connectBlocks("loop/Ref/1", "loop/Err/1")
Simulink.connectBlocks("loop/Err/1", "loop/K/1")
Simulink.connectBlocks("loop/K/1", "loop/G/1")
Simulink.connectBlocks("loop/G/1", "loop/Scope/1")
Simulink.connectBlocks("loop/G/1", "loop/Err/2")
sim("loop");
```

Older scripts use `add_line("loop", "Ref/1", "Err/1")`. It still works, but since R2024b MathWorks recommends `Simulink.connectBlocks`.

For a linear model, put Inport and Outport blocks on the diagram and call `[A,B,C,D] = linmod("plant")`.

> [!check]
> [sim](https://www.mathworks.com/help/simulink/slref/sim.html), [SimulationInput](https://www.mathworks.com/help/simulink/slref/simulink.simulationinput.html), [connectBlocks](https://www.mathworks.com/help/simulink/slref/simulink.connectblocks.html), [add_block](https://www.mathworks.com/help/simulink/slref/add_block.html), [linmod](https://www.mathworks.com/help/simulink/slref/linmod.html). The loop above is the challenge below, so its answer at 1.5 s is known.

:::challenge python Do what Simulink does
Simulate the feedback loop: error → gain `K` → plant $\dfrac{1}{s(s+2)}$, unit step. Write `loop(K, T, dt)`, which returns `y` at time `T` using classical RK4 on states `[y, v]`, with $\dot y=v$, $\dot v=K(1-y)-2v$.
---start
def loop(K, T, dt):
    ...
---test
import math
w = math.sqrt(4 - 1)
exact = 1 - math.exp(-1.5)*(math.cos(1.5*w) + math.sin(1.5*w)/w)
r = loop(4.0, 1.5, 0.01)
assert r is not None and abs(r - exact) < 1e-6, (r, exact)
print("matches theory:", round(r, 6))
---solution
def loop(K, T, dt):
    f = lambda y, v: (v, K*(1 - y) - 2*v)
    y = v = 0.0
    for _ in range(round(T/dt)):
        a = f(y, v)
        b = f(y + dt/2*a[0], v + dt/2*a[1])
        c = f(y + dt/2*b[0], v + dt/2*b[1])
        d = f(y + dt*c[0], v + dt*c[1])
        y += dt/6*(a[0] + 2*b[0] + 2*c[0] + d[0])
        v += dt/6*(a[1] + 2*b[1] + 2*c[1] + d[1])
    return y
:::

## Check yourself

??? How many Integrator blocks does a fourth-order ODE need?
= 4 ~ 0
! One for each state.

??? In MATLAB, run the model `plant` and store the result in `out`.
~ out = sim('plant')
~ out = sim("plant")
! Then look at `out.tout`.

??? In MATLAB, run the model `plant` for 20 seconds and store the result in `out`. Use the `Name=value` form.
~ out = sim("plant", StopTime="20")
~ out = sim('plant', StopTime="20")
~ out = sim("plant",StopTime="20")
~ out = sim('plant', 'StopTime', '20')
! The value is text. The model itself does not change.

??? In MATLAB, use `Simulink.connectBlocks` to connect output 1 of `Gain` to input 2 of `Sum` in the model `m`.
~ Simulink.connectBlocks("m/Gain/1", "m/Sum/2")
~ Simulink.connectBlocks('m/Gain/1', 'm/Sum/2')
~ Simulink.connectBlocks("m/Gain/1","m/Sum/2")
! Ports count from 1.

??? What is the default relative tolerance?
= 1e-3 ~ 0
! About 0.1% in each step.

??? An algebraic loop has $x=3u-2x$ with $u=6$. What value does Simulink find for $x$?
= 6 ~ 0
! $3x=3u$, so $x=u$.

??? The PID block has $N=100$. At what $s$ is the pole of the derivative filter?
= -100 ~ 0
! A larger $N$ is closer to a true derivative, and passes more noise.

??? Which solver do you pick for a model with a 1 ms actuator and a 100 s maneuver?
* `ode15s`
- `ode45`
- discrete
! The time scales differ by $10^5$: the system is stiff.

??? What is an algebraic loop? Give an example and a proper fix.
& A signal that depends on itself at the same instant, for example a feedback loop of only gains and sums, or a plant with direct feedthrough. Simulink must solve an equation at every step. Fix it by solving the equation by hand, by including dynamics that really exist, or by a Unit Delay if its effect is checked.
+ Output depends on itself without a state between
+ Fix by algebra or real dynamics, with care about an added delay

??? How do you show that a Simulink result does not depend on the solver settings?
& Run again with a smaller relative tolerance, for example 1e-6, and a smaller max step size, or with half the step for a fixed-step solver. The quantities you report should change by much less than the accuracy you need. Also compare one case with an exact solution.
+ Repeat with tighter tolerance or smaller step
+ Compare the change with the accuracy needed
