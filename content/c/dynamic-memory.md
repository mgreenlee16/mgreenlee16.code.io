---
title: Dynamic memory
blurb: malloc, calloc, realloc and free, who owns what, and how to find leaks.
mins: 35
---
## Stack and heap

Local variables live on the **stack**. They appear and vanish by themselves, but the stack is small. The **heap** is all the rest of memory. You ask for a block with `malloc` and must give it back with `free`.

```c run
#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    int n = 1000;
    double *x = malloc(n * sizeof *x);
    if (x == NULL) {
        fprintf(stderr, "out of memory\n");
        return EXIT_FAILURE;
    }
    for (int i = 0; i < n; i++)
        x[i] = i / (double)(n - 1);
    printf("%g to %g\n", x[0], x[n - 1]);
    free(x);
    x = NULL;
    return 0;
}
```

| Call | Gives you |
|---|---|
| `malloc(n * sizeof *p)` | `n` elements, contents undefined |
| `calloc(n, sizeof *p)` | `n` elements, all zero |
| `realloc(p, m * sizeof *p)` | the same data in a block of a new size |
| `free(p)` | returns the block. `free(NULL)` is harmless |

Write `sizeof *p`, not `sizeof(double)`: it stays right when the type changes. For big grids multiply in `size_t`: `(size_t)nx * ny * nz`.

:::lab memory {"p":"heap"}

## Growing an array

```c run
#include <stdio.h>
#include <stdlib.h>

typedef struct { double *data; size_t n, cap; } Vec;

int push(Vec *v, double x)
{
    if (v->n == v->cap) {
        size_t cap = v->cap ? 2 * v->cap : 4;
        double *p = realloc(v->data, cap * sizeof *p);
        if (!p) return -1;              /* the old block is still valid */
        v->data = p;
        v->cap = cap;
    }
    v->data[v->n++] = x;
    return 0;
}

int main(void)
{
    Vec v = {0};
    for (int i = 0; i < 10; i++)
        push(&v, i * i);
    printf("n = %zu, capacity = %zu, last = %g\n", v.n, v.cap, v.data[v.n - 1]);
    free(v.data);
    return 0;
}
```

Doubling the capacity makes `push` cheap on average. This is how `std::vector` and Python's `list` work. Never write `p = realloc(p, ...)`: if it fails you lose the only pointer to the old block.

## Rules of ownership

1. Every `malloc` has exactly one `free`.
2. Decide who owns each block and say so in a comment: "caller must free".
3. Give each type a matching pair: `grid_create()` and `grid_destroy()`.
4. After `free(p)`, set `p = NULL` if `p` lives on.
5. When an error happens halfway, free what you already have. A `goto cleanup;` at the end of a function is accepted C style for this.

| Bug | What happens |
|---|---|
| Leak | memory grows until the job is killed |
| Use after free | random values, crashes far away |
| Double free | the allocator aborts |
| Writing past the end | corrupts a neighbor, crashes later in `free` |

## Finding leaks

```bash run
cat > leak.c <<'END'
#include <stdlib.h>
int main(void)
{
    double *u = malloc(100 * sizeof *u);
    u[0] = 1;
    u = malloc(50 * sizeof *u);   /* the first block is lost */
    free(u);
}
END
gcc -g -fsanitize=address leak.c -o leak 2>/dev/null
ASAN_OPTIONS=detect_leaks=1 ./leak 2>&1 | grep -E "Direct leak|SUMMARY" | sed -E 's/==[0-9]+==//' || true
```

Valgrind does the same without recompiling: `valgrind --leak-check=full ./prog`. It is about 20 times slower, and slower than AddressSanitizer.

:::challenge c A grid type
Write `Grid grid_create(int nx, int ny)` with every value zero, and `void grid_destroy(Grid *g)`, which frees the data and sets the pointer to `NULL`.
---start
#include <stdio.h>
#include <stdlib.h>
#include <assert.h>

typedef struct { int nx, ny; double *u; } Grid;

/* write grid_create and grid_destroy */
---test
int main(void)
{
    Grid g = grid_create(300, 200);
    assert(g.u && g.nx == 300 && g.ny == 200);
    double s = 0;
    for (int k = 0; k < 300 * 200; k++) s += g.u[k];
    assert(s == 0);
    g.u[299 * 200 + 199] = 1;
    grid_destroy(&g);
    assert(g.u == NULL);
    grid_destroy(&g);       /* must be harmless the second time */
    puts("grid works");
}
---solution
#include <stdio.h>
#include <stdlib.h>
#include <assert.h>

typedef struct { int nx, ny; double *u; } Grid;

Grid grid_create(int nx, int ny)
{
    Grid g = {nx, ny, calloc((size_t)nx * ny, sizeof(double))};
    return g;
}

void grid_destroy(Grid *g)
{
    free(g->u);
    g->u = NULL;
}
:::

## Check yourself

??? Declare a pointer `u` and allocate `n` doubles set to zero, in one statement, using `sizeof *u`.
~ double *u = calloc(n, sizeof *u);
~ double *u = calloc(n, sizeof(*u));
! `calloc` takes the count and the size as two arguments and clears the memory.

??? Write the condition that tests whether `malloc` failed for the pointer `u`.
~ u == NULL
~ !u
~ NULL == u
! On Linux very large requests may succeed and fail only when used, but always check.

??? How many megabytes (10⁶ bytes) does a 1000 by 1000 grid with 4 doubles per point take?
= 32 ~ 1% MB
! $10^6 \times 4 \times 8$ bytes.

??? Why is `p = realloc(p, new_size);` a mistake?
& If `realloc` fails it returns NULL and leaves the old block allocated. Assigning the result straight to `p` overwrites the only pointer to that block, so the data is lost and leaks. Store the result in a temporary, check it, then assign.
+ `realloc` can return NULL
+ The old block is still allocated, and its only pointer has been overwritten
+ Use a temporary pointer first

??? After `free(p);` which statement protects you from using `p` by accident?
~ p = NULL;
! Following NULL crashes right away, at the line that is wrong.
