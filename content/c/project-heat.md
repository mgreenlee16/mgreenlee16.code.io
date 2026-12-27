---
title: "Project: a heat-shield solver in C"
blurb: Put it all together. A 1-D transient heat conduction code for a tile that is heated on one side, checked against an exact solution.
mins: 75
---
## The problem

A thermal protection tile of thickness $L$ takes a constant heat flux $q$ on its outer face. The back face is insulated. The temperature obeys

$$\rho c\,\frac{\partial T}{\partial t} = k\,\frac{\partial^2 T}{\partial x^2}, \qquad -k\left.\frac{\partial T}{\partial x}\right|_0 = q, \qquad \left.\frac{\partial T}{\partial x}\right|_L = 0$$

We solve it with implicit Euler in finite-volume form, so the time step is not limited by stability.

## Step 1: the tridiagonal solver

Each cell exchanges heat with two neighbors, so each equation has three unknowns. The **Thomas algorithm** solves the system in $O(n)$: one sweep forward to eliminate, one backward to substitute.

```c
/* a below, b on, c above the diagonal. Solves in place: d becomes the answer. */
void thomas(int n, const double *a, double *b, const double *c, double *d)
{
    for (int i = 1; i < n; i++) {
        double m = a[i] / b[i - 1];
        b[i] -= m * c[i - 1];
        d[i] -= m * d[i - 1];
    }
    d[n - 1] /= b[n - 1];
    for (int i = n - 2; i >= 0; i--)
        d[i] = (d[i] - c[i] * d[i + 1]) / b[i];
}
```

## Step 2: the whole program

For cell $i$ the energy balance over one step is

$$\frac{\rho c\,\Delta x}{\Delta t}(T_i^{n+1}-T_i^n) = \frac{k}{\Delta x}(T_{i+1}^{n+1}-T_i^{n+1}) - \frac{k}{\Delta x}(T_i^{n+1}-T_{i-1}^{n+1})$$

At the first cell the left flux is replaced by $q$, and at the last cell the right flux is zero.

```c run
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

#define PI 3.14159265358979324

typedef struct { double L, k, rho, c, q, T0; } Tile;

static void thomas(int n, const double *a, double *b, const double *c, double *d)
{
    for (int i = 1; i < n; i++) {
        double m = a[i] / b[i - 1];
        b[i] -= m * c[i - 1];
        d[i] -= m * d[i - 1];
    }
    d[n - 1] /= b[n - 1];
    for (int i = n - 2; i >= 0; i--)
        d[i] = (d[i] - c[i] * d[i + 1]) / b[i];
}

/* Advances T (n cells) by one implicit Euler step. w has room for 3n doubles. */
static void step(const Tile *t, int n, double dt, double *T, double *w)
{
    double dx = t->L / n, r = t->k * dt / (t->rho * t->c * dx * dx);
    double *a = w, *b = w + n, *c = w + 2 * n;
    for (int i = 0; i < n; i++) {
        a[i] = i > 0 ? -r : 0;
        c[i] = i < n - 1 ? -r : 0;
        b[i] = 1 - a[i] - c[i];
    }
    T[0] += t->q * dt / (t->rho * t->c * dx);
    thomas(n, a, b, c, T);
}

/* Exact temperature of a slab with constant flux on one side, Carslaw and Jaeger */
static double exact(const Tile *t, double x, double time)
{
    double al = t->k / (t->rho * t->c), L = t->L, z = L - x, s = 0;
    for (int m = 1; m < 200; m++)
        s += (m % 2 ? -1 : 1) / (double)(m * m) * exp(-al * m * m * PI * PI * time / (L * L)) * cos(m * PI * z / L);
    return t->T0 + t->q * time / (t->rho * t->c * L)
         + t->q * L / t->k * ((3 * z * z - L * L) / (6 * L * L) - 2 / (PI * PI) * s);
}

int main(void)
{
    Tile t = {.L = 0.05, .k = 0.06, .rho = 144, .c = 1000, .q = 500, .T0 = 300};
    double tend = 600, prev = 0;
    printf("cells  steps   T at first cell   max error   order\n");
    for (int n = 20, ns = 60; n <= 160; n *= 2, ns *= 4) {
        double *T = malloc(n * sizeof *T), *w = malloc(3 * n * sizeof *w);
        if (!T || !w) return EXIT_FAILURE;
        for (int i = 0; i < n; i++) T[i] = t.T0;
        for (int s = 0; s < ns; s++) step(&t, n, tend / ns, T, w);
        double e = 0;
        for (int i = 0; i < n; i++)
            e = fmax(e, fabs(T[i] - exact(&t, (i + 0.5) * t.L / n, tend)));
        printf("%5d %6d %17.3f %11.4f", n, ns, T[0], e);
        if (prev > 0) printf("   %.2f", log2(prev / e));
        printf("\n");
        prev = e;
        free(T);
        free(w);
    }
    return 0;
}
```

The error falls four times each time the cells are halved and the time step is divided by four. That is second order in space and first order in time, which is what the method should give. This check, on a problem with a known answer, is called **code verification**.

> [!key]
> A solver is not finished when it runs. It is finished when the error falls at the rate the method promises.

## Step 3: check energy

With the back face insulated, all the heat that went in must still be there: $\sum \rho c\,\Delta x\,(T_i - T_0) = q\,t$. The finite-volume form satisfies this to rounding, on any mesh.

:::challenge c Energy balance
Write `double stored(const double *T, int n, double T0, double rhoc, double dx)` that returns the heat stored per unit area, $\sum \rho c\,\Delta x\,(T_i-T_0)$.
---start
#include <stdio.h>
#include <math.h>
#include <assert.h>

/* write stored() here */
---test
int main(void)
{
    double T[] = {310, 305, 300, 300};
    assert(fabs(stored(T, 4, 300, 144000, 0.01) - 21600) < 1e-9);
    puts("energy adds up");
}
---solution
#include <stdio.h>
#include <math.h>
#include <assert.h>

double stored(const double *T, int n, double T0, double rhoc, double dx)
{
    double s = 0;
    for (int i = 0; i < n; i++)
        s += rhoc * dx * (T[i] - T0);
    return s;
}
:::

## Extend it

1. Add radiation at the hot face: $q - \varepsilon\sigma T_1^4$. Linearize it: $T_{new}^4 \approx T_{old}^4 + 4T_{old}^3(T_{new}-T_{old})$, and add the second part to the diagonal.
2. Let $k$ depend on temperature. Use the harmonic mean of $k$ at each face.
3. Use Crank–Nicolson and show second order in time as well.
4. Read the heat flux history from a file, for example one computed along a trajectory.
5. Write the result to CSV and plot it with [Matplotlib](@python/plotting).

## Check yourself

??? In the forward sweep of the Thomas algorithm, write the statement that defines the double `m`, given arrays `a` and `b`.
~ double m = a[i] / b[i - 1];
! Then row `i` minus `m` times row `i - 1` removes the entry below the diagonal.

??? The scheme is second order in space and first order in time. If you halve the cell size, by what factor should the time step shrink to keep the two errors in balance?
= 4 ~ 0
! $\Delta x^2$ falls by 4, so $\Delta t$ must too.

??? Explain why implicit Euler was chosen instead of explicit Euler for this tile.
& Explicit Euler needs $\alpha\Delta t/\Delta x^2 \le 1/2$, which forces very small time steps on fine meshes. Implicit Euler is stable for any step, so the step can be chosen for accuracy. The price is solving a tridiagonal system each step, which costs only $O(n)$.
+ Explicit Euler has a stability limit that shrinks with $\Delta x^2$
+ Implicit Euler is stable for any time step
+ The tridiagonal solve is cheap

??? With 500 W/m² for 600 s into an insulated tile, how much heat per unit area must be stored?
= 300000 ~ 1% J/m²
! Heat in equals heat stored, whatever the mesh.

??? With `n` cells, what is the largest valid index of the array `T`? Type the expression.
~ n - 1
! The backward sweep starts from `d[n - 1]`.
