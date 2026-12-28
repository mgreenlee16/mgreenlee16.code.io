---
title: FEniCSx
blurb: Type the weak form in Python and get a parallel finite element solver.
mins: 40
---
## Equations in, solution out

FEniCSx turns the weak form you write in Python (UFL) into fast C code. Great for heat, elasticity, flow, coupled problems and research models that no program offers.

```bash
conda create -n fx -c conda-forge fenics-dolfinx pyvista
conda activate fx
```

On Windows use WSL or Docker. The code here ran on version **0.11**. The interface has changed often: match the tutorial to your version.

## Poisson with a known answer

Find $u$ with $-\nabla^2u=f$. Weak form: $\int\nabla u\cdot\nabla v\,dx=\int fv\,dx$.

```python file=heat.py
from mpi4py import MPI
import numpy as np, ufl
from dolfinx import fem, mesh, default_scalar_type
from dolfinx.fem.petsc import LinearProblem

def solve(n, degree=1):
    msh = mesh.create_unit_square(MPI.COMM_WORLD, n, n)
    V = fem.functionspace(msh, ("Lagrange", degree))
    u, v, x = ufl.TrialFunction(V), ufl.TestFunction(V), ufl.SpatialCoordinate(msh)
    f = 2*ufl.pi**2*ufl.sin(ufl.pi*x[0])*ufl.sin(ufl.pi*x[1])
    a = ufl.inner(ufl.grad(u), ufl.grad(v))*ufl.dx
    L = f*v*ufl.dx
    msh.topology.create_connectivity(1, 2)
    dofs = fem.locate_dofs_topological(V, 1, mesh.exterior_facet_indices(msh.topology))
    bc = fem.dirichletbc(default_scalar_type(0), dofs, V)
    uh = LinearProblem(a, L, bcs=[bc], petsc_options={"ksp_type": "preonly", "pc_type": "lu"},
                       petsc_options_prefix="heat").solve()
    ex = ufl.sin(ufl.pi*x[0])*ufl.sin(ufl.pi*x[1])
    return np.sqrt(fem.assemble_scalar(fem.form((uh - ex)**2*ufl.dx)))

for p in (1, 2):
    e = [solve(n, p) for n in (8, 16, 32)]
    print(p, [f"{k:.2e}" for k in e], "order", np.log2(e[1]/e[2]).round(2))
```

Its output:

```text
1 ['2.11e-02', '5.38e-03', '1.35e-03'] order 1.99
2 ['5.48e-04', '6.87e-05', '8.60e-06'] order 3.0
```

Order $p+1$, as theory says. This is a manufactured-solution test in 20 lines.

## Elasticity

```python file=beam.py
from mpi4py import MPI
import numpy as np, ufl
from dolfinx import fem, mesh
from dolfinx.fem.petsc import LinearProblem

E, nu, rho_g = 70e9, 0.33, 2700*9.81
mu, lam = E/2/(1 + nu), E*nu/(1 + nu)/(1 - 2*nu)
msh = mesh.create_box(MPI.COMM_WORLD, [[0, 0, 0], [1, 0.05, 0.1]], [20, 1, 2], mesh.CellType.hexahedron)
V = fem.functionspace(msh, ("Lagrange", 2, (3,)))
eps = lambda u: ufl.sym(ufl.grad(u))
sig = lambda u: lam*ufl.tr(eps(u))*ufl.Identity(3) + 2*mu*eps(u)
u, v = ufl.TrialFunction(V), ufl.TestFunction(V)
f = fem.Constant(msh, (0.0, 0.0, -rho_g))
fixed = fem.locate_dofs_geometrical(V, lambda x: np.isclose(x[0], 0))
bc = fem.dirichletbc(np.zeros(3), fixed, V)
uh = LinearProblem(ufl.inner(sig(u), eps(v))*ufl.dx, ufl.dot(f, v)*ufl.dx, bcs=[bc],
                   petsc_options={"ksp_type": "preonly", "pc_type": "lu"}, petsc_options_prefix="beam").solve()
print("tip deflection", uh.x.array.reshape(-1, 3)[:, 2].min(),
      " beam theory", -rho_g*0.005/(8*E*0.05*0.1**3/12))
```

```text
tip deflection -5.66818343186108e-05  beam theory -5.675785714285713e-05
```

## The pieces

| UFL | Meaning |
|---|---|
| `TrialFunction`, `TestFunction` | unknown and test function |
| `grad`, `div`, `sym`, `tr`, `dot`, `inner` | operators |
| `dx`, `ds`, `dS` | cells, outer faces, inner faces |
| `FacetNormal(msh)` | $n$ |
| `derivative(F, u)` | exact Jacobian for Newton |

**Natural conditions** go into the form: a heat flux `g` is `+ g*v*ds`. Nothing written means insulated or free.

**Time**: `(u - un)/dt*v*dx + ...`, then loop. **Nonlinear**: write `F(u; v) = 0` and use `NonlinearProblem`.

Meshes come from Gmsh through `dolfinx.io.gmsh`. Results go to ParaView with `XDMFFile` or `VTXWriter`. Parallel: `mpirun -n 8 python heat.py`, with an iterative solver such as `{"ksp_type": "cg", "pc_type": "gamg"}`.

Relatives: **deal.II** and **MFEM** (C++), **Firedrake** (Python), **MOOSE** (C++, multiphysics), **Gridap.jl** (Julia), **scikit-fem** (small, pure Python).

## Check yourself

??? Write the UFL bilinear form of $\int k\nabla u\cdot\nabla v\,dx$, with `ufl` names imported directly.
~ k*inner(grad(u), grad(v))*dx
~ k*dot(grad(u), grad(v))*dx
~ inner(k*grad(u), grad(v))*dx
! A variable `k` may be a function or an expression.

??? Write the UFL term that adds a surface flux `g` on the outer boundary to the right side `L`.
~ g*v*ds
~ L += g*v*ds
! Restrict it to a marked part with `ds(3)`.

??? Third-degree elements on a smooth problem. What order does the $L^2$ error have?
= 4 ~ 0
! $p+1$.

??? Write the DOLFINx call that makes a quadratic scalar space `V` on the mesh `msh`.
~ V = fem.functionspace(msh, ("Lagrange", 2))
~ V = fem.functionspace(msh, ("CG", 2))
~ V = functionspace(msh, ("Lagrange", 2))
! For vectors: `("Lagrange", 2, (3,))`.

??? Derive the weak form of $-\nabla\cdot(k\nabla T)=q$ with convection $-k\,\partial T/\partial n=h(T-T_\infty)$ on the boundary.
& Multiply by $v$, integrate, and use the divergence theorem: $\int k\nabla T\cdot\nabla v\,dx-\int k\frac{\partial T}{\partial n}v\,ds=\int qv\,dx$. Insert the boundary condition: $\int k\nabla T\cdot\nabla v\,dx+\int hTv\,ds=\int qv\,dx+\int hT_\infty v\,ds$.
+ Integration by parts gives a boundary term
+ $hTv$ goes to the left side
+ $hT_\infty v$ goes to the right side
