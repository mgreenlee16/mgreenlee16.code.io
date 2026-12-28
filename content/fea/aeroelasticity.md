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

Two methods for the same wing section. The first uses lift from the angle alone. The second uses **Theodorsen's function** $C(k)$, which gives the weaker, delayed lift of an oscillating section, with reduced frequency $k=\omega b/U$:

```python run file=flutter.py
import numpy as np
from scipy.special import hankel2

# typical section, lengths in half chords b, time in 1/wa. mu = m/(pi rho b^2)
mu, r2, xa, a, s = 20, 0.24, 0.1, -0.2, 0.4       # s = wh/wa
M = np.array([[1, xa], [xa, r2]])
K = np.diag([s*s, r2])

def steady(V):
    """Lift from the angle only, no lag, no damping."""
    A = 2*V*V/mu*np.array([[0, 1], [0, -(0.5 + a)]])
    return np.sqrt(np.linalg.eigvals(-np.linalg.solve(M, K + A)).astype(complex))

def theodorsen(k):
    h0, h1 = hankel2(0, k), hankel2(1, k)
    return h1/(h1 + 1j*h0)

def pk(V, w, tol=1e-10):
    """p-k method: follow one mode that starts near frequency w."""
    p = 1j*w
    for _ in range(200):
        C = theodorsen(max(abs(p.imag)/V, 1e-4))
        Ma = 1/mu*np.array([[1, -a], [-a, 1/8 + a*a]])
        Ca = V/mu*(np.array([[0, 1], [0, 0.5 - a]]) + 2*C*np.array([[1, 0.5 - a], [-(0.5 + a), -(0.5 + a)*(0.5 - a)]]))
        Ka = 2*V*V*C/mu*np.array([[0, 1], [0, -(0.5 + a)]])
        S = np.block([[np.zeros((2, 2)), np.eye(2)], [-np.linalg.solve(M + Ma, K + Ka), -np.linalg.solve(M + Ma, Ca)]])
        e = np.linalg.eigvals(S)
        new = e[np.argmin(abs(e - p))]
        if abs(new - p) < tol: break
        p = 0.5*(p + new)
    return new

V1 = next(V for V in np.arange(0.5, 4, 0.001) if abs(steady(V).real).max() > 1e-6)
print(f"steady flow: frequencies meet at U/(b wa) = {V1:.3f}")
modes = [0.4, 1.0]
for V in np.arange(0.5, 4, 0.004):
    modes = [pk(V, m.imag if isinstance(m, complex) else m) for m in modes]
    if max(m.real for m in modes) > 0: break
w = max(modes, key=lambda m: m.real)
print(f"p-k with Theodorsen: U/(b wa) = {V:.3f}, w/wa = {w.imag:.3f}, k = {w.imag/V:.3f}")
b, fa = 0.10, 8.0
print(f"with b = {b} m and torsion at {fa} Hz: flutter at {V*b*2*np.pi*fa:.1f} m/s, {w.imag*fa:.1f} Hz")
print(f"divergence at U/(b wa) = {np.sqrt(mu*r2/(1 + 2*a)):.3f}")
```

The steady-flow value 1.843 is the one Hodges and Pierce's textbook gives for this section.

> [!warn]
> Do not mix the two halfway. If you add lift from the motion but leave out the lag, $C(k)=1$, the pitch mode gets false negative damping, and this wing seems to flutter at any speed. A flutter speed of almost zero should send you back to the model.

For whole wings use the doublet-lattice method (Nastran SOL 145) or unsteady CFD.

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

Nastran's SOL 144 and 145 (see its [Getting Started Guide](https://documentation-be.hexagon.com/bundle/MSC_Nastran_2021.1_Getting_Started_Guide/raw/resource/enus/MSC_Nastran_2021.1_Getting_Started_Guide.pdf)), the open [SHARPy](https://github.com/ImperialCollegeLondon/sharpy), and OpenFOAM with [preCICE](https://precice.org/) and CalculiX. Work up from beams and strips to CFD, and compare each level with the last.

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
