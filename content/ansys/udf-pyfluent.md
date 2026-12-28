---
title: UDFs and PyFluent
blurb: Extend Fluent in C and drive it from Python, and check the names without a license.
mins: 50
verify: docs
---
> [!warn]
> Fluent was not run here. The macros follow Ansys' customization manual. The setting names in the Python script were checked against the lists inside PyFluent, and you can repeat that check on your own computer without a license.

## User-defined functions

A **UDF** is a C function that Fluent calls. It starts with `#include "udf.h"` and a `DEFINE_` macro that says when it is called.

```c file=profile.c
#include "udf.h"

#define UMAX 30.0
#define HEIGHT 0.1

/* parabolic inlet velocity */
DEFINE_PROFILE(inlet_u, thread, position)
{
    real x[ND_ND];
    real y;
    face_t f;

    begin_f_loop(f, thread)
    {
        F_CENTROID(x, f, thread);
        y = x[1]/HEIGHT;
        F_PROFILE(f, thread, position) = 4.0*UMAX*y*(1.0 - y);
    }
    end_f_loop(f, thread)
}

/* heat source that falls with temperature, W/m3 */
DEFINE_SOURCE(cooling, c, t, dS, eqn)
{
    real h = 500.0, T0 = 300.0;
    dS[eqn] = -h;                       /* derivative with respect to T */
    return -h*(C_T(c, t) - T0);
}
```

| Part | Is |
|---|---|
| `thread` | the group of faces or cells Fluent hands to you |
| `begin_f_loop … end_f_loop` | a loop over the faces of that group |
| `F_CENTROID(x, f, thread)` | writes the face center into `x` |
| `F_PROFILE(f, thread, position)` | the value to set |
| `C_T`, `C_P`, `C_R`, `C_U`, `C_V`, `C_W` | temperature, pressure, density and velocity in a cell |
| `F_T(f, t)`, `C_CENTROID(x, c, t)`, `C_VOLUME(c, t)` | face temperature, cell center, cell volume |
| `dS[eqn]` | the derivative of your source, which helps the solver converge |

> [!check]
> [Step-by-step example](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_udf/flu_udf_StepByStepExample.html) builds a profile like this one. [Data access macros](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/flu_udf/flu_udf_DataAccessMacros.html), [DEFINE_SOURCE and others](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_udf/flu_udf_ModelSpecificDEFINE.html), [more examples](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/flu_udf/flu_udf_DetailedExampleUDFs.html).

## Interpreted, compiled, parallel

- **Interpreted**: Fluent reads the C file directly. No compiler, but slower, and not all of C works.
- **Compiled**: a compiler builds a library first. On Windows, Fluent uses Visual Studio or a Clang compiler that comes with it. On Linux it uses the system's C compiler.

In a parallel run, a **host** process talks to you and **node** processes own the cells. So:

```c
#if !RP_HOST
    /* runs on the nodes, and in serial: loops over cells and faces */
#endif
#if !RP_NODE
    /* runs on the host, and in serial: messages and files */
#endif
total = PRF_GRSUM1(total);      /* sum over all nodes */
```

Do not call global sums such as `PRF_GRSUM1` inside `DEFINE_SOURCE` or `DEFINE_PROPERTY`: these are called once for each cell, and the processes do not reach the call the same number of times.

> [!check]
> [Interpreting and compiling](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_udf/flu_udf_InterpretingandCompilingUDFs.html) and [UDFs in parallel](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/flu_udf/flu_udf_sec_using_udfs_parallel.html).

## Often you need no C at all

**Named expressions** can be typed straight into a field. The profile above becomes:

```text
4*30 [m/s]*(y/0.1 [m])*(1 - y/0.1 [m])
```

- A number takes its unit in square brackets: `0.2 [m/s]`.
- Fluent checks dimensions: it accepts `1 [atm] + 200 [Pa]`, and flags `1 [cm] + TotalPressure`.
- A power is `**`, as in Python.

> [!check]
> [Expressions](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/flu_ug_expressions_intro.html) and [examples](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/flu_ug_expressions_examples.html), including a parabolic inlet.

## PyFluent

PyFluent is Ansys' open Python package. It starts Fluent and changes its settings by name. This script calculates a polar:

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
    solution.report_definitions.drag["cd"].force_vector = (math.cos(a), math.sin(a), 0)
    solution.report_definitions.lift["cl"].force_vector = (-math.sin(a), math.cos(a), 0)
    solution.initialization.hybrid_initialize()
    solution.run_calculation.iterate(iter_count=800)
    rows.append((alpha, solution.report_definitions.compute(report_defs=["cd", "cl"])))

with open("polar.csv", "w", newline="") as f:
    csv.writer(f).writerows(rows)
solver.exit()
```

It expects a case with a farfield zone named `farfield` and two report definitions named `cd` and `cl`. When a name is unclear, print the state of an object: `print(ff.get_state())`.

> [!check]
> [PyFluent documentation](https://fluent.docs.pyansys.com/version/stable/index.html), and the check below.

## Check the names without a license

PyFluent carries a list of all settings for each Fluent release. That list installs from PyPI and needs no Fluent:

```bash
pip install ansys-fluent-core
python names.py
```

```python file=names.py
from importlib import import_module

PATHS = """setup/boundary_conditions/pressure_far_field/[]/momentum/flow_direction
setup/boundary_conditions/pressure_far_field/[]/momentum/mach_number
setup/models/viscous/model
setup/models/turbulence
solution/report_definitions/drag/[]/force_vector
solution/initialization/hybrid_initialize
solution/run_calculation/iterate""".split()

for version in ("v251", "v271"):                      # 2025 R1 and 2027 R1
    root = import_module(f"ansys.fluent.core.generated.{version}.solver.settings").root
    for path in PATHS:
        node = root
        for name in path.split("/"):
            if name == "[]":
                node = getattr(node, "child_object_type", None)     # a named list
            else:
                node = (getattr(node, "_child_classes", None) or {}).get(name)
            if node is None:
                break
        print(version, "ok     " if node else "MISSING", path)
```

What it printed for this lesson, with version 0.45.1 of the package:

```text
v251 ok      setup/boundary_conditions/pressure_far_field/[]/momentum/flow_direction
v251 ok      setup/boundary_conditions/pressure_far_field/[]/momentum/mach_number
v251 ok      setup/models/viscous/model
v251 MISSING setup/models/turbulence
v251 ok      solution/report_definitions/drag/[]/force_vector
v251 ok      solution/initialization/hybrid_initialize
v251 ok      solution/run_calculation/iterate
v271 ok      setup/boundary_conditions/pressure_far_field/[]/momentum/flow_direction
v271 ok      setup/boundary_conditions/pressure_far_field/[]/momentum/mach_number
v271 MISSING setup/models/viscous/model
v271 ok      setup/models/turbulence
v271 ok      solution/report_definitions/drag/[]/force_vector
v271 ok      solution/initialization/hybrid_initialize
v271 ok      solution/run_calculation/iterate
```

So the polar script fits both releases, but a script that sets the turbulence model must know which release it talks to. The check proves that a name exists. It does not prove that the physics is set up well.

> [!check]
> Run it. Then add a path with a spelling mistake and see it reported as missing.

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

??? Write the preprocessor line that starts a block that runs on the nodes and in serial, but not on the host.
~ #if !RP_HOST
~ #if ! RP_HOST
! `#if !RP_NODE` is the opposite: host and serial.

??? Write a speed of 12 meters per second as a Fluent expression.
~ 12 [m/s]
~ 12[m/s]
~ 12.0 [m/s]
! The unit goes in square brackets.

??? Write the Python import line for PyFluent with the usual short name `pyfluent`.
~ import ansys.fluent.core as pyfluent
! Install it with `pip install ansys-fluent-core`.

??? In PyFluent, write the line that runs 800 iterations on the object `solution`.
~ solution.run_calculation.iterate(iter_count=800)
! The object is `solver.settings.solution`.

??? In the polar script, why does the loop change the force vectors as well as the flow direction?
& Lift and drag are defined perpendicular and parallel to the freestream. When the flow direction turns with the angle of attack while the mesh stays fixed, the force directions must turn too. Otherwise you report normal and axial force and call them lift and drag.
+ Lift and drag follow the freestream direction
+ Otherwise the numbers are normal and axial forces
