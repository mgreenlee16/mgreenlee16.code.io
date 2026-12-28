---
title: CAD
blurb: Parametric modeling that survives changes, file formats, drawings, and geometry from code.
mins: 30
---
## Which program

| Program | Where you meet it |
|---|---|
| **NX**, **CATIA** | large aerospace companies |
| **SolidWorks**, **Creo** | suppliers, small companies, clubs |
| **Fusion**, **Onshape** | teams, startups, free for students or hobby use |
| **FreeCAD** | open source |
| **CadQuery**, **build123d**, **OpenSCAD** | geometry as code |

Learn one well. The ideas carry over.

## Model with intent

1. **Sketch** on a plane, fully constrained: no blue lines left in SolidWorks.
2. **Features**: extrude, revolve, sweep, loft, then fillets last.
3. **Parameters** with names: `chord`, `t_skin`. Drive other sizes with equations.
4. Refer to planes and axes, not to edges that may vanish.
5. Change a main dimension to half and double. If the model breaks, fix it now.

Assemblies: fix one part, mate the others. Check interference and mass properties: center of gravity matters for stability.

## Geometry for simulation

A CAD model for manufacture is not a CAD model for CFD. Remove bolts, small gaps, logos and fillets that do not matter. Check:

- **Watertight**: a closed solid.
- No tiny edges or sliver faces. They force tiny cells.
- Units. A STEP file has units. An **STL has none**.
- Named faces: inlet, wall, symmetry.

| Format | Holds | Use |
|---|---|---|
| STEP (`.step`) | exact surfaces, units | exchange, meshing |
| IGES (`.igs`) | surfaces | old. Gaps are common |
| Parasolid (`.x_t`) | exact solids | exchange between CAD programs that use this kernel |
| STL | triangles only | 3-D printing, snappyHexMesh |
| DXF | 2-D curves | laser and water jet |

## Geometry as code

Airfoil coordinates for CAD, from the NACA formula:

```python run fig file=naca.py
import numpy as np
import matplotlib.pyplot as plt
def naca4(code, n=81, closed=True):
    m, p, t = int(code[0])/100, int(code[1])/10, int(code[2:])/100
    x = 0.5*(1 - np.cos(np.linspace(0, np.pi, n)))
    yt = 5*t*(0.2969*np.sqrt(x) - 0.1260*x - 0.3516*x**2 + 0.2843*x**3 - (0.1036 if closed else 0.1015)*x**4)
    if m == 0:
        yc, dy = 0*x, 0*x
    else:
        yc = np.where(x < p, m/p**2*(2*p*x - x**2), m/(1 - p)**2*(1 - 2*p + 2*p*x - x**2))
        dy = np.where(x < p, 2*m/p**2*(p - x), 2*m/(1 - p)**2*(p - x))
    th = np.arctan(dy)
    up = np.c_[x - yt*np.sin(th), yc + yt*np.cos(th)]
    lo = np.c_[x + yt*np.sin(th), yc - yt*np.cos(th)]
    return np.vstack([up[::-1], lo[1:]])                 # trailing edge, top, nose, bottom, trailing edge
c = naca4("2412")
area = 0.5*abs(np.sum(c[:-1, 0]*c[1:, 1] - c[1:, 0]*c[:-1, 1]))
print(len(c), "points, area", area.round(5), "chord^2, height", (c[:, 1].max() - c[:, 1].min()).round(4))
np.savetxt("naca2412.dat", c, fmt="%9.6f", header="NACA 2412", comments="")
plt.plot(*c.T); plt.axis("equal"); plt.show()
```

In SolidWorks: Insert, Curve, Curve Through XYZ Points (three columns). XFOIL loads the `.dat` directly.

A part in **CadQuery** (`pip install cadquery`):

```python file=cone.py
import math
import cadquery as cq
L, half = 400.0, 7.0                                     # mm, degrees
R = L*math.tan(math.radians(half))
cone = cq.Workplane("XY").polyline([(0, 0), (L, 0), (L, R)]).close().revolve(360, (0, 0, 0), (1, 0, 0))
for i in range(1, 5):                                    # four holes for flush sensors
    x = 80.0*i
    cone = cone.cut(cq.Workplane("XZ", origin=(x, 0, 0)).workplane(offset=-2*R).circle(1.6).extrude(R*2))
cq.exporters.export(cone, "cone.step")
v = cone.val().Volume()
print(f"volume {v:.0f} mm3, solid cone {math.pi*R**2*L/3:.0f} mm3")
```

```text
volume 1009617 mm3, solid cone 1010406 mm3
```

The holes take away 0.08%. Comparing a volume with a formula is a quick check of any CAD script.

## Drawings and tolerances

A drawing says what is acceptable. Learn **GD&T** (ASME Y14.5): flatness, position, runout, datums. Only put tight tolerances where function needs them, since cost climbs steeply below ±0.05 mm. Typical: milling ±0.1 mm, careful milling ±0.025 mm, FDM printing ±0.2 to 0.5 mm.

:::challenge python Mass properties of a polygon
Write `centroid(p)`: area and centroid `(A, x, y)` of a closed polygon given as an (n, 2) array of corners counterclockwise (first corner not repeated).
---start
import numpy as np

def centroid(p):
    ...
---test
A, x, y = centroid(np.array([[0., 0], [4, 0], [4, 2], [0, 2]]))
assert abs(A - 8) < 1e-12 and abs(x - 2) < 1e-12 and abs(y - 1) < 1e-12
A, x, y = centroid(np.array([[0., 0], [3, 0], [0, 3]]))
assert abs(A - 4.5) < 1e-12 and abs(x - 1) < 1e-12 and abs(y - 1) < 1e-12
print("area and centroid work")
---solution
import numpy as np

def centroid(p):
    q = np.roll(p, -1, axis=0)
    c = p[:, 0]*q[:, 1] - q[:, 0]*p[:, 1]
    A = c.sum()/2
    x, y = ((p + q)*c[:, None]).sum(0)/(6*A)
    return A, x, y
:::

## Check yourself

??? Which exchange format keeps exact surfaces and units, and is the usual first choice between CAD programs?
~ STEP
~ .step
~ .stp
! AP214 and AP242 also keep colors and product data.

??? Which common format holds only triangles and no units?
~ STL
~ .stl
! State the units in the file name.

??? In a NACA 2412, what is the largest thickness in percent of the chord?
= 12 ~ 0
! The first digit is camber in percent, the second its position in tenths.

??? Why put fillets last in the feature tree?
& Fillets remove edges that other features might refer to, and they are the features most likely to fail when dimensions change. At the end they can be suppressed easily, for example for simulation, and they do not break anything after them.
+ Other features may depend on edges the fillet removes
+ Easy to suppress, and they fail most often

??? You get a STEP file of a model with 4,000 faces for a CFD of its drag. What do you do before meshing?
& Decide which details affect the answer. Remove inner parts, fasteners, tiny fillets, text and gaps, merge sliver faces, close openings, and make one watertight outer surface. Check units and size, name the faces, and use symmetry if the flow allows. Write down every simplification.
+ Remove details that do not matter
+ Watertight, clean faces
+ Check units, name boundaries
