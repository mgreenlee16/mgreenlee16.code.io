---
title: The config file in detail
blurb: Schemes, limiters, CFL, boundary markers, output and restart, with values that work.
mins: 40
---
## Freestream

| Option | Meaning |
|---|---|
| `INIT_OPTION= TD_CONDITIONS` | from pressure and temperature |
| `INIT_OPTION= REYNOLDS` | from Reynolds number and temperature |
| `REYNOLDS_NUMBER`, `REYNOLDS_LENGTH` | per this length |
| `REF_DIMENSIONALIZATION` | `DIMENSIONAL`, `FREESTREAM_VEL_EQ_MACH`, … |
| `FLUID_MODEL= STANDARD_AIR` | or `IDEAL_GAS` with `GAMMA_VALUE`, `GAS_CONSTANT` |
| `VISCOSITY_MODEL= SUTHERLAND` | the default for viscous flow |

`FREESTREAM_VEL_EQ_MACH` scales the variables, so residuals of different cases can be compared.

## Convective schemes

| `CONV_NUM_METHOD_FLOW` | Kind | Good for |
|---|---|---|
| `JST` | central + dissipation | transonic, smooth convergence |
| `ROE` | upwind | general, with `ENTROPY_FIX_COEFF` |
| `HLLC` | upwind | supersonic, boundary layers |
| `AUSM`, `AUSMPLUSUP2`, `SLAU2` | upwind | high speed, heating |
| `LAX-FRIEDRICH` | central, 1st order | start-up |

Upwind schemes need `MUSCL_FLOW= YES` for second order. Then choose a limiter:

```su2
MUSCL_FLOW= YES
SLOPE_LIMITER_FLOW= VENKATAKRISHNAN
VENKAT_LIMITER_COEFF= 0.05
```

A smaller coefficient limits more. For the Mach 6 cases of these lessons 0.05 worked, and larger values gave oscillations at the shock.

## Time stepping

```su2
TIME_DISCRE_FLOW= EULER_IMPLICIT
CFL_NUMBER= 2
CFL_ADAPT= YES
% factor down, factor up, smallest, largest
CFL_ADAPT_PARAM= ( 0.1, 1.2, 1, 50 )
LINEAR_SOLVER= FGMRES
LINEAR_SOLVER_PREC= ILU
LINEAR_SOLVER_ERROR= 1E-4
LINEAR_SOLVER_ITER= 10
```

Unsteady runs: `TIME_DOMAIN= YES`, `TIME_MARCHING= DUAL_TIME_STEPPING-2ND_ORDER`, `TIME_STEP= 1e-4`, `TIME_ITER= 500`, `INNER_ITER= 30`.

## Markers

Every marker in the mesh needs exactly one boundary condition.

| Option | Arguments |
|---|---|
| `MARKER_EULER`, `MARKER_SYM`, `MARKER_FAR` | `( name )` |
| `MARKER_HEATFLUX` | `( name, q )`, adiabatic: 0.0 |
| `MARKER_ISOTHERMAL` | `( name, T )` |
| `MARKER_INLET` | `( name, T0, p0, nx, ny, nz )` |
| `MARKER_OUTLET` | `( name, p )` |
| `MARKER_SUPERSONIC_INLET` | `( name, T, p, u, v, w )` |
| `MARKER_SUPERSONIC_OUTLET` | `( name, 0.0 )` |

`MARKER_MONITORING` chooses the walls that count for lift and drag, `MARKER_PLOTTING` the walls written to the surface file.

## Output and restart

```su2
SCREEN_OUTPUT= ( INNER_ITER, RMS_DENSITY, RMS_ENERGY, LIFT, DRAG )
HISTORY_OUTPUT= ( ITER, RMS_RES, AERO_COEFF )
VOLUME_OUTPUT= ( COORDINATES, SOLUTION, PRIMITIVE )
OUTPUT_FILES= ( RESTART, PARAVIEW, SURFACE_CSV )
OUTPUT_WRT_FREQ= 500
WRT_RESTART_COMPACT= NO

RESTART_SOL= YES
SOLUTION_FILENAME= solution.dat
```

> [!warn]
> In version 8 the surface CSV holds only the conserved variables unless you set `WRT_RESTART_COMPACT= NO`. Without it there is no heat flux in the file, and you have to run again. To restart, rename `restart.dat` to `solution.dat`.

`SU2_CFD -d case.cfg` does a dry run: it checks the options and lists the available output fields.

:::lab su2-builder

## Common errors

| Message | Fix |
|---|---|
| `Length of REF_ORIGIN_MOMENT_X, ... must be the same` | give X, Y **and** Z |
| `invalid option name` | spelled wrong or from another version |
| `The mesh does not have marker ...` | names differ, also in upper and lower case |
| `SU2 has diverged (NaN detected)` | lower the CFL, first order first |

## A sweep

```python run file=sweep.py
import re
def set_option(text, key, value):
    """Replace KEY= value, or add the line if it is missing."""
    line = f"{key}= {value}"
    new, n = re.subn(rf"(?m)^{key}\s*=.*$", line, text)
    return new if n else text.rstrip() + "\n" + line + "\n"

base = "SOLVER= EULER\nMACH_NUMBER= 0.8\nAOA= 1.25\n"
for a in (0, 2):
    print(set_option(base, "AOA", a).split("\n")[2])
print(set_option(base, "CFL_NUMBER", 5).split("\n")[3])
# then: subprocess.run(["SU2_CFD", "case.cfg"], cwd=folder, check=True)
```

## Check yourself

??? Write the line that chooses the HLLC flux.
~ CONV_NUM_METHOD_FLOW= HLLC
! Add `MUSCL_FLOW= YES`, or it stays first order.

??? Write the line for an isothermal wall `cone` at 300 K.
~ MARKER_ISOTHERMAL= ( cone, 300 )
~ MARKER_ISOTHERMAL= ( cone, 300.0 )
~ MARKER_ISOTHERMAL= (cone, 300.0)
! Units are kelvin even in scaled runs.

??? Write the line that continues from a saved solution.
~ RESTART_SOL= YES
! The file is `SOLUTION_FILENAME`.

??? With `CFL_ADAPT_PARAM= ( 0.1, 1.2, 1, 50 )` and a start of 2, how many successful increases are needed to pass 40?
= 17 ~ 0
! $2\cdot1.2^{n}\ge40$ gives $n=16.4$.

??? The run diverges at iteration 12 at Mach 6. List what you change, in order.
& First lower the CFL to 1 or less with a slow ramp. Then turn MUSCL off and start first order, and restart second order from that solution. Use a more robust flux such as AUSM or HLLC, a stronger limiter, and check the mesh at the wall, the shock and the outlet conditions.
+ Lower CFL
+ First order first, then restart
+ Check flux, limiter, mesh or boundary conditions
