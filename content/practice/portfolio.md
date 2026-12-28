---
title: Portfolio, internships and a study plan
blurb: Projects that prove skill, resumes, interviews, and which tools to learn in which order.
mins: 35
---
## What employers in this field look for

1. You can **finish** something and explain it.
2. Fundamentals: compressible flow, boundary layers, numerics, statics, one programming language well.
3. You check your work.
4. Teams: clubs, labs, Git.

A list of 20 tools convinces nobody. Three projects do.

## Projects

| Project | Shows |
|---|---|
| Compressible flow library with tests | clean Python, verification |
| 2-D Euler solver in C++, wedge and cylinder | numerics, C++, performance |
| Mach 6 cone in SU2 with grid study, compared with Taylor–Maccoll and a similarity solution | CFD practice, hypersonics |
| Boundary-layer stability solver against published eigenvalues | research depth |
| UAV: XFOIL and AVL, OpenFOAM, spar FEA, flight test comparison | design loop, teamwork |
| 6-DOF simulation with a tuned autopilot in Simulink | GNC |
| Parallel heat solver with MPI and a scaling plot | HPC |

For each, a **README** with: one picture, what question it answers, how to run it, how you know that it is right, what you would do next. One page beats ten.

Only public data and open tools. See [Credibility](@practice/credibility).

## A resume line

Weak: "Used SU2 for hypersonic simulations."

Strong: "Computed Mach 6 cone heating in SU2 on three grids; within 3% of a similarity solution; scripted 40 cases in Python on a Slurm cluster."

Pattern: **action, tool, scale, result with a number.** Only write what you can defend for ten minutes.

## Timeline for a summer internship

| When | Do |
|---|---|
| August to October | career fairs, most large defense and space companies recruit now |
| October to January | national laboratories, NASA (check each site's deadline) |
| January to March | smaller companies, research programs, follow-ups |
| All year | professors, alumni, club sponsors. A short, specific e-mail works |

Many defense jobs require US citizenship, and clearances take months. Read each posting.

## Interviews

Technical questions to answer aloud:

- What happens to pressure, density, total pressure and entropy across a shock?
- How do you know that a CFD result is right?
- Laminar or turbulent: where is heating higher, and why?
- Upwind or central: what is the tradeoff?
- Why does a bridge truss have triangles?
- Tell me about a bug that took you days.

For behavior questions use **STAR**: situation, task, action, result. Prepare five stories.

Coding interviews: loops, arrays, strings, complexity, in the language on your resume. The [coding exercises](/practice.html) here are the right size.

## In which order

The [study plans](/plans.html) page has full schedules. In short:

1. Shell, Git, Python or MATLAB.
2. C, then C++ or Fortran, whichever your group uses.
3. Numerics by writing small solvers.
4. One CFD code **deeply**, then others quickly.
5. FEA and controls at the level of these lessons.
6. HPC when your cases outgrow a laptop.

Thirty minutes a day beats a weekend marathon. Type the code yourself. Break it on purpose. Explain it to someone.

Communities: AIAA, CFD Online, SU2 and OpenFOAM forums, NASA's Turbulence Modeling Resource, open courses. Contribute documentation fixes to a project you use: it is the easiest start in open source.

## Check yourself

??? Write a strong resume line for a project of yours, with action, tool, scale and a number.
& For example: "Wrote a finite-volume Euler solver in C++ (1,200 lines), verified second-order accuracy and Sod's shock tube within 0.5%, and sped it up 6.8 times on 8 cores with OpenMP."
+ Starts with an action verb and names the tool
+ Has a measurable result
+ States scale or verification

??? Answer in an interview: "How do you know that your CFD result is right?"
& Verification: residuals and forces are converged, and a grid study gives a small, stated error. The setup is checked: conditions, units, wall spacing. The result agrees with an estimate or theory in a limit, and the same method was validated on similar experimental data. I state remaining uncertainty and what the model leaves out.
+ Iteration and grid convergence
+ Comparison with theory or experiment
+ Remaining uncertainty

??? What does the S in STAR stand for?
~ situation
~ Situation
! Situation, task, action, result.

??? Name the four things a project README should make clear.
& What question the project answers, how to install and run it, how you know the result is right (verification or comparison), and what it looks like: one key figure or result. Limits and next steps are a good fifth.
+ Purpose
+ How to run it
+ Evidence that it is right
