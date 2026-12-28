---
title: Stability and transition
blurb: First and second modes, N factors, and a working compressible stability solver in 60 lines.
mins: 60
---
## Paths to turbulence

Freestream disturbances enter the boundary layer (**receptivity**), waves grow (**linear growth**), become large, interact and break down. In quiet flow over a smooth sharp cone, linear growth covers most of the length. It can be computed.

| Mode | Waves | Matters |
|---|---|---|
| First mode | oblique, viscous-inflectional, tens of kHz | $M<4$, hot walls. Damped by cooling |
| **Second (Mack) mode** | 2-D acoustic waves trapped below the relative sonic line, 100 kHz to 1 MHz | $M>4$. **Amplified** by cooling |
| Crossflow | swept or at angle of attack | 3-D bodies |
| Görtler | concave walls, flares | compression surfaces |
| Entropy layer | blunt cones | large bluntness |

The second mode's wavelength is about 2 to 2.5 times the boundary-layer thickness, so its frequency is roughly

$$f\approx0.35\text{ to }0.45\,\frac{u_e}{\delta}$$

It follows $\delta$: any change of wall temperature, which changes $\delta$, moves the peak.

## The $e^N$ method

$$N(f,x)=\int_{x_0}^{x}-\alpha_i(f,x')\,dx',\qquad\text{transition where }\max_fN=N_{tr}$$

$N_{tr}$ is about 8 to 11 in quiet tunnels and flight, and 5 to 6 or so in conventional noisy tunnels.

- **LST**: local eigenvalue problem, parallel flow.
- **PSE**: parabolized stability equations. March downstream, with history and non-parallel effects. PSE-Chem and LASTRAC do this: see [the code landscape](@hypersonics/code-landscape).
- **DNS, resolvent, input–output**: everything else, at a cost.

## A compressible LST solver

Disturbances $\hat q(y)e^{i(\alpha x-\omega t)}$ on a parallel mean flow. Real $\alpha$ is given, and the complex eigenvalue is $\omega$. If $\omega_i>0$, the wave grows.

```python run file=lst.py
import numpy as np
from scipy.integrate import solve_bvp
from scipy.interpolate import CubicSpline
from scipy.linalg import eig

g, Pr = 1.4, 0.70

def mean_flow(M, Te, Tw=None, eta_max=8):
    s = 110.4/Te
    mu = lambda T: T**1.5*(1 + s)/(T + s)
    e = np.linspace(0, eta_max, 201)
    q = np.array([e - 1 + np.exp(-e), 1 - np.exp(-e), 0.5*np.exp(-e), 1 + 0*e, 0*e])
    for m in np.linspace(0, M, 2 + int(M)):
        def rhs(e, q):
            f, u, a, T, b = q
            C = mu(np.maximum(T, 0.05))/np.maximum(T, 0.05)
            return np.array([u, a/C, -f*a/C, b*Pr/C, -f*b*Pr/C - (g - 1)*m*m*a*a/C])
        wall = 1 if Tw is None else 1 + (Tw - 1)*m/M
        bc = lambda l, r: np.array([l[0], l[1], r[1] - 1, r[3] - 1, l[4] if Tw is None else l[3] - wall])
        sol = solve_bvp(rhs, bc, e, q, tol=1e-8 if m == M else 1e-3, max_nodes=20000)
        e, q = sol.x, sol.y
    e = np.linspace(0, eta_max, 4001); q = sol.sol(e)
    y = np.sqrt(2)*np.r_[0, np.cumsum(0.5*(q[3][1:] + q[3][:-1])*np.diff(e))]
    return y, q[1], q[3], mu

def cheb(N):
    x = np.cos(np.pi*np.arange(N + 1)/N)
    c = np.r_[2, np.ones(N - 1), 2]*(-1)**np.arange(N + 1)
    D = np.outer(c, 1/c)/(x[:, None] - x + np.eye(N + 1))
    return D - np.diag(D.sum(1)), x

def temporal(M, flow, R, al, N=100):
    """Eigenvalues omega for real wavenumber al. Lengths in sqrt(nu x/u), R = sqrt(Re_x)."""
    ym, um, tm, muf = flow
    yi = np.interp(0.99, um, ym); ymax = 9*yi                     # half of the points inside the layer
    D, x = cheb(N)
    a = yi*ymax/(ymax - 2*yi); b = 1 + 2*a/ymax
    y = a*(1 + x)/(b - x)
    D = np.diag((b - x)**2/(a*(1 + b))) @ D
    yc = np.minimum(y, ym[-1])
    U, T = CubicSpline(ym, um)(yc), CubicSpline(ym, tm)(yc)
    Uy, Ty, r = D @ U, D @ T, 1/T
    mu = muf(T); dmu = (muf(T*1.000001) - muf(T*0.999999))/(2e-6*T)
    d, I, Z = np.diag, np.eye(N + 1), np.zeros((N + 1, N + 1))
    ia, k, adv = 1j*al, (g - 1)*M*M, d(1j*al*r*U)
    # rows: x momentum, y momentum, energy, continuity.  columns: u, v, T, p.  rho' = g M^2 p/T - T'/T^2
    A = np.block([
        [adv - (D @ d(mu) @ D - d(4/3*al**2*mu))/R, d(r*Uy) - (ia*D @ d(mu) - 2/3*ia*d(mu) @ D)/R,
         -D @ d(dmu*Uy)/R, ia*I],
        [-(ia*d(mu) @ D - 2/3*ia*D @ d(mu))/R, adv - (4/3*D @ d(mu) @ D - al**2*d(mu))/R,
         -ia*d(dmu*Uy)/R, D],
        [-2*k/R*d(mu*Uy) @ D, d(r*Ty) - 2*k/R*ia*d(mu*Uy),
         adv - (D @ d(mu) @ D + D @ d(dmu*Ty) - al**2*d(mu))/(R*Pr) - k/R*d(dmu*Uy**2), -ia*k*d(U)],
        [ia*d(r), d(r) @ D + d(D @ r), -ia*d(U*r**2), ia*g*M*M*d(U*r)]])
    B = 1j*np.block([[d(r), Z, Z, Z], [Z, d(r), Z, Z], [Z, Z, d(r), -k*I], [Z, Z, -d(r**2), g*M*M*d(r)]])
    for v in range(3):                                             # u' = v' = T' = 0 at wall and far away
        for j in (v*(N + 1), v*(N + 1) + N):
            A[j] = B[j] = 0
            A[j, j], B[j, j] = 1, -0.005j
    w = eig(A, B, right=False)
    w = w[np.isfinite(w)]
    c = w.real/al
    w = w[(c > 0.2) & (c < 0.999) & (abs(w.imag) < 0.05*al)]       # discrete modes only
    return w[np.argmax(w.imag)]

w = temporal(0.5, mean_flow(0.5, 264.55), 2000, 0.1)
print(f"Mach 0.5 check: {w.real:.6f} {w.imag:+.7f}i   Malik (1990): 0.029082 +0.0022441i")

for Tw in (None, 300/52.4):
    flow = mean_flow(6, 52.4, Tw)
    delta = np.interp(0.99, flow[1], flow[0])
    print("adiabatic wall" if Tw is None else "wall at 300 K ", f"delta99 = {delta:.1f}")
    for ad in (2.0, 2.3, 2.6, 2.9):
        w = temporal(6, flow, 2000, ad/delta)
        print(f"   wavelength/delta {2*np.pi/ad:.2f}  f delta/ue {w.real*delta/(2*np.pi):.3f}  growth {w.imag:+.5f}")
```

The first line agrees with the published eigenvalue to better than 0.1%, on a grid small enough to run in seconds. At Mach 6, compare the two walls: the colder wall has a thinner layer and stronger growth.

> [!warn]
> This is a teaching tool: 2-D waves, parallel flow, temporal growth, Sutherland's law below its range. For research use a checked code and report its settings. Divide $\omega_i$ by the group speed to estimate spatial growth.

## Good base flows

Stability is far more sensitive than drag. Before you hand a CFD solution to LST or PSE:

- 200 or more points across the layer, smooth spacing, smooth second derivatives.
- No limiter activity inside the layer. The shock is far from it, or well aligned.
- Compare with a [similarity profile](@hypersonics/similarity-profiles).
- Two meshes: $N$ should change by less than 0.1 or 0.2.

> [!lab]
> Compare predicted peak frequency with PCB or focused schlieren spectra first, amplitude later. If the frequency is off, the boundary-layer thickness is off: check wall temperature, unit Reynolds number and angle of attack.

:::challenge python N factor
Given stations `x` and growth rates `ai` (negative means growth) for one frequency, write `n_factor(x, ai)`: the array of $N(x)=\int-\alpha_i\,dx$ by the trapezoidal rule, starting from the first unstable station. $N$ is 0 before it and never drops below 0 there.
---start
import numpy as np

def n_factor(x, ai):
    ...
---test
x = np.linspace(0, 1, 101)
ai = np.where(x < 0.3, 5.0, -20.0)
N = n_factor(x, ai)
assert N is not None and N[0] == 0 and N[29] == 0
assert abs(N[-1] - 20*0.7) < 0.2, N[-1]
assert np.all(np.diff(N) >= 0)
print("N at the end:", N[-1].round(2))
---solution
import numpy as np

def n_factor(x, ai):
    N = np.zeros(len(x))
    unstable = np.flatnonzero(ai < 0)
    if len(unstable) == 0:
        return N
    for i in range(unstable[0] + 1, len(x)):
        N[i] = N[i-1] - 0.5*(ai[i] + ai[i-1])*(x[i] - x[i-1])
    return N
:::

## Check yourself

??? $u_e=870$ m/s, $\delta=1.6$ mm. Estimate the second-mode frequency with $f=0.45u_e/\delta$, in kHz.
= 245 ~ 2% kHz
! Your sensor needs a bandwidth well above that.

??? A wave has $N=7$. By what factor has its amplitude grown since it became unstable?
= 1097 ~ 1%
! $e^7$.

??? Wall cooling makes the boundary layer 15% thinner. By how many percent does the second-mode frequency rise, about?
= 17.6 ~ 3% %
! $1/0.85$.

??? Wall cooling at Mach 6 does what?
* Damps the first mode and amplifies the second
- Damps both
- Amplifies both
! It is a central reason why the wall temperature ratio must be reported.

??? What does PSE stand for?
~ parabolized stability equations
~ parabolised stability equations
~ parabolized stability equation
! They include the downstream change of the mean flow and mode shape.

??? With `scipy.linalg`, write the call that gives only the eigenvalues `w` of $Aq=\omega Bq$.
~ w = eig(A, B, right=False)
~ w = eigvals(A, B)
~ w = scipy.linalg.eig(A, B, right=False)
~ w = scipy.linalg.eigvals(A, B)
! `eig(A, B)` returns eigenvalues and vectors.

??? A colleague gets $N_{tr}=5.5$ in one tunnel and 10 in another for the same cone, Mach and Reynolds number. Which is right?
& Both can be. The $N$ factor at transition contains the effect of the initial disturbances. A noisy tunnel radiates sound from turbulent nozzle-wall boundary layers, so waves start larger and need less growth. A quiet tunnel has far lower levels, closer to flight, so transition comes at a higher $N$.
+ $N$ depends on the disturbance environment
+ Noisy tunnel: larger initial amplitude, lower $N$
+ Quiet tunnel is closer to flight
