---
title: Classes and RAII
blurb: Constructors, invariants, operators, inheritance, and objects that clean up after themselves.
mins: 45
---
## A class keeps data valid

A class joins data with the functions that work on it, and controls access. `private` members can be touched only by the class, so it can guarantee that the state always makes sense.

```cpp run
#include <cmath>
#include <iostream>
#include <stdexcept>

class Gas {
public:
    Gas(double gamma, double R) : gamma_(gamma), R_(R)
    {
        if (gamma <= 1 || R <= 0)
            throw std::invalid_argument("gas needs gamma > 1 and R > 0");
    }
    double sound_speed(double T) const { return std::sqrt(gamma_ * R_ * T); }
    double gamma() const { return gamma_; }

private:
    double gamma_, R_;
};

int main()
{
    Gas air(1.4, 287.05);
    std::cout << air.sound_speed(300) << '\n';
    try {
        Gas bad(0.9, 287);
    } catch (const std::exception& e) {
        std::cout << "error: " << e.what() << '\n';
    }
}
```

- The **constructor** has the class's name. The part after the colon is the **member initializer list**.
- `const` after a member function promises not to change the object. Without it you cannot call the function on a const object.
- `struct` and `class` differ only in the default: `struct` members are public.

## RAII

Whatever a constructor acquires, the destructor `~Name()` releases. The destructor runs automatically when the object goes out of scope, even when an exception is thrown. The name, *resource acquisition is initialization*, is awkward; the idea is the best in C++.

```cpp run
#include <chrono>
#include <iostream>
#include <string>

class Timer {
    std::string name;
public:
    explicit Timer(std::string n) : name(std::move(n)) { std::cout << "start " << name << '\n'; }
    ~Timer() { std::cout << "stop  " << name << '\n'; }
};

int main()
{
    Timer all("run");
    {
        Timer t("flux");
        std::cout << "working\n";
    }
    std::cout << "after flux\n";
}
```

`std::vector`, `std::ofstream`, `std::unique_ptr` and `std::lock_guard` all work this way. `explicit` stops silent conversions through one-argument constructors.

> [!key]
> **Rule of zero:** build classes from members that already manage themselves, and write no destructor, copy or move operations at all. If you must write one of the five (destructor, copy constructor, copy assignment, move constructor, move assignment), you probably need all five.

## Operators

```cpp run
#include <cmath>
#include <iostream>

struct Vec3 {
    double x = 0, y = 0, z = 0;
    Vec3& operator+=(const Vec3& b) { x += b.x; y += b.y; z += b.z; return *this; }
};
Vec3 operator+(Vec3 a, const Vec3& b) { return a += b; }
Vec3 operator*(double s, const Vec3& a) { return {s * a.x, s * a.y, s * a.z}; }
double dot(const Vec3& a, const Vec3& b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
Vec3 cross(const Vec3& a, const Vec3& b)
{
    return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
std::ostream& operator<<(std::ostream& os, const Vec3& a)
{
    return os << '(' << a.x << ' ' << a.y << ' ' << a.z << ')';
}

int main()
{
    Vec3 u{1, 0, 0}, v{0, 2, 0};
    std::cout << u + 0.5 * v << ' ' << cross(u, v) << ' ' << dot(u, v) << '\n';
}
```

OpenFOAM overloads operators so that `U + 0.5*V` works on whole fields. It uses `&` for the dot product and `^` for the cross product.

## Inheritance and virtual functions

A base class sets an interface and derived classes fill it in. The call goes to the right version at run time:

```cpp run
#include <iostream>
#include <memory>
#include <vector>
#include <cmath>

class Viscosity {
public:
    virtual ~Viscosity() = default;
    virtual double mu(double T) const = 0;       // pure virtual: must be overridden
};

class Constant : public Viscosity {
    double v;
public:
    explicit Constant(double v) : v(v) {}
    double mu(double) const override { return v; }
};

class Sutherland : public Viscosity {
public:
    double mu(double T) const override
    {
        return 1.716e-5 * std::pow(T / 273.15, 1.5) * (273.15 + 110.4) / (T + 110.4);
    }
};

int main()
{
    std::vector<std::unique_ptr<Viscosity>> models;
    models.push_back(std::make_unique<Constant>(1.8e-5));
    models.push_back(std::make_unique<Sutherland>());
    for (const auto& m : models) std::cout << m->mu(500) << '\n';
}
```

This is how a solver picks its turbulence model from a text file. A base class needs a virtual destructor. Write `override` always: the compiler then catches a misspelled name. A virtual call costs a few nanoseconds, so do not make one per cell in the innermost loop; make one per loop.

Prefer **composition**, "has a", to inheritance, "is a". A solver *has* a mesh.

:::challenge cpp A running average
Write a class `Average` with `void add(double x)`, `double mean() const` and `int count() const`. `mean()` returns 0 when nothing has been added.
---start
#include <cassert>
#include <iostream>

class Average {
    // your members
};
---test
int main()
{
    Average a;
    assert(a.count() == 0 && a.mean() == 0);
    a.add(2); a.add(4); a.add(9);
    const Average& r = a;
    assert(r.count() == 3 && r.mean() == 5);
    std::cout << "Average works\n";
}
---solution
#include <cassert>
#include <iostream>

class Average {
public:
    void add(double x) { sum_ += x; ++n_; }
    double mean() const { return n_ ? sum_ / n_ : 0.0; }
    int count() const { return n_; }

private:
    double sum_ = 0;
    int n_ = 0;
};
:::

## Check yourself

??? Inside a class, declare a member function `area` that takes nothing, returns a double and does not change the object. Declaration only.
~ double area() const;
! Forget the `const` and it cannot be called on a const reference.

??? Write the constructor of `class Mesh` that takes `int n` and starts the member `n_` with it in an initializer list. The body is empty: `{}`.
~ Mesh(int n) : n_(n) {}
~ explicit Mesh(int n) : n_(n) {}
~ Mesh(int n) : n_{n} {}
~ explicit Mesh(int n) : n_{n} {}
! `explicit` is better for one-argument constructors.

??? Declare a pure virtual function `flux` that takes a double `u`, returns a double and is const.
~ virtual double flux(double u) const = 0;
~ virtual double flux(double) const = 0;
! A class with a pure virtual function cannot be created directly.

??? What is the name of the destructor of `class Solver`? Write its declaration.
~ ~Solver();
! It takes nothing, returns nothing, and runs when the object goes out of scope.

??? A function opens a file, then an exception is thrown. Why does a `std::ofstream` not leak while a C `FILE*` may?
& The `ofstream` is an object whose destructor closes the file, and destructors of local objects run while the exception unwinds the stack. The `FILE*` is only a pointer, so the later `fclose` is skipped.
+ The destructor of `ofstream` closes the file
+ Destructors run even when an exception leaves the function
+ `fclose` is an ordinary statement that gets skipped
