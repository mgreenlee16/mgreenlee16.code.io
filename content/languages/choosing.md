---
title: Which language when
blurb: What each language is good at, what aerospace employers use, and the order to learn them in.
mins: 25
---
## The short answer

| Task | First choice | Also |
|---|---|---|
| Quick analysis, plotting, automation | Python | MATLAB |
| Controls, GNC design, Simulink | MATLAB | Python with `control` |
| Post-processing for a lab that uses MATLAB | MATLAB | Python |
| New high-performance solver | C++ | Fortran, Julia |
| Changing DPLR, OVERFLOW or a stability code | Fortran | |
| OpenFOAM or SU2 development | C++ | Python to drive it |
| Flight and embedded software | C, C++ | Rust, Ada |
| GPU kernels | C++ with CUDA or Kokkos | JAX, Julia |
| Machine learning | Python | |
| Gluing programs together | Bash, Python | |
| Reports and papers | LaTeX | |

## The same algorithm, compared

The [Compare languages](/compare.html) page shows the same tasks in up to seven languages side by side. The ideas carry over; only a few rules change:

| | C | C++ | Python | MATLAB | Fortran | Julia |
|---|---|---|---|---|---|---|
| First index | 0 | 0 | 0 | 1 | 1, or any | 1 |
| Matrix storage | by row | your choice | by row (NumPy) | by column | by column | by column |
| Slice end included | – | – | no | yes | yes | yes |
| Whole-array math | no | with Eigen | NumPy | yes | yes | yes |
| Types | declared | declared or `auto` | dynamic | dynamic | declared | optional |
| Integer 7/2 | 3 | 3 | 3.5 | 3.5 | 3 | 3.5 |
| Speed of a plain loop | fast | fast | slow | medium | fast | fast |

> [!warn]
> The two mistakes everyone makes when moving code between languages: **indices that start at 0 or 1**, and **the storage order** of matrices. A MATLAB matrix read into C comes out transposed.

## Compiled or interpreted

A **compiled** language turns the whole program into machine code first. You wait once and it runs fast. An **interpreted** one runs line by line: no waiting, but each operation has overhead. Python and MATLAB hide this by calling compiled libraries for whole arrays. Julia and Numba compile just before running.

The usual plan: write it in Python, find the slow 5%, and move that part to C++ or Fortran.

## An order to learn them

1. **Python** and **the shell**: useful from the first week.
2. **MATLAB**: your courses use it, and so do controls jobs.
3. **C**: teaches memory. Embedded work builds on it.
4. **C++**: after C. OpenFOAM, SU2 and most modern solvers.
5. **Fortran**: a weekend, once you know two others. Essential for hypersonic research codes.
6. **Git and LaTeX**, all along.
7. Julia, Rust, JavaScript, SQL when a project needs them.

> [!aero]
> For a hypersonics group the most useful set is Python or MATLAB for post-processing, Bash and Slurm for running, Fortran for reading the solver, and enough C++ to follow new codes. Depth in two languages impresses more than a list of ten.

## Check yourself

??? You export a 3 by 5 matrix from MATLAB as raw binary and read it in NumPy as shape (3, 5) with default settings. Is it right?
- Yes
* No, the elements are scrambled because MATLAB writes by column
- No, because MATLAB uses single precision
! Read it with `order="F"`, or read as (5, 3) and transpose.

??? The expression `x[2:5]` in Python has how many elements?
= 3 ~ 0
! The end is left out: 2, 3, 4. In MATLAB `x(2:5)` has four.

??? Translate the MATLAB expression `x(2:end)` to Python.
~ x[1:]
! The index shifts by one, and an empty end means "to the last".

??? Translate the C loop `for (int i = 0; i < n; i++)` to a Fortran `do` header that visits the same number of elements with Fortran's usual indices.
~ do i = 1, n
! Both ends are included in Fortran.

??? A labmate plans to rewrite a working 40,000-line Fortran solver in C++ "to make it faster". What would you tell them?
& Fortran and C++ run at about the same speed, so the language change will not make it faster. The rewrite takes years and brings new bugs, and the old code has been validated. Profile it, improve the slow part, add tests, and wrap it for Python if a better interface is wanted.
+ Fortran is already as fast
+ A rewrite risks validated results
+ Profile first and improve in steps
