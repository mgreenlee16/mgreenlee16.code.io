---
title: Design optimization
blurb: Problems, gradients, OpenMDAO, surrogates, and what optimizers exploit.
mins: 45
---
## The form

$$\min_x f(x)\quad\text{subject to}\quad g(x)\le0,\;h(x)=0,\;x_l\le x\le x_u$$

**Design variables** $x$, **objective** $f$, **constraints**. Most of the skill is in the constraints: without them the optimizer finds a wing of zero thickness.

| Method | Function calls | Use |
|---|---|---|
| Gradient-based: SLSQP, SNOPT, IPOPT | tens to hundreds | smooth, many variables |
| Nelder–Mead, COBYLA | hundreds | a few variables, noisy |
| Genetic, particle swarm | thousands | discrete, many minima |
| Bayesian (surrogate) | 20–200 | costly simulations, < 20 variables |

## A wing

Minimize cruise drag of a small UAV by span and area, with a limit on spar stress and stall speed:

```python run file=wing_opt.py
import numpy as np
from scipy.optimize import minimize
rho, V, W0, mu = 1.225, 20.0, 40.0, 1.8e-5
def wing(z):
    b, S = z
    c, AR = S/b, b*b/S
    W = W0 + 9.0*S + 4.0*b**1.5                                  # structure gets heavier with span
    q = 0.5*rho*V*V
    CL = W/(q*S)
    Re = rho*V*c/mu
    CD = 0.012 + 2.04*2*0.074/Re**0.2*0.6 + CL**2/(np.pi*0.95*AR)
    Vs = np.sqrt(2*W/(rho*S*1.3))
    M = 4*W/2*b/2*4/(3*np.pi)                                    # root moment at 4 g, elliptic lift
    h = 0.11*c
    sigma = M*h/2/(0.10*c*(h**3 - (h - 0.003)**3)/12)
    return dict(D=q*S*CD, W=W, CL=CL, Vs=Vs, sigma=sigma, AR=AR, c=c)
cons = [{"type": "ineq", "fun": lambda z: 1 - wing(z)["Vs"]/11.0},
        {"type": "ineq", "fun": lambda z: 1 - wing(z)["sigma"]/120e6}]
r = minimize(lambda z: wing(z)["D"], [2.0, 0.5], bounds=[(1, 5), (0.2, 1.5)], constraints=cons, method="SLSQP")
w = wing(r.x)
print(r.message, "in", r.nfev, "calls")
print(f"span {r.x[0]:.2f} m, area {r.x[1]:.3f} m2, AR {w['AR']:.1f}, drag {w['D']:.2f} N, L/D {w['W']/w['D']:.1f}")
print(f"stall {w['Vs']:.1f} m/s (limit 11), stress {w['sigma']/1e6:.0f} MPa (limit 120)")
```

Look at which constraints are **active**: they decide the design. Ask what relaxing them would buy.

## Gradients

| Way | Cost for $n$ variables | Accuracy |
|---|---|---|
| Finite differences | $n+1$ runs | step size trouble |
| **Complex step** $\operatorname{Im}f(x+ih)/h$ | $n$ | machine precision |
| Forward automatic differentiation | $\sim n$ | exact |
| **Adjoint** / reverse mode | about 1 extra run | exact |

```python run
import cmath, math
f  = lambda x: cmath.exp(x)/cmath.sqrt(cmath.sin(x)**3 + cmath.cos(x)**3)
exact = 4.053427893898621
for h in (1e-4, 1e-8, 1e-12):
    fd = ((f(1.5 + h) - f(1.5))/h).real
    cs = f(1.5 + 1j*h).imag/h
    print(f"h = {h:.0e}: finite difference error {abs(fd - exact):.1e}, complex step {abs(cs - exact):.1e}")
```

SU2 gives adjoint gradients: see [Adjoint design](@su2/adjoint).

## OpenMDAO

NASA's framework for coupled problems. You write **components**, connect them, and it computes total derivatives through the system.

```python check file=mdao.py
import openmdao.api as om

class Aero(om.ExplicitComponent):
    def setup(self):
        self.add_input("b", 2.0, units="m"); self.add_input("S", 0.5, units="m**2"); self.add_input("W", 50.0, units="N")
        self.add_output("D", units="N")
        self.declare_partials("*", "*", method="cs")               # complex step
    def compute(self, i, o):
        q = 0.5*1.225*20.0**2
        CL = i["W"]/(q*i["S"])
        o["D"] = q*i["S"]*(0.02 + CL**2/(3.14159*0.95*i["b"]**2/i["S"]))

class Weight(om.ExplicitComponent):
    def setup(self):
        self.add_input("b", 2.0, units="m"); self.add_input("S", 0.5, units="m**2")
        self.add_output("W", units="N")
        self.declare_partials("*", "*", method="cs")
    def compute(self, i, o):
        o["W"] = 40 + 9*i["S"] + 4*i["b"]**1.5

p = om.Problem()
p.model.add_subsystem("weight", Weight(), promotes=["*"])
p.model.add_subsystem("aero", Aero(), promotes=["*"])
p.driver = om.ScipyOptimizeDriver(optimizer="SLSQP", disp=False)
p.model.add_design_var("b", lower=1, upper=4)
p.model.add_design_var("S", lower=0.3, upper=1.0)
p.model.add_objective("D")
p.setup()
p.run_driver()
print("span %.2f m, area %.2f m2, drag %.2f N" % (p.get_val("b", units="m")[0], p.get_val("S")[0], p.get_val("D")[0]))
```

Both variables ended at their bounds: longest span, smallest area. This small model has no stall speed and no stress limit, so nothing stops it. A result on its bounds means a constraint is missing.

Built on it: **Dymos** (trajectories), **OpenAeroStruct** (wings), **pyCycle** (engines), **MACH-Aero** (CFD). In plain Python: **AeroSandbox**, CasADi-based and quick to write.

## Traps

- Optimizers exploit model errors: a panel method has no stall, so it will ask for $C_L=3$.
- **Single-point** designs are bad elsewhere. Optimize over several conditions.
- Noise from unconverged CFD ruins finite differences.
- Scale variables to order 1.
- Start from several points.
- Check the final design with a better model.

:::challenge python Pareto front
Write `pareto(points)`: from a list of `(a, b)`, both to be minimized, return the sorted list of points that no other point beats in both (or equals in one and beats in the other).
---start
def pareto(points):
    ...
---test
p = [(1, 5), (2, 3), (3, 4), (4, 1), (5, 2), (2, 6)]
assert pareto(p) == [(1, 5), (2, 3), (4, 1)], pareto(p)
assert pareto([(1, 1), (1, 2)]) == [(1, 1)]
print(pareto(p))
---solution
def pareto(points):
    front, best = [], float("inf")
    for a, b in sorted(points):
        if b < best:
            front.append((a, b))
            best = b
    return front
:::

## Check yourself

??? With SciPy, write the entry of a constraint list that requires `g(x) >= 0`.
~ {"type": "ineq", "fun": g}
~ {'type': 'ineq', 'fun': g}
~ {"type": "ineq", "fun": lambda x: g(x)}
! SciPy's inequality means "greater than or equal to zero".

??? A CFD run takes 2 hours, and you have 100 shape variables. How many hours does one forward-difference gradient take, including the baseline?
= 202 ~ 0
! An adjoint needs about 2 runs: 4 hours.

??? Write the Python expression for the complex-step derivative of `f` at `x` with step `h`.
~ f(x + 1j*h).imag/h
~ f(x+1j*h).imag/h
~ np.imag(f(x + 1j*h))/h
! No subtraction, so `h = 1e-30` is fine.

??? In OpenMDAO, write the line that makes `S` a design variable between 0.3 and 1, for a problem `p`.
~ p.model.add_design_var("S", lower=0.3, upper=1.0)
~ p.model.add_design_var("S", lower=0.3, upper=1)
~ p.model.add_design_var('S', lower=0.3, upper=1.0)
! Constraints: `add_constraint("sigma", upper=...)`.

??? An airfoil optimized for lowest drag at $C_L=0.5$ performs badly at 0.45. Why, and what is the remedy?
& The optimizer used the freedom of the shape to weaken shocks or tune transition for exactly that condition, which gives a narrow drag bucket. Optimize a weighted sum over several lift coefficients and Mach numbers, add thickness and moment constraints, and check off-design polars.
+ Point optimization exploits one condition
+ Multi-point objective, off-design check
