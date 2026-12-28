---
title: STAR-CCM+, COMSOL, CFX and others
blurb: How the other commercial codes differ, and how to move your skills between them.
mins: 25
---
> [!warn]
> Overview from documentation and common practice. Nothing here was run for this website.

## The same steps everywhere

Geometry → mesh → physics → boundaries → numerics → run → check. If you can explain each step in one code, you can learn another in a week.

| Idea | Fluent | STAR-CCM+ | OpenFOAM | SU2 |
|---|---|---|---|---|
| Boundary layers | inflation | prism layer mesher | `addLayers` | from the mesher |
| Density-based | density-based | coupled flow | `rhoCentralFoam` | default |
| Pressure-based | Coupled, SIMPLE | segregated flow | `simpleFoam` | `INC_NAVIER_STOKES` |
| Time step control | Courant number | CFL ramp, expert driver | `maxCo` | `CFL_ADAPT` |
| Script | journal, PyFluent | Java macro | text files | Python |

## STAR-CCM+ (Siemens)

One program from CAD to report, with a tree and a **pipeline**: change the geometry, press *Generate Volume Mesh*, and run. Strong in automated meshing (trimmed hexahedra, polyhedra) and used by many automotive and space companies.

```c file=run.java
// a Java macro: STAR-CCM+ records these for you
import star.common.*;

public class run extends StarMacro {
    public void execute() {
        Simulation sim = getActiveSimulation();
        sim.getSimulationIterator().run(500);
        sim.saveState("wing_done.sim");
    }
}
```

```bash
starccm+ -np 32 -batch run.java wing.sim
```

**Design Manager** runs parameter studies. *Power-on-demand* licenses allow any number of cores.

## CFX (Ansys)

Coupled, vertex-centered. The standard for pumps, compressors and turbines, together with TurboGrid and BladeGen. Its expression language CEL looks like `P = massFlowAve(Total Pressure)@inlet`.

## COMSOL Multiphysics

Finite elements, with equations you can type yourself. Excellent for **coupled** problems: heat and stress, electromagnetics, microfluidics, acoustics. Less suited to external flow at high Reynolds number. MATLAB LiveLink and Java or Method scripts.

## Codes from aerospace

| Code | Owner | Note |
|---|---|---|
| CFD++ | Metacomp | high-speed flow, used in industry |
| Cart3D | NASA | automatic Cartesian Euler, US persons, by request |
| FUN3D, OVERFLOW, LAURA, DPLR, VULCAN | NASA | see [The code landscape](@hypersonics/code-landscape) |
| Kestrel, US3D | US DoD, U. Minnesota | restricted |
| Fidelity (Pointwise, Fine/Turbo) | Cadence | meshing and turbomachinery |
| Altair HyperWorks, AcuSolve | Altair | with OptiStruct |
| Simcenter Nastran, FloEFD | Siemens | CFD inside CAD |
| XFlow, PowerFLOW | Dassault | lattice Boltzmann, noise |

## Which should you put your time in?

1. One **open** code deeply (OpenFOAM or SU2): you see everything and can prove your skills on GitHub.
2. One **commercial** code well (Fluent or STAR-CCM+): job ads ask for it.
3. The code of your lab.

Employers can teach buttons. They cannot quickly teach $y^+$, grid convergence, and doubt.

## Check yourself

??? In which language are STAR-CCM+ macros written?
~ Java
! A server-side Python interface exists in some workflows, but recorded macros are Java.

??? Write the command that runs `wing.sim` in batch with the macro `run.java` on 64 processes.
~$ starccm+ -np 64 -batch run.java wing.sim
~$ starccm+ -batch run.java -np 64 wing.sim
! Add `-power` for power-on-demand licenses.

??? What does Fluent's "inflation" correspond to in STAR-CCM+?
~ prism layer mesher
~ prism layers
~ prism layer
! In snappyHexMesh it is `addLayers`.

??? Your new team uses a code you have never seen. Describe how you check yourself in the first week.
& Take a case with a known answer, such as a flat plate, an oblique shock or a NACA 0012, and run it in the new code. Find out how it defines gauge pressure, reference values, residual scaling and default schemes. Do a small grid study and compare with your known code and with theory. Only then start on the real problem.
+ Run a verification case with a known answer
+ Learn the code's definitions and defaults
+ Compare on refined meshes or with another code
