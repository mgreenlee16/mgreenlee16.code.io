---
title: Spectral and high-order methods
blurb: Fourier and Chebyshev differentiation, eigenvalue problems for stability, and discontinuous Galerkin.
mins: 40
---
## Exponential accuracy

A finite difference uses a few neighbors. A **spectral** method uses every point. For smooth functions the error falls faster than any power of $h$.

```python run
import numpy as np
f = lambda x: np.exp(np.sin(x)); df = lambda x: np.cos(x)*f(x)
for n in (8, 16, 32):
    x = 2*np.pi*np.arange(n)/n; h = x[1]; u = f(x)
    k = np.fft.fftfreq(n, 1/n); k[n//2] = 0
    sp = np.fft.ifft(1j*k*np.fft.fft(u)).real
    fd = (np.roll(u, -1) - np.roll(u, 1))/(2*h)
    print(f"{n:3d} points: second order {np.abs(fd - df(x)).max():.0e}, Fourier {np.abs(sp - df(x)).max():.0e}")
```

Fourier methods need **periodic** functions. Multiplying two fields creates new waves that wrap around to wrong wavenumbers (**aliasing**). The **2/3 rule** removes the top third of the spectrum before each product.

## Chebyshev

For walls, use Chebyshev points and a differentiation matrix:

```python run
import numpy as np

def cheb(N):
    x = np.cos(np.pi*np.arange(N + 1)/N)
    c = np.r_[2, np.ones(N - 1), 2]*(-1)**np.arange(N + 1)
    X = x[:, None] - x
    D = np.outer(c, 1/c)/(X + np.eye(N + 1))
    return D - np.diag(D.sum(1)), x

for N in (8, 16, 24):
    D, x = cheb(N)
    print(N, f"{np.abs(D @ np.exp(np.sin(3*x)) - 3*np.cos(3*x)*np.exp(np.sin(3*x))).max():.0e}")
```

`D @ D` is the second derivative. Boundary conditions replace the first and last rows.

## Hydrodynamic stability

This is the classic use. Small disturbances $v(y)e^{i\alpha(x-ct)}$ of a shear flow $U(y)$ obey the Orr–Sommerfeld equation

$$(U-c)(v''-\alpha^2v)-U''v=\frac{1}{i\alpha Re}\left(v''''-2\alpha^2v''+\alpha^4v\right)$$

It is an eigenvalue problem for $c$: the flow is unstable if any $c_i>0$. For the channel $U=1-y^2$ at $Re=10{,}000$ and $\alpha=1$, Orszag found $c=0.23752649+0.00373967i$ in 1971.

```python run
import numpy as np
from scipy.linalg import eig

def cheb(N):
    x = np.cos(np.pi*np.arange(N + 1)/N)
    c = np.r_[2, np.ones(N - 1), 2]*(-1)**np.arange(N + 1)
    D = np.outer(c, 1/c)/(x[:, None] - x + np.eye(N + 1))
    return D - np.diag(D.sum(1)), x

def orr_sommerfeld(Re, a, N=100):
    D, y = cheb(N)
    I = np.eye(N + 1); D2 = D @ D; D4 = D2 @ D2
    U = np.diag(1 - y**2)
    L = D2 - a**2*I
    A = U @ L + 2*I - (D4 - 2*a**2*D2 + a**4*I)/(1j*a*Re)
    B = L.astype(complex)
    for row, bc in ((0, I[0]), (N, I[N]), (1, D[0]), (N - 1, D[N])):   # v = v' = 0
        A[row] = -200j*bc; B[row] = bc                                # push them far away
    c = eig(A, B, right=False)
    return c[np.argmax(c.imag)]

c = orr_sommerfeld(1e4, 1.0)
print(f"c = {c.real:.6f} + {c.imag:.6f}i")
```

> [!aero]
> Compressible linear stability solvers do the same with five coupled equations and find the **first** and **second (Mack) mode**. PSE then marches the disturbance downstream to give $N$ factors. See [Stability and transition](@hypersonics/stability-transition).

## Discontinuous Galerkin and flux reconstruction

These keep a polynomial of degree $p$ in each cell and join cells through Riemann fluxes. They are of order $p+1$ on unstructured meshes, compact, and suit GPUs. Codes: PyFR, Nektar++, deal.II, Trixi.jl, NekRS (spectral elements).

The difficulty is shocks. A polynomial oscillates at a jump, so they need artificial viscosity, limiters or a switch to finite volume in shocked cells. They also want smaller steps, roughly CFL $\propto1/p^2$.

:::challenge python Dealiased product
Write `product(uh, vh)`: given the FFTs (NumPy order, even `n`) of two periodic functions, set all modes with $|k|\ge n/3$ to zero in both, multiply in physical space, and return the FFT of the product with the same modes set to zero.
---start
import numpy as np

def product(uh, vh):
    n = len(uh)
    k = np.fft.fftfreq(n, 1/n)
    ...
---test
n = 32; x = 2*np.pi*np.arange(n)/n
F = np.fft.fft
w = product(F(np.sin(3*x)), F(np.cos(4*x)))
assert w is not None and np.allclose(np.fft.ifft(w).real, np.sin(3*x)*np.cos(4*x))
w = product(F(np.sin(10*x)), F(np.sin(10*x)))
assert np.allclose(np.fft.ifft(w).real, 0.5), "mode 20 cannot be represented and must not alias"
print("no aliasing")
---solution
import numpy as np

def product(uh, vh):
    n = len(uh)
    k = np.fft.fftfreq(n, 1/n)
    keep = np.abs(k) < n/3
    w = np.fft.ifft(uh*keep)*np.fft.ifft(vh*keep)
    return np.fft.fft(w)*keep
:::

## Check yourself

??? In Fourier space, by what do you multiply $\hat u_k$ to get the first derivative? Write it in Python with the array `k`.
~ 1j*k
~ 1j * k
! The second derivative is `-k**2`.

??? A DG scheme with $p = 3$ is of what order for smooth flow?
= 4 ~ 0
! $p + 1$.

??? For the channel flow above, the growth rate is $\alpha c_i$. How long, in units of half-height over center speed, does it take the disturbance to grow by a factor $e$?
= 267.4 ~ 1%
! $1/0.00374$.

??? Why do the boundary rows in the stability code get the factor `-200j`?
- To speed up the eigenvalue solver
* To move the false eigenvalues created by the boundary conditions far from the physical ones
- To satisfy the no-slip condition more exactly
! They end up at $c=-200i$, strongly damped, where they cannot be mistaken for a mode.

??? Why are spectral methods rarely used for flow with shocks?
& Their accuracy depends on smoothness. A shock is a jump, so the global polynomials or Fourier series oscillate everywhere (Gibbs phenomenon) and convergence drops to first order. Practical codes fit the shock as a boundary, add artificial viscosity, or switch to finite volume or WENO near it.
+ High accuracy needs smooth solutions
+ Jumps cause Gibbs oscillations
+ One cure: shock fitting, artificial viscosity or a hybrid scheme
