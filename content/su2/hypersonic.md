---
title: High-speed flow with SU2
blurb: A Mach 6 laminar plate checked against theory, wall heating, and the NEMO solver for real gas effects.
mins: 45
---
## Mach 6, cold wall

This config converged with 8.3.0. It uses the conditions of a cold tunnel flow: 60 K, $Re_L=10^6$, wall at 0.7 of the adiabatic wall temperature.

```su2 file=case.cfg
SOLVER= NAVIER_STOKES
KIND_TURB_MODEL= NONE

MACH_NUMBER= 6
AOA= 0.0
FREESTREAM_TEMPERATURE= 60
INIT_OPTION= REYNOLDS
REYNOLDS_NUMBER= 1000000
REYNOLDS_LENGTH= 1.0
REF_DIMENSIONALIZATION= FREESTREAM_VEL_EQ_MACH

MARKER_ISOTHERMAL= ( wall, 299.04 )
MARKER_SYM= ( symmetry )
MARKER_FAR= ( farfield )
MARKER_SUPERSONIC_OUTLET= ( outlet, 0.0 )
MARKER_PLOTTING= ( wall )
MARKER_MONITORING= ( wall )

NUM_METHOD_GRAD= WEIGHTED_LEAST_SQUARES
CONV_NUM_METHOD_FLOW= HLLC
MUSCL_FLOW= YES
SLOPE_LIMITER_FLOW= VENKATAKRISHNAN
VENKAT_LIMITER_COEFF= 0.05
TIME_DISCRE_FLOW= EULER_IMPLICIT
CFL_NUMBER= 2
CFL_ADAPT= YES
CFL_ADAPT_PARAM= ( 0.1, 1.2, 1, 50 )
LINEAR_SOLVER= FGMRES
LINEAR_SOLVER_PREC= ILU
LINEAR_SOLVER_ERROR= 1E-4
LINEAR_SOLVER_ITER= 10

ITER= 3000
CONV_FIELD= RMS_DENSITY
CONV_RESIDUAL_MINVAL= -10
MESH_FILENAME= mesh.su2
WRT_RESTART_COMPACT= NO
OUTPUT_FILES= ( RESTART, PARAVIEW, SURFACE_CSV )
```

The wall temperature comes from

```python run
M, T, g = 6, 60.0, 1.4
Taw = T*(1 + 0.85*(g - 1)/2*M*M)              # laminar recovery factor sqrt(0.72) = 0.85
print(f"T0 {T*(1 + 0.2*M*M):.0f} K, adiabatic wall {Taw:.1f} K, 0.7 of it {0.7*Taw:.2f} K")
```

:::lab su2-builder

## Check it with a reference temperature

```python run
def mu(T): return 1.458e-6*T**1.5/(T + 110.4)
def cf_reference(M, T, Tw, Rex):
    Ts = T*(1 + 0.032*M*M + 0.58*(Tw/T - 1))    # Eckert-type reference temperature
    C = (mu(Ts)/mu(T))/(Ts/T)                   # Chapman-Rubesin factor at Ts
    return 0.664/Rex**0.5*C**0.5
for x in (0.3, 0.6, 0.9):
    print(x, f"{cf_reference(6, 60, 299.04, 1e6*x):.2e}")
```

Then get heating from the Reynolds analogy, $St=\tfrac{c_f}{2}Pr^{-2/3}$. For a proper check use a [similarity solution](@hypersonics/similarity-profiles).

## Settings that matter

- **Flux**: HLLC or an AUSM type for heating. JST smears the thermal layer.
- **Limiter**: strong at shocks, off in the boundary layer if it converges. Compare heating with two limiter values.
- **Mesh**: first cell with $y^+<0.3$, outer edge along the shock.
- **Outlet**: supersonic everywhere except in the boundary layer, which is fine.
- **Leading edge**: the first cells are always wrong. Leave them out of comparisons.

## NEMO: thermochemical nonequilibrium

SU2-NEMO solves for species and two temperatures, translational–rotational $T_{tr}$ and vibrational–electronic $T_{ve}$:

```su2
SOLVER= NEMO_EULER
FLUID_MODEL= SU2_NONEQ
GAS_MODEL= AIR-5
GAS_COMPOSITION= ( 0.77, 0.23, 0.0, 0.0, 0.0 )
MACH_NUMBER= 15
FREESTREAM_PRESSURE= 1000.0
FREESTREAM_TEMPERATURE= 250.0
FREESTREAM_TEMPERATURE_VE= 250.0
CONV_NUM_METHOD_FLOW= AUSM
MUSCL_FLOW= NO
TIME_DISCRE_FLOW= EULER_EXPLICIT
CFL_NUMBER= 0.5
```

`FLUID_MODEL= MUTATIONPP` uses the Mutation++ library for more gases and transport models. A NEMO test case crashed in the ready-made 8.3.0 binaries, so this lesson shows the options but no result. Start from the official NEMO tutorial for your version.

> [!aero]
> Cold tunnels such as Mach 6 quiet tunnels stay below about 450 K stagnation temperature. The gas is calorically perfect, and NEMO is not needed. In flight at Mach 6 at 30 km, $T_0$ is about 1800 K: vibration matters, chemistry barely.

## Check yourself

??? $M=6$, $T_\infty=52$ K. What is the laminar adiabatic wall temperature for $Pr=0.72$, in K?
= 369.7 ~ 1% K
! $52(1+0.8485\cdot7.2)$.

??? Name the SU2 `SOLVER` for viscous flow in thermochemical nonequilibrium.
~ NEMO_NAVIER_STOKES
~ SOLVER= NEMO_NAVIER_STOKES
! The inviscid one is `NEMO_EULER`.

??? $c_f=4\times10^{-4}$ and $Pr=0.72$. What Stanton number does the Reynolds analogy give?
= 2.49e-4 ~ 1%
! $2\times10^{-4}\cdot0.72^{-2/3}$.

??? Write the line that sends all flow out freely through marker `outlet` at supersonic speed.
~ MARKER_SUPERSONIC_OUTLET= ( outlet, 0.0 )
~ MARKER_SUPERSONIC_OUTLET= ( outlet )
~ MARKER_SUPERSONIC_OUTLET= ( outlet, 0 )
! The number is not used when the flow is supersonic.

??? Pressure on your Mach 6 cone agrees with theory within 1%, and heating is 15% too high. Where do you look?
& Pressure is set by the inviscid flow and hardly tests the boundary layer. Look at the wall-normal spacing and the number of cells in the layer, the dissipation of flux and limiter in it, the wall temperature and gas properties (Sutherland constants, Prandtl number), iterative convergence of heat flux, and whether the reference is laminar with the same wall temperature.
+ Pressure does not test the boundary layer
+ Wall mesh, flux or limiter dissipation
+ Wall temperature, properties or laminar/turbulent state
