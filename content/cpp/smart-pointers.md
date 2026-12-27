---
title: Smart pointers, moves and errors
blurb: Own memory without delete, move big objects instead of copying them, and report failure well.
mins: 35
---
## Ownership

Raw `new` and `delete` have the same problems as `malloc` and `free`. Modern C++ hardly uses them.

| Type | Meaning |
|---|---|
| a plain value or `std::vector` | the default. Use this first |
| `std::unique_ptr<T>` | one owner. No cost over a raw pointer |
| `std::shared_ptr<T>` | several owners, counted. The last one frees |
| `T*` or `T&` | looks, does not own |

```cpp run
#include <iostream>
#include <memory>
#include <string>

struct Solver {
    std::string name;
    explicit Solver(std::string n) : name(std::move(n)) { std::cout << "make " << name << '\n'; }
    ~Solver() { std::cout << "free " << name << '\n'; }
    void run() const { std::cout << "run  " << name << '\n'; }
};

std::unique_ptr<Solver> choose(bool viscous)
{
    if (viscous) return std::make_unique<Solver>("navier-stokes");
    return std::make_unique<Solver>("euler");
}

int main()
{
    auto s = choose(true);
    s->run();
    auto t = std::move(s);               // ownership moves
    std::cout << (s == nullptr ? "s is empty" : "s still owns") << '\n';
}                                        // t frees it here
```

Use `unique_ptr` for objects chosen at run time (a base class pointer), and for optional or very large parts. Use `shared_ptr` only when ownership really is shared; two that point at each other never free, which `std::weak_ptr` solves. OpenFOAM predates these and has its own `autoPtr`, `tmp` and `refPtr`.

## Move semantics

Copying a vector copies every element. **Moving** it hands over the pointer and leaves the source empty: three assignments, whatever the size.

```cpp run
#include <iostream>
#include <vector>

int main()
{
    std::vector<double> a(1'000'000, 1.0);
    const double* where = a.data();
    std::vector<double> b = std::move(a);
    std::cout << std::boolalpha << (b.data() == where) << ' ' << a.size() << ' ' << b.size() << '\n';
    std::vector<double> next(5, 2.0), now(5, 1.0);
    std::swap(now, next);                    // swaps pointers, not data
    std::cout << now[0] << '\n';
}
```

- Returning a local vector from a function does not copy. Return large results by value.
- `std::swap(u, unew)` at the end of a time step is free. Copying is not.
- After `std::move(a)`, do not use `a` until you assign to it again.
- `T&&` is an rvalue reference: a parameter that binds to temporaries and moved objects.

## Exceptions

```cpp run
#include <iostream>
#include <stdexcept>
#include <string>

double read_mach(const std::string& s)
{
    double M = std::stod(s);                 // throws std::invalid_argument on junk
    if (M <= 0) throw std::domain_error("Mach number must be positive, got " + s);
    return M;
}

int main()
{
    for (std::string s : {"6.0", "-2", "fast"}) {
        try {
            std::cout << read_mach(s) << '\n';
        } catch (const std::domain_error& e) {
            std::cout << "domain: " << e.what() << '\n';
        } catch (const std::exception& e) {
            std::cout << "other: " << e.what() << '\n';
        }
    }
}
```

Throw by value and catch by const reference. Use exceptions for problems the function cannot fix: a missing file, a bad configuration. Use `assert` for bugs. Do not throw from inner loops or destructors. Many flight-software standards forbid exceptions and use return codes, or `std::expected` in C++23.

:::challenge cpp A factory
Write `make_flux(name)`, which returns a `std::unique_ptr<Flux>` holding an `Upwind` for `"upwind"`, a `Central` for `"central"`, and throws `std::invalid_argument` for anything else.
---start
#include <cassert>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>

struct Flux { virtual ~Flux() = default; virtual double f(double l, double r) const = 0; };
struct Upwind : Flux { double f(double l, double) const override { return l; } };
struct Central : Flux { double f(double l, double r) const override { return (l + r) / 2; } };

// write make_flux
---test
int main()
{
    assert(make_flux("upwind")->f(1, 3) == 1);
    assert(make_flux("central")->f(1, 3) == 2);
    bool threw = false;
    try { make_flux("magic"); } catch (const std::invalid_argument&) { threw = true; }
    assert(threw);
    std::cout << "factory works\n";
}
---solution
#include <cassert>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>

struct Flux { virtual ~Flux() = default; virtual double f(double l, double r) const = 0; };
struct Upwind : Flux { double f(double l, double) const override { return l; } };
struct Central : Flux { double f(double l, double r) const override { return (l + r) / 2; } };

std::unique_ptr<Flux> make_flux(const std::string& name)
{
    if (name == "upwind") return std::make_unique<Upwind>();
    if (name == "central") return std::make_unique<Central>();
    throw std::invalid_argument("unknown flux " + name);
}
:::

## Check yourself

??? Create a `std::unique_ptr` named `m` to a new `Mesh` built with the argument `n`, using `auto` and the standard helper.
~ auto m = std::make_unique<Mesh>(n);
! No `new`, no `delete`.

??? `a` and `b` are vectors. Give `b` the contents of `a` without copying; `a` is not needed again.
~ b = std::move(a);
! `std::move` itself moves nothing. It permits the assignment to take the data.

??? At the end of a time step, exchange the vectors `u` and `unew` without copying.
~ std::swap(u, unew);
~ u.swap(unew);
~ std::swap(unew, u);
! Only the internal pointers change places.

??? Write a statement that throws a `std::runtime_error` with the message `diverged`.
~ throw std::runtime_error("diverged");
! Catch it with `catch (const std::runtime_error& e)`.

??? Which pointer type should hold an object that has exactly one owner?
~ std::unique_ptr
~ unique_ptr
~ std::unique_ptr<T>
! It cannot be copied, only moved, so the rule is enforced by the compiler.
