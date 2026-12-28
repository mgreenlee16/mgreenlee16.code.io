---
title: Study plans
blurb: Orders to take the lessons in, for different goals. Pick one and ignore the rest.
mins: 10
---
Each step is about a week at 30 to 45 minutes a day. Do the exercises **by hand** before you look at a solution, then use [Practice](/practice.html) for ten minutes on the next day: questions you missed come back.

## A strong base, 10 weeks

For anyone in aerospace. Start here if you are unsure.

| Week | Lessons | You can then |
|---|---|---|
| 1 | [The terminal](@foundations/linux-shell), [Git](@foundations/git) | keep your work safe and find your way on any machine |
| 2 | [First programs in C](@c/first-programs) and the lesson after it | write, compile and run |
| 3 | [Pointers](@c/pointers) and memory | read legacy code |
| 4 | [NumPy](@python/numpy) and plots | replace a spreadsheet |
| 5 | [MATLAB basics](@matlab/basics), [ODEs](@matlab/odes) | do coursework faster |
| 6 | [Finite differences](@numerics/finite-differences), [Stability](@numerics/stability) | solve a PDE and know why it blew up |
| 7 | [Finite volume](@cfd/finite-volume), [Advection](@cfd/advection) | explain what every CFD code does |
| 8 | [First OpenFOAM case](@openfoam/first-case) | run and change a case |
| 9 | [First SU2 case](@su2/first-case), [Verification](@cfd/verification) | give a number with an error bar |
| 10 | [Weak form](@fea/weak-form), [PID](@gnc/pid) | talk to the structures and controls people |

**Project:** heat equation in C and in Python, with a plot that shows second order.

## Hypersonics research, 12 weeks

| Weeks | Lessons |
|---|---|
| 1 | [Euler and Riemann](@cfd/euler-riemann), [High resolution](@cfd/high-resolution) |
| 2 | [What changes](@hypersonics/what-changes), [Capturing shocks](@hypersonics/shock-capturing) |
| 3 | [Heat flux](@hypersonics/heat-flux), [Meshing](@cfd/meshing) |
| 4 | [Similarity profiles](@hypersonics/similarity-profiles) |
| 5–6 | [Hypersonic flow in SU2](@su2/hypersonic): a cone with a grid study |
| 7–8 | [Stability and transition](@hypersonics/stability-transition) |
| 9 | [Signals](@data/signals), [Uncertainty](@data/uncertainty), [Tunnel comparison](@hypersonics/tunnel-comparison) |
| 10 | [Fortran](@languages/fortran-basics), [Legacy codes](@practice/legacy-codes), [Code landscape](@hypersonics/code-landscape) |
| 11 | [Clusters](@hpc/clusters), [MPI](@hpc/mpi) |
| 12 | [Thermochemistry](@hypersonics/thermochemistry), [Rarefied flow](@hypersonics/rarefied), [Thermal protection](@hypersonics/tps-coupling) |

**Project:** Mach 6 sharp cone at two wall temperatures. Compare pressure with Taylor–Maccoll, heating with similarity theory, and second-mode frequency from your own LST solver with $0.4u_e/\delta$.

## CFD with open source, 8 weeks

1. [Governing equations](@cfd/governing-equations), [Finite volume](@cfd/finite-volume)
2. [First case](@openfoam/first-case), [Case anatomy](@openfoam/case-anatomy)
3. [blockMesh](@openfoam/blockmesh), [snappyHexMesh](@openfoam/snappyhexmesh), [Gmsh](@design/gmsh)
4. [Schemes and solvers](@openfoam/schemes-solvers), [Pressure and velocity](@cfd/pressure-velocity)
5. [Turbulence](@cfd/turbulence), [External aerodynamics](@openfoam/external-aero)
6. [SU2 configuration](@su2/config), [RANS](@su2/rans)
7. [ParaView](@design/paraview), [Verification](@cfd/verification)
8. [Your own solver](@openfoam/programming), [Adjoint](@su2/adjoint)

**Project:** NACA 0012 polar with OpenFOAM, SU2 and XFOIL in one plot.

## Structures, 6 weeks

1. [Weak form](@fea/weak-form), [Trusses](@fea/trusses)
2. [Beams](@fea/beams), [Continuum](@fea/continuum)
3. [Mesh quality](@fea/mesh-quality), [CalculiX](@fea/calculix)
4. [Vibration](@fea/modal-dynamics), [Buckling and nonlinear](@fea/buckling-nonlinear)
5. [Ansys Mechanical](@fea/ansys-mechanical), [Nastran and Abaqus](@fea/nastran-abaqus)
6. [Thermal](@fea/thermal), [Aeroelasticity](@fea/aeroelasticity)

**Project:** a UAV spar by beam theory, CalculiX solids and a load test.

## GNC and Simulink, 7 weeks

1. [Models](@gnc/modeling), [PID](@gnc/pid)
2. [Root locus and frequency](@gnc/root-locus-frequency)
3. [Simulink basics](@gnc/simulink-basics)
4. [State feedback](@gnc/state-feedback), [Estimation](@gnc/estimation)
5. [Attitude](@gnc/attitude), [Six degrees of freedom](@gnc/six-dof)
6. [Digital and embedded](@gnc/digital-embedded), [Simulink for aerospace](@gnc/simulink-aerospace)
7. [Guidance](@gnc/guidance), [Trajectories](@gnc/trajectories)

**Project:** pitch and altitude autopilot for the UAV model, in Python and again in Simulink.

## Two weeks before an interview

- Ten questions a day in [Practice](/practice.html), mixed tracks.
- One coding exercise a day from the C++ or Python track, with a timer of 25 minutes.
- [Flashcards](/cards.html): numerics, hypersonics, finite elements.
- Say answers to the "explain" questions **aloud**, then compare with the model answer.
- Read [Portfolio and internships](@practice/portfolio) and [Credibility](@practice/credibility).
