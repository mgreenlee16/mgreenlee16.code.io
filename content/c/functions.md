---
title: Functions and programs in several files
blurb: Declarations, passing values and pointers, scope, headers, and splitting a program so it can be tested.
mins: 35
---
## Defining and calling

```c run
#include <stdio.h>
#include <math.h>

/* A declaration (prototype) tells the compiler the types before the first call. */
double sutherland(double T);

int main(void)
{
    for (int T = 100; T <= 400; T += 100)
        printf("%d K  %.3e Pa s\n", T, sutherland(T));
    return 0;
}

double sutherland(double T)
{
    const double mu0 = 1.716e-5, T0 = 273.15, S = 110.4;
    return mu0 * pow(T / T0, 1.5) * (T0 + S) / (T + S);
}
```

A function that returns nothing has type `void`. A function without parameters is written `f(void)`.

## Arguments are copied

C passes **by value**: the function gets its own copy. To change the caller's variable, pass its address:

```c run
#include <math.h>
#include <stdio.h>

/* Returns 0 on success. Results go out through pointers. */
int isentropic(double M, double *T0T, double *p0p)
{
    if (M < 0)
        return 1;
    *T0T = 1 + 0.2 * M * M;
    *p0p = pow(*T0T, 3.5);
    return 0;
}

int main(void)
{
    double T, p;
    if (isentropic(6.0, &T, &p) == 0)
        printf("T0/T = %.2f, p0/p = %.0f\n", T, p);
    return 0;
}
```

This is also the usual pattern for errors: the return value says whether it worked. Arrays are passed as a pointer to the first element, so a function *can* change an array, and it does not know the length. Pass `n` too:

```c
double mean(const double *x, int n);
```

`const` promises that the function only reads.

## Scope and lifetime

- A variable declared inside braces exists only there, and disappears when the block ends.
- `static` inside a function keeps the value between calls. `static` in front of a function hides it from other files.
- Global variables can be seen everywhere. Avoid them: they make code hard to test and unsafe with threads.

> [!warn]
> Never return the address of a local variable. The memory is reused as soon as the function returns.

## Recursion

```c run
#include <stdio.h>

double simpson(double (*f)(double), double a, double b, double tol)
{
    double m = (a + b) / 2, h = b - a;
    double whole = h / 6 * (f(a) + 4 * f(m) + f(b));
    double l = h / 12 * (f(a) + 4 * f((a + m) / 2) + f(m));
    double r = h / 12 * (f(m) + 4 * f((m + b) / 2) + f(b));
    double e = l + r - whole;
    if (e < 15 * tol && e > -15 * tol)
        return l + r + e / 15;
    return simpson(f, a, m, tol / 2) + simpson(f, m, b, tol / 2);
}

double witch(double x) { return 1 / (1 + 25 * x * x); }

int main(void)
{
    printf("%.8f\n", simpson(witch, -1, 1, 1e-9));
    return 0;
}
```

`double (*f)(double)` is a **function pointer**: a function passed as an argument. ODE solvers, optimizers and `qsort` all use it.

## Several files

`gas.h` says what exists:

```c file=gas.h
#ifndef GAS_H
#define GAS_H

#define GAMMA 1.4

double sound_speed(double T);

#endif
```

`gas.c` defines it, and `main.c` uses it:

```c file=gas.c
#include <math.h>
#include "gas.h"

double sound_speed(double T) { return sqrt(GAMMA * 287.05 * T); }
```

```bash
gcc -Wall -c gas.c
gcc -Wall -c main.c
gcc gas.o main.o -o main -lm
```

The `#ifndef` lines are an **include guard**: they stop the header from being read twice. Headers hold declarations, macros and types. Definitions go in `.c` files, or the linker reports "multiple definition".

:::challenge c Two results through pointers
Write `void minmax(const double *x, int n, double *lo, double *hi)` that finds the smallest and largest values of an array.
---start
#include <stdio.h>
#include <assert.h>

/* write minmax here */
---test
int main(void)
{
    double a[] = {3, -2, 8, 0.5}, one[] = {-7}, lo, hi;
    minmax(a, 4, &lo, &hi);
    assert(lo == -2 && hi == 8);
    minmax(one, 1, &lo, &hi);
    assert(lo == -7 && hi == -7);
    puts("minmax works");
}
---solution
#include <stdio.h>
#include <assert.h>

void minmax(const double *x, int n, double *lo, double *hi)
{
    *lo = *hi = x[0];
    for (int i = 1; i < n; i++) {
        if (x[i] < *lo) *lo = x[i];
        if (x[i] > *hi) *hi = x[i];
    }
}
---hint
Start both results at `x[0]`, not at 0.
:::

## Check yourself

??? Write the prototype of a function `drag` that takes doubles `rho`, `V`, `S` and `cd`, in that order, and returns a double.
~ double drag(double rho, double V, double S, double cd);
~ double drag(double, double, double, double);
! A prototype ends with a semicolon and has no body.

??? Write the prototype of `mean`: it reads, without changing, an array of doubles `x` with `int n` elements and returns a double.
~ double mean(const double *x, int n);
~ double mean(const double x[], int n);
~ double mean(double const *x, int n);
! `x[]` and `*x` mean the same in a parameter list.

??? `solve` is declared `int solve(double M, double *p);`. Call it with Mach 6 and store its result in the double variable `p0`. Ignore the return value.
~ solve(6.0, &p0);
~ solve(6, &p0);
! `&p0` gives the function somewhere to write.

??? Write the parameter declaration for a pointer named `f` to a function that takes one double and returns a double.
~ double (*f)(double)
~ double (*f)(double x)
! Without the brackets around `*f` it would be a function returning a pointer.

??? What does the program print?
```c
void add(int x) { x += 10; }
int main(void) { int a = 5; add(a); printf("%d", a); }
```
= 5 ~ 0
! `add` changes its own copy.

??? The linker says "multiple definition of `sound_speed`". What probably happened, and how do you fix it?
& The function body is in a header that two `.c` files include, so it was compiled twice. Leave only the prototype in the header and move the body to one `.c` file, or mark it `static inline`.
+ A definition is in a header included by more than one file
+ Keep the declaration in the header and the body in one `.c` file
