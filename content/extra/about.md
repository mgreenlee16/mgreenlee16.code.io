---
title: About
blurb: How the site works, where its material comes from, and what was and was not tested.
mins: 5
---
%lessons% lessons, %labs% interactive labs, %questions% questions and %chal% coding exercises, for an aerospace student who wants to program, simulate and check the results. %written% of the questions are free response: you type syntax, commands, numbers or an explanation. A few are multiple choice.

## How it works

- **Answers.** Typed answers are compared after small differences in spacing and quotes are removed. Several correct versions are accepted, but not every possible one. If yours is right and is not accepted, mark it as correct yourself. Numbers have a tolerance. For explanations you grade yourself against a model answer and a list of points.
- **Python** runs in your browser. The first run downloads Python (Pyodide) from cdn.jsdelivr.net, which can take up to a minute.
- **C, C++, Fortran, Julia and Rust.** When you press Run, the code in the box is **sent to godbolt.org** (Compiler Explorer), which compiles and runs it. Never paste code there that is private, proprietary or export-controlled.
- **MATLAB** itself cannot run in a web page. Run sends the code to **sagecell.sagemath.org**, a free service that runs it in GNU Octave, which reads most MATLAB code. Code that draws plots or uses the control package opens in **octave-online.net** in a new tab instead. Simulink models need your own MATLAB.
- **Open in** sends the code to other tools. **OnlineGDB** is a debugger in the browser for C, C++, Fortran and Rust: set breakpoints, step, and watch variables. The code is copied for you, so paste it there. **Compiler Explorer** and **Octave Online** open with the code filled in. The rule about private code holds for all of them.
- **Progress** is saved only in this browser. There is no account, and this site does not track you. The outside services have their own policies. Clearing site data deletes it.

## What was tested

The output below a code example is real: a run of exactly that code made for this site.

| Material | Checked with |
|---|---|
| Python | Python 3.13, NumPy, SciPy, Cantera, OpenMDAO, h5py |
| C, C++, Fortran | GCC and gfortran, OpenMP, Open MPI |
| MATLAB examples | **GNU Octave 8.4**, not MATLAB |
| Julia, Rust, JavaScript, shell | Julia, rustc, Node.js, Bash |
| OpenFOAM | v2412 |
| SU2 | 8.3.0 |
| CalculiX, Gmsh, FEniCSx, ParaView, XFOIL, CadQuery | current open releases |
| Nastran decks (static, modes, buckling) | **MYSTRAN 18**, an open solver that reads them, not MSC Nastran |
| AVL input | AVL inside the Python package OptVL 2.6 |
| PyTorch, JAX | on a CPU |
| Kokkos, OpenACC, OpenMP for GPUs | on a CPU: the numbers were checked, not the speed |
| CUDA | compiled with NVIDIA's compiler, not executed |
| Names in PyFluent and PyMAPDL scripts | against the lists inside those packages. Ansys itself was not run |

## Nothing you cannot check

Some programs could not be run here: **Ansys, Simulink, Stateflow, STAR-CCM+, MSC Nastran, Abaqus, Eilmer, OpenVSP, SPARTA and the restricted NASA and university codes**. Their lessons follow one rule:

- Every section ends with a box called **Check it yourself**. It links the official page behind the section, or gives you something to run, or both.
- Where a known answer exists, it is calculated on the page, so you can compare the program with theory.
- What had neither a source nor a test was taken out.

A link shows what the maker says. It does not show that your setup is right, so still run a small case with a known answer.

## Set aside until you can check it

These topics are **not taught** on this site, because no public source or test was found for them:

| Topic | What would settle it |
|---|---|
| STAR-CCM+ macro code and menu paths | a license, and a macro you record yourself |
| CFX's expression language, and how to use COMSOL | a license for each |
| Fluent: how to answer the questions of long text commands, laminar zones, changing settings automatically during a run | typing the command in your version |
| Fluent: heat-flux user functions, and transition models at Mach 6 | a run compared with an experiment |
| SpaceClaim buttons and Ansys Meshing's recommended numbers | the program in front of you |
| Simulink: actuator blocks, Simulink Test, and certification of generated code | MATLAB with those toolboxes, and your course |
| OpenVSP: names of wing-section parameters in Python | the free program |
| How to run DPLR, LAURA, US3D, FUN3D, VULCAN or STABL | access through your research group, and its training |
| How fast a solver runs on a GPU | your own measurement |
| CBAERO, MINIVER, POST2, CFD++, GASP, Kestrel, LS-DYNA, ZAERO, MSES | their owners' documentation |

If you get access to one of these, start with a case whose answer you know. [Moving between codes](@ansys/other-commercial) lists good ones.

The labs are teaching models. They are checked against exact solutions where these exist, but they are not design tools.

## Reference values

Published numbers used as checks include Ghia, Ghia and Shin (1982) for the lid-driven cavity, Orszag (1971) for plane Poiseuille flow, Malik (1990) for compressible boundary-layer stability, Sod (1978) for the shock tube, and NASA's Turbulence Modeling Resource for flat plates and airfoils.

## Mistakes

There are some. If a lesson disagrees with your textbook, manual or advisor, check with a small example, and trust the example.

## Licenses

KaTeX and CodeMirror are under the MIT license. The typefaces are under the SIL Open Font License. Product names belong to their owners, and none of these companies or agencies has reviewed or endorsed this site.
