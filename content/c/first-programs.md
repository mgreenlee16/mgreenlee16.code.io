---
title: First C programs
blurb: Types, variables, arithmetic, printf and scanf, and the traps that catch everyone in week one.
mins: 40
---
## The smallest useful program

```c run
#include <stdio.h>

int main(void)
{
    double mach = 6.0;
    double ratio = 1.0 + 0.2 * mach * mach;
    printf("T0/T at Mach %.1f is %.2f\n", mach, ratio);
    return 0;
}
```

- `#include <stdio.h>` brings in the declarations for input and output.
- Every program starts in `main`. It returns 0 when all went well, and the shell can check that.
- Every statement ends with a semicolon. Braces group statements.
- `/* ... */` and `// ...` are comments.

Compile and run it on your machine:

```bash
gcc -std=c17 -Wall -Wextra -O2 ratio.c -o ratio -lm
./ratio
```

## Types

C makes you say what each variable is, because the type decides how many bytes it takes and which instructions work on it.

```c run
#include <stdio.h>
#include <limits.h>
#include <stdint.h>

int main(void)
{
    printf("char   %zu byte\n", sizeof(char));
    printf("int    %zu bytes, up to %d\n", sizeof(int), INT_MAX);
    printf("long   %zu bytes\n", sizeof(long));
    printf("float  %zu bytes\n", sizeof(float));
    printf("double %zu bytes\n", sizeof(double));
    int64_t cells = 3000000000;
    printf("cells  %lld\n", (long long)cells);
    return 0;
}
```

| Type | Use it for |
|---|---|
| `int` | counts, indices |
| `size_t` | sizes and array lengths. Never negative |
| `int32_t`, `int64_t`, `uint8_t` | exact widths, from `stdint.h`: files, hardware registers |
| `float` | 7 digits. Large data, GPUs, some microcontrollers |
| `double` | 16 digits. Your default for physics |
| `char` | one character or one byte |
| `bool` | true or false, from `stdbool.h` |

A variable has no value until you give it one. Reading it before then is undefined behavior, so initialize when you declare. `const` marks values that must not change: `const double GAMMA = 1.4;`.

> [!warn]
> An `int` stops at 2,147,483,647. A mesh of 600 million cells with 5 variables has 3 billion entries, which overflows. Signed overflow is undefined behavior in C, not a wrap-around you can rely on.

## Arithmetic

```c run
#include <stdio.h>

int main(void)
{
    printf("%d\n", 7 / 2);          /* integer division drops the rest */
    printf("%d\n", 7 % 2);          /* remainder */
    printf("%.2f\n", 7 / 2.0);      /* one double makes it real */
    printf("%.2f\n", 1 / 2 * 9.81); /* 1/2 is 0! */
    printf("%.2f\n", (double)7 / 2);
    int i = 5;
    i += 3;
    i++;
    printf("%d\n", i);
    return 0;
}
```

There is no power operator. `x^2` compiles, but `^` is bitwise exclusive-or. Write `x * x`, or `pow(x, 2.5)` from `math.h`. Trigonometric functions take radians.

`math.h` has `sqrt`, `pow`, `exp`, `log` (natural), `log10`, `sin`, `cos`, `atan2(y, x)`, `fabs`, `fmax`, `fmin`, `hypot`, `tanh`, `floor`, `ceil` and `round`. Link with `-lm`. `M_PI` is not part of standard C: it works with `-std=gnu17`, but with `-std=c17` you must define it, `#define PI 3.14159265358979324`. Use `fabs`, not `abs`, for doubles: `abs` is for integers.

## printf

| Format | Prints |
|---|---|
| `%d` | int |
| `%ld`, `%lld`, `%zu` | long, long long, size_t |
| `%f`, `%.3f`, `%10.3f` | double, 3 decimals, in a field 10 wide |
| `%e`, `%.4e` | scientific notation |
| `%g` | the shorter of the two |
| `%c`, `%s`, `%p` | character, string, address |
| `%%` | a percent sign |

`\n` is a new line and `\t` a tab. A wrong format, such as `%d` for a double, prints garbage. `-Wall` warns about it.

## scanf

```c
double mach;
if (scanf("%lf", &mach) != 1) {
    fprintf(stderr, "Please type a number\n");
    return 1;
}
```

`scanf` needs the *address* of the variable, hence the `&`. A double is `%lf` for `scanf` but `%f` for `printf`. It returns how many items it read. Check it.

:::challenge c Normal shock ratios
Complete `p2p1(M, g)` and `rho2rho1(M, g)` for a normal shock:

$$\frac{p_2}{p_1} = 1 + \frac{2\gamma}{\gamma+1}(M^2-1), \qquad \frac{\rho_2}{\rho_1} = \frac{(\gamma+1)M^2}{(\gamma-1)M^2+2}$$
---start
#include <stdio.h>
#include <math.h>
#include <assert.h>

double p2p1(double M, double g)
{
    return 0;
}

double rho2rho1(double M, double g)
{
    return 0;
}
---test
int main(void)
{
    assert(fabs(p2p1(2, 1.4) - 4.5) < 1e-12);
    assert(fabs(rho2rho1(2, 1.4) - 2.6666666666666667) < 1e-12);
    assert(fabs(p2p1(1, 1.3) - 1) < 1e-12);
    assert(fabs(rho2rho1(1e6, 1.4) - 6) < 1e-6);
    puts("shock ratios are right");
}
---solution
#include <stdio.h>
#include <math.h>
#include <assert.h>

double p2p1(double M, double g)
{
    return 1 + 2 * g / (g + 1) * (M * M - 1);
}

double rho2rho1(double M, double g)
{
    return (g + 1) * M * M / ((g - 1) * M * M + 2);
}
:::

## Check yourself

??? What does this print?
```c
printf("%d", 17 / 5 + 17 % 5);
```
= 5 ~ 0
! 17 / 5 is 3 and the remainder is 2.

??? Declare a constant double called `GAMMA` equal to 1.4.
~ const double GAMMA = 1.4;
~ double const GAMMA = 1.4;
! `const` lets the compiler reject accidental changes.

??? Print the double `cd` in scientific notation with 4 decimals, followed by a new line.
~ printf("%.4e\n", cd);
! For 0.0123 this prints `1.2300e-02`.

??? Read one double from the keyboard into the variable `alpha` (just the call, ending with a semicolon).
~ scanf("%lf", &alpha);
! `%lf` for a double and `&` for its address. Forgetting `&` usually crashes.

??? Write the expression for the square root of $x^2 + y^2$ using one function from `math.h`.
~ hypot(x, y)
~ hypot(y, x)
~ sqrt(x * x + y * y)
~ sqrt(pow(x, 2) + pow(y, 2))
! `hypot` also avoids overflow when `x` is huge.

??? A student writes `double q = 1/2 * rho * V*V;` and always gets 0. Explain why and fix the line.
& `1/2` is integer division and gives 0, so the whole product is 0. Write `0.5 * rho * V * V`, or `1.0/2`.
+ `1/2` is integer division and equals 0
+ Use `0.5` or `1.0/2`
