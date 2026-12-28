---
title: UDFs and PyFluent
blurb: Extend Fluent in C and drive it from Python, with working patterns for profiles, sources and sweeps.
mins: 45
---
> [!warn] Ansys products are licensed and were not run for this site. Menus, commands and code follow Ansys documentation, and names change between releases. Check them in your version.

## User-defined functions

A UDF is C code with macros from `udf.h`. You use it for profiles, sources, properties, and motion.

```c file=profile.c
#include "udf.h"

#define UMAX 30.0
#define HEIGHT 0.1

/* parabolic inlet velocity */
DEFINE_PROFILE(inlet_u, thread, index)
{
    real x[ND_ND];
    face_t f;

    begin_f_loop(f, thread)
    {
        F_CENTROID(x, f, thread);
        real y = x[1]/HEIGHT;
        F_PROFILE(f, thread, index) = 4.0*UMAX*y*(1.0 - y);
    }
    end_f_loop(f, thread)
}

/* heat source that falls with temperature, W/m3 */
DEFINE_SOURCE(cooling, c, t, dS, eqn)
{
    real h = 500.0, T0 = 300.0;
    dS[eqn] = -h;                       /* derivative: keeps the solver stable */
    return -h*(C_T(c, t) - T0);
}

/* radiation-equilibrium wall temperature */
DEFINE_PROFILE(wall_T, thread, index)
{
    face_t f;
    begin_f_loop(f, thread)
    {
        real q = -BOUNDARY_HEAT_FLUX(f, thread)/F_AREA_CACHE(f, thread);
        real old = F_T(f, thread);
        real eq = pow(MAX(q, 1.0)/(0.85*5.67e-8), 0.25);
        F_PROFILE(f, thread, index) = 0.9*old + 0.1*eq;     /* under-relax */
    }
    end_f_loop(f, thread)
}
```

> [!warn]
> The last function shows the idea, not checked macros: names for heat flux and face area depend on the version. Look them up in the *Fluent Customization Manual* of your release. For simple cases, Fluent's built-in external radiation condition does the same without code.

| Macro | Gives |
|---|---|
| `C_T(c,t)`, `C_P`, `C_R`, `C_U` | temperature, pressure, density, velocity in a cell |
| `C_CENTROID(x,c,t)`, `C_VOLUME(c,t)` | position, volume |
| `F_T(f,t)`, `F_AREA(A,f,t)` | face temperature, area vector |
| `CURRENT_TIME`, `N_ITER` | time, iteration |
| `DEFINE_PROPERTY`, `DEFINE_ADJUST`, `DEFINE_ON_DEMAND`, `DEFINE_CG_MOTION` | other kinds of hook |

**Interpreted** UDFs need no compiler and are slow. **Compiled** ones need Visual Studio (Windows) or gcc (Linux), are fast, and allow all of C. In parallel, sum over processes with `PRF_GRSUM1` and guard host-only code with `#if !RP_NODE`.

Many simple cases no longer need C: **named expressions** such as `4*30[m/s]*(y/0.1[m])*(1-y/0.1[m])` can be typed into the field.

## PyFluent

```bash
pip install ansys-fluent-core
```

```python file=polar.py
import csv
import math
import ansys.fluent.core as pyfluent

solver = pyfluent.launch_fluent(precision="double", processor_count=8,
                                dimension=2, mode="solver", ui_mode="no_gui")
solver.settings.file.read_case(file_name="airfoil.cas.h5")
setup, solution = solver.settings.setup, solver.settings.solution

rows = []
for alpha in range(-2, 13, 2):
    a = math.radians(alpha)
    ff = setup.boundary_conditions.pressure_far_field["farfield"]
    ff.momentum.flow_direction[0].value = math.cos(a)
    ff.momentum.flow_direction[1].value = math.sin(a)
    for name, vec in (("cd", (math.cos(a), math.sin(a), 0)), ("cl", (-math.sin(a), math.cos(a), 0))):
        rep = solution.report_definitions
        (rep.drag if name == "cd" else rep.lift)[name].force_vector = vec
    solution.initialization.hybrid_initialize()
    solution.run_calculation.iterate(iter_count=800)
    out = solution.report_definitions.compute(report_defs=["cd", "cl"])
    rows.append((alpha, out))

with open("polar.csv", "w", newline="") as f:
    csv.writer(f).writerows(rows)
solver.exit()
```

The names in `solver.settings` follow the tree on the left of the window. When unsure, print `ff.get_state()` or use tab completion. File > Write > Start Journal can record Python in recent versions.

The same family: **PyMAPDL** and **PyMechanical** (structures), **PyDPF** (reading results), **PyAnsys Geometry**.

## Rules

- Get one case right by hand first. Then script.
- Save case and data with the angle in the name, and log the version.
- Do not start 20 sessions: each takes licenses.

:::challenge c Parabolic profile
Test the formula outside Fluent first. Write `inlet_u(y)` for a channel of height 0.1 m and a top speed of 30 m/s, returning 0 outside the channel.
---start
double inlet_u(double y)
{
    return 0.0;
}
---test
#include <stdio.h>
#include <math.h>
int main(void)
{
    double q = 0;
    for (int i = 0; i < 1000; i++) q += inlet_u((i + 0.5)*1e-4)*1e-4;
    printf("%.3f %.3f %.3f\n", inlet_u(0.05), inlet_u(0.2), q/0.1);
    return 0;
}
---expect
30.000 0.000 20.000
---solution
double inlet_u(double y)
{
    double s = y/0.1;
    if (s < 0.0 || s > 1.0)
        return 0.0;
    return 4.0*30.0*s*(1.0 - s);
}
:::

## Check yourself

??? Write the first line that every UDF file needs.
~ #include "udf.h"
! It brings in the macros and Fluent's types.

??? Which macro starts a UDF that sets a boundary profile? Write only its name.
~ DEFINE_PROFILE
! Sources use `DEFINE_SOURCE`.

??? In a UDF, write the expression for the temperature of cell `c` in thread `t`.
~ C_T(c, t)
~ C_T(c,t)
! Face temperature is `F_T(f, t)`.

??? Write the Python import line for PyFluent with the usual short name `pyfluent`.
~ import ansys.fluent.core as pyfluent
! Install it with `pip install ansys-fluent-core`.

??? In the PyFluent script, why does the loop change the force vectors as well as the flow direction?
& Lift and drag are defined perpendicular and parallel to the freestream. When the flow direction turns with the angle of attack while the mesh stays fixed, the force directions must turn too. Otherwise you report normal and axial force and call them lift and drag.
+ Lift and drag follow the freestream direction
+ Otherwise the numbers are normal and axial forces
