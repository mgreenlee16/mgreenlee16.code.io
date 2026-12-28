---
title: Adjoints and shape optimization
blurb: Gradients of drag with respect to hundreds of shape variables, and the loop that uses them.
mins: 45
---
## Why an adjoint?

You have 100 shape variables. Finite differences need 101 flow solutions for one gradient. The **adjoint** needs one flow and one adjoint solution, whatever the number of variables.

With flow residual $R(U,\alpha)=0$ and objective $J(U,\alpha)$:

$$\left(\frac{\partial R}{\partial U}\right)^T\psi=-\left(\frac{\partial J}{\partial U}\right)^T, \qquad \frac{dJ}{d\alpha}=\frac{\partial J}{\partial\alpha}+\psi^T\frac{\partial R}{\partial\alpha}$$

The first equation does not contain $\alpha$. That is the whole trick.

```python run
import numpy as np
# a small "flow": A(a) u = b, objective J = c.u, with many parameters a on the diagonal
rng = np.random.default_rng(0)
n = 50
K = np.diag(np.full(n, 4.0)) - np.diag(np.ones(n - 1), 1) - np.diag(np.ones(n - 1), -1)
b, c, a = rng.random(n), rng.random(n), rng.random(n)
solve = lambda a: np.linalg.solve(K + np.diag(a), b)
u = solve(a)
psi = np.linalg.solve((K + np.diag(a)).T, -c)          # one adjoint solve
grad = psi*u                                           # dR/da_i = u_i in row i
h = 1e-6
fd = np.array([(c @ solve(a + h*np.eye(n)[i]) - c @ u)/h for i in range(n)])   # 50 more solves
print("largest difference", f"{abs(grad - fd).max():.0e}")
```

## In SU2

| | Continuous | Discrete |
|---|---|---|
| Derives | equations first, then discretizes | the discrete code, with automatic differentiation |
| Option | `MATH_PROBLEM= CONTINUOUS_ADJOINT` | `MATH_PROBLEM= DISCRETE_ADJOINT` |
| Program | `SU2_CFD` | `SU2_CFD_AD`, needs a build with autodiff |
| Turbulence, all fluxes | limited | yes |

Use the **discrete** adjoint. In a test for this lesson, the continuous adjoint on the transonic airfoil of [the first lesson](@su2/first-case) with default settings had a growing residual. The discrete one inherits the convergence of the flow solver. It needs the autodiff build, which these lessons did not have, so the commands below were not run here. They follow SU2's tutorials for an [inviscid](https://su2code.github.io/tutorials/Inviscid_2D_Unconstrained_NACA0012/) and a [turbulent airfoil](https://su2code.github.io/tutorials/Turbulent_2D_Constrained_RAE2822/), which show the expected drag at each step: repeat one of them first.

```bash
SU2_CFD case.cfg                                  # flow
cp restart.dat solution.dat
SU2_CFD_AD case_adj.cfg                           # MATH_PROBLEM= DISCRETE_ADJOINT, OBJECTIVE_FUNCTION= DRAG
cp restart_adj_cd.dat solution_adj_cd.dat
SU2_DOT_AD case_adj.cfg                           # surface sensitivities to design variables
```

## Shape variables

```su2
DV_KIND= HICKS_HENNE
DV_MARKER= ( airfoil )
DV_PARAM= ( 1, 0.3 )
DV_VALUE= 0.001

DEFINITION_DV= ( 30, 1.0 | airfoil | 1, 0.1 ); ( 30, 1.0 | airfoil | 1, 0.3 ); ( 30, 1.0 | airfoil | 0, 0.5 )
OPT_OBJECTIVE= DRAG * 0.001
OPT_CONSTRAINT= ( LIFT > 0.328 ) * 0.001; ( MOMENT_Z > 0.034 ) * 0.001; ( AIRFOIL_THICKNESS > 0.12 ) * 0.001
OPT_ITERATIONS= 50
```

- **Hicks–Henne bumps**: `( side, position )`, 1 for the upper surface, 0 for the lower.
- **FFD boxes** for 3-D: move control points of a lattice around the wing. Set one up with `SU2_DEF`.

```bash
shape_optimization.py -g DISCRETE_ADJOINT -o SLSQP -f opt.cfg -n 16
```

## Do it right

1. Check the gradient against finite differences for two or three variables. Do this every time.
2. Converge the flow by 6 orders or more. Loose flow gives wrong gradients.
3. Scale: aim for objective, constraints and variables all of order 1.
4. Constrain lift, moment, thickness. An optimizer will exploit whatever you leave out.
5. Optimize over **several** Mach numbers or angles. A single-point optimum is usually bad next to that point.
6. Check the final shape on a fine mesh, with another code if you can.

:::challenge python Hicks–Henne bump
Write `bump(x, xm, a, w=3)`: $a\,\sin^{w}\!\left(\pi x^{\ln 0.5/\ln x_m}\right)$, for an array `x` in 0..1. It peaks at `xm` with height `a`.
---start
import numpy as np

def bump(x, xm, a, w=3):
    ...
---test
x = np.linspace(0, 1, 1001)
b = bump(x, 0.3, 0.01)
assert b is not None and abs(b.max() - 0.01) < 1e-8 and abs(x[b.argmax()] - 0.3) < 2e-3
assert abs(b[0]) < 1e-12 and abs(b[-1]) < 1e-12, "it must vanish at both ends"
print("bump is right")
---solution
import numpy as np

def bump(x, xm, a, w=3):
    return a*np.sin(np.pi*x**(np.log(0.5)/np.log(xm)))**w
:::

## Check yourself

??? You have 80 design variables. A flow solution takes 1 hour and an adjoint 1.2 hours. How many hours for one gradient by the adjoint?
= 2.2 ~ 1% h
! Finite differences: 81 hours.

??? Write the config line that chooses the discrete adjoint.
~ MATH_PROBLEM= DISCRETE_ADJOINT
! And run it with `SU2_CFD_AD`.

??? Write the config line that makes drag the objective of the adjoint.
~ OBJECTIVE_FUNCTION= DRAG
! For optimization it is `OPT_OBJECTIVE= DRAG * 0.001`.

??? How many adjoint solutions do you need for the gradients of drag, lift and moment with 500 variables?
= 3 ~ 0
! One for each output.

??? Your optimizer reduced drag by 30% at Mach 0.8, and at Mach 0.79 the new airfoil is worse than the old one. Explain and fix.
& Single-point optimization: the shape was tuned to weaken the shock at exactly that condition, and other conditions were free to get worse. Use multi-point optimization with a weighted sum over several Mach numbers and lift coefficients, and keep constraints on thickness and moment.
+ The optimum fits only the design point
+ Optimize over several conditions
