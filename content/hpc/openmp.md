---
title: OpenMP
blurb: Use all the cores of one machine by adding a few lines. Data sharing, reductions and races.
mins: 40
---
## One line

```c run args=-O2,-fopenmp,-lm
#include <math.h>
#include <omp.h>
#include <stdio.h>

int main(void)
{
    const int n = 1000000;
    double h = 1.0 / n, sum = 0;
    #pragma omp parallel for reduction(+:sum)
    for (int i = 0; i < n; i++) {
        double x = (i + 0.5) * h;
        sum += 4 / (1 + x * x);
    }
    printf("pi = %.10f\n", sum * h);
    printf("more than one thread available: %d\n", omp_get_max_threads() > 1);
    return 0;
}
```

The program starts with one thread. At the pragma it forks into a team, the passes of the loop are shared out, and at the end the threads join.

```bash
gcc -O2 -fopenmp pi.c -o pi -lm
OMP_NUM_THREADS=8 ./pi
```

## Shared and private

Variables declared **outside** the parallel region are shared by all threads. Those declared **inside** are private. Declare variables inside the loop and most problems disappear.

| Clause | Meaning |
|---|---|
| `private(x)` | each thread has its own `x`, not initialized |
| `firstprivate(x)` | own copy, starting from the outer value |
| `reduction(+:s)` | own copy, added together at the end. Also `*`, `max`, `min` |
| `default(none)` | makes you list everything. Good for finding mistakes |

## Races

If two threads write the same variable without coordination, the result depends on timing:

```c
#pragma omp parallel for
for (int f = 0; f < nfaces; f++) {
    r[owner[f]] += flux[f];      // WRONG: two faces may share a cell
    r[neigh[f]] -= flux[f];
}
```

Ways to fix it:

1. `#pragma omp atomic` before each update. Simple, slower.
2. **Color** the faces so that no two faces of one color touch the same cell, and do one color at a time.
3. Loop over cells instead and compute each face twice.
4. Each thread has its own copy of `r`, and they are added at the end.

Find races with `-fsanitize=thread`, and by checking that the answer does not change with the number of threads.

> [!warn]
> A race may give the right answer 99 times. A correct result on one run proves nothing.

## Schedules and overhead

`schedule(static)` divides the loop evenly: best when each pass costs the same. `schedule(dynamic, 64)` gives out pieces of 64 as threads finish: for uneven work such as chemistry. Starting a parallel region costs a few microseconds, so put it round the **outer** loop, and use `collapse(2)` for two nested loops.

**False sharing**: two threads write different variables that lie in the same cache line, and the line bounces between cores. Keep per-thread results in local variables.

```c run args=-O2,-fopenmp,-lm
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#define U(i, j) u[(i) * n + (j)]
#define V(i, j) v[(i) * n + (j)]

int main(void)
{
    int n = 65, it = 0;
    double *u = calloc(n * n, sizeof *u), *v = calloc(n * n, sizeof *v), big = 1;
    for (int j = 0; j < n; j++) U(0, j) = V(0, j) = 1;
    while (big > 1e-9 && it < 50000) {
        big = 0;
        #pragma omp parallel for reduction(max:big)
        for (int i = 1; i < n - 1; i++)
            for (int j = 1; j < n - 1; j++) {
                V(i, j) = 0.25 * (U(i-1, j) + U(i+1, j) + U(i, j-1) + U(i, j+1));
                big = fmax(big, fabs(V(i, j) - U(i, j)));
            }
        double *t = u; u = v; v = t;
        it++;
    }
    printf("center %.5f after %d sweeps\n", U(n / 2, n / 2), it);
    free(u); free(v);
    return 0;
}
```

On machines with two sockets, memory belongs to the thread that touches it first. Initialize arrays in a parallel loop with the same schedule, and pin threads with `OMP_PROC_BIND=close OMP_PLACES=cores`.

`#pragma omp simd` asks for vector instructions. `#pragma omp target teams distribute parallel for` runs a loop on a GPU.

## Amdahl's law

If a fraction $s$ of the work is serial, $p$ cores give

$$S(p) = \frac{1}{s + (1-s)/p} \le \frac1s$$

:::lab amdahl

:::challenge c Parallel maximum wave speed
Add one line so that this loop runs in parallel and is correct with any number of threads.
---start
#include <math.h>
#include <stdio.h>
#include <assert.h>

double max_speed(const double *u, const double *a, int n)
{
    double s = 0;
    for (int i = 0; i < n; i++)
        s = fmax(s, fabs(u[i]) + a[i]);
    return s;
}
---test
int main(void)
{
    enum { n = 100000 };
    static double u[n], a[n];
    for (int i = 0; i < n; i++) { u[i] = sin(i); a[i] = 1; }
    u[77777] = -9;
    for (int k = 0; k < 20; k++) assert(max_speed(u, a, n) == 10);
    puts("the maximum is right every time");
}
---need
#\s*pragma\s+omp\s+parallel\s+for\b.*\breduction\s*\(\s*max\s*:\s*s\s*\) || The answer is right, but the loop is not parallel with a safe maximum yet.
---solution
#include <math.h>
#include <stdio.h>
#include <assert.h>

double max_speed(const double *u, const double *a, int n)
{
    double s = 0;
    #pragma omp parallel for reduction(max:s)
    for (int i = 0; i < n; i++)
        s = fmax(s, fabs(u[i]) + a[i]);
    return s;
}
---hint
You need a reduction with `max`.
:::

## Check yourself

??? Write the pragma that runs the next loop in parallel and adds up `sum` safely.
~ #pragma omp parallel for reduction(+:sum)
~ #pragma omp parallel for reduction(+ : sum)
~ #pragma omp parallel for reduction(+: sum)
! Each thread has its own `sum`, starting at 0.

??? Run `./solver` with 16 OpenMP threads, setting the variable on the same line.
~$ OMP_NUM_THREADS=16 ./solver
! Or `export OMP_NUM_THREADS=16` in the job script.

??? Which gcc flag turns OpenMP on?
~$ -fopenmp
! Without it the pragmas are ignored and the program runs on one core, with no warning.

??? 5% of a program is serial. What is the highest possible speedup with unlimited cores?
= 20 ~ 1%
! $1/0.05$.

??? 5% is serial. What speedup do 16 cores give?
= 9.143 ~ 1%
! $1/(0.05 + 0.95/16)$.

??? The residual loop over faces gives slightly different answers on each run with 8 threads. Explain the bug and give one fix.
& Two threads can process faces that share a cell and update `r[cell]` at the same time, so one addition is lost: a data race. Fix it by coloring the faces, using `atomic` updates, giving each thread its own residual array, or looping over cells.
+ It is a data race on cells shared by faces in different threads
+ One valid fix: coloring, atomic, private copies or a loop over cells
