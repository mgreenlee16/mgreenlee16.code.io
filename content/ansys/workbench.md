---
title: Ansys Workbench
blurb: The free student version, how projects and systems fit together, parameters, files and batch runs.
mins: 30
verify: docs
---
> [!warn]
> Ansys was not run for this website: there is no license here. Every section below ends with a box that names the official page it follows, so you can compare it line by line. Those pages open without an account. Menus change between versions, so set the page to the version you have.

## Get it

**Ansys Student** is free for students and runs on your own computer. The published limits:

| Item | Limit |
|---|---|
| Structural problems | 128,000 nodes or elements |
| Fluid problems | 1 million cells or nodes |
| Processor cores | up to 4 |
| Geometry export | not included |
| System | Windows 10 or 11, 64-bit |
| License | expires, and is renewed by installing a newer release |
| Use | education only |

That is enough for every exercise in this track. For larger cases, the Purdue clusters have Ansys installed.

> [!check]
> [Ansys Student](https://www.ansys.com/academic/students/ansys-student) lists the limits and the date the current license ends. [Purdue RCAC](https://docs.rcac.purdue.edu/userguides/gautschi/run_jobs/ansysfluent/tui_journal/) shows how Fluent is run on the Gautschi cluster.

## The project page

Workbench is a board of **systems**. Each system is a column of **cells** that you fill from top to bottom. The output of one cell is the input of the next: geometry goes to the mesh, the mesh goes to the setup.

A Fluid Flow (Fluent) system has the cells Geometry, Mesh, Setup, Solution and Results. A Static Structural system has Engineering Data, Geometry, Model, Setup, Solution and Results.

Systems connect in two ways:

| Link on the screen | Means | Example |
|---|---|---|
| blue, square end | the data is **shared** | both systems use the same geometry |
| pink, round end | the result is **transferred** | Fluent's Solution goes to the structural Setup |

To connect, drag a cell, or a new system from the Toolbox, onto the target. Before you let go, Workbench previews what will happen, for example "Share A2:A4 Transfer A6". Read that text before you release the mouse.

Each cell shows a state:

| State | Means |
|---|---|
| Up to Date | done, and the data can be used by other cells |
| Update Required | something local changed, so the output must be made again |
| Refresh Required | something upstream changed |
| Attention Required | the inputs are there, but you must do something first |

> [!check]
> [Workbench User's Guide](https://ansyshelp.ansys.com/public/Views/Secured/corp/v261/en/pdf/Workbench_Users_Guide.pdf): search it for "round terminator" and "Share A2:A4". [Understanding Cell States](https://ansyshelp.ansys.com/public/Views/Secured/corp/v261/en/wb2_help/wb2h_understandingstates.html) defines each state.

## Parameters

Values such as an angle of attack or a thickness can become **input parameters**, and results such as drag can become **output parameters**. They collect in the **Parameter Set**, a table in which each row is a **design point**.

1. Open the table: double-click the Parameter Set bar.
2. Type new input values in new rows.
3. Choose **Update All Design Points**. Workbench runs each row.

By default only the row marked **Current** keeps its calculated files. Turn on **Retain** for a row before you update if you want to open that solution later.

> [!check]
> [Updating Design Points](https://ansyshelp.ansys.com/public/views/secured/corp/v251/en/wb2_help/wb2h_updatingdp.html) covers the menu entries. [Parametric Analysis in Workbench Using Fluent](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_tg_workbench/flu_tg_param_workbench.html) is a full tutorial you can repeat.

## Files

```text
wing.wbpj                the project
wing_files/              the data that belongs to it
    dp0/                 files of the current design point, one folder for each system
    dpall/  user_files/  shared files, and a folder for your own
wing.wbpz                archive of everything: File > Archive
```

- Manage these files from inside Workbench. It may not notice changes you make directly in the folders.
- `user_files` is the place for your own files, such as notes, scripts and data.
- To send a project, archive it. The `.wbpj` file alone does not hold the data.

> [!check]
> [Project files](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/wb2_help/wb2h_saving_managing_project_files.html), [the dp0 folder](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/wb2_help/wb2h_dp0dir.html) and [Archiving](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/wb2_help/wb2h_archiving.html). You can also test it: save an empty project and look at the folder it makes.

## Run without the window

```bash
runwb2 -B -R sweep.wbjn
```

| Option | Does |
|---|---|
| `-B` | batch: no window |
| `-R file` | replays a journal |
| `-E command` | runs one scripting command |

A journal is a recording of what you clicked. Record one, change a value in it, and replay it. For new scripts, [PyFluent](@ansys/udf-pyfluent) is ordinary Python and can be checked without a license.

> [!check]
> [Command-line options](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/wb2_js/wb2js_cmdlineexec.html), and the [Workbench Scripting Guide](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/pdf/Workbench_Scripting_Guide.pdf) for the commands inside a journal.

## Check yourself

??? Which file type do you send so that a colleague can open the whole project?
~ .wbpz
~ wbpz
! File > Archive writes it.

??? In which Workbench cell do you add the material data for a structural analysis?
~ Engineering Data
! It is the first cell of a Static Structural system.

??? Write the command that runs the Workbench script `sweep.wbjn` in batch mode.
~$ runwb2 -B -R sweep.wbjn
! `-B` is batch, `-R` replays a journal.

??? What is the largest number of fluid cells in the free student version?
= 1e6 ~ 0
! Structures are limited to 128,000 nodes or elements.

??? Your student model of a bracket needs 40 nodes in each of three directions. How many nodes is that, and does it fit the limit? Type the number of nodes.
= 64000 ~ 0
! $40^3$, which is under 128,000. With 51 in each direction, 132,651 nodes no longer fit.

??? A cell says "Refresh Required". What happened?
- You changed a setting in this cell
* Something in a cell above it changed
- The license has expired
- The solver diverged
! A local change gives "Update Required".

??? What does a link with a round end mean, and what does one with a square end mean?
& A round end transfers a result, for example Fluent's solution into the setup of a structural system. A square end shares the same data between both systems, for example one geometry.
+ Round end: transferred result
+ Square end: shared data

??? You want pressures from Fluent on a wing in Mechanical. What do you do on the project page, and how do you check it?
& Create a Static Structural system that shares the geometry with the Fluent system, then drop Fluent's Solution cell on the Setup cell of the structural system, and check the preview text. In Mechanical, compare the total force that arrives on the wing with the force Fluent reports.
+ Link Fluent's Solution to the structural Setup
+ Compare the total force on both sides
