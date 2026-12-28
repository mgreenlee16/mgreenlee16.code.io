---
title: Anatomy of a case
blurb: The three folders, dictionary syntax, units, boundary conditions and run control.
mins: 40
---
## Three folders

```text
case/
├── 0/            initial and boundary conditions, one file per field
├── constant/     mesh (polyMesh/) and material properties
└── system/       how to run: controlDict, fvSchemes, fvSolution, meshing
```

Results appear as new folders named by time or iteration: `100/`, `200/`.

## Dictionary syntax

```foam file=0/U
FoamFile
{
    version     2.0;
    format      ascii;
    class       volVectorField;     // volScalarField for p, T, k ...
    object      U;
}

Uinf            30;                 // your own variable

dimensions      [0 1 -1 0 0 0 0];   // m/s
internalField   uniform ($Uinf 0 0);

boundaryField
{
    inlet       { type fixedValue; value $internalField; }
    outlet      { type inletOutlet; inletValue uniform (0 0 0); value $internalField; }
    "(wing|body).*"  { type noSlip; }
    frontAndBack { type empty; }
}
```

- Every entry ends with `;`. Blocks in `{}` do not.
- Lists use `( )` with no commas.
- `$name` inserts a value, `#include "file"` a file, `#eval{ 0.5*30*30 }` a calculation.
- Names in quotes are regular expressions.
- Put a **space** before an opening parenthesis: `faces ((0 1 2 3))`. Parentheses may be part of a word, as in `div(phi,U)`, so `faces((0 1 2 3))` is misread. It is an easy mistake to make in short one-line files.

## Units

`[kg m s K mol A cd]`. OpenFOAM checks them in every equation.

| Quantity | Dimensions |
|---|---|
| velocity | `[0 1 -1 0 0 0 0]` |
| pressure, compressible | `[1 -1 -2 0 0 0 0]` |
| pressure in incompressible solvers, $p/\rho$ | `[0 2 -2 0 0 0 0]` |
| kinematic viscosity, `nut` | `[0 2 -1 0 0 0 0]` |
| `k` | `[0 2 -2 0 0 0 0]` |
| `omega` | `[0 0 -1 0 0 0 0]` |

> [!warn]
> In incompressible solvers `p` is pressure divided by density. Multiply by $\rho$ before you report pascals.

## Boundary conditions

| `type` | Does | Use |
|---|---|---|
| `fixedValue` | sets the value | inlet `U`, outlet `p` |
| `zeroGradient` | copies from the cell | inlet `p`, walls `p`, adiabatic `T` |
| `noSlip`, `slip` | wall | |
| `inletOutlet` | zero gradient out, fixed value if flow returns | outlets |
| `freestreamVelocity`, `freestreamPressure` | farfield | external flow |
| `totalPressure`, `pressureInletOutletVelocity` | driven by pressure | intakes |
| `symmetryPlane`, `symmetry` | flat or curved symmetry | |
| `empty` | no third dimension | 2-D front and back |
| `wedge` | axisymmetric | cones, nozzles |
| `cyclic` | periodic | channels |
| `nutkWallFunction`, `kqRWallFunction`, `omegaWallFunction` | turbulence at walls | RANS |

`empty`, `wedge`, `symmetryPlane` and `cyclic` must have the same type in `constant/polyMesh/boundary` and in every file in `0/`.

## Run control

```foam file=system/controlDict
application     simpleFoam;
startFrom       latestTime;      // continue where it stopped
startTime       0;
stopAt          endTime;
endTime         2000;
deltaT          1;               // iterations for steady solvers
writeControl    timeStep;
writeInterval   200;
purgeWrite      3;               // keep only the last three
runTimeModifiable true;          // edit this file while it runs

functions
{
    forces
    {
        type            forceCoeffs;
        libs            (forces);
        patches         (wing);
        rho             rhoInf;  rhoInf 1.225;
        liftDir         (0 1 0); dragDir (1 0 0);
        CofR            (0.25 0 0); pitchAxis (0 0 1);
        magUInf         30; lRef 1; Aref 0.1;     // chord, chord times span
        writeControl    timeStep; writeInterval 1;
    }
}
```

For unsteady runs use `adjustTimeStep yes; maxCo 0.8;`. To stop a run cleanly, set `stopAt writeNow;`.

## Change files from the shell

```bash
foamDictionary system/controlDict -entry endTime -set 3000
foamDictionary 0/U -entry boundaryField.inlet.type
foamListTimes
foamCleanTutorials          # back to a clean case
```

`foamDictionary` makes parameter sweeps easy to script and does not break the syntax as `sed` can.

## Check yourself

??? Write the entry that says the internal velocity field is uniform, 20 m/s in x.
~ internalField uniform (20 0 0);
! Vectors are written without commas.

??? Write the `dimensions` line for the turbulent kinetic energy.
~ dimensions [0 2 -2 0 0 0 0];
! m²/s².

??? A 2-D case has patches `front` and `back`. What type do they need?
~ empty
~ type empty;
! And the mesh must be one cell thick.

??? Use `foamDictionary` to set `endTime` to 500 in `system/controlDict`.
~$ foamDictionary system/controlDict -entry endTime -set 500
~$ foamDictionary -entry endTime -set 500 system/controlDict
! Add `-value` instead of `-set` to print only the value.

??? `simpleFoam` reports a wall pressure of `p = 350`. The fluid is air at 1.2 kg/m³. What is it in Pa?
= 420 ~ 1% Pa
! $p$ is stored as $p/\rho$. It is also relative to your reference pressure.

??? Why is `inletOutlet` safer than `zeroGradient` for `U` or `k` at an outlet?
& If a vortex or recirculation makes flow enter through the outlet, zero gradient lets any value come in, which can grow without limit. `inletOutlet` acts like zero gradient for outflow and switches to the given value where the flow returns.
+ Flow may come back through the outlet
+ It then uses a defined value, otherwise zero gradient
