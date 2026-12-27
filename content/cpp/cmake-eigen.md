---
title: CMake and Eigen
blurb: Build real projects on any machine, and do linear algebra in C++ almost as easily as in MATLAB.
mins: 40
---
## CMake

CMake reads `CMakeLists.txt` and writes build files for your system. Nearly every modern solver uses it.

```cmake file=CMakeLists.txt
cmake_minimum_required(VERSION 3.20)
project(euler LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

find_package(Eigen3 REQUIRED)
find_package(OpenMP)

add_library(flow src/flux.cpp src/mesh.cpp)
target_include_directories(flow PUBLIC include)
target_link_libraries(flow PUBLIC Eigen3::Eigen)
if(OpenMP_CXX_FOUND)
  target_link_libraries(flow PUBLIC OpenMP::OpenMP_CXX)
endif()

add_executable(euler src/main.cpp)
target_link_libraries(euler PRIVATE flow)

enable_testing()
add_executable(test_flux tests/test_flux.cpp)
target_link_libraries(test_flux PRIVATE flow)
add_test(NAME flux COMMAND test_flux)
```

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build -j 8
ctest --test-dir build
cmake --install build --prefix ~/apps/euler
```

- Build in a separate folder. To start again, delete `build`.
- `PUBLIC` settings pass on to whatever links the library. `PRIVATE` ones do not.
- `-DNAME=value` sets an option. `ccmake build` lists them all.
- `Release` means `-O3`, `Debug` means `-g`, and `RelWithDebInfo` means both. An empty build type means no optimization at all, a common reason for a slow program.

## Eigen

Eigen is a header-only library: no linking, only an include path.

```cpp run
#include <Eigen/Dense>
#include <iostream>

int main()
{
    Eigen::Matrix3d A;
    A << 4, -1, 0,
        -1, 4, -1,
         0, -1, 4;
    Eigen::Vector3d b(1, 2, 3);

    Eigen::Vector3d x = A.lu().solve(b);
    std::cout << "x = " << x.transpose() << '\n';
    std::cout << "residual " << ((A * x - b).norm() < 1e-14 ? "small" : "large") << '\n';

    Eigen::SelfAdjointEigenSolver<Eigen::Matrix3d> es(A);
    std::cout << "eigenvalues " << es.eigenvalues().transpose() << '\n';

    Eigen::MatrixXd M = Eigen::MatrixXd::Identity(2, 2) * 3;    // size set at run time
    M(0, 1) = 5;
    std::cout << M << '\n';
}
```

| MATLAB | Eigen |
|---|---|
| `zeros(m,n)` | `MatrixXd::Zero(m,n)` |
| `A'` | `A.transpose()` |
| `A*B`, `A.*B` | `A*B`, `A.array()*B.array()` or `A.cwiseProduct(B)` |
| `A\b` | `A.lu().solve(b)`, `A.ldlt().solve(b)`, `A.colPivHouseholderQr().solve(b)` |
| `A(i,:)`, `A(:,j)` | `A.row(i)`, `A.col(j)` |
| `A(1:3,1:3)` | `A.block<3,3>(0,0)` |
| `norm(v)`, `dot(a,b)` | `v.norm()`, `a.dot(b)` |
| `expm(A)` | `A.exp()`, from `unsupported/Eigen/MatrixFunctions` |

Indices start at 0 and storage is by column. Use `lu()` for general systems, `llt()` for symmetric positive definite ones and QR for least squares. Never write `A.inverse() * b`.

> [!warn]
> Do not write `auto y = A * x;`. Eigen returns an unevaluated expression, and `auto` stores that expression, which may point to temporaries that no longer exist. Write `Eigen::VectorXd y = A * x;`.

## Sparse matrices

```cpp run
#include <Eigen/Sparse>
#include <cmath>
#include <iostream>
#include <vector>

int main()
{
    const int n = 99;                       // -u'' = pi^2 sin(pi x), u(0) = u(1) = 0
    const double h = 1.0 / (n + 1), pi = std::acos(-1.0);
    std::vector<Eigen::Triplet<double>> t;
    Eigen::VectorXd f(n);
    for (int i = 0; i < n; i++) {
        t.emplace_back(i, i, 2 / (h * h));
        if (i > 0) t.emplace_back(i, i - 1, -1 / (h * h));
        if (i < n - 1) t.emplace_back(i, i + 1, -1 / (h * h));
        f[i] = pi * pi * std::sin(pi * (i + 1) * h);
    }
    Eigen::SparseMatrix<double> A(n, n);
    A.setFromTriplets(t.begin(), t.end());

    Eigen::ConjugateGradient<Eigen::SparseMatrix<double>> cg;
    cg.setTolerance(1e-10);
    Eigen::VectorXd u = cg.compute(A).solve(f);
    std::cout << "middle value " << u[n / 2] << " after " << cg.iterations() << " iteration(s)\n";
}
```

For a million unknowns and more, on many nodes, use PETSc, Trilinos or hypre.

:::challenge cpp Least-squares line
Write `fit(x, y)` that returns a `Vector2d` with the intercept and slope of the least-squares line, using a QR solve.
---start
#include <Eigen/Dense>
#include <cassert>
#include <iostream>

Eigen::Vector2d fit(const Eigen::VectorXd& x, const Eigen::VectorXd& y)
{
    Eigen::MatrixXd A(x.size(), 2);
    // fill the columns of A, then solve
    return {0, 0};
}
---test
int main()
{
    Eigen::VectorXd x(4), y(4);
    x << 0, 2, 4, 6;
    y << 0.1, 0.3, 0.5, 0.7;
    auto c = fit(x, y);
    assert(std::abs(c[0] - 0.1) < 1e-12 && std::abs(c[1] - 0.1) < 1e-12);
    y << 1, 0, 1, 0;
    c = fit(x, y);
    assert(std::abs(c[1] + 0.1) < 1e-12 && std::abs(c[0] - 0.8) < 1e-12);
    std::cout << "fit works\n";
}
---solution
#include <Eigen/Dense>
#include <cassert>
#include <iostream>

Eigen::Vector2d fit(const Eigen::VectorXd& x, const Eigen::VectorXd& y)
{
    Eigen::MatrixXd A(x.size(), 2);
    A.col(0).setOnes();
    A.col(1) = x;
    return A.colPivHouseholderQr().solve(y);
}
:::

## Check yourself

??? Configure a CMake project in the current folder, with build files in `build` and build type Release.
~$ cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
~$ cmake -B build -DCMAKE_BUILD_TYPE=Release
~$ cmake -B build -S . -DCMAKE_BUILD_TYPE=Release
! Without a build type many projects compile with no optimization.

??? Now write the command that compiles it with 8 parallel jobs, through CMake.
~$ cmake --build build -j 8
~$ cmake --build build -j8
~$ cmake --build build --parallel 8
! It works the same for Make, Ninja and Visual Studio.

??? In `CMakeLists.txt`, link the target `euler` to the library `flow` as a private dependency.
~ target_link_libraries(euler PRIVATE flow)
! The include folders that `flow` marked PUBLIC come along automatically.

??? With Eigen, solve the general square system $Ax=b$ by LU. Declare `x` as a `VectorXd` in the same statement.
~ Eigen::VectorXd x = A.lu().solve(b);
~ Eigen::VectorXd x = A.partialPivLu().solve(b);
~ VectorXd x = A.lu().solve(b);
! Do not use `auto`, and do not form the inverse.

??? Write the Eigen expression for the elementwise product of the matrices `A` and `B` using `cwiseProduct`.
~ A.cwiseProduct(B)
~ B.cwiseProduct(A)
! `A * B` is the matrix product.
