---
title: Physics and machine learning
blurb: Reduced-order models, POD, DMD, sparse regression, PINNs, neural operators and turbulence closures.
mins: 45
---
## Use what you know

| Method | Idea |
|---|---|
| **POD** | the best few shapes that represent snapshots |
| **DMD** | shapes, each with one frequency and growth rate |
| **SINDy** | find a short ODE from data |
| **PINN** | network trained to satisfy the PDE |
| **DeepONet, FNO** | learn the map from input field to solution |
| **Closure learning** | correct a turbulence model with data |

## POD

Put snapshots in columns, subtract the mean, take the SVD: $X=U\Sigma V^T$. Columns of $U$ are modes, and $\sigma_i^2$ is their energy.

## DMD

Find $A$ with $x_{k+1}\approx Ax_k$, in the space of the first $r$ modes. Its eigenvalues give frequency and growth.

```python run fig file=dmd.py
import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(2)
x = np.linspace(0, 10, 200); dt = 0.05; t = np.arange(100)*dt
# two travelling waves: 1.5 Hz growing, 4 Hz decaying, with noise
X = (np.real(np.exp(1j*(2*x[:, None] - 2*np.pi*1.5*t) + 0.2*t))*np.exp(-(x[:, None] - 6)**2/8)
     + 0.6*np.real(np.exp(1j*(5*x[:, None] - 2*np.pi*4*t) - 0.3*t))*np.exp(-(x[:, None] - 3)**2/3)
     + 0.01*rng.normal(size=(200, 100)))
U, s, Vt = np.linalg.svd(X[:, :-1], full_matrices=False)
print("energy in the first modes:", (s[:6]**2/np.sum(s**2)).round(4))
r = 4
A = U[:, :r].T @ X[:, 1:] @ Vt[:r].T/s[:r]               # the dynamics in four numbers
lam = np.log(np.linalg.eigvals(A).astype(complex))/dt
for l in sorted(lam, key=lambda z: z.imag):
    if l.imag > 0: print(f"frequency {l.imag/(2*np.pi):.3f} Hz, growth {l.real:+.3f} 1/s")
plt.plot(x, U[:, :4]); plt.xlabel("x"); plt.title("first four POD modes"); plt.show()
```

DMD recovers both frequencies and growth rates from the pictures alone. The same works on schlieren movies.

## SINDy

```python run
import numpy as np
from scipy.integrate import solve_ivp
f = lambda t, z: [10*(z[1] - z[0]), z[0]*(28 - z[2]) - z[1], z[0]*z[1] - 8/3*z[2]]
t = np.arange(0, 20, 0.002)
Z = solve_ivp(f, (0, 20), [1, 1, 20], t_eval=t, rtol=1e-9, atol=1e-9).y.T
dZ = np.gradient(Z, t, axis=0)
x, y, z = Z.T
names = ["1", "x", "y", "z", "xx", "xy", "xz", "yy", "yz", "zz"]
L = np.c_[np.ones_like(x), x, y, z, x*x, x*y, x*z, y*y, y*z, z*z]
C = np.linalg.lstsq(L, dZ, rcond=None)[0]
for _ in range(10):                                       # drop small terms, fit again
    C[abs(C) < 0.1] = 0
    for j in range(3):
        k = C[:, j] != 0
        C[k, j] = np.linalg.lstsq(L[:, k], dZ[:, j], rcond=None)[0]
for j, n in enumerate("xyz"):
    print(f"d{n}/dt =", " ".join(f"{c:+.3f} {m}" for c, m in zip(C[:, j], names) if c))
```

It found the Lorenz equations.

## PINNs

Loss = data misfit + PDE residual at random points + boundary misfit. Derivatives come from automatic differentiation.

- Strong for **inverse** problems: unknown parameters, sparse data.
- Weak as a plain solver: usually much slower and less accurate than a finite-volume code, and bad at shocks.

## Reading ML papers in CFD

1. Is the baseline a **good** classical solver at the **same accuracy**?
2. Is the training cost counted?
3. Are test cases really different from training cases?
4. Are conservation and boundary conditions satisfied?
5. Is code available?

> [!aero]
> Useful here: surrogates for heating over a trajectory, N-factor databases by network, denoising of schlieren, and data-driven corrections for shock–boundary-layer interaction. Data for training are few, so physics must carry most of the load.

:::challenge python How many modes?
Write `modes_for(X, energy)`: the smallest number of POD modes that keep at least the fraction `energy` of $\sum\sigma_i^2$, after subtracting the mean of each row.
---start
import numpy as np

def modes_for(X, energy):
    ...
---test
rng = np.random.default_rng(0)
Q, _ = np.linalg.qr(rng.normal(size=(50, 3))); t = np.linspace(0, 2*np.pi, 41)[:-1]
X = Q @ np.array([10*np.sin(t), 3*np.cos(t), 1*np.sin(2*t)]) + 7
assert modes_for(X, 0.90) == 1 and modes_for(X, 0.95) == 2 and modes_for(X, 0.9999) == 3
print("mode counts are right")
---solution
import numpy as np

def modes_for(X, energy):
    s = np.linalg.svd(X - X.mean(1, keepdims=True), compute_uv=False)
    c = np.cumsum(s**2)/np.sum(s**2)
    return int(np.searchsorted(c, energy) + 1)
:::

## Check yourself

??? In NumPy, write the economy-size SVD of `X` into `U, s, Vt`.
~ U, s, Vt = np.linalg.svd(X, full_matrices=False)
! Without `full_matrices=False`, `U` may fill your memory.

??? In MATLAB, the same.
~ [U, S, V] = svd(X, 'econ')
~ [U,S,V] = svd(X,'econ')
~ [U, S, V] = svd(X, "econ")
! MATLAB returns `V`, not its transpose.

??? A DMD eigenvalue of the discrete map is $\lambda=0.95$ (real) with $\Delta t=0.01$ s. What is the growth rate in 1/s?
= -5.13 ~ 1%
! $\ln\lambda/\Delta t$.

??? What does each DMD mode have that a POD mode does not?
* One frequency and growth rate
- Orthogonality to all other modes
- The largest energy
! POD modes are orthogonal and mix frequencies.

??? A paper claims that a network solves a flow "1000 times faster than CFD". What do you ask?
& Against which solver, on which mesh and at what error? A coarse classical run of equal accuracy may be just as fast. Does the time include making training data and training? Does it work for shapes, Mach and Reynolds numbers outside the training set, and does it conserve mass and give right wall values such as heating?
+ Fair baseline at equal accuracy
+ Cost of data and training
+ Generalization or conservation
