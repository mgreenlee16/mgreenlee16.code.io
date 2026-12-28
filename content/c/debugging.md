---
title: Debugging C
blurb: gdb, sanitizers, assertions and a method for finding the bug instead of guessing.
mins: 35
---
## A method

1. **Make it repeat.** Same input, same failure. Fix the random seed.
2. **Make it small.** A 10-cell mesh that fails is worth more than a million cells.
3. **Read the first error**, not the last.
4. **Guess one cause, then test it.** Change one thing at a time.
5. **Split the problem.** Is the array right before the loop? After it? Halve the distance each time. `git bisect` does this over your history.
6. **Add a test** that would have caught it.

## Let the compiler help

```bash
gcc -std=c17 -Wall -Wextra -Wshadow -Wconversion -g -Og \
    -fsanitize=address,undefined solver.c -o solver -lm
```

- `-fsanitize=address` finds reads and writes outside arrays, use after free, and leaks.
- `-fsanitize=undefined` finds integer overflow, bad shifts and null pointers.
- `-fsanitize=thread` finds data races between threads.

```bash run
cat > over.c <<'END'
#include <stdio.h>
int main(void)
{
    int nx = 60000, ny = 60000;
    int n = nx * ny;
    printf("%d cells\n", n);
}
END
gcc -g -fsanitize=undefined over.c -o over
./over 2>&1
```

The mesh has 3.6 billion cells, which does not fit in an `int`.

## gdb

Compile with `-g`, then `gdb ./solver`:

| Command | Short | Does |
|---|---|---|
| `run args` | `r` | start |
| `break file.c:42`, `break func` | `b` | stop there |
| `break 42 if i == 100` | | stop only when true |
| `next` | `n` | next line, stepping over calls |
| `step` | `s` | next line, stepping into calls |
| `continue` | `c` | run to the next stop |
| `print x`, `print u[0]@5` | `p` | show a value, show 5 array elements |
| `backtrace` | `bt` | which calls led here |
| `frame 2` | `f` | look at a caller |
| `watch x` | | stop when `x` changes |
| `quit` | `q` | leave |

```bash
gdb ./solver
(gdb) run
Program received signal SIGFPE, Arithmetic exception.
(gdb) bt
(gdb) frame 1
(gdb) print rho
```

After a crash, `backtrace` is nearly always the first command to type. VS Code's debugger is the same thing with buttons. To debug one MPI rank, start `xterm -e gdb ./solver` under `mpirun`.

### Debug in the browser

You can practice this without installing anything. The program below should print 5.00. Run it first, then find out why it does not:

```c run
#include <stdio.h>

double average(const double *u, int n)
{
    double sum = 0.0;
    for (int i = 0; i <= n; i++)
        sum += u[i];
    return sum / n;
}

int main(void)
{
    double data[5] = {2.0, 4.0, 6.0, 8.0, 100.0};
    printf("average of the first four: %.2f\n", average(data, 4));
}
```

1. Choose **Open in**, then **OnlineGDB**. The code is copied and the site opens in a new tab.
2. Replace the example there with the copied code. Set a breakpoint on the line `sum += u[i];` by clicking beside its line number.
3. Press **Debug**. The program stops at the breakpoint.
4. Continue from stop to stop, and watch `i` and `sum` in the list of local variables. The commands of the table above also work in its console.

How many times does the loop stop, and what is `i` the last time? Then correct one character.

> [!check]
> [OnlineGDB's manual](https://docs.onlinegdb.com/IDE/) names every button: **Step Over** runs a line without entering functions, **Step Into** enters them, **Step Out** leaves. You can check the answer without a debugger too: add `printf("%d ", i);` to the loop and press Run.

## Catch NaN where it starts

```c run
#define _GNU_SOURCE
#include <fenv.h>
#include <math.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>

static void stop(int s)
{
    (void)s;
    puts("invalid operation caught");
    exit(0);
}

int main(void)
{
    signal(SIGFPE, stop);
    feenableexcept(FE_INVALID | FE_DIVBYZERO | FE_OVERFLOW);
    volatile double p = -1.0;
    double a = sqrt(1.4 * p / 1.0);     /* negative pressure */
    printf("%g\n", a);
    return 0;
}
```

`feenableexcept` is a GNU extension. In gdb you would land on the `sqrt` line itself.

## Assertions

```c
#include <assert.h>
assert(rho > 0 && "density must stay positive");
```

An assertion states what must be true. It stops the program with the file and line if it is not, and `-DNDEBUG` removes it from release builds. Use it for bugs in your code, not for bad user input.

## Testing numerics

- Compare with an exact solution, and check the **order** of the error as the mesh is refined.
- Check conserved totals: mass in equals mass out.
- Check symmetry: a symmetric problem must give a symmetric answer, to rounding.
- Check limits: zero velocity stays zero, and uniform flow stays uniform (*freestream preservation*).

:::challenge c Fix the program
This program should print the average of the array, `2.5`. It has three bugs. Find and fix them.
---start
#include <stdio.h>

double mean(const double *x, int n)
{
    double s;
    for (int i = 0; i <= n; i++)
        s += x[i];
    return s / n;
}

int main(void)
{
    double x[] = {1, 2, 3, 4};
    printf("%d\n", mean(x, 4));
    return 0;
}
---expect
2.5
---solution
#include <stdio.h>

double mean(const double *x, int n)
{
    double s = 0;                  /* was not initialized */
    for (int i = 0; i < n; i++)    /* <= read past the end */
        s += x[i];
    return s / n;
}

int main(void)
{
    double x[] = {1, 2, 3, 4};
    printf("%g\n", mean(x, 4));    /* %d is for int */
    return 0;
}
:::

## Check yourself

??? In gdb, which command shows the chain of function calls that led to the crash?
~ backtrace
~ bt
~ where
! Then `frame 1` moves to the caller.

??? In gdb, set a breakpoint at line 88 of `flux.c` that stops only when `i` equals 500.
~ break flux.c:88 if i == 500
~ b flux.c:88 if i == 500
~ break flux.c:88 if i==500
! A condition saves you from pressing continue 500 times.

??? In gdb, print the first 10 elements of the array that the pointer `u` points to.
~ print u[0]@10
~ p u[0]@10
~ print *u@10
~ p *u@10
! The `@` means "this many, starting here".

??? Write the gcc flag that turns on both the address and the undefined-behavior sanitizers.
~$ -fsanitize=address,undefined
~$ -fsanitize=undefined,address
! Add `-g` so that the report has line numbers.

??? Write an assertion that the double `p` is positive.
~ assert(p > 0);
~ assert(p > 0.0);
! NaN fails this test too, because every comparison with NaN is false.

??? Your solver gives NaN at step 3,214. Describe how you would find the cause.
& Restart just before the failure or make a smaller case that also fails. Trap floating-point exceptions, or check density and pressure each step, to find the first cell and line where a bad value appears. Look at what is special there, such as a boundary, a bad cell or a time step that is too large, and change one thing at a time.
+ Make the failure repeatable and small
+ Find the first bad value, in time and place, not the last
+ Trap invalid operations or check for negative density and pressure
+ Test one cause at a time
