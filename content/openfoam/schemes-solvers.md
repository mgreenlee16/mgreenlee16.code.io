---
title: Schemes and solvers
blurb: What to put in fvSchemes and fvSolution, and what each choice does to accuracy and stability.
mins: 40
---
## fvSchemes

One entry for each kind of term. For steady RANS this is a good second-order set:

```foam file=system/fvSchemes
ddtSchemes      { default steadyState; }
gradSchemes     { default Gauss linear; grad(U) cellLimited Gauss linear 1; }
divSchemes
{
    default         none;                               // forces you to choose
    div(phi,U)      bounded Gauss linearUpwind grad(U);
    div(phi,k)      bounded Gauss limitedLinear 1;
    div(phi,omega)  bounded Gauss limitedLinear 1;
    div((nuEff*dev2(T(grad(U))))) Gauss linear;
}
laplacianSchemes     { default Gauss linear limited corrected 0.33; }
interpolationSchemes { default linear; }
snGradSchemes        { default limited corrected 0.33; }
wallDist             { method meshWave; }
```

| Convection scheme | Order | Use |
|---|---|---|
| `upwind` | 1 | start-up only |
| `linearUpwind grad(U)` | 2 | velocity in RANS |
| `limitedLinear 1` | 2, limited | scalars, turbulence |
| `vanLeer`, `vanLeerV` | 2, limited | compressible, `V` is for vectors |
| `linear` | 2, central | laminar, LES on good meshes |
| `LUST grad(U)` | blend | LES on complex meshes |

`bounded` subtracts the continuity error. Use it for steady runs only.

Non-orthogonal meshes: `corrected` below 60°, `limited corrected 0.5` to 70°, `0.33` above that, with one or two `nNonOrthogonalCorrectors`.

## Does the scheme matter?

The backward-facing step tutorial `pitzDaily` with three schemes for `div(phi,U)`, run on v2412:

| Scheme | Iterations | Reattachment, step heights |
|---|---|---|
| `upwind` | 260 | 6.84 |
| `linearUpwind grad(U)` | 281 | 6.93 |
| `limitedLinear 1` | 396 | 6.98 |

On this mesh the scheme changes the length by 2%. The turbulence model matters more here. You only know that after you test it.

## fvSolution

```foam file=system/fvSolution
solvers
{
    p
    {
        solver          GAMG;
        smoother        GaussSeidel;
        tolerance       1e-7;       // absolute
        relTol          0.05;       // or this factor below the start
    }
    "(U|k|omega)"
    {
        solver          smoothSolver;
        smoother        symGaussSeidel;
        tolerance       1e-8;
        relTol          0.1;
    }
}
SIMPLE
{
    consistent      yes;            // SIMPLEC
    nNonOrthogonalCorrectors 1;
    residualControl { p 1e-5; U 1e-6; "(k|omega)" 1e-6; }
}
relaxationFactors { equations { U 0.9; ".*" 0.8; } }
```

The linear solver stops when it reaches `tolerance` **or** `relTol`, whichever comes first. For unsteady runs, set `relTol 0` in the last corrector (`pFinal`).

| Solver | For |
|---|---|
| `GAMG` | pressure, big meshes |
| `PCG` with `DIC` | symmetric: pressure on small meshes |
| `PBiCGStab` with `DILU` | any matrix |
| `smoothSolver` | `U`, `k`, `omega` |
| `diagonal` | explicit `rho` |

## If it diverges

1. `checkMesh`. Fix bad cells first.
2. Start with `upwind` for 200 iterations, then switch. `runTimeModifiable` lets you do it while it runs.
3. Start from `potentialFoam -initialiseUBCs`.
4. Lower the relaxation: `U 0.7`, `p 0.3`, no `consistent`.
5. Limit gradients: `cellLimited Gauss linear 1`.
6. Check boundary conditions and the values of `k`, `omega` and `nut`.

## Check yourself

??? Write the `divSchemes` line that makes `div(phi,U)` second-order linear upwind, bounded, for a steady run.
~ div(phi,U) bounded Gauss linearUpwind grad(U);
! `grad(U)` names the gradient scheme to use.

??? Write the entry in `ddtSchemes` for second-order implicit time stepping as the default.
~ default backward;
~ ddtSchemes { default backward; }
! `CrankNicolson 0.9` is the other second-order choice.

??? A pressure solve starts at 0.02 with `tolerance 1e-6; relTol 0.01;`. At what residual does it stop?
= 2e-4 ~ 1%
! $0.02\cdot0.01$ is reached before $10^{-6}$.

??? Why is `default none;` in `divSchemes` good practice?
& The solver then stops and names every convection term without a scheme, so you have to choose each one. With a general default, a term could silently use a scheme that is too diffusive or unstable.
+ Forces an explicit choice for each term
+ Avoids a silent, unsuitable default

??? Which solver would you try first for `p` on five million cells?
~ GAMG
! Then PCG with GAMG as preconditioner, or a PETSc solver, on many cores.
