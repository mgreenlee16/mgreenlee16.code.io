---
title: Post-processing and parallel runs
blurb: Function objects, sampling, ParaView, plotting residuals, and running on many cores.
mins: 35
---
## Function objects

They compute while the solver runs, or afterwards:

```bash
postProcess -list                         # everything available
postProcess -func "mag(U)"
postProcess -func "grad(p)" -latestTime
simpleFoam -postProcess -func wallShearStress
foamMonitor -l postProcessing/residuals/0/solverInfo.dat   # live plot, needs gnuplot
```

## Sampling

```foam
functions
{
    residuals { type solverInfo; libs (utilityFunctionObjects); fields (".*"); }

    centerline
    {
        type            sets;
        libs            (sampling);
        writeControl    writeTime;
        setFormat       csv;
        fields          (U p);
        interpolationScheme cellPoint;
        sets
        {
            x05 { type uniform; axis y; start (0.5 0.001 0.05); end (0.5 0.999 0.05); nPoints 101; }
        }
    }

    wall
    {
        type            surfaces;
        libs            (sampling);
        writeControl    writeTime;
        surfaceFormat   raw;
        fields          (p wallShearStress);
        surfaces { w { type patch; patches (wing); } }
    }

    probes
    {
        type            probes;
        libs            (sampling);
        fields          (p);
        probeLocations  ((0.5 0.1 0) (0.8 0.1 0));
    }
}
```

`centerline` is what produced the cavity comparison in [Your first case](@openfoam/first-case). Results go to `postProcessing/<name>/<time>/`. Read them with NumPy or pandas:

```python run file=read.py
import io
import numpy as np
text = """y,U_0,U_1,U_2
0.2106,-0.15512,0.0312,0
0.4501,-0.209571,0.0397672,0
0.7096,-0.0151,0.0521,0
"""
d = np.genfromtxt(io.StringIO(text), delimiter=",", names=True)   # use the file name here
i = np.argmin(d["U_0"])
print("lowest u", d["U_0"][i], "at y =", d["y"][i])
```

## Parallel

```foam file=system/decomposeParDict
numberOfSubdomains 4;
method          scotch;       // no more input needed
```

```bash
decomposePar
mpirun -np 4 simpleFoam -parallel > log.simpleFoam 2>&1
reconstructPar -latestTime
```

`decomposePar` for the 1600-cell cavity on 4 parts reports 400 cells each and 80 faces between processors. Those faces are the communication.

- Give each core at least 20,000 to 50,000 cells. Fewer, and it waits for messages.
- Forgetting `-parallel` starts four copies of the same serial run, all writing to the same files.
- ParaView opens `processor*` folders directly: choose "Decomposed Case".
- `-fileHandler collated` writes one file set instead of thousands. Clusters like that.

:::lab slurm-builder

## ParaView

`touch case.foam`, then open it. Turn on only the parts and fields you need. Filters for every day: Slice, Clip, Contour, Plot Over Line, Stream Tracer, Integrate Variables, Extract Block. See [ParaView](@design/paraview).

## Scripts

A tutorial's `Allrun` loads helper functions:

```bash
#!/bin/sh
cd "${0%/*}" || exit
. ${WM_PROJECT_DIR:?}/bin/tools/RunFunctions
restore0Dir                       # copy 0.orig to 0
runApplication blockMesh          # writes log.blockMesh and skips it if the log exists
runApplication decomposePar
runParallel $(getApplication)
runApplication reconstructPar -latestTime
```

## Check yourself

??? Write the command that runs `simpleFoam` on 16 processes.
~$ mpirun -np 16 simpleFoam -parallel
~$ mpirun -n 16 simpleFoam -parallel
! On a cluster it is often `srun simpleFoam -parallel`.

??? Write the command that joins only the last time of a parallel run.
~$ reconstructPar -latestTime
! `reconstructParMesh` is for meshes made in parallel.

??? In `decomposeParDict`, write the line for 32 parts.
~ numberOfSubdomains 32;
! It must match `mpirun -np`.

??? A mesh has 6 million cells. With 50,000 cells per core, how many cores do you ask for?
= 120 ~ 0
! Test the speed at 60 and 120 before a large campaign.

??? Your run with `mpirun -np 8 rhoCentralFoam` is no faster and the log shows every line eight times. What is wrong?
& The `-parallel` flag is missing. MPI started eight independent serial runs of the full case, and all write the same result files. Stop it, clean the results, run `decomposePar` and start again with `-parallel`.
+ Missing `-parallel`
+ Eight serial copies are running
