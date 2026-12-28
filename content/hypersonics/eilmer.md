---
title: Eilmer
blurb: An open high-speed solver driven by Lua scripts. Its first tutorial, explained line by line, and checked against exact cone theory.
mins: 45
verify: docs
---
> [!warn]
> Eilmer was not run here. The scripts below are the ones in the official tutorial guide for **version 5**, with my comments. The guide prints its result, and the program on this page calculates the same case from theory, so you can check the tutorial and your own run. Older web pages show version 4, with other commands.

## What it is

Eilmer is part of the Gas Dynamics Toolkit (GDTk) from the University of Queensland. It solves compressible flow, and its input files are programs in the language **Lua**. It is open source and runs on Linux, macOS and Windows with WSL2.

```bash
git clone https://github.com/gdtk-uq/gdtk.git gdtk
cd gdtk/src/lmr
make install
```

It needs a D compiler and some libraries first. The guide warns against the LLVM D compiler that comes with Linux packages: take the one from the LDC project. You must also set a few environment variables.

> [!check]
> [Prerequisites](https://gdtk.uqcloud.net/docs/getting-started/prerequisites/) and [Quick start](https://gdtk.uqcloud.net/docs/introduction/quick-start/). `lmr version` shows that the installation works.

## Lua in five minutes

```lua run
-- the language is small
local M, T0 = 6.0, 430.0
local function static(M, T0) return T0/(1 + 0.2*M^2) end
print(string.format("T = %.2f K", static(M, T0)))
local stations = {}
for i = 1, 4 do stations[#stations + 1] = 0.1*i end
print(#stations, stations[1], stations[4])          -- lists start at 1
local opts = {cfl = 5, viscous = true}
for k, v in pairs({cfl = opts.cfl}) do print(k, v) end
if M > 5 and opts.viscous then print("mind the wall mesh") end
```

- `--` starts a comment. `~=` is "not equal". `..` joins strings. `^` is a power.
- `{}` is a table: list and dictionary in one. Index 1 comes first.
- Variables are global unless you write `local`.

> [!check]
> Press Run. The [Lua manual](https://www.lua.org/manual/5.4/) is short.

## The case: a 20° cone at Mach 1.5

The files are in `gdtk/examples/lmr/2D/sharp-cone-20-degrees/sg-minimal`. First the gas, in `ideal-air.lua`:

```lua file=ideal-air.lua
model = "IdealGas"
species = {'air'}
```

Then the grid. It has two blocks: a small one ahead of the tip, and one along the cone.

```lua file=grid.lua
-- corners: x along the axis, y is the radius
a0 = {x=0.0, y=0.0};     a1 = {x=0.0, y=1.0}
b0 = {x=0.2, y=0.0};     b1 = {x=0.2, y=1.0}
c0 = {x=1.0, y=0.29118}; c1 = {x=1.0, y=1.0}          -- the cone surface runs from b0 to c0
quad0 = CoonsPatch:new{p00=a0, p10=b0, p11=b1, p01=a1}
quad1 = AOPatch:new{p00=b0, p10=c0, p11=c1, p01=b1}
grid0 = registerFluidGrid{
   grid=StructuredGrid:new{psurface=quad0, niv=11, njv=41},
   fsTag="inflow", bcTags={west="inflow"}
}
grid1 = registerFluidGrid{
   grid=StructuredGrid:new{psurface=quad1, niv=31, njv=41},
   fsTag="initial", bcTags={east="outflow"}
}
identifyGridConnections()
```

- `p00`, `p10`, `p11`, `p01` are the corners of a patch.
- `niv` and `njv` count **vertices**, so 31 gives 30 cells.
- `bcTags` name the boundaries. Those without a name become walls with slip.

Then the simulation:

```lua file=transient.lua
config.solver_mode = "transient"
config.axisymmetric = true

setGasModel('ideal-air.gas')
initial = FlowState:new{p=5955.0, T=304.0}
inflow = FlowState:new{p=95.84e3, T=1103.0, velx=1000.0}

flowDict = {initial=initial, inflow=inflow}
bcDict = {
   inflow=InFlowBC_Supersonic:new{flowState=inflow},
   outflow=OutFlowBC_Simple:new{}
}
makeFluidBlocks(bcDict, flowDict)

config.max_time = 5.0e-3
config.max_step = 3000
config.dt_plot = 1.5e-3
config.extrema_clipping = false
```

The names in `flowDict` and `bcDict` match the tags in the grid file. The run stops at `max_time` or `max_step`, whichever comes first. In the guide it stops after 833 steps, at 5 ms.

> [!check]
> [Eilmer tutorial guide](https://gdtk.uqcloud.net/pdfs/eilmer-tutorial-guide-2024-07-03.pdf), first example. Compare line by line.

## Run it

```bash
lmr prep-gas -i ideal-air.lua -o ideal-air.gas
lmr prep-grid --job=grid.lua
lmr prep-sim --job=transient.lua
lmr run
lmr snapshot2vtk --all
paraview lmrsim/vtk/fluid.pvd
```

| Step | Does |
|---|---|
| `prep-gas` | makes the detailed gas file |
| `prep-grid` | makes the grids |
| `prep-sim` | makes the blocks and the initial state |
| `run` | solves |
| `snapshot2vtk` | writes files for ParaView |

`lmr help -a` lists all commands, and `lmr help run` explains one.

> [!check]
> The same steps are in the [tutorial guide](https://gdtk.uqcloud.net/pdfs/eilmer-tutorial-guide-2024-07-03.pdf). After `prep-grid`, look at the grid before you go on.

## Check the answer against theory

For a sharp cone, the inviscid flow has an exact solution: the **Taylor–Maccoll** equation. This program finds the shock angle that belongs to a 20° cone in the tutorial's inflow:

```python run file=cone_theory.py
import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import brentq
g = 1.4
def cone(M, beta):
    """Shock angle in, cone angle and surface pressure ratio out."""
    Mn = M*np.sin(beta)
    defl = np.arctan(2/np.tan(beta)*(Mn**2 - 1)/(M*M*(g + np.cos(2*beta)) + 2))
    M2 = np.sqrt((1 + 0.2*Mn**2)/(g*Mn**2 - 0.2))/np.sin(beta - defl)
    V = 1/np.sqrt(1 + 5/M2**2)
    def f(t, y):
        vr, vt = y; a = 0.2*(1 - vr*vr - vt*vt)
        return [vt, (vt*vt*vr - a*(2*vr + vt/np.tan(t)))/(a - vt*vt)]
    hit = lambda t, y: y[1]
    hit.terminal = True
    s = solve_ivp(f, [beta, 1e-3], [V*np.cos(beta - defl), -V*np.sin(beta - defl)], events=hit, rtol=1e-9, atol=1e-11)
    vc = s.y[0, -1]; Mc2 = 5*vc*vc/(1 - vc*vc)
    ps = (1 + 2*g/(g + 1)*(Mn**2 - 1))*((1 + 0.2*M2**2)/(1 + 0.2*Mc2))**3.5
    return s.t[-1], ps
p, T, u = 95.84e3, 1103.0, 1000.0                     # the tutorial's inflow
M = u/np.sqrt(1.4*287.1*T)
b = brentq(lambda b: cone(M, b)[0] - np.radians(20), np.arcsin(1/M) + 0.01, 1.05)
print(f"Mach {M:.3f}, shock angle {np.degrees(b):.1f} deg, cone pressure {p*cone(M, b)[1]/1e3:.1f} kPa")
```

The guide's picture shows pressures up to **154,278 Pa**. Theory gives the same within 0.1%.

- In ParaView, plot the pressure along the cone surface. It should approach the theoretical value away from the tip.
- Measure the shock angle in the picture.
- Double the number of cells and see how both move.

> [!check]
> Press Run, then compare with the pressure scale in the [guide](https://gdtk.uqcloud.net/pdfs/eilmer-tutorial-guide-2024-07-03.pdf). For a textbook value, NACA 1135 has [cone charts](https://ntrs.nasa.gov/citations/19930091059).

## Next: two hypersonic examples

The same guide continues with cases that have measurements:

| Case | New ideas | Compared with |
|---|---|---|
| convex ramp at Mach 12.25 | two temperatures, viscous flow, steady solver, parallel run | experiments by Mohammadian, 1972 |
| sphere at 3.5 km/s | fitting the grid to the shock | shock positions by Nonaka, 2000 |

Repeat them in this order. When your picture matches the guide's, change one thing, such as the wall temperature, and predict the result first.

> [!check]
> Both are in the [tutorial guide](https://gdtk.uqcloud.net/pdfs/eilmer-tutorial-guide-2024-07-03.pdf) with input files and plots.

## Check yourself

??? Write the command that prepares the grid from `grid.lua`.
~$ lmr prep-grid --job=grid.lua
! Next comes `lmr prep-sim`.

??? Write the command that starts the simulation once everything is prepared.
~$ lmr run
! Then `lmr snapshot2vtk --all`.

??? In the simulation file, write the line that makes the flow axisymmetric.
~ config.axisymmetric = true
! Lua writes `true` in lower case.

??? In Lua, write a flow state `inflow` with pressure 2000 Pa, temperature 220 K and x velocity 1800 m/s.
~ inflow = FlowState:new{p=2000, T=220, velx=1800}
~ inflow = FlowState:new{p=2000.0, T=220.0, velx=1800.0}
! Braces, not parentheses: the argument is a table.

??? A block has `niv=31` and `njv=41`. How many cells does it have?
= 1200 ~ 0
! $30\times40$. The numbers count vertices.

??? In Lua, write a line that creates a local variable `M` equal to 6.
~ local M = 6
~ local M = 6.0
! Without `local` it is global.

??? Write "not equal" as Lua writes it.
~ ~=
! `a ~= b`.

??? Write the Lua expression for $1+0.2M^2$.
~ 1 + 0.2*M^2
~ 1 + 0.2*M*M
~ 1+0.2*M^2
! Python writes `M**2`.

??? How would you check your first Eilmer solution of the cone?
& Compare the surface pressure and the shock angle with Taylor–Maccoll theory away from the tip. Check that the result no longer changes in time, and repeat on a finer mesh to see that the difference shrinks.
+ Pressure or shock angle against Taylor–Maccoll
+ Steady in time
+ Grid refinement
