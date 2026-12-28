---
title: The code landscape
blurb: DPLR, LAURA, US3D, FUN3D, VULCAN, Eilmer, STABL, LASTRAC and the rest: what they do and who may use them.
mins: 30
---
> [!warn]
> Access rules change, and several of these codes are **export-controlled** or limited to US persons and government-sponsored work. Ask your advisor before you request, copy or share any of them. Never put a restricted code, its input decks or its results on GitHub, in cloud storage or in an AI tool. This table was written from public descriptions; none of the restricted codes was run for this site.

## Flow solvers

| Code | From | Method | Access |
|---|---|---|---|
| DPLR | NASA Ames | structured finite volume, line relaxation, nonequilibrium | US, by request |
| LAURA | NASA Langley | structured, point/line implicit, entry heating | US, by request |
| FUN3D | NASA Langley | unstructured, adjoint, adaption | US, by request |
| US3D | U. Minnesota | unstructured, low-dissipation fluxes, implicit | restricted |
| VULCAN-CFD | NASA Langley | scramjets, combustion | US, by request |
| OVERFLOW | NASA | overset structured | US, by request |
| Kestrel, CREATE-AV | US DoD | full aircraft, multi-physics | DoD users |
| CFD++, GASP, Fluent, STAR-CCM+ | companies | general | license |
| **Eilmer** (GDTk) | U. Queensland and partners | structured and unstructured, gas models | open source |
| **SU2, SU2-NEMO** | community | unstructured, adjoint | open source |
| **hyStrath** | Strathclyde and others | OpenFOAM add-on, two temperatures, DSMC | open source |
| **SPARTA** | Sandia | DSMC | open source |
| **MFEM, PyFR, Trixi.jl, Nektar++** | various | high order | open source |
| **HTR, STREAmS, UCNS3D** | universities | compressible DNS and LES, GPU | open source |

## Stability

| Code | Method |
|---|---|
| STABL (PSE-Chem, DPLR2D) | 2-D and axisymmetric mean flow, LST and PSE with chemistry |
| LASTRAC | NASA, LST and PSE, 2-D and 3-D |
| EPIC, JoKHeR, others | research codes at universities |

A typical STABL run: make a mesh, run the mean flow, check convergence and heating, choose stations and frequencies, run LST over a grid of $f$ and $\alpha$ for starting guesses, run PSE, plot $N$.

## Tools around them

- **Meshing**: Pointwise/Fidelity, GridPro, Gmsh, Plot3D-format scripts.
- **Post-processing**: Tecplot, ParaView, Python.
- **Quick estimates**: Taylor–Maccoll, Newtonian panels, Eckert, CBAERO (NASA), MINIVER.
- **Trajectories**: POST2 and Copernicus (NASA, by request), GMAT, Dymos and OpenAP (open).

## Files that connect them

| Format | Extension | Read with |
|---|---|---|
| Plot3D | `.x`, `.g`, `.q`, `.fun` | NumPy, Tecplot, ParaView |
| Tecplot | `.dat`, `.plt`, `.szplt` | Tecplot, `pytecplot`, ASCII with Python |
| CGNS | `.cgns` | ParaView, `h5py`, pyCGNS |
| VTK | `.vtu`, `.vts` | ParaView, `pyvista`, `meshio` |
| NetCDF, HDF5 | `.nc`, `.h5` | `netCDF4`, `h5py` |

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
! The lines run along the wall-normal direction, where cells are stiffest.

??? Name an open-source solver from the University of Queensland for high-speed flow.
~ Eilmer
~ GDTk
! Its input files are Lua scripts.

??? Which of these may you put on a public GitHub page?
- An input deck of an export-controlled code
- Its output for a sponsored project
* A script of yours that plots a published data set
! When in doubt, ask first. The rules apply to you personally.

??? You want to show employers your hypersonics skill without touching restricted codes. Describe a project.
& For example: compute a Mach 6 sharp cone with SU2 or Eilmer, check pressure against Taylor–Maccoll and heating against a similarity solution, do a grid study, then run your own stability solver on the profiles and compare with published second-mode frequencies. Put code, inputs, plots and a short report in a public repository.
+ Uses open tools and public data
+ Includes verification against theory
+ Is documented and reproducible
