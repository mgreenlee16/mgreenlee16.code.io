---
title: Templates
blurb: Write a function or class once for any type, and let the compiler generate fast code for each.
mins: 35
---
## Function templates

```cpp run
#include <complex>
#include <iostream>

template <typename T>
T horner(const double* c, int n, T x)
{
    T r = 0;
    for (int i = n - 1; i >= 0; i--) r = r * x + c[i];
    return r;
}

int main()
{
    double c[] = {1, 0, 3};                       // 1 + 3x^2
    std::cout << horner(c, 3, 2.0) << ' ' << horner(c, 3, 2.0f) << ' '
              << horner(c, 3, std::complex<double>(0, 1)) << '\n';
}
```

The compiler writes one version for each type you use. There is no cost at run time. The price is longer compile times and long error messages, and the code must normally sit in a header.

## Why solvers use them

**Automatic differentiation**: replace `double` with a type that carries a derivative, and the same solver computes gradients. SU2 builds its adjoint this way, with CoDiPack.

```cpp run
#include <cmath>
#include <iostream>

struct Dual { double v, d; };
Dual operator+(Dual a, Dual b) { return {a.v + b.v, a.d + b.d}; }
Dual operator*(Dual a, Dual b) { return {a.v * b.v, a.d * b.v + a.v * b.d}; }
Dual operator+(double a, Dual b) { return {a + b.v, b.d}; }
Dual operator*(double a, Dual b) { return {a * b.v, a * b.d}; }
Dual pow(Dual a, double n) { return {std::pow(a.v, n), n * std::pow(a.v, n - 1) * a.d}; }

template <typename T>
T p0_over_p(T M)
{
    using std::pow;
    return pow(1.0 + 0.2 * M * M, 3.5);
}

int main()
{
    std::cout << p0_over_p(2.0) << '\n';
    Dual r = p0_over_p(Dual{2.0, 1.0});          // seed dM/dM = 1
    std::cout << r.v << ", derivative " << r.d << '\n';
    double h = 1e-6;
    std::cout << "check " << (p0_over_p(2 + h) - p0_over_p(2 - h)) / (2 * h) << '\n';
}
```

## Class templates

```cpp run
#include <array>
#include <iostream>

template <typename T, int N>
struct State {
    std::array<T, N> q{};
    T& operator[](int i) { return q[i]; }
    const T& operator[](int i) const { return q[i]; }
};

template <typename T, int N>
State<T, N> operator+(State<T, N> a, const State<T, N>& b)
{
    for (int i = 0; i < N; i++) a[i] += b[i];
    return a;
}

int main()
{
    State<double, 4> U{{1, 2, 3, 4}}, V{{1, 1, 1, 1}};
    auto W = U + V;
    std::cout << W[0] << ' ' << W[3] << '\n';
}
```

`N` is a template parameter that is a number. The compiler knows it, so it can unroll the loop. `std::vector<double>`, `Eigen::Matrix<double, 3, 3>` and OpenFOAM's `GeometricField<vector, fvPatchField, volMesh>` (whose short name is `volVectorField`) are class templates.

## Concepts and if constexpr

C++20 **concepts** state what a type must support, so errors are readable:

```cpp run
#include <concepts>
#include <iostream>
#include <type_traits>

template <std::floating_point T>
T half(T x) { return x / 2; }

template <typename T>
const char* kind()
{
    if constexpr (std::is_same_v<T, float>) return "single";
    else return "double or other";
}

int main()
{
    std::cout << half(3.0) << ' ' << kind<float>() << '\n';
    // half(3) would not compile: int is not a floating-point type
}
```

## Policies: choosing at compile time

Passing the flux scheme as a template parameter lets the compiler inline it into the loop. A virtual function cannot be inlined.

```cpp run
#include <iostream>

struct Upwind  { static double flux(double l, double)   { return l; } };
struct Central { static double flux(double l, double r) { return 0.5 * (l + r); } };

template <class Scheme>
double face(double l, double r) { return Scheme::flux(l, r); }

int main() { std::cout << face<Upwind>(1, 3) << ' ' << face<Central>(1, 3) << '\n'; }
```

:::challenge cpp A minmod limiter for any type
Write a function template `minmod(a, b)`: 0 if the signs differ, otherwise the argument with the smaller magnitude. It must work for `double` and `float`.
---start
#include <cassert>
#include <iostream>
#include <type_traits>

// write minmod here
---test
int main()
{
    assert(minmod(1.0, 3.0) == 1.0);
    assert(minmod(-4.0, -2.0) == -2.0);
    assert(minmod(-1.0, 2.0) == 0.0);
    static_assert(std::is_same_v<decltype(minmod(1.0f, 2.0f)), float>);
    std::cout << "minmod works for both types\n";
}
---solution
#include <cassert>
#include <iostream>
#include <type_traits>

template <typename T>
T minmod(T a, T b)
{
    if (a * b <= 0) return T(0);
    if (a > 0) return a < b ? a : b;
    return a > b ? a : b;
}
:::

## Check yourself

??? Write the line that starts a template with one type parameter `T`.
~ template <typename T>
~ template <class T>
! `typename` and `class` mean the same here.

??? Declare a fixed array `U` of 5 doubles, all zero, with `std::array` and empty braces.
~ std::array<double, 5> U{};
~ std::array<double, 5> U = {};
! The size is a template parameter, so it must be known at compile time.

??? Write the call to the template `face` with `Upwind` as its template argument and `l` and `r` as function arguments.
~ face<Upwind>(l, r)
! The compiler cannot guess `Scheme` from `l` and `r`, so you must name it.

??? In the `Dual` example, what is the derivative part of `Dual{3, 1} * Dual{3, 1}`?
= 6 ~ 0
! The product rule: $1\cdot3 + 3\cdot1$, which is $d(x^2)/dx$ at 3.

??? Where must the body of a function template normally be, and why?
- In a .cpp file, because it is compiled once
* In a header, because the compiler needs the body wherever a new type is used
! Otherwise you get "undefined reference" from the linker.
