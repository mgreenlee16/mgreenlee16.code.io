---
title: From equations to stiffness
blurb: The weak form, shape functions, assembly and boundary conditions, with a finite element code of 30 lines.
mins: 45
---
## The idea

Finite elements divide a body into simple pieces and assume a simple displacement in each. The unknowns are displacements at the **nodes**. In the end it is a linear system:

$$Ku=f$$

## Strong and weak form

A bar with stiffness $EA$ and distributed load $q$: $-(EAu')'=q$. Multiply by a test function $v$ and integrate by parts:

$$\int_0^LEA\,u'v'\,dx=\int_0^Lqv\,dx+\Big[EAu'v\Big]_0^L$$

The weak form needs only first derivatives, so piecewise linear functions are allowed. Forces appear by themselves in the boundary term (**natural** conditions). Displacements must be imposed (**essential** conditions).

## One element

With linear shape functions $N_1=1-\xi$, $N_2=\xi$ on a length $h$:

$$k_e=\frac{EA}{h}\begin{bmatrix}1&-1\\-1&1\end{bmatrix},\qquad f_e=\frac{qh}{2}\begin{bmatrix}1\\1\end{bmatrix}$$

**Assembly** adds each element's matrix at its nodes' rows and columns.

```python run file=bar.py
import numpy as np

def bar(n, L=1.0, EA=7.0e6, q=1000.0, P=0.0):
    h = L/n
    K, f = np.zeros((n + 1, n + 1)), np.zeros(n + 1)
    ke = EA/h*np.array([[1, -1], [-1, 1]])
    for e in range(n):
        dof = [e, e + 1]                       # global numbers of the element's nodes
        K[np.ix_(dof, dof)] += ke
        f[dof] += q*h/2
    f[-1] += P
    free = np.arange(1, n + 1)                 # node 0 is fixed
    u = np.zeros(n + 1)
    u[free] = np.linalg.solve(K[np.ix_(free, free)], f[free])
    R = K[0] @ u - f[0]                        # reaction at the support
    return u, R, EA*np.diff(u)/h

for n in (1, 2, 4):
    u, R, N = bar(n)
    print(n, "tip", u[-1], "reaction", R.round(6), "axial force", N)
print("exact tip", 1000/(2*7.0e6), " exact force at the wall 1000")
```

The nodal displacements are exact here. The force is constant in each element, and best at the middle.

:::lab bar

## What to remember

- Stiffness is symmetric, sparse, and **singular** until you hold the body: rigid motion costs no energy.
- Displacements converge like $h^{p+1}$ and stresses like $h^p$, for elements of degree $p$.
- Displacement elements are too **stiff**: they converge from below.
- **Reactions** must balance loads. Check them every time.

## Setting displacements

| Method | How |
|---|---|
| Elimination | remove rows and columns, as above |
| Row replacement | set the row to identity. Breaks symmetry unless you fix the column too |
| Penalty | add a huge number to the diagonal. Easy, hurts conditioning |
| Lagrange multipliers | extra unknowns are the reactions |

:::challenge python Assemble a bar with changing area
Write `assemble(x, EA)`: the global stiffness matrix for nodes at positions `x` (not equally spaced) and stiffness `EA[e]` for each element.
---start
import numpy as np

def assemble(x, EA):
    ...
---test
K = assemble(np.array([0.0, 0.5, 1.5]), np.array([10.0, 30.0]))
assert K is not None and np.allclose(K, [[20, -20, 0], [-20, 50, -30], [0, -30, 30]]), K
assert np.allclose(K @ np.ones(3), 0), "rigid motion needs no force"
print(K)
---solution
import numpy as np

def assemble(x, EA):
    n = len(x)
    K = np.zeros((n, n))
    for e in range(n - 1):
        k = EA[e]/(x[e+1] - x[e])
        K[e:e+2, e:e+2] += k*np.array([[1, -1], [-1, 1]])
    return K
:::

## Check yourself

??? A bar element has $E=70$ GPa, $A=10^{-4}$ m² and $h=0.2$ m. What is $k_{11}$ in N/m?
= 3.5e7 ~ 1% N/m
! $EA/h$.

??? In NumPy, add the element matrix `ke` into `K` at the global numbers in the list `dof`.
~ K[np.ix_(dof, dof)] += ke
! `K[dof, dof]` would only touch the diagonal.

??? Solving gives "Singular matrix". What did you most likely forget?
* To hold the body with enough supports
- To refine the mesh
- To add the load
! In 3-D you must stop three translations and three rotations.

??? The mesh size is halved with quadratic elements. By what factor does the displacement error fall?
= 8 ~ 0
! $h^{p+1}$ with $p=2$.

??? What is the difference between an essential and a natural boundary condition?
& Essential conditions set the primary unknown, such as displacement or temperature, and must be imposed on the solution space. Natural conditions set the flux, such as force or heat flux. They appear in the boundary term of the weak form, and if you write nothing, they are zero: a free or insulated surface.
+ Essential: value of the unknown, imposed
+ Natural: force or flux, enters through the boundary integral, zero by default
