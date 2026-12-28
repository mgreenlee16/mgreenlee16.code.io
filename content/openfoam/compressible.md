---
title: Compressible and high-speed flow
blurb: rhoCentralFoam and its relatives, thermophysical models, shock tests and known limits.
mins: 45
---
## Which solver?

| Solver | Method | Use |
|---|---|---|
| `rhoSimpleFoam` | pressure-based, steady | subsonic to transonic |
| `rhoPimpleFoam` | pressure-based, unsteady | subsonic to transonic |
| `rhoCentralFoam` | density-based, Kurganov central-upwind, explicit | shocks |
| `sonicFoam` | pressure-based, transonic | rarely the best choice |
| `hisa` (add-on) | density-based, implicit, coupled | steady high speed |
| `hyStrath`: `hy2Foam`, `dsmcFoam+` (add-on) | two temperatures, reactions, DSMC | hypersonic |
| `blastFoam`, `reactingFoam` | explosions, combustion | |

## A Mach 3 wedge

:::lab foam-builder {"kind":"wedge"}

The 15° case, run with `rhoCentralFoam` on v2412, gives a pressure ratio near 2.815. Exact theory gives 2.822.

```foam file=system/fvSchemes
fluxScheme      Kurganov;            // or Tadmor, more diffusive

ddtSchemes      { default Euler; }
gradSchemes     { default Gauss linear; }
divSchemes      { default none; div(tauMC) Gauss linear; }
laplacianSchemes { default Gauss linear corrected; }
interpolationSchemes
{
    default             linear;
    reconstruct(rho)    vanLeer;     // vanAlbada is smoother
    reconstruct(U)      vanLeerV;
    reconstruct(T)      vanLeer;
}
snGradSchemes   { default corrected; }
```

In `controlDict`: `adjustTimeStep yes; maxCo 0.2;`. The scheme is explicit, so 0.2 to 0.5 is the usual range.

## Thermophysical properties

```foam file=constant/thermophysicalProperties
thermoType
{
    type            hePsiThermo;
    mixture         pureMixture;
    transport       sutherland;          // const for inviscid tests
    thermo          hConst;              // janaf for cp(T)
    equationOfState perfectGas;
    specie          specie;
    energy          sensibleInternalEnergy;
}
mixture
{
    specie          { molWeight 28.9645; }
    thermodynamics  { Cp 1004.7; Hf 0; }
    transport       { As 1.458e-06; Ts 110.4; }
}
```

> [!warn]
> `sutherland` here does **not** take a Prandtl number. It uses the modified Eucken relation, which gives $Pr\approx0.69$ for air. If you compare heating with a code that uses 0.72, that alone is about 3%. With `const` you do set `Pr`.

With `janaf`, check the temperature range of the polynomials (`Tlow`, `Thigh`). Tunnel static temperatures of 50 K are far below the usual 200 K limit, so use `hConst` there.

## Known limits

- First-order in time, explicit: thin wall cells make viscous runs very slow. `localEuler` time stepping helps steady cases.
- Heating at Mach 6 and above needs care. Compare with a similarity solution on a plate or cone first.
- No built-in thermochemical nonequilibrium.
- `p`, `T` and `U` are set at inlets; `rho` follows.

For steady hypersonic heating, run the same case in [SU2](@su2/hypersonic) too and compare. OpenFOAM shines when you need to change the equations.

## Start-up at high Mach number

- Start from uniform flow and `maxCo 0.1`, then raise it.
- Use `limitTemperature` in `fvOptions` to survive the first microseconds. Check at the end that it is no longer active.
- Shocks reflected from a too-close boundary look like physics. Use `waveTransmissive` for pressure at subsonic outlets.

:::challenge python Inflow for a tunnel
Write `inflow(M, p0, T0)` returning static pressure, temperature and speed for air ($\gamma=1.4$, $R=287.05$) from tunnel stagnation conditions, for use in `0/p`, `0/T` and `0/U`.
---start
def inflow(M, p0, T0):
    ...
---test
p, T, u = inflow(6.0, 1.0e6, 430.0)
assert abs(T - 430/8.2) < 1e-9
assert abs(p - 633.4) < 0.5, p
assert abs(u - 871) < 2, u
print(f"p {p:.1f} Pa  T {T:.2f} K  U {u:.1f} m/s")
---solution
def inflow(M, p0, T0):
    f = 1 + 0.2*M*M
    T = T0/f
    p = p0/f**3.5
    return p, T, M*(1.4*287.05*T)**0.5
:::

## Check yourself

??? Name the density-based OpenFOAM solver with the Kurganov flux.
~ rhoCentralFoam
! The Foundation version has `foamRun -solver shockFluid`.

??? Write the `interpolationSchemes` line that rebuilds the velocity with van Leer's limiter for vectors.
~ reconstruct(U) vanLeerV;
! The `V` version limits by the direction of steepest change.

??? Smallest cell 20 μm, speed 900 m/s, sound speed 150 m/s, `maxCo` 0.2. What time step results, in seconds?
= 3.81e-9 ~ 1% s
! $0.2\cdot2\times10^{-5}/1050$.

??? Write the `equationOfState` entry for an ideal gas.
~ equationOfState perfectGas;
! It gives $\rho=p/(RT)$ with $R$ from `molWeight`.

??? Your freestream temperature is 53 K and the thermo model is `janaf` with `Tlow 200`. What happens, and what do you change?
& The polynomials are only fitted from 200 K up, so below that $c_p$ and enthalpy are extrapolated or clipped and the solver prints warnings or gives wrong temperatures. At these low temperatures air has constant $c_p$, so use `hConst` with $\gamma=1.4$, or coefficients valid down there.
+ Out of the range of the fit
+ Use `hConst` or a suitable fit
