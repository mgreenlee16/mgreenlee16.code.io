---
title: Simulink basics
blurb: Blocks, solvers, subsystems and scripts, with a block-diagram simulator to practice on here.
mins: 45
---
> [!warn]
> Simulink cannot run on this website. The simulator below works the same way for common blocks. Commands and menu names follow MathWorks' documentation. Purdue offers MATLAB and Simulink to students: check Purdue's software pages for the current terms.

## Draw the equation

Rule: **solve for the highest derivative, then integrate**. For $m\ddot x=F-c\dot x-kx$:

1. Two **Integrator** blocks in a row: $\ddot x\to\dot x\to x$.
2. A **Sum** block makes $F-c\dot x-kx$.
3. A **Gain** $1/m$ gives $\ddot x$.
4. **Gain** blocks $c$ and $k$ bring signals back.

:::lab blocks

Try: start from "Mass, spring and damper", change the damping, and compare with $\zeta=\frac{c}{2\sqrt{km}}$. Then build the feedback loop yourself from the empty canvas.

## Blocks you need

| Library | Blocks |
|---|---|
| Sources | Step, Constant, Sine Wave, Clock, From Workspace |
| Sinks | Scope, To Workspace, Out1 |
| Continuous | Integrator, Transfer Fcn, State-Space, PID Controller |
| Discrete | Unit Delay, Zero-Order Hold, Discrete-Time Integrator |
| Math | Gain, Sum, Product, Trigonometric Function |
| Discontinuities | Saturation, Rate Limiter, Dead Zone |
| Lookup Tables | 1-D, 2-D, n-D Lookup Table |
| User-Defined | MATLAB Function, S-Function |

Fast work: double-click the canvas and type a block's name. Drag with the right mouse button to copy. `Ctrl+G` groups blocks into a subsystem. `Ctrl+T` runs.

## Solver settings

`Ctrl+E` opens model settings.

| Solver | For |
|---|---|
| `ode45` | default, not stiff |
| `ode15s`, `ode23t` | stiff: actuators, chemistry |
| `ode4` fixed-step | code for hardware, repeatable |
| `discrete` | no continuous states |

Reduce **relative tolerance** from `1e-3` to `1e-6` before you trust a result, and set **max step size** so short pulses are not missed.

**Algebraic loop** warning: an output depends on itself in the same instant, with no integrator or delay between. Rewrite the equation, or add a Unit Delay, knowing that it changes the dynamics.

## Drive it from MATLAB

Put parameters in a script, not in the blocks:

```matlab file=run_msd.m
m = 2; c = 1.2; k = 50;                       % block fields use these names
mdl = 'msd';
in = Simulink.SimulationInput(mdl);
in = in.setModelParameter('StopTime', '10', 'RelTol', '1e-6');
damping = [0.5 2 8];
for i = numel(damping):-1:1
    ins(i) = in.setVariable('c', damping(i));
end
out = sim(ins);                               % or parsim(ins)
hold on
for i = 1:numel(out)
    plot(out(i).tout, out(i).yout{1}.Values.Data)
end
legend(compose('c = %g', damping))
```

You can build models by command as well:

```matlab file=build_msd.m
new_system('loop'); open_system('loop')
add_block('simulink/Sources/Step', 'loop/Ref')
add_block('simulink/Math Operations/Sum', 'loop/Err', 'Inputs', '+-')
add_block('simulink/Continuous/PID Controller', 'loop/PID', 'P', '4', 'I', '1')
add_block('simulink/Continuous/Transfer Fcn', 'loop/G', 'Numerator', '[1]', 'Denominator', '[1 2 0]')
add_block('simulink/Sinks/Scope', 'loop/Scope')
add_line('loop', 'Ref/1', 'Err/1');  add_line('loop', 'Err/1', 'PID/1')
add_line('loop', 'PID/1', 'G/1');    add_line('loop', 'G/1', 'Scope/1')
add_line('loop', 'G/1', 'Err/2')
sim('loop')
```

`linearize`, `linmod` and `trim` give linear models from a diagram.

## Good models

- One subsystem for each physical thing: plant, sensors, controller, environment.
- Name signals. Put units in the names: `alpha_rad`.
- Controller in its own **referenced model**, so it can be tested and turned into code.
- **Data dictionary** or one `params.m` file.
- Compare with an analytic answer, or with `ode45` on the same equations.

Free relatives: **Xcos** (Scilab), **OpenModelica**, **python-control**, **Collimator**, **PathSim**.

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
! Then look at `out.tout` and `out.yout`.

??? In MATLAB, write the command that connects output 1 of `Gain` to input 2 of `Sum` in the model `m`.
~ add_line('m', 'Gain/1', 'Sum/2')
~ add_line("m", "Gain/1", "Sum/2")
~ add_line('m','Gain/1','Sum/2')
! Ports count from 1.

??? Which solver do you pick for a model with a 1 ms actuator and a 100 s maneuver?
* `ode15s`
- `ode45`
- `discrete`
! The time scales differ by $10^5$: the system is stiff.

??? What is an algebraic loop? Give an example and a proper fix.
& A signal that depends on itself at the same instant, for example a feedback loop of only gains and sums, or a plant with direct feedthrough. Simulink must solve an equation at every step. Fix it by solving the equation by hand, by including the real dynamics or delay that exists in the hardware, or by a Unit Delay if its effect on stability is checked.
+ Output depends on itself without a state between
+ Fix by algebra or by real dynamics, with care about an added delay
