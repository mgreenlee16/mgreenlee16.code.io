---
title: ParaView and Tecplot
blurb: Filters, pipelines, and scripts that make the same figure for every case.
mins: 40
---
## Pipeline thinking

You open a file, add **filters**, and each makes a new object in the Pipeline Browser. Press **Apply** after changes.

| Filter | Use |
|---|---|
| Slice, Clip | look inside |
| Contour | isosurfaces: shocks from ∇ρ, vortices from Q |
| Stream Tracer | streamlines |
| Plot Over Line | profiles as a graph and CSV |
| Calculator | new variables: `mag(U)/340` |
| Gradient | ∇ρ, vorticity, Q-criterion |
| Extract Surface, Extract Block | walls only |
| Integrate Variables | forces and flow rates |
| Resample To Image | uniform data for Python |

[Formats it reads](https://www.kitware.com/terms/PVCoveredFileFormats.pdf): `.vtu`, `.vts`, `.pvtu`, `.foam` (an empty file for OpenFOAM), `.cgns`, Plot3D, Tecplot ASCII, `.xdmf`, `.case`.

## Numerical schlieren

$$S=\exp\left(-k\frac{|\nabla\rho|}{|\nabla\rho|_{max}}\right)$$

Use Gradient on `Density`, then Calculator `exp(-15*mag(Gradient)/MAX)`, gray colormap. A knife edge corresponds to one component, $\partial\rho/\partial y$.

## Scripts

`pvpython` runs without a window. Tools, **Start Trace** records your clicks as Python: the best way to learn the names.

This script was run for this lesson on a small test file:

```python file=make_test.py
import numpy as np
import pyvista as pv
x, y = np.meshgrid(np.linspace(0, 2, 201), np.linspace(0, 1, 101), indexing="ij")
g = pv.StructuredGrid(x, y, 0*x)
shock = 0.35*x + 0.1                                    # an oblique "shock" as a test picture
rho = 1 + 1.5/(1 + np.exp((y - shock)/0.008))
g["Density"] = rho.ravel(order="F")
g.save("test.vts")
```

```python file=schlieren.py
# pvpython schlieren.py test.vts
import sys
from paraview.simple import *
data = OpenDataFile(sys.argv[1])
grad = Gradient(Input=data, ScalarArray=["POINTS", "Density"], ResultArrayName="grad")
grad.UpdatePipeline()
top = max(abs(v) for i in range(2) for v in grad.PointData["grad"].GetRange(i))
sch = Calculator(Input=grad, ResultArrayName="schlieren", Function=f"exp(-3*mag(grad)/{top})")
line = PlotOverLine(Input=data, Point1=[1, 0, 0], Point2=[1, 1, 0], Resolution=200)
SaveData("profile.csv", proxy=line)
view = GetActiveViewOrCreate("RenderView")
view.ViewSize = [1200, 600]
view.OrientationAxesVisibility = 0
d = Show(sch, view)
ColorBy(d, ("POINTS", "schlieren"))
GetColorTransferFunction("schlieren").ApplyPreset("Grayscale", True)
d.SetScalarBarVisibility(view, False)
view.InteractionMode = "2D"
ResetCamera(view)
SaveScreenshot("schlieren.png", view, OverrideColorPalette="WhiteBackground")
print("largest gradient", round(top, 2))
```

```text
largest gradient 41.59
```

In plain Python, **PyVista** reads the same files with less typing: `pv.read("flow.vtu").slice("z").plot(scalars="Mach")`.

## Tecplot

Tecplot 360 is a commercial plotting program. Its text format is easy to write, and ParaView reads it too, so you can check your file for free:

```python run file=tecplot.py
import numpy as np, io
def write_tecplot(f, names, arrays, title="solution", zone="flow"):
    """Structured 2-D data. Arrays have shape (nj, ni): i varies fastest."""
    nj, ni = arrays[0].shape
    f.write(f'TITLE = "{title}"\nVARIABLES = ' + ", ".join(f'"{n}"' for n in names) + "\n")
    f.write(f'ZONE T="{zone}", I={ni}, J={nj}, DATAPACKING=POINT\n')
    np.savetxt(f, np.column_stack([a.ravel() for a in arrays]), fmt="%.6e")
x, y = np.meshgrid(np.linspace(0, 1, 3), np.linspace(0, 0.1, 2))
out = io.StringIO()
write_tecplot(out, ["x", "y", "Mach"], [x, y, 6 - 10*y])
print(out.getvalue())
```

[PyTecplot](https://www.tecplot.com/docs/pytecplot/) drives it from Python, and it can record your clicks as a script, like ParaView's trace. It needs a Tecplot license, so it was not run here.

## Honest pictures

- Same color range for all cases you compare. Write it down.
- `viridis` or `cividis`, not rainbow.
- Show the mesh once.
- Interpolated colors hide coarse cells. Look at cell data too.

:::challenge python Read a CSV from Plot Over Line
Write `column(text, name)`: a list of floats from the column whose header is `name`. ParaView quotes headers, as in `"Density","Points:0"`.
---start
def column(text, name):
    ...
---test
t = '"Density","arc_length","Points:1"\n1.0,0.0,0.0\n2.5,0.1,0.1\n'
assert column(t, "Density") == [1.0, 2.5]
assert column(t, "Points:1") == [0.0, 0.1]
print(column(t, "Density"))
---solution
import csv, io
def column(text, name):
    return [float(r[name]) for r in csv.DictReader(io.StringIO(text))]
:::

## Check yourself

??? Which ParaView program runs a Python script without a window?
~ pvpython
~ pvbatch
! `pvbatch` can run in parallel with MPI.

??? In the Calculator filter, write the Mach number from velocity vector `U` and sound speed `a`.
~ mag(U)/a
! For OpenFOAM's `rhoCentralFoam`, `a = sqrt(1.4*287*T)`.

??? Write the import line that starts nearly every ParaView script.
~ from paraview.simple import *
~ import paraview.simple as pvs
~ import paraview.simple
! It works in `pvpython`, not in normal Python, unless the packages are installed together.

??? Which filter gives the lift force from wall pressure times area vector?
~ Integrate Variables
~ IntegrateVariables
! Multiply pressure by surface normals first.

??? Why fix the color range by hand for a comparison of two meshes?
& Automatic ranges adapt to each data set's minimum and maximum, so the same color means different values and pictures cannot be compared. One odd cell can change the entire picture. A fixed, stated range makes differences visible and honest.
+ Same color must mean the same value
+ Automatic range depends on outliers
