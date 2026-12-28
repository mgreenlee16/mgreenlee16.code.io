---
title: Meshing with snappyHexMesh
blurb: From an STL file to a hex-dominant mesh with layers, in three steps, and how to fix the layers.
mins: 45
---
## Three steps

1. **Castellate**: split cells of a background mesh near the surface and remove those inside the body.
2. **Snap**: move the stair-step points onto the surface.
3. **Add layers**: push the mesh away and insert thin cells at the wall.

```bash
blockMesh                                  # the background mesh
surfaceFeatureExtract                      # sharp edges, from system/surfaceFeatureExtractDict
decomposePar
mpirun -np 8 snappyHexMesh -overwrite -parallel
reconstructParMesh -constant
checkMesh -allGeometry -allTopology
```

Prepare the STL: closed, in meters, normals outward, named regions. `surfaceCheck body.stl` tells you.

## The dictionary

This is a complete, tested set for a sphere of diameter 1 in a 9 by 4 by 4 box with a background of 0.25 m cells.

```foam file=system/snappyHexMeshDict
castellatedMesh true;
snap            true;
addLayers       true;

geometry
{
    body { type searchableSphere; origin (0 0 0); radius 0.5; }
    // body.stl { type triSurfaceMesh; name body; }     for your own shape
    wake { type searchableBox; min (-0.8 -0.8 -0.8); max (3 0.8 0.8); }
}

castellatedMeshControls
{
    maxLocalCells 1000000;
    maxGlobalCells 2000000;
    minRefinementCells 0;
    nCellsBetweenLevels 3;
    features ();                                  // ( { file "body.eMesh"; level 4; } )
    refinementSurfaces { body { level (3 3); patchInfo { type wall; } } }
    resolveFeatureAngle 30;
    refinementRegions { wake { mode inside; levels ((1e15 1)); } }
    locationInMesh (-2.51 0.11 0.13);             // a point in the fluid, not on a face
    allowFreeStandingZoneFaces true;
}

snapControls
{
    nSmoothPatch 3; tolerance 2.0; nSolveIter 30; nRelaxIter 5;
}

addLayersControls
{
    relativeSizes true;
    layers { body { nSurfaceLayers 5; } }
    expansionRatio 1.2;
    finalLayerThickness 0.4;                      // relative to the cell next to it
    minThickness 0.05;
    nGrow 0; featureAngle 120; nRelaxIter 5;
    nSmoothSurfaceNormals 1; nSmoothNormals 3; nSmoothThickness 10;
    maxFaceThicknessRatio 0.5; maxThicknessToMedialRatio 0.3;
    minMedialAxisAngle 90; nBufferCellsNoExtrude 0; nLayerIter 50;
}

meshQualityControls
{
    maxNonOrtho 65; maxBoundarySkewness 20; maxInternalSkewness 4; maxConcave 80;
    minVol 1e-13; minTetQuality 1e-15; minArea -1; minTwist 0.02;
    minDeterminant 0.001; minFaceWeight 0.05; minVolRatio 0.01; minTriangleTwist -1;
    nSmoothScale 4; errorReduction 0.75;
}

mergeTolerance 1e-6;
```

The result, from v2412 in 2.4 seconds:

```text
    0	8516
    1	4536
    2	4651
    3	27592
    cells:            45295
    hexahedra:        34881
    polyhedra:        10102
    Mesh non-orthogonality Max: 38.6633 average: 9.02146
    Max skewness = 0.489836 OK.
Mesh OK.
```

The first lines are cells per refinement level.

## Levels

Level $n$ divides the background cell by $2^n$. A 0.25 m cell at level 3 becomes 31 mm, so this sphere has about 32 cells across. Choose the background size so that the level you need is a whole number, and keep background cells **cubic** near the body.

## Layers are the hard part

Look for the table with `thickness` and `[%]` at the end of the log. Below 95% coverage, or when layers collapse at edges:

- Refine the surface first. Layers fail where the last layer and the next cell differ a lot in size.
- Loosen `maxNonOrtho` for the layer step, lower `minTetQuality`, raise `nLayerIter` and `nRelaxedIter`.
- Raise `featureAngle` (up to 180 to pass around corners) and lower `minThickness`.
- With `relativeSizes false` you give thicknesses in meters: `firstLayerThickness 2e-5;`.
- Run the steps one at a time without `-overwrite`, and look at each in ParaView.

> [!warn]
> For $y^+\approx1$ at high Reynolds number, snappyHexMesh layers are hard to get. Structured meshes (blockMesh, Gmsh, Pointwise) or wall functions are the usual ways out.

## Check yourself

??? The background cell is 0.4 m. What refinement level gives 25 mm cells?
= 4 ~ 0
! $0.4/2^4=0.025$.

??? In `refinementSurfaces`, write the entry for a surface `wing` with minimum level 5 and maximum level 6.
~ wing { level (5 6); }
! The maximum is used where the surface curves more than `resolveFeatureAngle`.

??? Write the command that runs snappyHexMesh and writes the final mesh to `constant/polyMesh`.
~$ snappyHexMesh -overwrite
! Without `-overwrite`, each step goes into its own time folder.

??? What happens if `locationInMesh` lies inside the body?
* You get a mesh of the inside and lose the outside flow
- The layers are not added
- The program stops with an error in every case
! It keeps the region that contains the point.

??? The layer table shows 62% coverage on the wing. Name three things you try.
& Refine the wing surface by one level so that the outer cells match the last layer. Relax the quality limits for layers, such as `maxNonOrtho` and `minTetQuality`, and raise the iteration counts. Raise `featureAngle` or lower `minThickness` and the number of layers. Also check the STL for sharp slivers.
+ Match the surface cell size to the layers
+ Relax quality controls or raise iterations
+ Adjust angle, thickness or number of layers
