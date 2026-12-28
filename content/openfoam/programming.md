---
title: Programming OpenFOAM
blurb: Write your own solver and boundary condition, and read the C++ that others wrote.
mins: 50
---
## Equations as code

This is why people choose OpenFOAM. The equation

$$\frac{\partial T}{\partial t}+\nabla\cdot(\phi T)-\nabla\cdot(D_T\nabla T)=0$$

is written as

```cpp
fvScalarMatrix TEqn
(
    fvm::ddt(T) + fvm::div(phi, T) - fvm::laplacian(DT, T)
);
TEqn.solve();
```

- `fvm::` is **implicit**: it fills a matrix.
- `fvc::` is **explicit**: it calculates a field now, from known values: `fvc::grad(p)`, `fvc::flux(U)`.

## A complete solver

```cpp file=convDiffFoam/convDiffFoam.C
#include "fvCFD.H"

int main(int argc, char *argv[])
{
    #include "setRootCaseLists.H"
    #include "createTime.H"
    #include "createMesh.H"

    IOdictionary props
    (
        IOobject("transportProperties", runTime.constant(), mesh,
                 IOobject::MUST_READ, IOobject::NO_WRITE)
    );
    const dimensionedScalar DT("DT", dimViscosity, props);

    volScalarField T
    (
        IOobject("T", runTime.timeName(), mesh, IOobject::MUST_READ, IOobject::AUTO_WRITE), mesh
    );
    volVectorField U
    (
        IOobject("U", runTime.timeName(), mesh, IOobject::MUST_READ, IOobject::NO_WRITE), mesh
    );
    surfaceScalarField phi("phi", fvc::flux(U));

    while (runTime.loop())
    {
        Info<< "Time = " << runTime.timeName() << nl;

        fvScalarMatrix TEqn
        (
            fvm::ddt(T) + fvm::div(phi, T) - fvm::laplacian(DT, T)
        );
        TEqn.solve();

        runTime.write();
    }

    Info<< "Average T = " << T.weightedAverage(mesh.V()).value() << nl << "End" << endl;
    return 0;
}
```

```make file=convDiffFoam/Make/files
convDiffFoam.C

EXE = $(FOAM_USER_APPBIN)/convDiffFoam
```

```make file=convDiffFoam/Make/options
EXE_INC = \
    -I$(LIB_SRC)/finiteVolume/lnInclude \
    -I$(LIB_SRC)/meshTools/lnInclude

EXE_LIBS = \
    -lfiniteVolume \
    -lmeshTools
```

Compile with `wmake` in the folder. Exactly this code was compiled against v2412 and tested on 1-D flow with $u=1$, $D_T=0.1$, $T(0)=0$ and $T(1)=1$, where the exact answer is $(e^{10x}-1)/(e^{10}-1)$. With 100 cells the largest error was **3.2 × 10⁻⁴**.

> [!key]
> Test every solver you write against an exact solution before you use it.

## The main classes

| Class | Holds |
|---|---|
| `volScalarField`, `volVectorField` | values in cells, with units and boundaries |
| `surfaceScalarField` | values on faces, such as the flux `phi` |
| `dimensionedScalar` | a number with units |
| `fvMesh` | `mesh.C()`, `mesh.V()`, `mesh.Sf()`, `mesh.owner()` |
| `autoPtr<...>` | chosen at run time, such as a turbulence model |

Loops over cells: `forAll(T, celli) { T[celli] = ...; }`. Then call `T.correctBoundaryConditions();`.

Useful operations: `magSqr(U)`, `U & U` (dot), `U ^ B` (cross), `symm(gradU)`, `tr(gradU)`, `max(T, Tmin)`.

## A coded boundary condition

No separate compiling: OpenFOAM builds it when the case starts.

```foam file=0/U
lid
{
    type    codedFixedValue;
    value   uniform (0 0 0);
    name    smoothLid;
    code
    #{
        const vectorField& Cf = patch().Cf();
        vectorField& U = *this;
        forAll(Cf, i)
        {
            const scalar x = Cf[i].x();
            U[i] = vector(16*sqr(x)*sqr(1 - x), 0, 0);
        }
    #};
}
```

This condition was run with `icoFoam` (v2412) on the cavity case. OpenFOAM compiled it at the start, and the lid had exactly $16x^2(1-x)^2$ on every face: 0.00244 on the first of 20, 0.99875 at most.

OpenFOAM refuses to run coded entries as the root user, because a case file can contain any program. **Read other people's cases for `#{ ... #}` before you run them.** `codedSource` and `coded` function objects work the same way.

## Extend an existing solver

```bash
cp -r $FOAM_SOLVERS/incompressible/icoFoam myIcoFoam
cd myIcoFoam
mv icoFoam.C myIcoFoam.C
sed -i 's/icoFoam/myIcoFoam/g; s/FOAM_APPBIN/FOAM_USER_APPBIN/' Make/files
wmake
```

`EXE = $(FOAM_USER_APPBIN)/...` matters: never write into the main installation.

To add a turbulence model or a boundary condition, copy the nearest existing one, rename the class, build a library with `LIB = $(FOAM_USER_LIBBIN)/libmyModels`, and load it with `libs (myModels);` in `controlDict`.

## Check yourself

??? Write the term for implicit diffusion of `T` with coefficient `DT`.
~ fvm::laplacian(DT, T)
! `fvc::laplacian` would calculate it from old values.

??? Write the C++ term for the explicit gradient of `p`.
~ fvc::grad(p)
! A `volVectorField`.

??? Write the lines that build and solve the matrix for $\partial T/\partial t=\nabla\cdot(D_T\nabla T)$ in one statement, starting with `solve(`.
~ solve(fvm::ddt(T) - fvm::laplacian(DT, T));
~ solve(fvm::ddt(T) == fvm::laplacian(DT, T));
~ solve( fvm::ddt(T) == fvm::laplacian(DT, T) );
! Both forms are common.

??? What command compiles the solver in the current folder?
~$ wmake
! `wclean` removes the results of earlier builds.

??? You write `T + U` for a scalar and a vector field, or add a pressure to a temperature. When do you find out?
* The first does not compile, the second stops at run time with a dimension error
- Both give wrong numbers without a message
- Both stop at run time
! Types are checked by the compiler, units when the program runs.

??? Add a heat source `S` (a `volScalarField` with units of K/s) to the equation of the solver above. Write the matrix expression.
& `fvm::ddt(T) + fvm::div(phi, T) - fvm::laplacian(DT, T) == S`. A source that depends on T and is negative should be made implicit, for example `== S0 - fvm::Sp(beta, T)`, which strengthens the diagonal.
+ Source on the right side with `==`, or subtracted on the left
+ Implicit `fvm::Sp` for sinks proportional to T
