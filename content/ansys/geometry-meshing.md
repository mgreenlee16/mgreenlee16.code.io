---
title: Geometry and meshing in Ansys
blurb: Zone names that Fluent understands, inflation layers you can calculate, Fluent Meshing, and quality limits.
mins: 40
verify: docs
---
> [!warn]
> Not run here. Each section names the official page it follows. The layer calculations are plain arithmetic, so you can check those on this page.

## Names become boundary types

Give each group of faces a name before you mesh. The name becomes the zone name in Fluent, and Ansys Meshing also uses it to choose the **type**:

- Case does not matter.
- An exact match with a type name wins, then partial matches and abbreviations.
- Anything it does not recognize becomes a **WALL**.
- A name with two types in it can go wrong: `wall_inlet_flange` becomes a wall.

So use names that contain one clear type, such as `velocity_inlet`, `pressure_outlet` or `symmetry`. Then open Fluent's boundary list and check the type of every zone.

Names stay with the geometry. When you mesh again, journals and scripts still find the same zones.

> [!check]
> [Exporting to Fluent: standard zone types](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/wb_msh/msh_export_fluent_under_zones.html) lists the matching rules, with the flange example.

## Inflation layers

Inflation grows thin layers from the wall. The options that matter most:

| Option | You give | Use it when |
|---|---|---|
| Smooth Transition (the default) | transition ratio, 0.272 by default | the layer height is not critical |
| First Layer Thickness | the first height | you need a certain $y^+$ |
| Total Thickness | the total height | you know the boundary-layer thickness |

The growth rate is 1.2 by default. With first height $h$, growth $r$ and $n$ layers, the total is

$$H=h\,\frac{r^n-1}{r-1}$$

```python run
def layers(h, r, n):
    """Total height, and height of the last layer."""
    return h*(r**n - 1)/(r - 1), h*r**(n - 1)
for r in (1.1, 1.2, 1.3):
    H, last = layers(8e-6, r, 30)
    print(f"growth {r}: total {H*1e3:7.3f} mm, last layer {last*1e3:6.3f} mm")
```

The last layer should be about as high as the cell that follows it. If it is not, change the number of layers or the size outside.

:::lab yplus

How many cells does the layer need? Ansys asks for at least 10 across the boundary layer, and calls 20 desirable. For heat transfer it asks for $y^+$ of about 1.

> [!check]
> [Inflation options](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/wb_msh/msh_Inflation_Opt_Global.html), [growth rate](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/wb_msh/msh_Expan_Factor.html), [cells in the boundary layer](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/flu_ug/flu_ug_sec_turb_choosing.html). Check the sum yourself: add 30 layers one by one in Python.

## Fluent Meshing: the watertight workflow

For 3-D, Fluent has its own mesher. Its **watertight geometry** workflow is a list of tasks that you complete from top to bottom:

1. Import the geometry.
2. Add local sizing. A **body of influence** makes the mesh finer inside a volume, such as a wake.
3. Generate the surface mesh.
4. Describe the geometry: only fluid regions, with or without voids.
5. Update the boundaries and regions: check every type here.
6. Add the boundary layers.
7. Generate the volume mesh: polyhedra, poly-hexcore, tetrahedra or hexcore.

**Poly-hexcore** fills most of the volume with cubes and joins them to the layers with polyhedra.

The best practice is Ansys' own tutorial of the **ONERA M6 wing**. It takes you from the CAD file to a solution at Mach 0.8395, and the wing has published wind-tunnel data to compare with.

> [!check]
> [Modeling External Compressible Flow, ONERA M6](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/flu_tg/flu_tg_oneram6_wing.html) goes through each task with its settings. [Volume mesh task](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/flu_ug/tgd_user_workflow_guided_tasks_vol_mesh_gen.html), [poly-hexcore](https://ansyshelp.ansys.com/public/Views/Secured/corp/v251/en/flu_ug/tgd_user_poly_hexcore_mesh.html). NASA's [ONERA M6 page](https://www.grc.nasa.gov/www/wind/valid/m6wing/m6wing.html) has the test data.

## Quality

**Orthogonal quality** runs from 0 (bad) to 1 (good). Fluent Meshing's guide sorts it into bands:

| Orthogonal quality | Rating |
|---|---|
| 0.9 to 1 | excellent |
| 0.75 to 0.9 | good |
| 0.5 to 0.75 | fair |
| 0.25 to 0.5 | poor |
| above 0 to 0.25 | bad |

Fluent's own minimum: the worst cell must be **above 0.01**, with an average that is much higher. **Skewness** runs the other way, from 0 (good) to 1 (bad). For triangles and tetrahedra the worst cell should stay below 0.95.

These are limits for running at all, not targets. In Fluent's console:

```scheme
/mesh/check
/mesh/quality
/mesh/repair-improve/improve-quality
```

`check` looks for errors such as negative volumes. `quality` prints the worst values. `improve-quality` tries to repair poor cells.

> [!check]
> [Mesh quality](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/flu_ug_GridQuality.html) has the 0.01 and 0.95 limits. [Quality measures](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/flu_ug/tgd_user_report.html) has the bands. The commands are in the [Fluent Text Command List](https://ansyshelp.ansys.com/public/Views/Secured/corp/v252/en/pdf/Ansys_Fluent_Text_Command_List.pdf).

## Check yourself

??? First layer 8 μm, growth 1.2, 30 layers. What is the total inflation thickness in mm?
= 9.455 ~ 1% mm
! $8\times10^{-6}(1.2^{30}-1)/0.2$.

??? The same layers: how high is the last one, in mm?
= 1.583 ~ 1% mm
! $8\times10^{-6}\cdot1.2^{29}$.

??? Write a Python expression for the total height, with first height `h`, growth `r` and `n` layers.
~ h*(r**n - 1)/(r - 1)
~ h*(1 - r**n)/(1 - r)
! A geometric series.

??? Which skewness is better, 0.2 or 0.9? Type the number.
= 0.2 ~ 0
! For orthogonal quality it is the other way round.

??? Write the Fluent text command that reports mesh quality.
~ /mesh/quality
~ mesh/quality
! `/mesh/check` looks for errors in the mesh.

??? What boundary type does a zone get if you name it `wall_inlet_flange`?
~ wall
! The name is ambiguous. `velocity_inlet` is clear.

??? Which inflation option do you choose when you know the first cell height for $y^+=1$?
~ First Layer Thickness
~ First Layer Height
! The default, Smooth Transition, works out the height from the neighboring cells.

??? Why name faces before meshing instead of clicking on them in Fluent?
& The names belong to the geometry, so when the shape or mesh changes, the zones keep their names and types. Journals and scripts then work without changes, and boundary conditions do not land on the wrong face.
+ Names survive a new mesh
+ Scripts and settings can be reused

??? The report says the minimum orthogonal quality is 0.005 in 12 cells of 3 million. What do you do?
& That is below Fluent's limit of 0.01. Find the cells by displaying them, and fix the geometry or the local size where they sit. `improve-quality` may repair a few. Then run the quality report again.
+ Below the limit, so it cannot be ignored
+ Locate the cells and fix the cause, or improve them, and check again
