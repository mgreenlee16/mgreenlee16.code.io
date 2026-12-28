---
title: Aeroelasticity
blurb: Divergence, control reversal and flutter, with a typical-section code and panel flutter at supersonic speed.
mins: 50
---
## Three forces in a triangle

Aerodynamic, elastic and inertia forces interact:

| Pair or all | Phenomenon |
|---|---|
| Aerodynamic + elastic | divergence, control reversal |
| Elastic + inertia | vibration |
| All three | **flutter**, buffet, gust response |

## Divergence

A wing section on a torsion spring $K_\alpha$, with aerodynamic center a distance $e$ ahead of the elastic axis. Lift twists the section up, and this adds lift:

$$q_D=\frac{K_\alpha}{S\,e\,C_{L\alpha}}$$

Forward sweep lowers $q_D$, aft sweep raises it.

## Flutter

Bending and torsion couple. As speed grows, their frequencies approach, and one mode takes energy from the flow.

:::lab flutter

```python run file=flutter.py
import numpy as np
# typical section: plunge h (down) and pitch alpha, quasi-steady lift at the quarter chord
m, b, rho = 2.0, 0.10, 1.225                       # kg/m, half chord in m, air
xa, ra2 = 0.2, 0.25                                # offset of the mass center, radius of gyration squared (in b)
a = -0.2                                           # elastic axis, in half chords behind mid-chord
wh, wa = 2*np.pi*4.0, 2*np.pi*8.0                  # uncoupled frequencies
M = m*np.array([[1, xa*b], [xa*b, ra2*b*b]])
Ks = m*np.diag([wh**2, ra2*b*b*wa**2])
def eig(U):
    q, e = 0.5*rho*U*U, (0.5 + a)*b                # e: quarter chord to elastic axis
    CLa = 2*np.pi
    L = q*2*b*CLa
    Ka = np.array([[0, L], [0, -L*e]])             # lift from alpha
    Ca = L/U*np.array([[1, (0.5 - a)*b], [-e, -e*(0.5 - a)*b]])      # lift from motion
    Ca += np.pi*rho*b*b*U*np.array([[0, 1], [0, (0.5 - a)*b]])       # air carried along: damps pitch
    A = np.block([[np.zeros((2, 2)), np.eye(2)], [-np.linalg.solve(M, Ks + Ka), -np.linalg.solve(M, Ca)]])
    return np.linalg.eigvals(A)
Us = np.arange(0.5, 60, 0.05)
g = np.array([eig(U).real.max() for U in Us])
Uf = Us[np.argmax(g > 1e-9)]
lam = eig(Uf); k = lam[np.argmax(lam.real)]
print(f"flutter at {Uf:.1f} m/s, {abs(k.imag)/(2*np.pi):.2f} Hz")
print(f"divergence at {np.sqrt(2*Ks[1, 1]/(rho*2*b*2*np.pi*(0.5 + a)*b)):.1f} m/s")
```

Without the "air carried along" term, pitch damping has the wrong sign, and the model flutters at any speed. That is a classic mistake, and a result of 0.5 m/s should make you look for it.

**Quasi-steady** aerodynamics is a first guess. Real analysis uses **unsteady** aerodynamics: Theodorsen's function $C(k)$ with reduced frequency $k=\omega b/U$, the doublet-lattice method (Nastran SOL 145), or unsteady CFD.

Fixes: move mass forward (lead in the leading edge), raise torsional stiffness, separate the frequencies.

## The $V$–$g$ and p–k methods

Plot damping and frequency of each mode against speed. Flutter is where damping crosses zero. The **p–k** method uses oscillating aerodynamics at the mode's own frequency and iterates. Certification asks for a margin: flutter speed at least 15% above design dive speed for transport aircraft (14 CFR 25.629).

## Supersonic: panel flutter

At high Mach number, **piston theory** gives pressure from the local slope and motion:

$$p-p_\infty=\frac{2q}{\sqrt{M^2-1}}\left(\frac{\partial w}{\partial x}+\frac{1}{U}\frac{\partial w}{\partial t}\right)\quad\text{for large }M$$

A thin skin panel, pinned on two edges, flutters when $\lambda=\dfrac{2qa^3}{\sqrt{M^2-1}\,D}$ passes about **343**:

```python run file=panel.py
import numpy as np
# Galerkin with sine modes: D w'''' + (2q/beta) w' + m w_tt = 0, damping left out
def frequencies(lam, n=8):
    r, s = np.meshgrid(np.arange(1, n + 1), np.arange(1, n + 1), indexing="ij")
    with np.errstate(divide="ignore", invalid="ignore"):
        A = np.where((r + s) % 2 == 1, 4*r*s/(r**2 - s**2), 0.0)
    return np.linalg.eigvals(np.diag((np.arange(1, n + 1)*np.pi)**4) + lam*A)
lam = next(l for l in np.arange(300, 400, 0.1) if abs(frequencies(l).imag).max() > 1e-3)
print(f"critical lambda = {lam:.1f}")
E, nu, t, a, M = 70e9, 0.33, 1.0e-3, 0.3, 3.0
D = E*t**3/12/(1 - nu**2)
q = lam*D*(M*M - 1)**0.5/(2*a**3)
print(f"1 mm aluminum, 0.3 m long, Mach {M:.0f}: flutter at q = {q/1000:.0f} kPa")
```

Compression from **aerodynamic heating** softens the panel and lowers this limit strongly. This matters for hot, thin structures.

## Tools

Nastran SOL 144/145, ZAERO, ASWING, SHARPy (open), NASA's FUN3D with modal structures, SU2's Python FSI wrapper, OpenFOAM with preCICE and CalculiX. Work up from beams and strips to CFD, and compare each level with the last.

:::challenge python Divergence speed
Write `divergence_speed(K, rho, S, e, cla)` in m/s for torsional stiffness `K` (N·m/rad), area `S`, offset `e` and lift slope `cla`. Return `float("inf")` when the aerodynamic center lies on or behind the elastic axis (`e <= 0`).
---start
def divergence_speed(K, rho, S, e, cla):
    ...
---test
U = divergence_speed(50.0, 1.225, 0.2, 0.03, 5.5)
assert abs(0.5*1.225*U**2*0.2*0.03*5.5 - 50) < 1e-9, U
assert divergence_speed(50.0, 1.225, 0.2, -0.01, 5.5) == float("inf")
print(f"{U:.1f} m/s")
---solution
def divergence_speed(K, rho, S, e, cla):
    if e <= 0:
        return float("inf")
    return (2*K/(rho*S*e*cla))**0.5
:::

## Check yourself

??? You double the torsional stiffness of a wing. By what factor does the divergence **speed** rise?
= 1.414 ~ 1%
! $q_D\propto K_\alpha$ and $q\propto U^2$.

??? Skin thickness goes from 1.0 to 1.3 mm. By what factor does the critical dynamic pressure for panel flutter rise?
= 2.197 ~ 1%
! $D\propto t^3$.

??? Which Nastran solution number is flutter?
= 145 ~ 0
! 144 is static aeroelasticity.

??? $\omega=60$ rad/s, half chord 0.15 m, $U=90$ m/s. What is the reduced frequency $k=\omega b/U$?
= 0.1 ~ 1%
! Above about 0.05, unsteady effects matter.

??? Why does adding weight **ahead** of the elastic axis raise the flutter speed?
& It moves the center of mass forward, which reduces the inertial coupling between bending and torsion. When the wing plunges, the mass no longer twists it nose-up in the phase that lets the lift feed energy into the motion, so the two modes couple only at a higher speed.
+ Moves the mass center toward or ahead of the elastic axis
+ Reduces inertial coupling of bending and torsion
