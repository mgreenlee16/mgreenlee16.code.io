---
title: Running Fluent
blurb: Start-up, operating pressure, boundary conditions, convergence, and a journal for the cluster.
mins: 45
verify: docs
---
> [!warn]
> Not run here. Each section names the official page it follows. The journal at the end uses only text commands that exist in Ansys' published command lists for 2025 R1 and 2027 R1.

## Start

```bash
fluent 3ddp -g -t16 -i run.jou > run.log 2>&1
```

| Part | Means |
|---|---|
| `2d`, `3d` | single precision |
| `2ddp`, `3ddp` | double precision |
| `-g` | no window (on Windows it only starts minimized) |
| `-t16` | 16 processes |
| `-i run.jou` | read this journal |
| `-gpu` | use the GPU solver, which supports a limited list of models |

Single precision is the default, and Ansys says it is accurate enough for most cases. Choose **double precision** when lengths differ a lot, for thin cells with a high aspect ratio, and for conjugate heat transfer. High-speed boundary layers have all of these.

> [!check]
> [Starting Fluent](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/flu_ug/flu_ug_startramp.html) covers precision and options, [Batch execution](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/flu_ug/flu_ug_BatchExecution.html) the journal, and [GPU limitations](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/flu_ug/flu_ug_sec_gpu_solver_limitations.html) what the GPU solver cannot do.

## Pressure: gauge and absolute

Fluent works with gauge pressure: **absolute = operating + gauge**. The default operating pressure is 101,325 Pa.

| Flow with ideal gas | Ansys advises |
|---|---|
| high Mach number | operating pressure 0, or the mean flow pressure |
| low Mach number | the mean flow pressure |

At low Mach number the pressure differences are tiny compared with the pressure itself. Subtracting a large constant avoids losing digits:

```python run
import numpy as np
p_mean, dp = 101325.0, 0.006                      # a pressure difference in slow flow
a = np.float32(p_mean + dp) - np.float32(p_mean)  # single precision, absolute pressure
b = np.float32(dp)                                # single precision, gauge pressure
print(f"stored absolute: {a:.6f} Pa, stored as gauge: {b:.6f} Pa, true: {dp} Pa")
```

With an operating pressure of 0, gauge and absolute pressure are the same number. That is the simplest choice for supersonic work.

> [!check]
> [Operating pressure](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/flu_ug_sec_op_press.html) has the table of recommendations and the default.

## Boundary conditions

| Type | You give | Note |
|---|---|---|
| velocity-inlet | velocity and temperature | the total pressure adjusts itself. Works for compressible flow, but not recommended for a choked duct |
| pressure-inlet | total pressure and total temperature | also the static pressure where the inlet is supersonic |
| pressure-far-field | static pressure, Mach number, direction, static temperature | needs the ideal-gas law. Defaults: gauge 0, Mach 0.6, 300 K |
| pressure-outlet | static pressure | ignored where the flow leaves at supersonic speed |
| symmetry | nothing | zero normal velocity and zero normal gradients |
| axis | nothing | must lie on $y=0$ |

> [!check]
> [Boundary Conditions](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/flu_ug_bcs_sec_bound_cond.html) has a section for each type.

## Models and solver

- **Viscous model**: SST $k$–$\omega$ is the default, and adequate for most engineering flows. Spalart–Allmaras was designed for aerospace flows along walls, but should not be used as a general model.
- **Compressible flow**: turn on the energy equation and set the density to `ideal-gas`. In the pressure-based solver you must also enable **viscous heating**. The density-based solver always includes it.
- **Viscosity**: Sutherland's law with three coefficients takes a reference viscosity, a reference temperature and the Sutherland constant.

| Density-based solver | Courant number |
|---|---|
| implicit | 5 by default. Often 10, 20, 100 or more |
| explicit | 1 by default. Keep it below about 2. Start at 0.1 to 0.5 if it diverges |

> [!check]
> [Choosing a turbulence model](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/flu_ug/flu_ug_sec_turb_choosing.html), [Compressible flows](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/flu_ug_sec_compressible.html), [Viscosity](https://ansyshelp.ansys.com/public/views/secured/corp/v251/en/flu_ug/flu_ug_sec_viscosity.html), [Courant number](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/flu_ug_sec_change_courant_1.html).

## Convergence

By default Fluent stops when the scaled residuals fall below $10^{-3}$, and below $10^{-6}$ for energy. That says nothing about your answer. Ansys' own guide adds two checks:

1. **The quantities you care about** have stopped changing: monitor lift, drag or heat flux.
2. **The balances close**: the net mass and heat imbalance is below 1% of the smallest flux through the domain.

```python run
flux_in, flux_out = 1.2500, -1.2481               # kg/s, from Report > Fluxes
net = flux_in + flux_out
print(f"imbalance {net:.4f} kg/s = {abs(net)/min(abs(flux_in), abs(flux_out))*100:.2f}% of the smallest flux")
```

> [!check]
> [Monitoring convergence](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/flu_ug/flu_ug_sec_solve_monitor.html) gives the default limits. [A successful simulation](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/flu_ug/flu_gs_success_sim.html) gives the 1% rule.

## A journal

A journal is a file of text commands, so a run can be repeated exactly:

```scheme file=run.jou
; a semicolon starts a comment
/file/set-tui-version "25.1"
/file/read-case wing.cas.h5
/solve/initialize/hyb-initialization
/solve/iterate 1000
/file/write-case-data wing_done.cas.h5
/exit
```

Set up the case once with the mouse, save it, and let the journal only read, run and write. That avoids the long commands whose questions change between versions. `set-tui-version` asks a newer Fluent to behave like the version you name.

To learn a command, use File > Write > Start Journal, click through the step, stop, and read what was recorded.

:::lab slurm-builder

> [!check]
> Purdue RCAC publishes a [sample journal](https://docs.rcac.purdue.edu/userguides/gautschi/run_jobs/ansysfluent/tui_journal/) with these same commands and the Slurm script that runs it. The [Text Command List](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/pdf/Ansys_Fluent_Text_Command_List.pdf) has every command. On a computer with Fluent, type a command and press Enter to see what it asks.

## Check yourself

??? Write the command that starts Fluent in 3-D double precision without a window on 32 processes with journal `wing.jou`.
~$ fluent 3ddp -g -t32 -i wing.jou
~$ fluent 3ddp -t32 -g -i wing.jou
! Add `> wing.log` to keep the output.

??? Write the text command for 500 iterations.
~ /solve/iterate 500
~ solve/iterate 500
! Add nothing else unless your version asks for it.

??? Write the text command for hybrid initialization.
~ /solve/initialize/hyb-initialization
~ solve/initialize/hyb-initialization
! Purdue's sample journal uses the same line.

??? Write the journal line that reads the case `wing.cas.h5`.
~ /file/read-case wing.cas.h5
~ file/read-case wing.cas.h5
~ /file read-case wing.cas.h5
! `/file/write-case-data` saves both files at the end.

??? Which character starts a comment in a Fluent journal?
~ ;
! As in Scheme.

??? You set the operating pressure to 0. The farfield static pressure is 26,500 Pa absolute. What gauge pressure do you enter?
= 26500 ~ 0 Pa
! With the default operating pressure you would have to enter −74,825.

??? Farfield: Mach 0.8 at $T=223$ K, $p=26{,}500$ Pa. What is the total pressure in Pa?
= 40395 ~ 1% Pa
! $26500\cdot1.128^{3.5}$.

??? The smallest flux through the domain is 0.80 kg/s. What is the largest mass imbalance in kg/s that Ansys' 1% rule allows?
= 0.008 ~ 1% kg/s
! 1% of the smallest flux.

??? Residuals are below $10^{-3}$ after 90 iterations, and Fluent says "solution is converged". Do you trust the drag?
& No. That is only the default stopping rule on scaled residuals. Lower it or turn it off, continue until drag and lift are flat, and check that the mass and energy imbalance is below 1% of the smallest flux.
+ The residual limit alone is not enough
+ Judge by force monitors and balances
