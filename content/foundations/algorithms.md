---
title: Algorithms and complexity
blurb: Count operations, choose the right data structure, and predict how the run time grows with the mesh.
mins: 35
---
## Counting work

**Big O** says how cost grows with problem size $n$, ignoring constants. A solver that is $O(n^2)$ in cells takes 100 times longer for 10 times the cells. One that is $O(n)$ takes 10 times longer.

| Growth | Example | $n = 10^6$, 1 ns per operation |
|---|---|---|
| $O(1)$ | array lookup, hash lookup | 1 ns |
| $O(\log n)$ | binary search | 20 ns |
| $O(n)$ | loop over cells, multigrid | 1 ms |
| $O(n\log n)$ | good sorting, FFT | 20 ms |
| $O(n^{1.5})$ | conjugate gradient, 2-D Poisson | 1 s |
| $O(n^2)$ | all pairs, Jacobi in 2-D | 17 min |
| $O(n^3)$ | dense LU | 32 years |

> [!aero]
> In an explicit 3-D solver, halving the cell size gives 8 times the cells and needs half the time step: 16 times the work. Direct simulation of turbulence costs about $Re^3$ for the same reason.

## Search

Looking for a value in a sorted table, such as an atmosphere or a mesh coordinate, should not scan from the start. Halve the range each time:

```c run
#include <stdio.h>

/* Returns the interval i with x[i] <= v < x[i+1]. x must be sorted. */
int find(const double *x, int n, double v)
{
    int lo = 0, hi = n - 1;
    while (hi - lo > 1) {
        int mid = lo + (hi - lo) / 2;
        if (x[mid] <= v) lo = mid; else hi = mid;
    }
    return lo;
}

int main(void)
{
    double h[] = {0, 11, 20, 32, 47, 51, 71};
    printf("30 km is in layer %d\n", find(h, 7, 30.0));
    printf("5 km is in layer %d\n", find(h, 7, 5.0));
    return 0;
}
```

Python has this as `bisect` and `np.searchsorted`; C++ as `std::lower_bound`.

## Data structures

| Structure | Good at | In C++, Python |
|---|---|---|
| Array | reading by index, loops in order | `std::vector`, `np.array` |
| Hash table | finding by key | `std::unordered_map`, `dict` |
| Balanced tree | sorted keys, ranges | `std::map`, `sortedcontainers` |
| Stack | last in, first out: undo, flood fill | `std::stack`, `list` |
| Queue | first in, first out: breadth-first search | `std::queue`, `collections.deque` |
| Heap | always take the smallest | `std::priority_queue`, `heapq` |
| Graph | mesh connectivity, matrix sparsity | adjacency list, CSR arrays |
| Octree, k-d tree | nearest point, wall distance | `scipy.spatial.cKDTree` |

A mesh is a graph: cells are nodes and faces are edges. Unstructured solvers store, for each face, the two cells beside it, called owner and neighbour. They loop over faces and add the flux to one cell and subtract it from the other.

```python run
from collections import defaultdict
tris = [(0, 1, 2), (1, 3, 2), (3, 4, 2)]
edge = defaultdict(list)
for c, t in enumerate(tris):
    for a, b in zip(t, t[1:] + t[:1]):
        edge[min(a, b), max(a, b)].append(c)     # same key from both sides
for e, cells in sorted(edge.items()):
    print(e, "between cells" if len(cells) == 2 else "boundary of cell", *cells)
```

The dictionary makes this $O(n)$. Comparing every pair of triangles would be $O(n^2)$.

## Compressed sparse rows

Matrices from PDEs are nearly all zeros. CSR stores only the nonzeros: `val`, the column of each in `col`, and where each row starts in `ptr`.

```c run
#include <stdio.h>

void spmv(int n, const int *ptr, const int *col, const double *val,
          const double *x, double *y)
{
    for (int i = 0; i < n; i++) {
        double s = 0;
        for (int k = ptr[i]; k < ptr[i + 1]; k++)
            s += val[k] * x[col[k]];
        y[i] = s;
    }
}

int main(void)
{
    /* [2 -1 0; -1 2 -1; 0 -1 2] */
    int ptr[] = {0, 2, 5, 7}, col[] = {0, 1, 0, 1, 2, 1, 2};
    double val[] = {2, -1, -1, 2, -1, -1, 2}, x[] = {1, 2, 3}, y[3];
    spmv(3, ptr, col, val, x, y);
    printf("%g %g %g\n", y[0], y[1], y[2]);
    return 0;
}
```

This loop is where implicit solvers spend much of their time.

## Recursion, sorting and dynamic programming

- **Recursion**: a function calls itself on smaller parts. It needs a base case. Quicksort, the FFT and octrees use it.
- **Sorting**: use the library. `np.argsort` gives the order, so you can sort several arrays together.
- **Dynamic programming**: store answers to subproblems. The Thomas algorithm for tridiagonal systems, trajectory optimization on a grid and sequence alignment are all of this kind.
- **Space-filling curves and reordering** (reverse Cuthill–McKee) number neighboring cells close together, so the cache works better.

:::challenge python Atmosphere lookup in O(log n)
Write `interp(xs, ys, x)` for sorted `xs`: linear interpolation using `bisect`. Clamp outside the table to the end values.
---start
from bisect import bisect_right

def interp(xs, ys, x):
    ...
---test
xs = [0, 11, 20, 32]; ys = [288.15, 216.65, 216.65, 228.65]
assert abs(interp(xs, ys, 5.5) - 252.4) < 1e-9, "middle of the first layer"
assert abs(interp(xs, ys, 11) - 216.65) < 1e-9, "exactly on a table point"
assert interp(xs, ys, -3) == 288.15, "below the table"
assert interp(xs, ys, 40) == 228.65, "above the table"
assert abs(interp(xs, ys, 26) - 222.65) < 1e-9, "last layer"
print("interpolation works")
---solution
from bisect import bisect_right

def interp(xs, ys, x):
    if x <= xs[0]:
        return ys[0]
    if x >= xs[-1]:
        return ys[-1]
    i = bisect_right(xs, x) - 1
    f = (x - xs[i]) / (xs[i + 1] - xs[i])
    return ys[i] + f * (ys[i + 1] - ys[i])
:::

## Check yourself

??? An explicit 3-D run takes 2 hours. About how many hours does it take with every cell half as large in each direction, to the same physical time?
= 32 ~ 1% hours
! 8 times the cells and 2 times the steps: 16 times 2 hours.

??? How many steps does binary search need for a sorted table of about one million entries?
= 20 ~ 1 steps
! $2^{20} \approx 10^6$.

??? In the CSR format, write the C `for` header that visits the nonzeros `k` of row `i`, given `ptr`.
~ for (int k = ptr[i]; k < ptr[i + 1]; k++)
~ for (int k = ptr[i]; k < ptr[i + 1]; ++k)
! `ptr` has $n+1$ entries, so row $i$ always ends where row $i+1$ begins.

??? NumPy: get the indices that would sort the array `x`, so you can apply them to other arrays.
~ np.argsort(x)
~ x.argsort()
! Then `y[order]` puts `y` in the same order.

??? Why do unstructured solvers loop over faces rather than over cells to add up fluxes?
& Each interior face is shared by two cells and its flux is the same for both, with opposite sign. Looping over faces computes it once and adds it to one cell and subtracts it from the other. That halves the work and guarantees conservation.
+ The flux is computed once for each face
+ It is added to one cell and subtracted from the other
+ This makes the scheme conservative
