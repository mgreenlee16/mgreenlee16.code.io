---
title: Eilmer
blurb: An open high-speed solver driven by Lua scripts: gas model, grid, boundary conditions, run.
mins: 35
---
> [!warn]
> The code in this lesson follows the public documentation for Eilmer 4 and was **not run** here. Version 5 (`lmr`) splits the work into more steps and renames some functions. Keep the user guide of your version open.

## What it is

Eilmer is part of the Gas Dynamics Toolkit (GDTk), written in the D language, with input in Lua. It solves the compressible Navier–Stokes equations with thermal and chemical nonequilibrium, on multi-block structured or unstructured meshes, transient or steady with a Newton–Krylov solver.

## A gas model

```lua file=ideal-air.lua
model = "IdealGas"
species = {'air'}
```

```bash
prep-gas ideal-air.lua ideal-air-gas-model.lua
```

For reacting air you list species and choose a thermally perfect or two-temperature model.

## The job script

A 20° cone at Mach 1.5 is the traditional first example. This version is a sharp 7° cone at Mach 6:

```lua file=cone.lua
config.title = "Sharp 7 degree cone, Mach 6"
config.dimensions = 2
config.axisymmetric = true

nsp, nmodes, gm = setGasModel('ideal-air-gas-model.lua')
M, T0, p0 = 6.0, 430.0, 1.0e6
T = T0/(1 + 0.2*M*M)
p = p0/(1 + 0.2*M*M)^3.5
a = math.sqrt(1.4*287.1*T)
inflow = FlowState:new{p=p, T=T, velx=M*a}
print("T=", T, "p=", p, "u=", M*a)

-- geometry: x along the axis, y radius
L, th, ts = 0.4, math.rad(7), math.rad(14)
v0 = Vector3:new{x=0.0, y=0.0}
v1 = Vector3:new{x=L,   y=L*math.tan(th)}
v2 = Vector3:new{x=0.0, y=0.004}
v3 = Vector3:new{x=L,   y=0.004 + L*math.tan(ts)}
patch = CoonsPatch:new{p00=v0, p10=v1, p01=v2, p11=v3}

cfx = RobertsFunction:new{end0=true, end1=false, beta=1.05}
cfy = RobertsFunction:new{end0=true, end1=false, beta=1.002}
grid = StructuredGrid:new{psurface=patch, niv=201, njv=161,
                          cfList={north=cfx, south=cfx, east=cfy, west=cfy}}

blk = FBArray:new{grid=grid, initialState=inflow, nib=4, njb=1,
   bcList={west=InFlowBC_Supersonic:new{flowState=inflow},
           north=InFlowBC_Supersonic:new{flowState=inflow},
           east=OutFlowBC_Simple:new{},
           south=WallBC_NoSlip_FixedT:new{Twall=300.0, group="wall"}}}

config.viscous = true
config.flux_calculator = "adaptive_hanel_ausmdv"
config.gasdynamic_update_scheme = "backward_euler"
config.cfl_value = 5.0
config.max_time = 3*L/(M*a)
config.max_step = 200000
config.dt_init = 1.0e-9
config.dt_plot = config.max_time/5
```

It is a program, not a list of settings: you can calculate conditions, loop over blocks, and read tables.

```bash
e4shared --prep --job=cone
e4shared --run  --job=cone --max-cpus=4
e4shared --post --job=cone --vtk-xml --tindx-plot=last
```

`e4mpi` runs across nodes.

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

## Points to check

- The adaptive flux switches to a dissipative scheme at shocks and AUSMDV elsewhere. That is the hybrid idea from [Capturing strong shocks](@hypersonics/shock-capturing).
- Flow time: about three flow lengths for inviscid flow, more for the boundary layer and for separated flow.
- Sharp tip: a tiny inflow gap, as here, or a small nose radius.

## Check yourself

??? In Lua, write a line that creates a local variable `M` equal to 6.
~ local M = 6
~ local M = 6.0
! Without `local` it is global.

??? In Lua, what is the index of the first element of a list?
= 1 ~ 0
! A common trap if you come from Python or C.

??? Write "not equal" as Lua writes it.
~ ~=
! `a ~= b`.

??? Write the Lua expression for $1+0.2M^2$.
~ 1 + 0.2*M^2
~ 1 + 0.2*M*M
~ 1+0.2*M^2
! Python writes `M**2`.

??? How would you check the first Eilmer solution of this cone?
& Compare the surface pressure with Taylor–Maccoll theory for a 7° cone at Mach 6, the shock angle too, then the heat flux with a similarity solution with the Mangler factor away from the tip. Check mass flow in and out, that results no longer change in time, and repeat on a finer mesh.
+ Pressure or shock angle against Taylor–Maccoll
+ Heating against similarity theory
+ Steadiness and grid refinement
