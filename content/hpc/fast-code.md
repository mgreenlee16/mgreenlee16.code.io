---
title: Writing fast code
blurb: Caches, vector instructions, compiler flags and profiling. Get 10 times more from one core before you ask for a thousand.
mins: 40
---
## Memory is the bottleneck

A core can do several billion additions a second. Fetching one number from main memory takes about 100 ns, long enough for hundreds of additions. Caches hide that, if you use memory in order.

| Level | Size | Time to reach |
|---|---|---|
| Register | 1 kB | 0 |
| L1 cache | 32–48 kB per core | 1 ns |
| L2 cache | 0.5–2 MB per core | 4 ns |
| L3 cache | tens of MB, shared | 10–40 ns |
| Main memory | hundreds of GB | 80–100 ns |
| SSD | terabytes | 100,000 ns |

Memory moves in **cache lines** of 64 bytes, 8 doubles. If you use all eight, you pay for one trip. If you jump around, you pay for eight.

:::lab cache

```c run
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

int main(void)
{
    enum { n = 4000 };
    double *a = malloc(sizeof(double) * n * n), s1 = 0, s2 = 0;
    for (long k = 0; k < (long)n * n; k++) a[k] = 1;

    clock_t t0 = clock();
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++) s1 += a[(long)i * n + j];
    clock_t t1 = clock();
    for (int j = 0; j < n; j++)
        for (int i = 0; i < n; i++) s2 += a[(long)i * n + j];
    clock_t t2 = clock();

    printf("same sum: %d\n", s1 == s2);
    printf("the wrong loop order is slower: %d\n", (t2 - t1) > 1.5 * (t1 - t0));
    free(a);
    return 0;
}
```

## Roofline: what limits you

$$\text{speed} = \min(\text{peak flops},\ \text{bandwidth}\times I), \qquad I = \frac{\text{operations}}{\text{bytes moved}}$$

$I$ is the **operational intensity**. A sparse matrix–vector product does about 2 operations for each 12 bytes, $I \approx 0.17$, so on a machine with 200 GB/s it cannot pass about 33 Gflop/s however many cores it has. Most low-order CFD is limited by memory bandwidth, not by arithmetic. High-order methods and chemistry do more arithmetic per byte and use the cores better.

## Vector instructions (SIMD)

One AVX2 instruction works on 4 doubles, AVX-512 on 8. The compiler uses them if it can prove that it is safe:

```c
void axpy(int n, double a, const double *restrict x, double *restrict y)
{
    for (int i = 0; i < n; i++)
        y[i] += a * x[i];
}
```

`restrict` promises that `x` and `y` do not overlap. Things that stop vectorization: possible overlap, a dependence on the previous pass, function calls, `if` with different work, and pointers to scattered data. Ask the compiler:

```bash
gcc -O3 -march=native -fopt-info-vec-missed axpy.c -c
```

| Flag | Effect |
|---|---|
| `-O2` | safe default |
| `-O3` | more vectorizing and unrolling |
| `-march=native` | use this CPU's instructions. The program may not start on another |
| `-ffast-math` | reorders arithmetic. Breaks NaN checks. Test the results |
| `-flto` | optimize across files |

## Data layout

```c
struct Cell { double rho, u, v, w, p, T, mu, k; } cells[N];   // array of structs
struct { double *rho, *u, *p; } f;                            // struct of arrays
```

If a loop needs only density, the first layout loads 64 bytes to use 8. The second loads only density and vectorizes. If each loop uses all of a cell's variables, the first is fine. Renumber cells (reverse Cuthill–McKee) so that neighbors in space are neighbors in memory. OpenFOAM's `renumberMesh` does that.

## Profile

```bash
perf stat ./solver                  # cycles, cache misses
perf record -g ./solver
perf report
```

`gprof`, Intel VTune, AMD uProf, and `valgrind --tool=callgrind` do similar jobs. On a Mac, use Instruments.

> [!key]
> The order that works: choose a better algorithm, fix memory access, let the compiler vectorize, use all cores, use many nodes. Each step is harder than the one before.

:::challenge c Fuse two loops
This function walks over memory twice. Rewrite it to give the same result in one pass over `u`, returning the sum of squares and writing the maximum absolute value to `*big`.
---start
#include <stdio.h>
#include <math.h>
#include <assert.h>

double norms(const double *u, int n, double *big)
{
    double s = 0;
    *big = 0;
    for (int i = 0; i < n; i++) s += u[i] * u[i];
    for (int i = 0; i < n; i++) if (fabs(u[i]) > *big) *big = fabs(u[i]);
    return s;
}
---test
int main(void)
{
    double u[] = {1, -5, 2, 4}, b;
    assert(norms(u, 4, &b) == 46 && b == 5);
    assert(norms(u, 1, &b) == 1 && b == 1);
    puts("one pass, same answer");
}
---need
!\bfor\b[\s\S]*\bfor\b || The answers are right, but there are still two loops.
---solution
#include <stdio.h>
#include <math.h>
#include <assert.h>

double norms(const double *u, int n, double *big)
{
    double s = 0, m = 0;
    for (int i = 0; i < n; i++) {
        double a = fabs(u[i]);
        s += a * a;
        m = a > m ? a : m;
    }
    *big = m;
    return s;
}
:::

## Check yourself

??? How many doubles fit in one 64-byte cache line?
= 8 ~ 0
! So reading in order gets seven of every eight numbers for free.

??? A code does 1 operation per 8 bytes and the memory bandwidth is 160 GB/s. What is the highest speed it can reach, in Gflop/s?
= 20 ~ 1% Gflop/s
! $160 \times \tfrac18$.

??? Write the gcc flag that uses every instruction the current CPU has.
~$ -march=native
~$ -mcpu=native
! Do not use it for a program that will run on a different kind of node.

??? Write the C parameter declaration of a pointer `y` to double that promises no other pointer refers to the same memory.
~ double *restrict y
~ double *restrict y,
~ double * restrict y
! It often doubles the speed of simple loops.

??? A solver runs at the same speed with 32 cores as with 16 on one node. What is the likely reason, and what could help?
& It is limited by memory bandwidth, which the cores share. Reduce the bytes moved per cell: single precision where possible, fewer stored arrays, better ordering, fused loops. Or spread the run over more nodes, which adds bandwidth.
+ Memory bandwidth is shared and saturated
+ Move fewer bytes, or use more nodes
