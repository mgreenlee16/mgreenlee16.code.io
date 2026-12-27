---
title: Compilers, build tools and editors
blurb: How source text becomes a program, how to read compiler errors, and how Make rebuilds only what changed.
mins: 35
---
## Compiled and interpreted

A **compiler** translates your whole program into machine code before it runs: C, C++, Fortran, Rust. An **interpreter** reads and runs it line by line: Python, MATLAB, the shell. Compiled loops are often 10 to 100 times faster, which is why solvers are compiled and their scripts are not. Julia sits between: it compiles each function the first time you call it.

NumPy and MATLAB are fast because the heavy work happens inside compiled libraries.

## What happens when you compile

```bash run
cat > hello.c <<'END'
#include <stdio.h>
#include <math.h>
int main(void) { printf("%.4f\n", sqrt(2.0)); return 0; }
END
gcc -Wall -O2 -c hello.c -o hello.o
gcc hello.o -o hello -lm
./hello
file hello.o | cut -d, -f1
```

1. The **preprocessor** pastes in `#include` files and expands `#define`.
2. The **compiler** turns each source file into an object file (`.o`).
3. The **linker** joins object files and libraries into a program.

An "undefined reference" is a *linker* error: the function was declared but its code was never supplied, usually because a `-l` library or a `.o` file is missing. "Undeclared" or "no such file" are *compiler* errors: a missing `#include` or `-I` path.

| Flag | Meaning |
|---|---|
| `-o name` | output file name |
| `-c` | compile only, do not link |
| `-Wall -Wextra` | turn on warnings. Always use them |
| `-g` | keep line numbers for the debugger |
| `-O0`, `-O2`, `-O3` | optimization: none, standard, aggressive |
| `-march=native` | use every instruction this CPU has. The program may not run elsewhere |
| `-ffast-math` | allow reordering that changes rounding and breaks NaN checks. Avoid until you have tests |
| `-Ipath` | extra folder for headers |
| `-Lpath -lname` | extra folder for libraries, and link `libname` |
| `-fopenmp` | turn on OpenMP |
| `-std=c17`, `-std=c++20` | which version of the language |

Compilers you will meet: `gcc`, `g++` and `gfortran` (GNU), `clang` (LLVM), `icx`, `icpx` and `ifx` (Intel), `nvc` (NVIDIA), and `cl` (Microsoft). On clusters, `mpicc`, `mpicxx` and `mpif90` wrap one of these.

## Reading errors

Fix the **first** error and compile again. One missing semicolon can cause twenty messages.

```bash run
cat > bad.c <<'END'
#include <stdio.h>
int main(void)
{
    double x = 2.0
    printf("%d\n", y);
}
END
gcc -Wall bad.c 2>&1 | grep -E "error|warning" | cut -c1-90
```

The format is file, line, column, message. The missing semicolon on line 4 is reported at the end of line 4, but some compilers point to the next line.

## Make

A `Makefile` lists targets, what they depend on, and how to build them. Make compares file times and rebuilds only what is out of date.

```bash run
cat > add.c <<'END'
double add(double a, double b) { return a + b; }
END
cat > main.c <<'END'
#include <stdio.h>
double add(double, double);
int main(void) { printf("%g\n", add(2, 3)); }
END
printf 'CC = gcc\nCFLAGS = -Wall -O2\n\nprog: main.o add.o\n\t$(CC) $^ -o $@ -lm\n\n%%.o: %%.c\n\t$(CC) $(CFLAGS) -c $< -o $@\n\nclean:\n\trm -f *.o prog\n\n.PHONY: clean\n' > Makefile
cat Makefile
echo "=== first build"; make
echo "=== after touching add.c"; touch -d "+5 seconds" add.c; make 2>/dev/null
./prog
```

- `$@` is the target, `$<` the first dependency, `$^` all of them.
- Recipes must start with a **Tab**, not spaces. "Missing separator" means you used spaces.
- `make -j8` builds eight files at once.

Large projects use CMake, which writes the Makefile for you. See [CMake and Eigen](@cpp/cmake-eigen).

## Editors

**VS Code** is a good default: install the C/C++, Python, MATLAB, Modern Fortran and Remote-SSH extensions. Remote-SSH lets you edit files on a cluster as if they were local. Useful keys: Ctrl+P opens a file, F12 jumps to a definition, Ctrl+Shift+F searches the project, and Alt+click adds cursors.

You will also land in a terminal editor at some point:

| Editor | Save | Quit |
|---|---|---|
| `nano file` | Ctrl+O | Ctrl+X |
| `vim file` | press `i` to type, Esc, then `:w` | `:q`, or `:q!` to drop changes |

## Check yourself

??? Compile `cone.c` into a program called `cone` with all common warnings, optimization level 2 and the math library. Put the options in the order warnings, optimization, source, output, library.
~$ gcc -Wall -O2 cone.c -o cone -lm
! The library goes last: the linker only takes from it what earlier files asked for.

??? The build prints: undefined reference to `MPI_Init`. Is this a compiler or a linker error, and what fixes it?
& It is a linker error. The header was found, so the code compiled, but the MPI library was not linked. Build with the wrapper `mpicc` instead of `gcc`.
+ It is a linker error
+ The library was not linked
+ Use `mpicc`, or add the right `-L` and `-l` flags

??? In a Makefile recipe, which automatic variable stands for the target?
~ $@
! And `$<` is the first dependency, `$^` all of them.

??? Make says "missing separator. Stop." What character must each recipe line start with? Type its name.
~ Tab
~ tab
~ a tab
! Many editors insert spaces when you press Tab, so set the editor to keep tabs in Makefiles.

??? Write the flag that lets the debugger show source lines.
~$ -g
! Combine it with `-O0` or `-Og`, because optimized code jumps around.

??? Why should you be careful with `-ffast-math` in a solver?
- It makes compiling slower
* It lets the compiler reorder arithmetic, so results change and NaN checks may be removed
- It only works on Intel processors
! The compiler may assume NaN and infinity never happen, so a test such as `x != x` can disappear.
