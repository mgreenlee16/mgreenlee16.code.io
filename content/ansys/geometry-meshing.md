---
title: Geometry and meshing in Ansys
blurb: Clean geometry, named selections, inflation layers, and Fluent Meshing's watertight workflow.
mins: 40
---
> [!warn] Ansys products are licensed and were not run for this site. Menus, commands and code follow Ansys documentation, and names change between releases. Check them in your version.

## Clean first

Most meshing trouble comes from CAD. In **SpaceClaim**:

- Repair tab: Stitch, Gaps, Missing Faces, Split Edges, Extra Edges, Small Faces.
- Prepare tab: **Enclosure** (box around the body), Volume Extract (the fluid inside), Shared Topology for bodies that touch.
- Remove what the flow does not feel: bolts, small fillets, logos.
- For 2-D, make a surface in the **XY plane** and set the analysis type to 2D in the Geometry cell.

**Named selections** (select faces, press Ctrl+G) become zone names in Fluent. Names that contain `inlet`, `outlet`, `wall`, `symmetry` or `farfield` get the matching type automatically.

## Ansys Meshing

| Control | Typical for external flow |
|---|---|
| Physics preference | CFD, Fluent |
| Element size | body length / 20 |
| Curvature normal angle | 5° to 12° |
| Growth rate | 1.1 to 1.2 |
| Face sizing on the wing | chord / 100 |
| Body of influence | wake, shock region |
| Inflation | first layer thickness, 20 to 35 layers, growth 1.2 |
| Quality limit | skewness below 0.9 |

**Inflation options**: *First Layer Thickness* gives you direct control of $y^+$ and is the best for CFD. *Smooth Transition* matches the last layer to the outer cells. *Total Thickness* needs the boundary-layer estimate.

For structured meshes: slice the body into six-sided blocks, then use Face Meshing (mapped), Edge Sizing with bias, MultiZone or Sweep. **ICEM CFD** gives full multi-block control.

:::lab yplus

## Fluent Meshing: watertight workflow

This is the modern way for 3-D. It guides you through the tasks:

1. Import geometry
2. Add local sizing (curvature, proximity, body of influence)
3. Generate the surface mesh: check skewness < 0.7
4. Describe geometry: fluid regions, share topology
5. Update boundaries and regions
6. Add boundary layers
7. Generate the volume mesh: **poly-hexcore** (Mosaic) is the best default, polyhedra second

The **fault-tolerant** workflow wraps dirty or open CAD.

## Quality

| Measure | Range | Aim |
|---|---|---|
| Skewness | 0 good, 1 bad | max < 0.9, average < 0.3 |
| Orthogonal quality | 1 good, 0 bad | min > 0.1, better 0.2 |
| Aspect ratio | | high only in layers |

In Fluent: `/mesh/check` and `/mesh/quality`. If orthogonal quality is under 0.05, use `/mesh/repair-improve/improve-quality`, and then fix the geometry that caused it.

> [!aero]
> For supersonic bodies: poly-hexcore with layers, one or two solution **adaptions** on density gradient in Fluent, and an extra body of influence along the expected shock. For heating, a structured or prism mesh from wall to shock is still much better.

## Check yourself

??? First layer 8 μm, growth 1.2, 30 layers. What is the total inflation thickness in mm?
= 9.455 ~ 1% mm
! $8\times10^{-6}(1.2^{30}-1)/0.2$.

??? Which skewness is better, 0.2 or 0.9? Type the number.
= 0.2 ~ 0
! For orthogonal quality it is the other way round.

??? Write the Fluent text command that reports mesh quality.
~ /mesh/quality
~ mesh/quality
! `/mesh/check` looks for negative volumes and wrong handedness.

??? Why name faces before meshing instead of clicking on them in Fluent?
& Named selections stay attached to the geometry, so when the shape or the mesh changes, zones keep their names and types. Journals and scripts then work without changes, and boundary conditions do not land on the wrong face.
+ Names survive a new mesh
+ Scripts and settings can be reused

??? Your minimum orthogonal quality is 0.01 in 12 cells of 3 million. What do you do?
& Find the cells by displaying them, since they usually sit at one geometric flaw such as a sliver face or sharp gap. Fix the geometry or local size there. Improve-quality in Fluent helps for a few cells. Do not ignore them: a handful can make the run diverge.
+ Locate the cells
+ Fix geometry or local sizing, or improve quality
