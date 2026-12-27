---
title: Structs, files and command-line arguments
blurb: Group data, read and write text and binary files, and make programs that take options.
mins: 40
---
## Structs

```c run
#include <stdio.h>
#include <math.h>

typedef struct {
    double rho, u, v, p;
} Prim;

typedef struct {
    double T, p;
    char name[16];
} FreeStream;

double mach(const Prim *w)
{
    double a = sqrt(1.4 * w->p / w->rho);
    return hypot(w->u, w->v) / a;
}

int main(void)
{
    Prim w = {.rho = 0.05, .u = 900, .v = 0, .p = 800};
    FreeStream f = {52.8, 800, "tunnel"};
    printf("%s: M = %.2f, T = %g K\n", f.name, mach(&w), f.T);
    Prim copy = w;          /* structs can be assigned */
    copy.p *= 2;
    printf("%g %g\n", w.p, copy.p);
    return 0;
}
```

Use `.` on a struct and `->` on a pointer to one: `w->p` is `(*w).p`. Pass large structs by pointer. The compiler may leave gaps between members so that each is aligned; put the largest types first to keep structs small.

> [!aero]
> A solver can store an **array of structs** (all variables of cell 0, then of cell 1) or a **struct of arrays** (all densities, then all velocities). The first keeps one cell's data together. The second suits vector instructions and GPUs.

`enum bc { WALL, INLET, OUTLET };` names integers. `union` stores different types in the same bytes.

## Text files

```c run
#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    FILE *f = fopen("polar.csv", "w");
    if (!f) { perror("polar.csv"); return EXIT_FAILURE; }
    fprintf(f, "alpha,cl\n");
    for (int a = 0; a <= 4; a += 2)
        fprintf(f, "%d,%.4f\n", a, 0.1097 * a);
    fclose(f);

    f = fopen("polar.csv", "r");
    if (!f) { perror("polar.csv"); return EXIT_FAILURE; }
    char line[128];
    if (!fgets(line, sizeof line, f)) return 1;  /* skip the header */
    int a; double cl;
    while (fgets(line, sizeof line, f))
        if (sscanf(line, "%d,%lf", &a, &cl) == 2)
            printf("alpha %d  cl %.4f\n", a, cl);
    fclose(f);
    return 0;
}
```

| Mode | Meaning |
|---|---|
| `"r"` | read. Fails if the file is missing |
| `"w"` | write. Erases an existing file |
| `"a"` | append |
| `"rb"`, `"wb"` | the same in binary |

Always check that `fopen` worked. `perror` prints the reason. Read with `fgets` and `sscanf`, not `while (!feof(f))`, which runs once too often.

## Binary files

```c run
#include <stdio.h>
#include <stdint.h>

int main(void)
{
    double u[4] = {1.5, 2.5, 3.5, 4.5}, v[4] = {0};
    int32_t n = 4;
    FILE *f = fopen("u.bin", "wb");
    fwrite(&n, sizeof n, 1, f);
    fwrite(u, sizeof u[0], n, f);
    fclose(f);

    f = fopen("u.bin", "rb");
    int32_t m;
    if (fread(&m, sizeof m, 1, f) != 1 || fread(v, sizeof v[0], m, f) != (size_t)m)
        return 1;
    fclose(f);
    printf("%d values, last %g\n", m, v[m - 1]);
    return 0;
}
```

Binary is smaller, faster and exact. It is not portable by itself: the reader must know the layout and byte order. NumPy reads this file with `np.fromfile("u.bin", dtype="<f8", offset=4)`. Fortran "unformatted" files add a 4-byte record length before and after each record. For anything shared, use HDF5 or CGNS: see [File formats](@data/file-formats).

## Command-line arguments

```c run
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    if (argc < 2) {
        fprintf(stderr, "usage: %s mach [gamma]\n", "ratio");
        printf("no arguments: argc = %d\n", argc);
        return 0;
    }
    double M = strtod(argv[1], NULL);
    double g = argc > 2 ? strtod(argv[2], NULL) : 1.4;
    printf("%g\n", 1 + (g - 1) / 2 * M * M);
    return 0;
}
```

`argc` counts the words on the command line, including the program's name in `argv[0]`. For options such as `-n 100`, use `getopt`.

:::challenge c Read a config line
Write `int parse(const char *line, char *key, double *value)` for lines like `MACH_NUMBER= 6.0`. Return 1 and fill both on success. Return 0 for a comment that starts with `%` or a line that does not fit. `key` has room for 64 bytes.
---start
#include <stdio.h>
#include <string.h>
#include <assert.h>

int parse(const char *line, char *key, double *value)
{
    return 0;
}
---test
int main(void)
{
    char k[64]; double v;
    assert(parse("MACH_NUMBER= 6.0", k, &v) == 1 && strcmp(k, "MACH_NUMBER") == 0 && v == 6.0);
    assert(parse("AOA=-2.5", k, &v) == 1 && strcmp(k, "AOA") == 0 && v == -2.5);
    assert(parse("% MACH= 3", k, &v) == 0);
    assert(parse("SOLVER= EULER", k, &v) == 0);
    puts("parser works");
}
---solution
#include <stdio.h>
#include <string.h>
#include <assert.h>

int parse(const char *line, char *key, double *value)
{
    if (line[0] == '%')
        return 0;
    return sscanf(line, " %63[^= ] = %lf", key, value) == 2;
}
---hint
`sscanf` with `%63[^= ]` reads up to 63 characters that are not `=` or a space.
:::

## Check yourself

??? `w` is a pointer to a struct with a member `p`. Write the expression for that member, using the arrow.
~ w->p
! It is short for `(*w).p`.

??? Open `out.csv` for writing and store the result in a new variable `f`, in one statement.
~ FILE *f = fopen("out.csv", "w");
! Follow it with `if (!f)`.

??? Write the double `T`, with 2 decimals and a new line, to the open file `f`.
~ fprintf(f, "%.2f\n", T);
! `printf(...)` is `fprintf(stdout, ...)`.

??? Write the call that saves the `n` doubles in `u` to the binary file `f`, using `sizeof *u`.
~ fwrite(u, sizeof *u, n, f);
~ fwrite(u, sizeof(*u), n, f);
~ fwrite(u, sizeof u[0], n, f);
! Address, size of one, how many, file. It returns how many were written.

??? Write the usual first line of a `main` that takes command-line arguments.
~ int main(int argc, char *argv[])
~ int main(int argc, char **argv)
! `argv[0]` is the program's name.

??? Which layout usually vectorizes better when a loop needs only the density of every cell?
- An array of structs
* A struct of arrays
! The densities are next to each other, so each cache line holds eight useful numbers.
