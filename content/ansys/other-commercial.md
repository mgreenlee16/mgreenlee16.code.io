---
title: STAR-CCM+ and moving between codes
blurb: What can be checked about STAR-CCM+ without a license, how to run it on a cluster, and how to test yourself in any new code.
mins: 30
verify: docs
---
> [!warn]
> Not run here, and Siemens keeps its manual behind a login. This lesson holds only what public pages from Siemens and from computing centers confirm. Everything else is set aside: see the list on the [About page](/about.html).

## What it is

**Simcenter STAR-CCM+** is Siemens' general CFD program. One program covers the geometry, the mesh, the solution and the plots.

| Topic | STAR-CCM+ | The same idea elsewhere |
|---|---|---|
| Mesh for flow | polyhedral, or trimmed cells | Fluent's poly-hexcore, snappyHexMesh |
| Mesh for external aerodynamics | trimmed cells with prism layers are Siemens' first choice | |
| Wall layers | prism layers, on all wall surfaces once enabled | "inflation" in Ansys, `addLayers` in snappyHexMesh |
| High-speed flow | coupled solver | density-based in Fluent |
| Low-speed flow | segregated solver | pressure-based in Fluent, `simpleFoam` |
| Many designs | Design Manager | design points in Workbench |
| Scripts | Java macros | journals and Python in Fluent |

> [!check]
> Siemens: [A new user's guide, meshing](https://community.sw.siemens.com/s/article/A-new-user-s-guide-to-STAR-CCM-simulation-Part-3-5-Meshing) and [Vehicle aerodynamics](https://blogs.sw.siemens.com/simcenter/vehicle-aerodynamics-cfd-simulation-in-simcenter-star-ccm/).

## Run it on a cluster

```bash
starccm+ -batch run -np 64 -power -podkey $PODKEY -load wing.sim
```

| Part | Means |
|---|---|
| `-batch run` | no window: run the solver. Also `mesh`, `step`, `mesh,run`, or the name of a Java macro |
| `-np 64` | 64 processes |
| `-power -podkey` | a "power on demand" license, identified by a key |
| `-load wing.sim` | open this simulation |

`starccm+ -help` prints all options of your version.

The normal version uses **mixed precision**. A double-precision version, with `-r8` in its name, takes about 20% longer and writes files about twice as large. As in Fluent, thin cells and high-speed boundary layers are reasons to use it.

> [!check]
> [NHR@FAU's STAR-CCM+ page](https://doc.nhr.fau.de/apps/star-ccm%2B/) has a full Slurm script and the numbers for double precision. [Rescale's FAQ](https://rescale.com/documentation/main/siemens-resources/simcenter-star-ccm/starccm-faq/) lists the choices for `-batch`.

## Learn its macros by recording

Macros are written in Java, and STAR-CCM+ can record them. The class names belong to Siemens' API, whose reference is not public, so this site shows no macro code. If you have a license, the best teacher is your own recording: record a small change, read the file, change one number, and play it back.

> [!check]
> Siemens' support site has [Get started with Visual Studio Code and STAR-CCM+](https://support.sw.siemens.com/en-US/okba/KB000073661_EN_US/Get-Started-with-Visual-Studio-Code-and-Simcenter-STAR-CCM/index.html) for writing macros.

## Test yourself in any new code

Skills move between codes when you check them against answers that belong to no code:

1. Run an **oblique shock**, then an **expansion corner**. You can calculate both.
2. Run a **flat plate** and compare skin friction with theory.
3. Run the **ONERA M6 wing** and compare with the wind tunnel.
4. Refine the mesh twice each time.

```python run file=first_week.py
import numpy as np
from scipy.optimize import brentq
g = 1.4
def ramp(M, deg):
    """Pressure ratio and Mach number behind the weak oblique shock."""
    th = np.radians(deg)
    f = lambda b: np.arctan(2/np.tan(b)*(M**2*np.sin(b)**2 - 1)/(M**2*(g + np.cos(2*b)) + 2)) - th
    b = brentq(f, np.arcsin(1/M) + 1e-9, np.radians(64))
    Mn = M*np.sin(b)
    return 1 + 2*g/(g + 1)*(Mn**2 - 1), np.sqrt((1 + 0.2*Mn**2)/(g*Mn**2 - 0.2))/np.sin(b - th)
print("Mach 2.5, 15 deg ramp: p2/p1 = %.3f, M2 = %.3f" % ramp(2.5, 15))
print("laminar plate, Re = 1e5: cf = %.5f at the end" % (0.664/np.sqrt(1e5)))
```

While you do this, write down how the code defines gauge pressure, reference area, residuals and default schemes. That is where most differences between codes come from.

> [!check]
> The [NACA 1135 charts](https://ntrs.nasa.gov/citations/19930091059) have the shock values. NASA's [Turbulence Modeling Resource](https://tmbwg.github.io/turbmodels/) has flat plates and airfoils, and [NASA Glenn's page](https://www.grc.nasa.gov/www/wind/valid/m6wing/m6wing.html) has the ONERA M6 wing.

## Check yourself

??? In which language are STAR-CCM+ macros written?
~ Java
! STAR-CCM+ records them for you.

??? Write the command that runs the solver on `wing.sim` in batch on 64 processes.
~$ starccm+ -batch run -np 64 -load wing.sim
~$ starccm+ -np 64 -batch run -load wing.sim
~$ starccm+ -batch run -np 64 wing.sim
~$ starccm+ -np 64 -batch run wing.sim
! Add the license options your site needs.

??? What does Fluent's "inflation" correspond to in STAR-CCM+?
~ prism layers
~ prism layer mesher
~ prism layer
! In snappyHexMesh it is `addLayers`.

??? A run takes 10 hours in mixed precision. About how many hours does the double-precision version need?
= 12 ~ 5% h
! About 20% more, according to NHR@FAU.

??? Mach 2.5 flow meets a 15° ramp. What is $p_2/p_1$ behind the shock?
= 2.468 ~ 1%
! The first test for any compressible code.

??? Your new team uses a code you have never seen. Describe how you check yourself in the first week.
& Take a case with a known answer, such as an oblique shock, a flat plate or the ONERA M6 wing, and run it in the new code. Find out how it defines gauge pressure, reference values, residuals and default schemes. Refine the mesh and compare with theory or measurement. Only then start on the real problem.
+ Run a case with a known answer
+ Learn the code's definitions and defaults
+ Compare on refined meshes
