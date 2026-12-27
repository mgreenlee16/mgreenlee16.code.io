---
title: From C to C++
blurb: Streams, strings, auto, namespaces and overloading. What C++ adds, and which C habits to drop.
mins: 30
---
## Why C++

OpenFOAM, SU2, Kokkos, deal.II and most game and flight-simulation engines are C++. It runs as fast as C, and its types can manage memory, check units and stand for matrices or fields.

Nearly all C code compiles as C++. Good C++ looks different, though.

```cpp run
#include <iostream>
#include <iomanip>
#include <string>
#include <cmath>

int main()
{
    std::string name = "cone";
    name += "_M6";
    double M = 6.0;
    std::cout << name << " has " << name.size() << " characters\n";
    std::cout << std::fixed << std::setprecision(3)
              << "beta = " << std::sqrt(M * M - 1) << '\n';
}
```

| In C | In C++ |
|---|---|
| `printf("%g\n", x)` | `std::cout << x << '\n'`, or `std::println` in C++23 |
| `scanf("%lf", &x)` | `std::cin >> x` |
| `char s[64]`, `strcmp` | `std::string`, `==` |
| `malloc`, `free` | `std::vector` |
| `#define N 100` | `constexpr int N = 100;` |
| `NULL` | `nullptr` |
| `(double)n` | `static_cast<double>(n)` or `double(n)` |
| `<math.h>` | `<cmath>` and `std::sqrt` |

`main` may leave out `return 0;`. Compile with `g++ -std=c++20 -Wall -Wextra -O2`.

## Namespaces

Names from the standard library live in `std::`. That stops your `vector` from clashing with theirs. `using std::cout;` brings in one name. Avoid `using namespace std;` in headers: it forces the choice on everyone who includes them. OpenFOAM keeps its names in `Foam::`.

```cpp run
#include <iostream>

namespace gas {
    constexpr double gamma = 1.4;
    constexpr double R = 287.05;
    double pressure(double rho, double T) { return rho * R * T; }
}

int main() { std::cout << gas::pressure(1.225, 288.15) << '\n'; }
```

## auto and initialization

`auto` takes the type from the value: `auto n = cells.size();`. Use it when the type is obvious or very long.

Braces initialize anything and refuse to lose information: `int n{3.7};` is an error, while `int n = 3.7;` silently gives 3.

## Overloading and default arguments

Functions can share a name if their parameters differ:

```cpp run
#include <iostream>
#include <complex>
#include <string>

double sq(double x) { return x * x; }
std::complex<double> sq(std::complex<double> z) { return z * z; }

double stagnation(double T, double M, double gamma = 1.4)
{
    return T * (1 + (gamma - 1) / 2 * M * M);
}

int main()
{
    std::cout << sq(3) << ' ' << sq({0.0, 2.0}) << '\n';
    std::cout << stagnation(50, 6) << ' ' << stagnation(50, 6, 1.3) << '\n';
}
```

## Strings and files

```cpp run
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>

int main()
{
    std::ofstream("polar.csv") << "alpha,cl\n0,0.01\n4,0.45\n";

    std::ifstream in("polar.csv");
    if (!in) { std::cerr << "cannot open polar.csv\n"; return 1; }
    std::string line;
    std::getline(in, line);                 // header
    while (std::getline(in, line)) {
        std::istringstream row(line);
        double a, cl;
        char comma;
        row >> a >> comma >> cl;
        std::cout << "alpha " << a << "  cl " << cl << '\n';
    }
}                                           // the file closes itself here
```

:::challenge cpp Overload kinetic
Write two functions called `kinetic`. One takes `(double rho, double u)` and returns $\tfrac12\rho u^2$. The other takes `(double rho, double u, double v)` and returns $\tfrac12\rho(u^2+v^2)$.
---start
#include <cassert>
#include <iostream>

// write both functions here
---test
int main()
{
    assert(kinetic(2.0, 3.0) == 9.0);
    assert(kinetic(2.0, 3.0, 4.0) == 25.0);
    std::cout << "both overloads work\n";
}
---solution
#include <cassert>
#include <iostream>

double kinetic(double rho, double u) { return 0.5 * rho * u * u; }

double kinetic(double rho, double u, double v)
{
    return kinetic(rho, u) + kinetic(rho, v);
}
:::

## Check yourself

??? Write one statement that prints the text `cd = `, the double `cd` and a new line (`'\n'`) with `std::cout`.
~ std::cout << "cd = " << cd << '\n';
~ std::cout << "cd = " << cd << "\n";
~ std::cout << "cd = " << cd << std::endl;
! `std::endl` also flushes the buffer, which is slow inside loops.

??? Declare a compile-time constant double `kappa` equal to 0.41.
~ constexpr double kappa = 0.41;
~ constexpr double kappa{0.41};
! `constexpr` is a real typed constant, unlike `#define`.

??? Read the next line of the input stream `in` into the string `line`.
~ std::getline(in, line);
! It returns the stream, so `while (std::getline(in, line))` loops to the end of the file.

??? Convert the int `n` to double with a C++ cast. Write only the expression.
~ static_cast<double>(n)
~ double(n)
~ double{n}
! The named cast is easy to search for.

??? What does `int n{2.9};` do?
- Sets n to 2
- Sets n to 3
* Fails to compile
! Brace initialization forbids conversions that lose information.
