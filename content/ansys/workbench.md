---
title: Ansys Workbench
blurb: How projects, systems and parameters fit together, student limits, and files to keep.
mins: 30
---
> [!warn]
> Ansys is commercial. Nothing in this track was run for this website: there is no license here. Commands follow the documentation of recent versions, and menus change from year to year. Use the reference manuals of **your** version.

## Get it

- **Ansys Student** is free, for Windows, with size limits (about 1 million cells or nodes in Fluent and about 128,000 nodes or elements in Mechanical in recent versions). Enough to learn everything here.
- Purdue students can often use full versions in computer labs, through software remote, or on the clusters. Check with ECN and RCAC which versions and licenses exist.
- Academic licenses do not allow commercial or proprietary work. Read the terms before you use one for a company project.

## The project page

Workbench is a board of **systems**. Each is a column of cells you fill from top to bottom:

| Cell | Program | Makes |
|---|---|---|
| Engineering Data | table | materials |
| Geometry | SpaceClaim, Discovery, DesignModeler | the shape |
| Model / Mesh | Ansys Meshing, Mechanical, Fluent Meshing | the mesh |
| Setup, Solution | Fluent, CFX, Mechanical | the run |
| Results | CFD-Post, Mechanical | pictures and numbers |

Drag a cell onto another system to **share** it (square end) or **transfer** its result (round end). A Fluent solution dragged to a Static Structural setup sends pressure to the structure: one-way fluid–structure coupling.

Symbols: green check is done, yellow lightning needs an update, question mark lacks input, red mark failed.

## Parameters

Click the small box next to a value to make it a parameter: angle of attack, thickness, mesh size, then outputs such as drag or maximum stress. The **Parameter Set** shows a table of design points. **DesignXplorer** and **optiSLang** make response surfaces and optimize.

## Files

```text
wing.wbpj                the project
wing_files/              everything else: never rename or move by hand
wing.wbpz                archive of both: File > Archive
```

- Always archive before you send a project. A `.wbpj` alone is useless.
- Do not put `_files` in Git. Keep scripts, journals and small inputs there.
- On clusters skip Workbench: export a mesh (`.msh.h5`) and run Fluent with a journal.

## Scripts

Workbench records Python (IronPython) journals under File > Scripting:

```python
SetScriptVersion(Version="24.1")
Open(FilePath="wing.wbpj")
p = Parameters.GetParameter(Name="P1")
dp = Parameters.GetDesignPoint(Name="0")
dp.SetParameterExpression(Parameter=p, Expression="5 [degree]")
Update()
Save(Overwrite=True)
```

Run it without windows: `runwb2 -B -R sweep.wbjn`. For new work use [PyFluent and PyMAPDL](@ansys/udf-pyfluent), which are normal Python.

## Which Ansys program?

| Need | Program |
|---|---|
| General CFD | Fluent |
| Turbomachinery | CFX, TurboGrid |
| Structures, heat, modes | Mechanical (MAPDL solver) |
| Crash, impact | LS-DYNA, Explicit Dynamics |
| Composites | ACP |
| Electromagnetics, antennas | HFSS, Maxwell |
| Trajectories, orbits | STK |
| Materials data | Granta |

## Check yourself

??? Which file type do you send so that a colleague can open the whole project?
~ .wbpz
~ wbpz
! File > Archive writes it.

??? In which Workbench cell do you add the material data for Ti-6Al-4V?
~ Engineering Data
! Then assign the material to the body in the Model cell.

??? Write the command that runs the Workbench script `sweep.wbjn` in batch mode.
~$ runwb2 -B -R sweep.wbjn
! `-B` is batch, `-R` replays a journal.

??? You want pressures from Fluent on a wing in Mechanical. What do you do on the project page?
& Create a Static Structural system that shares the geometry with the Fluent system, then drag Fluent's Solution cell onto the Setup cell of the structural system. In Mechanical, import the pressure on the wing faces and check that the mapped total force equals the CFD force.
+ Link Fluent Solution to structural Setup
+ Check that the total force is the same
