---
title: Pointers
blurb: What an address is, how & and * work, and the four mistakes behind most crashes.
mins: 45
---
## A variable is a box with an address

Memory is one long row of numbered bytes. A variable is a box there. A **pointer** is a variable that holds the address of another box.

```c run
#include <stdio.h>

int main(void)
{
    double T = 300;
    double *p = &T;       /* p holds the address of T */

    printf("T  = %g\n", T);
    printf("*p = %g\n", *p);
    *p = 450;             /* write through the pointer */
    printf("T  = %g\n", T);
    printf("a pointer takes %zu bytes\n", sizeof p);
    return 0;
}
```

| Expression | Read it as |
|---|---|
| `&x` | the address of `x` |
| `*p` | the thing `p` points to |
| `double *p` | declares `p` as a pointer to double |
| `p = &x` | make `p` point to `x` |
| `*p = 3` | store 3 in the thing `p` points to |

The star does two jobs: in a declaration it makes a pointer, in an expression it follows one.

:::lab memory {"p":"ptr"}

## Why pointers exist

1. A function can change its caller's variables: `scanf("%lf", &x)`.
2. Large data is passed without copying.
3. Memory whose size is known only at run time comes from `malloc`, which returns a pointer.
4. Linked structures: trees, lists, meshes.

## Pointers and arrays

Used in an expression, an array name becomes a pointer to its first element. Adding 1 to a pointer moves it one *element*, not one byte.

```c run
#include <stdio.h>

int main(void)
{
    double v[] = {10, 20, 30, 40};
    double *p = v;                       /* same as &v[0] */

    printf("%g %g\n", v[2], *(v + 2));   /* identical by definition */
    p++;
    printf("%g\n", *p);
    printf("%g\n", p[1]);                /* p[1] is *(p + 1) */
    printf("%td elements apart\n", &v[3] - p);

    double sum = 0;
    for (const double *q = v; q < v + 4; q++)
        sum += *q;
    printf("%g\n", sum);
    return 0;
}
```

An array is not a pointer, though. `sizeof v` is 32 here; `sizeof p` is 8. Inside a function that receives `double *x`, the length is gone.

`*p++` returns what `p` points to and then moves `p`. `(*p)++` adds one to the value.

## const

Read declarations from right to left:

| Declaration | Meaning |
|---|---|
| `const double *p` | pointer to const double: you cannot change `*p` |
| `double *const p` | const pointer: you cannot change where it points |
| `const double *const p` | neither |

## Pointers to pointers and void

`double **a` points to a pointer. It is used for tables of rows and to let a function change a pointer. `void *` holds an address of unknown type. `malloc` returns one, and C converts it for you.

`NULL` is the pointer to nothing. Following it crashes at once, which is much better than a random address, so set pointers to `NULL` when they have nothing to point to.

## The four classic mistakes

```c
int *p;          *p = 5;                 // 1. uninitialized: writes to a random place
int *f(void) { int x = 5; return &x; }   // 2. address of a dead local variable
int a[3];        a[3] = 7;               // 3. one past the end
free(q);         q[0] = 1;               // 4. use after free
```

None of these must crash. That is what makes them dangerous: the program may give wrong numbers instead. Compile tests with `-fsanitize=address,undefined`, which catches all four:

```bash run
cat > bad.c <<'END'
#include <stdio.h>
#include <stdlib.h>
int main(void)
{
    int *a = malloc(3 * sizeof *a);
    a[3] = 7;
    printf("%d\n", a[3]);
    free(a);
}
END
gcc -g -fsanitize=address bad.c -o bad
./bad 2>&1 | grep -E "ERROR|bad.c:" | head -n 2 | sed -E 's/0x[0-9a-f]+/0x…/g; s/==[0-9]+==//; s|/[^ ]*/||g' | cut -d' ' -f1-6
```

The report names the kind of error and line 6 of the file.

:::challenge c Reverse an array in place
Write `void reverse(double *x, int n)` using two pointers that walk toward each other.
---start
#include <stdio.h>
#include <assert.h>

void reverse(double *x, int n)
{
    double *a = x, *b = x + n - 1;
    /* swap *a and *b while a is before b */
}
---test
int main(void)
{
    double v[] = {1, 2, 3, 4, 5}, w[] = {7, 8};
    reverse(v, 5);
    reverse(w, 2);
    assert(v[0] == 5 && v[1] == 4 && v[2] == 3 && v[3] == 2 && v[4] == 1);
    assert(w[0] == 8 && w[1] == 7);
    puts("reversed");
}
---solution
#include <stdio.h>
#include <assert.h>

void reverse(double *x, int n)
{
    double *a = x, *b = x + n - 1;
    while (a < b) {
        double t = *a;
        *a++ = *b;
        *b-- = t;
    }
}
:::

## Check yourself

??? Declare a pointer `p` to double and make it point to the double `x`, in one statement.
~ double *p = &x;
! The star belongs to the declaration. `p` gets the address.

??? With `p` pointing to `x`, write the statement that adds 1.5 to `x` using only `p`.
~ *p += 1.5;
~ *p = *p + 1.5;
! `p += 1.5` would not even compile: that moves the pointer.

??? Write the expression, using `*` and `+` but no square brackets, that means the same as `a[i]`.
~ *(a + i)
~ *(i + a)
! This is how C defines `a[i]`.

??? What does this print?
```c
int v[5] = {2, 4, 6, 8, 10};
int *p = v + 1;
printf("%d", *(p + 2) - p[-1]);
```
= 6 ~ 0
! `*(p + 2)` is `v[3]` = 8 and `p[-1]` is `v[0]` = 2.

??? Declare `q` as a pointer through which you may read an array of doubles but not change it. No initial value.
~ const double *q;
~ double const *q;
! `double *const q` would freeze the pointer instead.

??? Write a complete `swap` function for two doubles `a` and `b` passed by address, using a temporary `t`. The first body line is `double t = *a;`. Write the next two statements.
~ *a = *b; *b = t;
! Both sides need the star: you are moving values, not addresses.
