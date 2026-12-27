---
title: Standard algorithms, containers and lambdas
blurb: Sort, search, transform and reduce without writing loops, and pass small functions around.
mins: 35
---
## Lambdas

A lambda is a function written where you need it. The square brackets say which outside variables it may use.

```cpp run
#include <algorithm>
#include <iostream>
#include <vector>

int main()
{
    double limit = 3;
    auto big = [limit](double x) { return x > limit; };
    std::vector<double> v{1, 5, 2, 8};
    std::cout << std::count_if(v.begin(), v.end(), big) << '\n';

    double total = 0;
    std::for_each(v.begin(), v.end(), [&total](double x) { total += x; });
    std::cout << total << '\n';
}
```

| Capture | Meaning |
|---|---|
| `[]` | nothing |
| `[x]` | a copy of `x` |
| `[&x]` | a reference to `x` |
| `[=]`, `[&]` | everything used, by copy or by reference |
| `[this]` | the members of the current object |

A lambda that captures by reference must not outlive the variable.

## Algorithms

```cpp run
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

int main()
{
    std::vector<double> x{3, 1, 2}, y{10, 20, 30};

    std::cout << "dot " << std::inner_product(x.begin(), x.end(), y.begin(), 0.0) << '\n';
    std::cout << "sum " << std::accumulate(x.begin(), x.end(), 0.0) << '\n';
    std::cout << "max " << *std::max_element(x.begin(), x.end()) << '\n';

    std::vector<int> id(x.size());
    std::iota(id.begin(), id.end(), 0);                       // 0 1 2
    std::ranges::sort(id, [&](int a, int b) { return x[a] < x[b]; });
    for (int i : id) std::cout << x[i] << ':' << y[i] << ' ';
    std::cout << '\n';

    std::transform(x.begin(), x.end(), x.begin(), [](double t) { return t * t; });
    std::erase_if(x, [](double t) { return t > 5; });         // C++20
    for (double t : x) std::cout << t << ' ';
    std::cout << '\n';
}
```

> [!warn]
> `std::accumulate(v.begin(), v.end(), 0)` adds in **int**, because the starting value is an int. Write `0.0`.

With C++20 ranges you can pass the container itself: `std::ranges::sort(v);`. Adding `std::execution::par` as a first argument to many algorithms runs them in parallel.

## Containers

```cpp run
#include <iostream>
#include <map>
#include <set>
#include <string>
#include <unordered_map>

int main()
{
    std::map<std::string, double> cfg{{"MACH", 6.0}, {"AOA", 0.0}};
    cfg["CFL"] = 2;
    for (const auto& [key, value] : cfg)          // structured binding
        std::cout << key << " = " << value << '\n';
    if (auto it = cfg.find("MACH"); it != cfg.end())
        std::cout << "found " << it->second << '\n';
    std::cout << std::boolalpha << cfg.contains("REYNOLDS") << '\n';

    std::unordered_map<long, int> face_of_edge;   // faster, no order
    face_of_edge[42] = 7;
    std::set<int> ids{3, 1, 3, 2};
    std::cout << ids.size() << '\n';
}
```

| Need | Container |
|---|---|
| almost anything | `std::vector` |
| fixed small size | `std::array` |
| look up by key | `std::unordered_map` |
| keys in order | `std::map` |
| unique values | `std::set`, or sort a vector and use `std::unique` |
| a value that may be missing | `std::optional<T>` |
| one of several types | `std::variant<A, B>` |

`cfg["TYPO"]` *creates* the key with value 0. Use `find`, `contains` or `at` when you only want to look.

:::challenge cpp Sort a polar
Given a vector of `Point {double alpha, cl;}`, write `best(v)`, which returns the `alpha` of the largest `cl`, and `by_alpha(v)`, which sorts the vector in place by `alpha`. Use standard algorithms and lambdas.
---start
#include <algorithm>
#include <cassert>
#include <iostream>
#include <vector>

struct Point { double alpha, cl; };

// write best and by_alpha
---test
int main()
{
    std::vector<Point> v{{8, 0.9}, {0, 0.1}, {14, 1.3}, {16, 1.1}, {4, 0.5}};
    assert(best(v) == 14);
    by_alpha(v);
    assert(v[0].alpha == 0 && v[1].alpha == 4 && v[4].alpha == 16 && v[3].cl == 1.3);
    std::cout << "polar sorted\n";
}
---solution
#include <algorithm>
#include <cassert>
#include <iostream>
#include <vector>

struct Point { double alpha, cl; };

double best(const std::vector<Point>& v)
{
    return std::max_element(v.begin(), v.end(),
        [](const Point& a, const Point& b) { return a.cl < b.cl; })->alpha;
}

void by_alpha(std::vector<Point>& v)
{
    std::sort(v.begin(), v.end(),
        [](const Point& a, const Point& b) { return a.alpha < b.alpha; });
}
:::

## Check yourself

??? Write a lambda, stored in `auto sq`, that takes a double `x` and returns its square. It captures nothing.
~ auto sq = [](double x) { return x * x; };
! The return type is worked out for you.

??? Sum all elements of the vector of doubles `v` with `std::accumulate`. Write only the expression.
~ std::accumulate(v.begin(), v.end(), 0.0)
! The `0.0` matters: with `0` every partial sum is cut to an integer.

??? Write the lambda capture list that takes `n` by copy and `sum` by reference, in that order.
~ [n, &sum]
! Mix them freely, one item each.

??? Using `std::ranges`, sort the vector `v` in increasing order.
~ std::ranges::sort(v);
! The older form is `std::sort(v.begin(), v.end());`.

??? Write a range-based `for` header that walks over the map `cfg` and names the parts `key` and `value`, with `const auto&`.
~ for (const auto& [key, value] : cfg)
~ for (auto const& [key, value] : cfg)
! This is a structured binding, from C++17.
