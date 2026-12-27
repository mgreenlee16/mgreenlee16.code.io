---
title: Decisions and loops
blurb: if, switch, for, while and do, with convergence loops and the bugs that hide in them.
mins: 35
---
## if and else

```c run
#include <stdio.h>

const char *regime(double M)
{
    if (M < 0.8)
        return "subsonic";
    else if (M < 1.2)
        return "transonic";
    else if (M < 5.0)
        return "supersonic";
    else
        return "hypersonic";
}

int main(void)
{
    double M[] = {0.3, 0.95, 2.5, 7.0};
    for (int i = 0; i < 4; i++)
        printf("%4.2f  %s\n", M[i], regime(M[i]));
    return 0;
}
```

Comparisons are `==`, `!=`, `<`, `<=`, `>`, `>=`. Combine them with `&&` (and), `||` (or) and `!` (not). Zero is false and anything else is true.

> [!warn]
> `if (x = 5)` assigns 5 to `x` and is always true. You meant `==`. `if (0 < x < 1)` also compiles, but it compares the *result* of `0 < x`, which is 0 or 1, with 1, so it is true only when `x` is not positive. Write `if (0 < x && x < 1)`.

`&&` and `||` stop as soon as the answer is known, so `if (i < n && a[i] > 0)` never reads past the end.

The conditional operator picks a value: `double pos = x > 0 ? x : 0;`

## switch

```c run
#include <stdio.h>

enum flux { ROE, HLLC, AUSM };

int main(void)
{
    enum flux f = HLLC;
    switch (f) {
    case ROE:
        puts("Roe");
        break;
    case HLLC:
        puts("HLLC");
        break;
    default:
        puts("other");
    }
    return 0;
}
```

Without `break`, execution falls into the next case. `switch` works on integers and enums, not on strings or doubles.

## for

```c
for (start; test; step) { body }
```

```c run
#include <stdio.h>

int main(void)
{
    double sum = 0;
    for (int i = 1; i <= 100; i++)
        sum += 1.0 / (i * (double)i);
    printf("%.6f\n", sum);              /* tends to pi^2/6 = 1.644934 */

    for (int j = 3; j > 0; j--)
        printf("%d ", j);
    printf("\n");

    for (int i = 0; i < 2; i++)         /* loops can be nested */
        for (int j = 0; j < 3; j++)
            printf("(%d,%d) ", i, j);
    printf("\n");
    return 0;
}
```

An array of `n` elements has indices `0` to `n - 1`, so the standard loop is `for (int i = 0; i < n; i++)`. Writing `<=` reads one past the end.

## while: iterate until converged

This is the shape of every iterative solver. Newton's method for the Mach number of an isentropic nozzle from $A/A^*$:

```c run
#include <stdio.h>
#include <math.h>

double area(double M)
{
    return pow((1 + 0.2 * M * M) / 1.2, 3) / M;
}

int main(void)
{
    double target = 53.18, M = 4.0, err = 1;    /* start on the supersonic side */
    int it = 0;
    while (err > 1e-10 && it < 50) {
        double f = area(M) - target;
        double df = (area(M + 1e-6) - area(M - 1e-6)) / 2e-6;
        double dM = f / df;
        M -= dM;
        err = fabs(dM);
        it++;
        printf("%2d  M = %.8f  change %.1e\n", it, M, err);
    }
    if (err > 1e-10)
        printf("did not converge\n");
    return 0;
}
```

Always limit the number of iterations and always report when it did not converge. `do { ... } while (test);` runs the body at least once.

`break` leaves the innermost loop. `continue` skips to its next pass.

## Debugging a loop

Print the first two passes and the last one. Most loop bugs are a wrong start, a wrong end, or a variable that should have been reset inside an outer loop but was not.

:::challenge c Prandtl–Meyer angle by bisection
Write `mach_from_nu(nu)`, which returns the Mach number whose Prandtl–Meyer angle is `nu` degrees ($\gamma = 1.4$), by bisection between 1 and 50. `pm(M)` is given.
---start
#include <stdio.h>
#include <math.h>
#include <assert.h>

#define PI 3.14159265358979324

double pm(double M)
{
    double b = sqrt(M * M - 1), k = sqrt(6.0);
    return (k * atan(b / k) - atan(b)) * 180 / PI;
}

double mach_from_nu(double nu)
{
    double lo = 1, hi = 50;
    /* halve the interval until hi - lo is below 1e-10 */
    return lo;
}
---test
int main(void)
{
    double M[] = {1.5, 2, 3, 6, 10};
    for (int i = 0; i < 5; i++)
        assert(fabs(mach_from_nu(pm(M[i])) - M[i]) < 1e-8);
    puts("inverts the Prandtl-Meyer function");
}
---solution
#include <stdio.h>
#include <math.h>
#include <assert.h>

#define PI 3.14159265358979324

double pm(double M)
{
    double b = sqrt(M * M - 1), k = sqrt(6.0);
    return (k * atan(b / k) - atan(b)) * 180 / PI;
}

double mach_from_nu(double nu)
{
    double lo = 1, hi = 50;
    while (hi - lo > 1e-10) {
        double mid = 0.5 * (lo + hi);
        if (pm(mid) < nu)
            lo = mid;
        else
            hi = mid;
    }
    return 0.5 * (lo + hi);
}
---hint
`pm` grows with M. If `pm(mid)` is smaller than `nu`, the answer is above `mid`.
:::

## Check yourself

??? Write the condition, for use inside `if ( )`, that is true when `M` is between 1.2 and 5, not including the ends.
~ M > 1.2 && M < 5
~ 1.2 < M && M < 5
~ M > 1.2 && M < 5.0
~ 1.2 < M && M < 5.0
~ M < 5 && M > 1.2
! C has no chained comparison. Two tests joined by `&&` are needed.

??? Write the `for` header that visits the interior points of an array with `n` points: indices 1 to n − 2, using `int i`.
~ for (int i = 1; i < n - 1; i++)
~ for (int i = 1; i <= n - 2; i++)
~ for (int i = 1; i < n - 1; ++i)
! Interior loops leave the first and last points for the boundary conditions.

??? How many times does the body run?
```c
for (int i = 0; i <= 10; i += 3)
```
= 4 ~ 0
! `i` takes the values 0, 3, 6 and 9.

??? Which keyword skips the rest of the body and goes on with the next pass of the loop?
~ continue
~ continue;
! `break` leaves the loop entirely.

??? Using the conditional operator, set the double `m` to the larger of `a` and `b`. Declare it in the same statement.
~ double m = a > b ? a : b;
~ double m = (a > b) ? a : b;
~ double m = a < b ? b : a;
~ double m = (a < b) ? b : a;
! `fmax(a, b)` does the same and handles NaN.

??? Why must an iterative solver's `while` loop test the iteration count as well as the error?
- Because C requires two conditions
* Because it may never converge, or the error may become NaN, and the loop must still end
- Because the error is an integer
! With NaN, the test `err > tol` is false and the loop ends at once, so also check `isnan(err)` before you trust the result.
