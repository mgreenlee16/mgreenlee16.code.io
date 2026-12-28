---
title: Your first case
blurb: Install OpenFOAM, run the lid-driven cavity, read the log and compare with a published answer.
mins: 40
---
## What it is

OpenFOAM is a free C++ library for finite-volume methods, with hundreds of ready solvers and tools. There is no main window. You describe a case in text files and run programs on it.

Two versions are common, and their files differ a little:

| | openfoam.com (ESI) | openfoam.org (Foundation) |
|---|---|---|
| Names | v2312, v2406, v2412 | 11, 12, 13 |
| Solvers | one program each: `simpleFoam` | modules: `foamRun -solver incompressibleFluid` |

> [!key]
> These lessons use **v2412**. Check which version a tutorial on the web was written for before you copy it.

## Install

On Windows, first install WSL with Ubuntu (see [The Linux shell](@foundations/linux-shell)). Then:

```bash
curl https://dl.openfoam.com/add-debian-repo.sh | sudo bash
sudo apt install openfoam2412-default
openfoam2412          # opens a shell with OpenFOAM ready
```

Docker works too, on any system. Read a script before you pipe it to `sudo bash`.

## Run the cavity

A square box with a moving lid, at $Re=UL/\nu=100$. Copy the tutorial, never edit the original:

```bash
mkdir -p $FOAM_RUN && cd $FOAM_RUN
cp -r $FOAM_TUTORIALS/incompressible/icoFoam/cavity/cavity .
cd cavity
blockMesh             # make the mesh
checkMesh             # test it
icoFoam | tee log.icoFoam
paraFoam              # look at it, or: touch case.foam and open that in ParaView
```

:::lab foam-builder {"kind":"cavity"}

The builder writes the whole case. Its files were tested on v2412.

## Read the log

This is the end of a real run with 40 by 40 cells:

```text
Time = 20

Courant Number mean: 0.183113 max: 0.738489
smoothSolver:  Solving for Ux, Initial residual = 3.73525e-07, Final residual = 3.73525e-07, No Iterations 0
DICPCG:  Solving for p, Initial residual = 1.06271e-06, Final residual = 9.23551e-07, No Iterations 1
time step continuity errors : sum local = 1.49636e-09, global = 5.20719e-19, cumulative = -1.99897e-18
ExecutionTime = 1.06 s  ClockTime = 1 s
```

- **Courant number**: keep `max` below 1 for `icoFoam`.
- **Initial residual**: how far the last solution is from solving the new equations. This one shows convergence in time.
- **Final residual**: what the linear solver reached. `No Iterations 0` means nothing was left to do: steady state.
- **Continuity errors**: `sum local` should be tiny.

## Is it right?

Lowest $u$ on the vertical center line: this run gives **−0.2096**. Ghia, Ghia and Shin (1982) have −0.2109. The error is 0.6% on a coarse mesh.

## When it fails

| Message | Meaning |
|---|---|
| `cannot find file ... points` | no mesh yet: run `blockMesh` |
| `keyword div(phi,U) is undefined` | add that line to `fvSchemes` |
| `patch ... not found` | names in `0/` and in the mesh differ |
| `Floating point exception` | the run blew up: smaller step, look at the Courant number |
| `Unexpected '}' while reading` | a missing `;` or space near the line it names |

> [!tip]
> Read the **first** error, not the last line. Type a wrong word on purpose, such as `banana`, for a scheme or solver: OpenFOAM answers with the list of valid entries.

## Check yourself

??? Write the command that builds the mesh from `system/blockMeshDict`.
~$ blockMesh
! Run it from the case folder.

??? Write the command that runs `icoFoam`, shows the output and also saves it to `log.icoFoam`.
~$ icoFoam | tee log.icoFoam
~$ icoFoam 2>&1 | tee log.icoFoam
! To send it only to the file, use `icoFoam > log.icoFoam`.

??? The lid moves at 1 m/s, the box is 0.1 m wide and $\nu=0.01$ m²/s. What is $Re$?
= 10 ~ 1%
! That is the original tutorial. The 40 by 40 run above uses a 1 m box, so 100.

??? With $\Delta x=0.025$ m and $U=1$ m/s, what is the largest `deltaT` for a Courant number of 1?
= 0.025 ~ 1%
! $\Delta t=Co\,\Delta x/U$.

??? The log says `Initial residual = 0.4, Final residual = 1e-7` at every step. Is the run converged to a steady state?
& No. The final residual only says the linear system of this step was solved well. The large initial residual says the solution still changes a lot from step to step. For steady state the initial residuals must fall.
+ Final residual concerns the linear solver
+ Initial residuals must fall for a steady state
