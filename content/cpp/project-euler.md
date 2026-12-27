---
title: "Project: a 1-D Euler solver in C++"
blurb: Build a finite-volume compressible solver with an HLLC flux and check it on Sod's shock tube.
mins: 80
---
## The plan

The 1-D Euler equations are

$$\frac{\partial}{\partial t}\begin{bmatrix}\rho\\ \rho u\\ E\end{bmatrix} + \frac{\partial}{\partial x}\begin{bmatrix}\rho u\\ \rho u^2+p\\ (E+p)u\end{bmatrix} = 0, \qquad p = (\gamma-1)\left(E-\tfrac12\rho u^2\right)$$

Each cell stores averages. In one step, each face passes a flux $F$ from one cell to the next:

$$U_i^{n+1} = U_i^n - \frac{\Delta t}{\Delta x}\left(F_{i+1/2}-F_{i-1/2}\right)$$

The pieces are: types for the state, conversion between primitive and conserved variables, slopes with a limiter, a Riemann solver, a time step, and output. The theory is in [The Euler equations and Riemann solvers](@cfd/euler-riemann).

## The code

```cpp run
#include <algorithm>
#include <array>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <vector>

constexpr double g = 1.4;
using State = std::array<double, 3>;              // rho, u, p   or   rho, rho u, E

State cons(const State& w) { return {w[0], w[0] * w[1], w[2] / (g - 1) + 0.5 * w[0] * w[1] * w[1]}; }
State prim(const State& q)
{
    double u = q[1] / q[0];
    return {q[0], u, (g - 1) * (q[2] - 0.5 * q[0] * u * u)};
}
State flux(const State& w)
{
    double E = w[2] / (g - 1) + 0.5 * w[0] * w[1] * w[1];
    return {w[0] * w[1], w[0] * w[1] * w[1] + w[2], (E + w[2]) * w[1]};
}

State hllc(const State& L, const State& R)
{
    double aL = std::sqrt(g * L[2] / L[0]), aR = std::sqrt(g * R[2] / R[0]);
    double sL = std::min(L[1] - aL, R[1] - aR), sR = std::max(L[1] + aL, R[1] + aR);
    if (sL >= 0) return flux(L);
    if (sR <= 0) return flux(R);
    double sM = (R[2] - L[2] + L[0] * L[1] * (sL - L[1]) - R[0] * R[1] * (sR - R[1]))
              / (L[0] * (sL - L[1]) - R[0] * (sR - R[1]));
    const State& W = sM >= 0 ? L : R;
    double s = sM >= 0 ? sL : sR;
    State q = cons(W), f = flux(W);
    double c = W[0] * (s - W[1]) / (s - sM);
    State star{c, c * sM, c * (q[2] / W[0] + (sM - W[1]) * (sM + W[2] / (W[0] * (s - W[1]))))};
    for (int k = 0; k < 3; k++) f[k] += s * (star[k] - q[k]);
    return f;
}

double minmod(double a, double b) { return a * b <= 0 ? 0 : (std::abs(a) < std::abs(b) ? a : b); }

class Tube {
public:
    explicit Tube(int n) : n(n), dx(1.0 / n), q(n + 4)             // two ghost cells on each side
    {
        for (int i = 0; i < n + 4; i++)
            q[i] = cons((i - 1.5) * dx < 0.5 ? State{1, 0, 1} : State{0.125, 0, 0.1});
    }
    void run(double tend, double cfl)
    {
        while (t < tend) {
            double s = 0;
            for (const auto& c : q) {
                State w = prim(c);
                s = std::max(s, std::abs(w[1]) + std::sqrt(g * w[2] / w[0]));
            }
            double dt = std::min(cfl * dx / s, tend - t);
            auto q1 = euler(q, dt), q2 = euler(q1, dt);            // two-stage SSP Runge-Kutta
            for (size_t i = 0; i < q.size(); i++)
                for (int k = 0; k < 3; k++) q[i][k] = 0.5 * (q[i][k] + q2[i][k]);
            t += dt;
        }
    }
    State at(double x) const { return prim(q[2 + int(x / dx)]); }
    double mass() const
    {
        double m = 0;
        for (int i = 2; i < n + 2; i++) m += q[i][0] * dx;
        return m;
    }

private:
    int n;
    double dx, t = 0;
    std::vector<State> q;

    std::vector<State> euler(const std::vector<State>& q, double dt) const
    {
        std::vector<State> w(q.size()), f(q.size()), r = q;
        for (size_t i = 0; i < q.size(); i++) w[i] = prim(q[i]);
        for (int i = 1; i <= n + 1; i++) {                          // face between i and i + 1
            State L, R;
            for (int k = 0; k < 3; k++) {
                L[k] = w[i][k] + 0.5 * minmod(w[i][k] - w[i - 1][k], w[i + 1][k] - w[i][k]);
                R[k] = w[i + 1][k] - 0.5 * minmod(w[i + 1][k] - w[i][k], w[i + 2][k] - w[i + 1][k]);
            }
            f[i] = hllc(L, R);
        }
        for (int i = 2; i < n + 2; i++)
            for (int k = 0; k < 3; k++) r[i][k] -= dt / dx * (f[i][k] - f[i - 1][k]);
        return r;
    }
};

int main()
{
    Tube s(400);
    double m0 = s.mass();
    s.run(0.2, 0.45);
    std::cout << std::fixed << std::setprecision(4) << "   x     rho      u       p\n";
    for (double x : {0.1, 0.4, 0.6, 0.75, 0.95}) {
        State w = s.at(x);
        std::cout << std::setprecision(2) << x << std::setprecision(4) << "  " << w[0] << "  " << w[1] << "  " << w[2] << '\n';
    }
    std::cout << "exact star region: u 0.9275, p 0.3031\n";
    std::cout << "mass changed by " << std::scientific << std::setprecision(1) << std::abs(s.mass() - m0) << '\n';
}
```

At $x = 0.6$ and $0.75$ the solution sits between the expansion and the shock, on each side of the contact. The velocity and pressure match the exact values, and the density jumps from 0.426 to 0.266 across the contact. Mass is conserved to rounding.

## Read it again, with questions in mind

- Why does `euler` return a new vector? So that the two Runge–Kutta stages do not overwrite the data they need.
- Why are primitive variables limited, not conserved ones? Limiting $\rho$ and $p$ directly keeps them positive.
- Where do the boundaries come in? The ghost cells never change, so waves must not reach them. For a real case you would fill them before each stage.
- Which part would you put on a GPU? The face loop: every face is independent.

## Extend it

1. Read the case (states, final time, cells, CFL) from a file.
2. Add the reflecting wall: the ghost cell copies density and pressure and flips the velocity.
3. Put the flux in a template parameter and compare HLLC with Rusanov.
4. Solve the Shu–Osher problem, a Mach 3 shock hitting a density wave.
5. Add OpenMP to the face loop and measure the speedup.
6. Go to 2-D by applying the same routine along rows and then columns.

:::challenge cpp Rusanov flux
Write `double rusanov(double uL, double uR)` for Burgers' equation, $f(u) = u^2/2$:

$$F = \tfrac12\left(f(u_L)+f(u_R)\right) - \tfrac12\max(|u_L|,|u_R|)\,(u_R-u_L)$$
---start
#include <algorithm>
#include <cassert>
#include <cmath>
#include <iostream>

double rusanov(double uL, double uR)
{
    return 0;
}
---test
int main()
{
    assert(rusanov(2, 2) == 2);                       // consistency: F(u,u) = f(u)
    assert(std::abs(rusanov(2, 0) - 3) < 1e-15);
    assert(std::abs(rusanov(-1, 1) + 0.5) < 1e-15);
    std::cout << "flux is consistent\n";
}
---solution
#include <algorithm>
#include <cassert>
#include <cmath>
#include <iostream>

double rusanov(double uL, double uR)
{
    double s = std::max(std::abs(uL), std::abs(uR));
    return 0.5 * (0.5 * uL * uL + 0.5 * uR * uR) - 0.5 * s * (uR - uL);
}
:::

## Check yourself

??? In the code, which C++ type holds three doubles for one cell? Write it in full.
~ std::array<double, 3>
~ std::array<double,3>
! It has a fixed size and needs no heap allocation, so a `vector` of them is one contiguous block.

??? With $\rho = 1$, $u = 2$, $p = 1$ and $\gamma = 1.4$, what is the total energy $E$?
= 4.5 ~ 0.5%
! $1/0.4 + \tfrac12\cdot1\cdot4 = 2.5 + 2$.

??? Why must the numerical flux return exactly $f(u)$ when both sides are equal?
& This is consistency. If the two states are equal there is nothing to resolve, so the flux must be the physical flux. Otherwise uniform flow would not stay uniform and the scheme would converge to the wrong equation.
+ It is called consistency
+ Uniform flow must stay uniform, or the scheme solves a different equation

??? The maximum wave speed is 2.2, the tube is 1 long with 400 cells, and the CFL number is 0.45. What is the time step?
= 5.114e-4 ~ 1%
! $0.45 \times (1/400)/2.2$.
