---
title: Fluent for supersonic and hypersonic flow
blurb: Density-based solver, start-up, wall heating, adaption and real-gas options.
mins: 40
---
> [!warn] Ansys products are licensed and were not run for this site. Menus, commands and code follow Ansys documentation, and names change between releases. Check them in your version.

## Setup

- **Density-based, implicit, double precision.** Since about 2021, Fluent also has high-speed numerics options and a two-temperature model.
- Air: `ideal-gas`. $c_p$ constant for cold tunnels, `kinetic-theory` or NASA polynomials for hot flow. Viscosity: Sutherland, three coefficients.
- Operating pressure 0.
- Inlet: `pressure-far-field` for external flow, `pressure-inlet` for nozzles.
- Flux: **AUSM** is a good choice for strong shocks, Roe-FDS otherwise. Least-squares gradients. Second order for flow and turbulence.

## Getting it started

1. Initialize from the farfield, then **FMG** (full multigrid): `/solve/initialize/fmg-initialization yes`. It solves Euler on coarse levels and gives a flow with shocks in seconds.
2. First order, Courant number 1 to 5, 200 to 500 iterations.
3. Second order, blended through *High Order Term Relaxation* 0.25 to 0.75.
4. Raise the Courant number stepwise to 20 or more. **Solution steering** automates this.
5. Limits: set the lowest static pressure and temperature below anything physical in your flow. The defaults are 1 Pa and 1 K. A message such as "temperature limited to 5000 K in 34 cells" must vanish before the end.

> [!warn]
> The default **upper** limit is 5000 K. In flight cases that cuts off real temperatures.

## Heating

- $y^+<1$, better 0.3, with 30 or more layers.
- Laminar plus separate turbulent runs give bounds.
- Compare on a plate or cone first: Eckert's reference temperature or van Driest II.
- Report *Surface Heat Flux* in W/m² or *Stanton number* with correct reference values. Fluent's heat transfer coefficient uses the reference temperature you set. For high speed it should be the adiabatic wall temperature, not the freestream.

```python run
# what a wrong reference temperature does to h
M, T, Tw, q = 6, 220.0, 300.0, 5.0e4
Taw = T*(1 + 0.88*0.2*M*M)
for name, ref in (("freestream", T), ("adiabatic wall", Taw)):
    print(f"{name:15s} T_ref {ref:6.0f} K   h = {q/(ref - Tw):8.1f} W/m2K")
```

With the freestream temperature the coefficient is negative: heat flows from "cold" gas into a warmer wall.

## Adaption

Adapt > Refine/Coarsen, with a criterion on the scaled gradient of density or Mach number. Refine above 10% of the maximum, keep 3 levels at most, and protect the layers. Predefined criteria for shocks exist in recent versions.

## Real gas

| Effect | Option |
|---|---|
| $c_p(T)$ | piecewise polynomial, NASA 9 |
| Chemistry | species transport with finite-rate reactions, stiff chemistry solver |
| Thermal nonequilibrium | two-temperature model |
| Radiation | DO model, or surface to surface |
| Ablation | surface reactions with moving mesh |

## Transition

$\gamma$–$Re_\theta$ and intermittency models were made for low speed. Do not trust them at Mach 6. You can prescribe a laminar zone: a separate fluid zone upstream with *Laminar Zone* turned on.

## Check yourself

??? Which solver type do you choose for a Mach 7 cone in Fluent?
~ density-based
~ density based
~ density-based implicit
! In double precision.

??? Write the text command that runs full multigrid initialization, answering yes.
~ /solve/initialize/fmg-initialization yes
~ solve/initialize/fmg-initialization yes
! Run a standard or hybrid initialization first.

??? $M=7$, $T_\infty=230$ K, turbulent recovery factor 0.89. What is the adiabatic wall temperature, in K?
= 2236 ~ 1% K
! $230(1+0.89\cdot9.8)$.

??? Fluent keeps printing "temperature limited to 1.0 K in 200 cells" after 3,000 iterations. What does it mean, and what do you do?
& The solution in these cells is unphysical, and the limiter holds it together, so energy is not conserved there. Find the cells: often behind a base, at a sharp corner, or at bad mesh quality. Go back to lower Courant number and first order, improve the mesh there, and only accept a solution without limited cells.
+ The limiter hides an unphysical solution
+ Locate the cells, and fix mesh or numerics
