---
title: Vibration and dynamics
blurb: Natural frequencies, mass matrices, damping, frequency response and time integration.
mins: 45
---
## Free vibration

$$M\ddot u+C\dot u+Ku=f(t)$$

Without damping and load, $u=\phi\,e^{i\omega t}$ gives the eigenvalue problem $K\phi=\omega^2M\phi$.

The consistent mass matrix of a beam element:

$$m_e=\frac{\rho AL}{420}\begin{bmatrix}156&22L&54&-13L\\22L&4L^2&13L&-3L^2\\54&13L&156&-22L\\-13L&-3L^2&-22L&4L^2\end{bmatrix}$$

```python run file=modes.py
import numpy as np
from scipy.linalg import eigh

def beam_modes(n, L, EI, rhoA, k=3):
    l = L/n; N = 2*(n + 1)
    K, M = np.zeros((N, N)), np.zeros((N, N))
    ke = EI/l**3*np.array([[12, 6*l, -12, 6*l], [6*l, 4*l*l, -6*l, 2*l*l], [-12, -6*l, 12, -6*l], [6*l, 2*l*l, -6*l, 4*l*l]])
    me = rhoA*l/420*np.array([[156, 22*l, 54, -13*l], [22*l, 4*l*l, 13*l, -3*l*l], [54, 13*l, 156, -22*l], [-13*l, -3*l*l, -22*l, 4*l*l]])
    for e in range(n):
        d = slice(2*e, 2*e + 4); K[d, d] += ke; M[d, d] += me
    w2, phi = eigh(K[2:, 2:], M[2:, 2:])                      # clamped at the first node
    return np.sqrt(w2[:k])/(2*np.pi), phi[:, :k]

E, rho, b, h = 70e9, 2700.0, 0.05, 0.1
for n in (1, 2, 4, 8):
    print(n, beam_modes(n, 1.0, E*b*h**3/12, rho*b*h, min(3, 2*n))[0].round(2))
```

The same cantilever with 40 bricks in CalculiX: the first mode in this plane is **82.05 Hz**, against 82.25 from beam theory. The second is 492 Hz against 515. Short waves feel shear and rotary inertia, which Euler–Bernoulli leaves out.

:::lab beam

- Frequencies converge from **above** with consistent mass. **Lumped** mass makes $M$ diagonal, which explicit codes need.
- Six modes near 0 Hz mean the part is free to move, as it should be for a free–free test.
- Units decide everything: a wrong density gives wrong frequencies and correct-looking shapes.

## Response

Modes separate the equations. Each behaves like one mass on a spring:

$$\ddot q_i+2\zeta_i\omega_i\dot q_i+\omega_i^2q_i=\phi_i^Tf$$

- Damping $\zeta$: 0.5–1% for welded metal, 2–5% for bolted structures. Measure it.
- **Rayleigh damping** $C=\alpha M+\beta K$ gives $\zeta_i=\frac{\alpha}{2\omega_i}+\frac{\beta\omega_i}{2}$.
- At resonance the amplitude is $1/(2\zeta)$ times the static one.
- **Harmonic** analysis for sine tests, **random** (PSD) analysis for launch loads, **transient** for impacts.

## Time integration

| Method | Type | Limit |
|---|---|---|
| Newmark, $\beta=\frac14,\gamma=\frac12$ | implicit | accuracy only: about 20 steps per period |
| HHT-$\alpha$, generalized-$\alpha$ | implicit | damps useless high modes |
| Central difference | explicit | $\Delta t\le2/\omega_{max}\approx h/c$ |

```python run
import numpy as np
def newmark(M, C, K, f, u, v, dt, n):
    """Average acceleration. f(t) returns the load vector."""
    a = np.linalg.solve(M, f(0) - C @ v - K @ u); out = [u.copy()]
    S = M + dt/2*C + dt*dt/4*K
    for i in range(1, n + 1):
        up, vp = u + dt*v + dt*dt/4*a, v + dt/2*a
        a = np.linalg.solve(S, f(i*dt) - C @ vp - K @ up)
        u, v = up + dt*dt/4*a, vp + dt/2*a
        out.append(u.copy())
    return np.array(out)
w, z = 2*np.pi*5, 0.02
one = np.eye(1)
u = newmark(one, 2*z*w*one, w*w*one, lambda t: np.array([w*w]), np.zeros(1), np.zeros(1), 0.002, 1000)[:, 0]
print("peak after a sudden unit load", u.max().round(3), " theory", round(1 + np.exp(-np.pi*z/np.sqrt(1 - z*z)), 3))
```

A sudden load gives almost **twice** the static deflection.

> [!lab]
> Compare with a tap test: hang the part on soft cords, hit it with an instrumented hammer, and find peaks in the accelerometer spectrum. Compare shapes too, with the modal assurance criterion $MAC=\frac{|\phi_a^T\phi_b|^2}{(\phi_a^T\phi_a)(\phi_b^T\phi_b)}$.

:::challenge python Modal assurance criterion
Write `mac(A, B)` for matrices whose columns are mode shapes: the matrix with $MAC_{ij}$ between column i of `A` and column j of `B`.
---start
import numpy as np

def mac(A, B):
    ...
---test
A = np.array([[1., 1], [2, -1], [3, 0.5]])
m = mac(A, np.c_[-2*A[:, 0], A[:, 1]])
assert m is not None and m.shape == (2, 2) and np.allclose(np.diag(m), 1), "sign and scale must not matter"
assert abs(m[0, 1] - 0.25/(14*2.25)) < 1e-12
print(m.round(3))
---solution
import numpy as np

def mac(A, B):
    return (A.T @ B)**2/np.outer((A*A).sum(0), (B*B).sum(0))
:::

## Check yourself

??? A single mass of 2 kg on a spring of 20,000 N/m. What is its natural frequency in Hz?
= 15.92 ~ 1% Hz
! $\sqrt{k/m}/2\pi$.

??? $\zeta=0.02$. By what factor does resonance amplify the static response?
= 25 ~ 1%
! $1/(2\zeta)$.

??? With SciPy, write the call that solves $K\phi=\lambda M\phi$ for symmetric `K`, `M` into `w2, phi`.
~ w2, phi = eigh(K, M)
~ w2, phi = scipy.linalg.eigh(K, M)
~ w2, phi = linalg.eigh(K, M)
! For large sparse matrices: `eigsh(K, k=10, M=M, sigma=0)`.

??? Aluminum has a wave speed near 5,100 m/s. The smallest element is 1 mm. What is the largest explicit time step, about, in seconds?
= 1.96e-7 ~ 2% s
! $h/c$.

??? A beam's length doubles with the same section. By what factor do bending frequencies change?
= 0.25 ~ 0
! $f\propto1/L^2$.

??? Your model's first frequency is 20% above the tap test. Give two likely causes.
& The boundary conditions are too stiff: a clamp in the model is really a flexible bolted joint. Missing mass, such as sensors, paint, fasteners or cables, also lowers the measured value. Also check material data, thickness, and element locking on a coarse mesh.
+ Support or joint too stiff in the model
+ Missing mass, wrong material data or locking
