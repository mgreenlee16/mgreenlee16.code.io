---
title: Arrays, matrices and strings
blurb: How C lays out arrays in memory, three ways to store a grid, and text handling that does not overflow.
mins: 40
---
## Arrays

```c run
#include <stdio.h>

int main(void)
{
    double cl[5] = {0.1, 0.3, 0.5};      /* the rest become 0 */
    double cd[] = {0.01, 0.012, 0.02};   /* length from the list */
    int n = sizeof cd / sizeof cd[0];
    printf("%g %g, n = %d\n", cl[2], cl[4], n);
    double zero[100] = {0};              /* all zero */
    printf("%g\n", zero[99]);
    return 0;
}
```

- Indices start at 0. C does not check them.
- You cannot assign one array to another with `=`. Use a loop or `memcpy(b, a, sizeof a)`.
- `sizeof a / sizeof a[0]` works only where the array was declared, not inside a function that received it.
- A local array lives on the **stack**, which is about 8 MB. `double u[2000][2000];` is 32 MB and crashes. Use `malloc`.

## Two dimensions

```c run
#include <stdio.h>

int main(void)
{
    int a[2][3] = {{1, 2, 3}, {4, 5, 6}};
    int *p = &a[0][0];
    for (int k = 0; k < 6; k++)
        printf("%d ", p[k]);
    printf("\n");
    return 0;
}
```

C stores matrices **by row**: the last index moves fastest. So the inner loop should run over the last index. Fortran and MATLAB store by column, the other way round.

:::lab cache

For grids whose size is known at run time, use **one block** and compute the index:

```c run
#include <stdio.h>
#include <stdlib.h>

#define U(i, j) u[(i) * ny + (j)]

int main(void)
{
    int nx = 3, ny = 4;
    double *u = calloc((size_t)nx * ny, sizeof *u);
    if (!u) return 1;

    for (int i = 0; i < nx; i++)
        for (int j = 0; j < ny; j++)
            U(i, j) = 10 * i + j;

    printf("U(2,3) = %g, stored at %d\n", U(2, 3), 2 * ny + 3);
    free(u);
    return 0;
}
```

The other two ways are a pointer to a variable-length row, `double (*u)[ny] = malloc(sizeof(double[nx][ny]));`, which allows `u[i][j]`, and an array of row pointers (`double **`), which is slower and spreads out in memory.

## Strings

A string is a `char` array that ends with a zero byte, `'\0'`. The array must have room for it: `"cone"` takes 5 bytes.

```c run
#include <stdio.h>
#include <string.h>
#include <stdlib.h>

int main(void)
{
    char name[32];
    snprintf(name, sizeof name, "cone_M%d_%s", 6, "fine");   /* safe: never overflows */
    printf("%s has %zu characters\n", name, strlen(name));

    if (strcmp(name, "cone_M6_fine") == 0)
        puts("same text");

    char line[] = "MACH_NUMBER= 6.5";
    char *eq = strchr(line, '=');
    double M = strtod(eq + 1, NULL);
    printf("read %g\n", M);

    char csv[] = "1.0,2.5,4.0";
    double s = 0;
    for (char *t = strtok(csv, ","); t; t = strtok(NULL, ","))
        s += atof(t);
    printf("sum %g\n", s);
    return 0;
}
```

| Function | Use |
|---|---|
| `strlen(s)` | length without the `'\0'` |
| `strcmp(a, b)` | 0 when equal. `a == b` compares addresses! |
| `snprintf(buf, sizeof buf, ...)` | build text safely |
| `strchr`, `strstr` | find a character, find text |
| `strtod`, `strtol` | text to number, with error checking |
| `fgets(line, sizeof line, f)` | read one line safely |

> [!warn]
> Do not use `gets`, `strcpy` or `sprintf` on data you did not make yourself. They write past the end when the text is longer than the buffer. That is one of the oldest security holes.

`'a'` is one character and `"a"` is a string of two bytes.

:::challenge c One Jacobi sweep
Write `double sweep(const double *u, double *v, int n)`. Both are `n` by `n` grids stored by row. Set each **interior** point of `v` to the average of its four neighbors in `u`, copy nothing else, and return the largest absolute change `|v - u|`.
---start
#include <stdio.h>
#include <math.h>
#include <assert.h>

double sweep(const double *u, double *v, int n)
{
    double big = 0;

    return big;
}
---test
int main(void)
{
    enum { n = 4 };
    double u[n * n] = {0}, v[n * n] = {0};
    for (int j = 0; j < n; j++) u[j] = 1;          /* hot row i = 0 */
    double c = sweep(u, v, n);
    assert(fabs(c - 0.25) < 1e-15);
    assert(fabs(v[1 * n + 1] - 0.25) < 1e-15 && fabs(v[1 * n + 2] - 0.25) < 1e-15);
    assert(v[2 * n + 1] == 0 && v[0] == 0);
    v[1] = v[2] = 1;
    double w[n * n] = {0};
    sweep(v, w, n);
    assert(fabs(w[1 * n + 1] - 0.3125) < 1e-15);
    puts("the sweep is right");
}
---solution
#include <stdio.h>
#include <math.h>
#include <assert.h>

double sweep(const double *u, double *v, int n)
{
    double big = 0;
    for (int i = 1; i < n - 1; i++)
        for (int j = 1; j < n - 1; j++) {
            int k = i * n + j;
            v[k] = 0.25 * (u[k - n] + u[k + n] + u[k - 1] + u[k + 1]);
            big = fmax(big, fabs(v[k] - u[k]));
        }
    return big;
}
---hint
With `k = i * n + j`, the neighbors are `k - 1`, `k + 1`, `k - n` and `k + n`.
:::

## Check yourself

??? Declare an array `res` of 5 doubles, all zero.
~ double res[5] = {0};
~ double res[5] = {0.0};
~ double res[5] = {};
! Anything missing from the list is set to zero. The empty braces are official from C23.

??? A grid with `ny` points in `j` is stored by row in `u`. Write the expression for element (i, j).
~ u[i * ny + j]
~ u[j + i * ny]
! The row number times the row length, plus the position in the row.

??? In the array `double u[100][50]`, how many doubles apart in memory are `u[3][7]` and `u[4][7]`?
= 50 ~ 0
! One full row.

??? Write the condition that is true when the strings `a` and `b` hold the same text.
~ strcmp(a, b) == 0
~ !strcmp(a, b)
~ strcmp(b, a) == 0
~ 0 == strcmp(a, b)
! `strcmp` returns zero for "no difference".

??? How many bytes does the string `"M6 cone"` need?
= 8 ~ 0 bytes
! Seven characters and the terminating zero.

??? Write one statement that puts the text `run_` followed by the int `n` into the array `buf`, safely, with `snprintf`.
~ snprintf(buf, sizeof buf, "run_%d", n);
~ snprintf(buf, sizeof(buf), "run_%d", n);
! The size stops it from writing past the end of `buf`.
