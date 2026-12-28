---
title: Running Fluent
blurb: Solver, models, boundary conditions, methods and monitors, by clicking and by journal.
mins: 45
---
> [!warn] Ansys products are licensed and were not run for this site. Menus, commands and code follow Ansys documentation, and names change between releases. Check them in your version.

## Start

Choose 2D or 3D, **Double Precision** (always for thin wall cells and high speed), and the number of processes.

Then walk down the tree:

| Step | Choose |
|---|---|
| General | pressure-based or density-based, steady or transient, 2D: planar or axisymmetric |
| Models | Energy (on for compressible), Viscous |
| Materials | air: density `ideal-gas`, viscosity `sutherland` |
| Cell zones | fluid, operating pressure |
| Boundary conditions | see below |
| Reference values | compute from the inlet, then set area and length |
| Methods | scheme, orders |
| Controls | Courant number or relaxation |
| Report definitions | lift, drag, moment, heat flux, with plots |
| Initialization | hybrid, or full multigrid |
| Run | iterations |

> [!warn]
> **Operating pressure**: Fluent's pressures are gauge, relative to 101325 Pa by default. For compressible flow set the operating pressure to **0** and give absolute values everywhere. Mixing them is the most common beginner's error.

## Boundary conditions

| Type | You give |
|---|---|
| velocity-inlet | speed, direction, temperature, turbulence. Incompressible only |
| pressure-inlet | total pressure, static pressure where supersonic, total temperature |
| pressure-far-field | static pressure, Mach number, direction, static temperature. Needs ideal gas |
| pressure-outlet | static pressure. Ignored where the flow is supersonic |
| wall | no slip, heat flux or temperature |
| symmetry, axis | nothing. The axis must be y = 0 |

## Methods

| Case | Solver | Settings |
|---|---|---|
| Low-speed airfoil | pressure-based | Coupled, second-order upwind, pseudo-time |
| Transonic wing | pressure-based Coupled, or density-based | second order |
| Mach > 2 | density-based implicit | Roe or AUSM, second order. CFL 5, ramp up |

Turbulence: SST $k$–$\omega$ as default, Spalart–Allmaras for attached wings, Transition SST ($\gamma$–$Re_\theta$) at low Reynolds number.

## Convergence

The default criterion $10^{-3}$ is **not** enough. Lower it to $10^{-6}$ or turn it off, and stop on reports: drag flat to 0.1% over 200 iterations. Check the mass flux report: the net should be below 0.1% of the inflow.

## Journals

Anything you do in the text interface can go in a file. This is how you run on a cluster and repeat a study exactly:

```scheme file=run.jou
; NACA 0012, Mach 0.3, alpha 4 degrees
/file/read-case airfoil.msh.h5
/define/models/energy yes no no no yes
/define/models/viscous/kw-sst yes
/define/operating-conditions/operating-pressure 0
/solve/set/p-v-coupling 24
/solve/initialize/hyb-initialization
/solve/iterate 1000
/file/write-case-data airfoil.cas.h5
/plot/plot no cp.xy yes no no pressure-coefficient yes 1 0 airfoil ()
/exit yes
```

```bash
fluent 2ddp -g -t16 -i run.jou > run.log 2>&1
```

`2ddp` means 2-D double precision, `-g` no window, `-t16` sixteen processes, `-i` the journal.

The questions a command asks differ between versions. Type each command by hand once in the console of your version, write down the answers, and put them in the journal. File > Write > Start Journal records for you.

:::lab slurm-builder

## Check yourself

??? Write the command that starts Fluent in 3-D double precision without a window on 32 processes with journal `wing.jou`.
~$ fluent 3ddp -g -t32 -i wing.jou
~$ fluent 3ddp -t32 -g -i wing.jou
! Add `> wing.log` to keep the output.

??? Write the text command for 500 iterations.
~ /solve/iterate 500
~ solve/iterate 500
! Short forms work: `/solve/it 500`.

??? You set operating pressure to 0. The farfield static pressure is 26,500 Pa absolute. What gauge pressure do you enter?
= 26500 ~ 0 Pa
! With the default operating pressure you would have to enter −74,825.

??? Farfield: Mach 0.8 at $T=223$ K, $p=26{,}500$ Pa. What is the total pressure in Pa?
= 40395 ~ 1% Pa
! $26500\cdot1.128^{3.5}$.

??? Residuals are below $10^{-3}$ after 90 iterations, and Fluent says "solution is converged". Do you trust the drag?
& No. That is only the default stopping rule on scaled residuals. Turn it off or lower it, continue until drag and lift are flat, check the mass and energy balance, and look at the flow field. Drag, being a small difference, often needs several times more iterations.
+ The default criterion is too loose
+ Judge by force monitors and balances
