---
title: References and std::vector
blurb: Pass by reference, const correctness, and the container you will use for nearly everything.
mins: 35
---
## References

A reference is another name for an existing variable. It cannot be null and cannot be moved to refer to something else, so it is safer than a pointer.

```cpp run
#include <iostream>

void limit(double& x, double hi) { if (x > hi) x = hi; }

int main()
{
    double cfl = 12;
    limit(cfl, 5);
    std::cout << cfl << '\n';
    double& alias = cfl;
    alias = 1;
    std::cout << cfl << '\n';
}
```

| Parameter | Use when |
|---|---|
| `double x` | small types: numbers, enums |
| `const std::vector<double>& u` | large object, read only |
| `std::vector<double>& u` | the function must change it |
| `double* p` | may be null, or C interfaces |

Passing a million-element vector without `&` copies 8 MB on each call. This is the most common C++ performance bug.

## std::vector

```cpp run
#include <iostream>
#include <vector>

double sum(const std::vector<double>& v)
{
    double s = 0;
    for (double x : v) s += x;
    return s;
}

int main()
{
    std::vector<double> u(5, 1.5);          // five elements, all 1.5
    std::vector<double> w{5, 1.5};          // two elements: 5 and 1.5
    u.push_back(10);
    for (auto& x : u) x *= 2;               // & so that the elements change
    std::cout << u.size() << ' ' << w.size() << ' ' << sum(u) << '\n';
    std::cout << u.front() << ' ' << u.back() << '\n';
    std::vector<double> v = u;              // a real, independent copy
    v[0] = 0;
    std::cout << u[0] << '\n';
}
```

| Member | Does |
|---|---|
| `size()`, `empty()` | how many |
| `push_back(x)`, `emplace_back(...)` | add at the end |
| `reserve(n)` | make room in advance, size unchanged |
| `resize(n)` | change the size |
| `u[i]` | no bounds check |
| `u.at(i)` | checked, throws `std::out_of_range` |
| `data()` | raw pointer, for C libraries and MPI |
| `begin()`, `end()` | iterators for algorithms |

A vector frees its memory when it goes out of scope. That is the point: you never call `free`.

> [!warn]
> `push_back` may move the whole array, so pointers, references and iterators to elements become invalid. Do not keep `double& a = u[0];` across a `push_back`.

`size()` is unsigned. `for (int i = u.size() - 1; ...)` is fine, but `u.size() - 1` is enormous when the vector is empty.

## Two-dimensional data

Do not use `vector<vector<double>>` for a mesh: every row is a separate allocation. Use one vector and an index function:

```cpp run
#include <iostream>
#include <vector>

struct Field {
    int nx, ny;
    std::vector<double> a;
    Field(int nx, int ny, double v = 0) : nx(nx), ny(ny), a(size_t(nx) * ny, v) {}
    double& operator()(int i, int j) { return a[size_t(j) * nx + i]; }
    double operator()(int i, int j) const { return a[size_t(j) * nx + i]; }
};

int main()
{
    Field T(4, 3, 300.0);
    T(2, 1) = 450;
    const Field& R = T;
    std::cout << R(2, 1) << ' ' << R(0, 0) << ' ' << T.a.size() << '\n';
}
```

## std::array and std::span

`std::array<double, 4>` has a fixed size known at compile time and lives on the stack: ideal for the conserved variables of one cell. `std::span<const double>` (C++20) is a view, a pointer and a length, that accepts vectors, arrays and C arrays without copying.

```cpp run
#include <array>
#include <iostream>
#include <span>
#include <vector>

double norm2(std::span<const double> r)
{
    double s = 0;
    for (double x : r) s += x * x;
    return s;
}

int main()
{
    std::array<double, 2> a{3, 4};
    std::vector<double> v{1, 2, 2, 100};
    std::cout << norm2(a) << ' ' << norm2(std::span(v).first(3)) << '\n';
}
```

:::challenge cpp Trapezoidal rule
Write `trapz(x, y)`, which takes two vectors of doubles by const reference and returns the integral of y over x. Assume equal sizes.
---start
#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>

// write trapz here
---test
int main()
{
    std::vector<double> x, y;
    for (int i = 0; i <= 200; i++) { x.push_back(i * M_PI / 200); y.push_back(std::sin(x.back())); }
    assert(std::abs(trapz(x, y) - 2) < 1e-4);
    assert(trapz({0, 1, 3}, {2, 2, 2}) == 6);
    assert(trapz({1}, {5}) == 0);
    std::cout << "trapz works\n";
}
---solution
#include <cassert>
#include <cmath>
#include <iostream>
#include <vector>

double trapz(const std::vector<double>& x, const std::vector<double>& y)
{
    double s = 0;
    for (size_t i = 1; i < x.size(); i++)
        s += 0.5 * (y[i] + y[i - 1]) * (x[i] - x[i - 1]);
    return s;
}
:::

## Check yourself

??? Write the parameter declaration for a vector of doubles `u` that a function reads but must not copy or change.
~ const std::vector<double>& u
~ std::vector<double> const& u
! `const` and `&` together: no copy, no change.

??? Write a range-based `for` header that lets you change each element `x` of the vector `T`, using `auto`.
~ for (auto& x : T)
~ for (auto &x : T)
! Without the `&` you change a copy and the vector stays the same.

??? Add the value `res` to the end of the vector `history`.
~ history.push_back(res);
~ history.emplace_back(res);
! If you know the final length, call `history.reserve(n)` first.

??? How many elements does `std::vector<double> v{100, 0.5};` have?
= 2 ~ 0
! Braces list the elements. `v(100, 0.5)` makes 100 of them.

??? Write the call that reads element `i` of `u` with a bounds check.
~ u.at(i)
! It throws an exception instead of reading random memory.

??? A function `double residual(std::vector<double> u)` is called a million times and the program is slow. What is wrong and what is the fix?
& The vector is passed by value, so every call copies all elements and allocates memory. Change the parameter to `const std::vector<double>& u`.
+ Passing by value copies the vector on every call
+ Pass by const reference
