---
title: The code landscape
blurb: DPLR, LAURA, US3D, FUN3D, VULCAN, Eilmer, STABL, LASTRAC and others, each with the page that says what it does and who may use it.
mins: 35
verify: docs
---
> [!warn]
> Several of these codes are **export-controlled** or limited to US persons and government-sponsored work, and the rules change. Ask your advisor before you request, copy or share any of them. Never put a restricted code, its input decks or its results on GitHub, in cloud storage or in an AI tool. None of the restricted codes was run for this site, so nothing here tells you how to operate one.

## NASA codes

Each link goes to the page that the description comes from.

| Code | What it is | Access, as NASA states it |
|---|---|---|
| [LAURA](https://software.nasa.gov/software/LAR-19734-1) | structured solver for entry flows, with thermochemical nonequilibrium | U.S. release only |
| [DPLR](https://ntrs.nasa.gov/citations/20110006930) | parallel structured solver for supersonic and hypersonic flow in chemical and thermal nonequilibrium | ask NASA Ames |
| [FUN3D](https://fun3d.larc.nasa.gov/) | unstructured solver with adjoint design and mesh adaption | by request |
| [VULCAN-CFD](https://vulcan-cfd.larc.nasa.gov/) | structured or unstructured, finite-rate chemistry | by request |
| [OVERFLOW](https://overflow.larc.nasa.gov/) | overlapping structured grids | U.S. companies, universities and individuals, with an agreement |
| [Cart3D](https://www.nas.nasa.gov/software/cart3d.html) | inviscid flow on Cartesian cut cells | [U.S. government purpose release](https://software.nasa.gov/software/ARC-14275-1) |

DPLR stands for **data-parallel line relaxation**: it solves implicitly along lines that run away from the wall, where the cells are thinnest. You can write that method yourself: the idea is in [Iterative solvers](@numerics/iterative-solvers).

> [!check]
> Manuals you may read in public: [LAURA](https://ntrs.nasa.gov/api/citations/20200002021/downloads/20200002021.pdf) and [DPLR](https://ntrs.nasa.gov/citations/20110006930). Look at the input lists: gas model, wall catalysis, limiter. You now know these terms.

## University codes

- **US3D**, University of Minnesota: an unstructured solver for aerodynamic and aerothermodynamic flows. It is licensed: see the [university's page](https://license.umn.edu/product/us3d-aerodynamic-and-aerothermodynamic-simulations-software).
- **STABL** with **PSE-Chem**, also from Minnesota: boundary-layer stability with chemistry, for two-dimensional and axisymmetric flow. The suite includes its own mean-flow solver.
- **Eilmer**, University of Queensland and partners: open source. It has [its own lesson](@hypersonics/eilmer).

> [!check]
> [Paper on PSE-Chem](https://experts.umn.edu/en/publications/hypersonic-boundary-layer-stability-analysis-using-pse-chem/) and a [Sandia report that describes the suite](https://www.osti.gov/servlets/purl/1670860).

## Stability codes

| Code | Method | Source |
|---|---|---|
| STABL, PSE-Chem | linear parabolized stability equations with chemistry. Linear stability theory gives the starting wavenumber | [Sandia report](https://www.osti.gov/servlets/purl/1670860) |
| LASTRAC | linear stability theory or parabolized stability equations | [NASA](https://software.nasa.gov/software/LAR-16260-1), U.S. release only |

Both need the same steps, which you can practice with open tools: a converged mean flow, its profiles at several stations, the growth rate for a range of frequencies, and the integral that gives $N$. This site's [stability lesson](@hypersonics/stability-transition) does the last two with code you can run.

> [!check]
> [LASTRAC paper](https://ntrs.nasa.gov/api/citations/20190000994/downloads/20190000994.pdf).

## Open codes you can use today

| Code | For |
|---|---|
| [SU2](https://su2code.github.io/) | unstructured flow solver with adjoint. SU2-NEMO adds nonequilibrium |
| [Eilmer](https://gdtk.uqcloud.net/) | compressible flow with high-temperature gas models |
| [OpenFOAM](https://www.openfoam.com/) | `rhoCentralFoam` for supersonic flow |
| [SPARTA](https://sparta.github.io/) | rarefied flow with DSMC, from Sandia |
| [PyFR](https://www.pyfr.org/) | high-order, scale-resolving simulation |
| [Nektar++](https://www.nektar.info/) | spectral/hp elements |
| [Dymos](https://openmdao.github.io/dymos/) | optimal trajectories in Python |
| [GMAT](https://software.nasa.gov/software/GSC-17177-1) | space missions, from NASA |

These give you skills that carry over, and results you may publish.

> [!check]
> Every link goes to the project itself. SU2, OpenFOAM and their lessons on this site were run.

## Files that connect them

| Format | Extension | Read with |
|---|---|---|
| Plot3D | `.x`, `.xyz`, `.q` | NumPy, ParaView |
| Tecplot text | `.dat` | Python, ParaView |
| CGNS | `.cgns` | ParaView, `h5py` |
| VTK | `.vtu`, `.vts` | ParaView, `pyvista`, `meshio` |
| NetCDF, HDF5 | `.nc`, `.h5` | `netCDF4`, `h5py` |

> [!check]
> [Formats that ParaView reads](https://www.kitware.com/terms/PVCoveredFileFormats.pdf). The exercise below runs here.

:::challenge python Read a Plot3D grid
An unformatted Plot3D file is a pain, but the ASCII multi-block form is easy: number of blocks, then `ni nj` for each, then all x, then all y of each block, with `i` fastest. Write `read_plot3d(text)` returning a list of `(x, y)` arrays of shape (nj, ni).
---start
import numpy as np

def read_plot3d(text):
    ...
---test
t = "2\n3 2  2 2\n0 1 2 0 1 2  0 0 0 1 1 1\n5 6 5 6 7 7 8 8\n"
b = read_plot3d(t)
assert len(b) == 2 and b[0][0].shape == (2, 3)
assert b[0][0][1, 2] == 2 and b[0][1][1, 0] == 1 and b[1][1][0, 0] == 7
print("blocks:", [x.shape for x, y in b])
---solution
import numpy as np

def read_plot3d(text):
    v = np.array(text.split(), float)
    nb = int(v[0])
    dims = v[1:1 + 2*nb].astype(int).reshape(nb, 2)
    k, out = 1 + 2*nb, []
    for ni, nj in dims:
        n = ni*nj
        out.append((v[k:k+n].reshape(nj, ni), v[k+n:k+2*n].reshape(nj, ni)))
        k += 2*n
    return out
:::

## Check yourself

??? What does DPLR stand for?
~ data-parallel line relaxation
~ data parallel line relaxation
! The lines run away from the wall, where the cells are thinnest.

??? Name an open-source solver from the University of Queensland for high-speed flow.
~ Eilmer
~ GDTk
! Its input files are Lua scripts.

??? Which open code from Sandia solves rarefied flow with DSMC?
~ SPARTA
! See [Rarefied flow](@hypersonics/rarefied).

??? Which of these may you put on a public GitHub page?
- An input deck of an export-controlled code
- Its output for a sponsored project
* A script of yours that plots a published data set
! When in doubt, ask first. The rules apply to you personally.

??? Name the steps from a mean flow to an $N$ factor.
& Compute and converge the mean flow. Take the profiles at many stations along the body. For a range of frequencies, find the growth rate at each station with linear stability theory or the parabolized stability equations. Integrate the growth rate along the surface from where it becomes positive. The largest value over all frequencies is N.
+ Converged mean flow and its profiles
+ Growth rate for a range of frequencies
+ Integrate along the surface to get N

??? You want to show employers your hypersonics skill without touching restricted codes. Describe a project.
& For example: compute a supersonic sharp cone with SU2 or Eilmer, check pressure against Taylor–Maccoll and heating against a similarity solution, do a grid study, then run your own stability solver on the profiles and compare with published second-mode frequencies. Put code, inputs, plots and a short report in a public repository.
+ Uses open tools and public data
+ Includes verification against theory
+ Is documented and reproducible
