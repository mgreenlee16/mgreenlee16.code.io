---
title: Compare languages
blurb: The same ten tasks in Python, MATLAB, C, C++, Fortran, Julia and Rust, with real output. Pick a language in any task and the whole page follows.
mins: 30
---

## Print formatted numbers

```python run
M, T = 6.0, 52.44
print(f"Mach {M:.1f}  T = {T:8.3f} K  {T:.2e}")
```

```matlab run
M = 6; T = 52.44;
fprintf('Mach %.1f  T = %8.3f K  %.2e\n', M, T, T)
```

```c run
#include <stdio.h>
int main(void) {
    double M = 6.0, T = 52.44;
    printf("Mach %.1f  T = %8.3f K  %.2e\n", M, T, T);
}
```

```cpp run
#include <cstdio>
#include <iomanip>
#include <iostream>
int main() {
    double M = 6.0, T = 52.44;
    std::cout << std::fixed << std::setprecision(1) << "Mach " << M
              << "  T = " << std::setw(8) << std::setprecision(3) << T << " K\n";
    std::printf("%.2e\n", T);            // printf still works
}
```

```fortran run
program p
  implicit none
  integer, parameter :: wp = kind(1.0d0)
  real(wp) :: M = 6.0_wp, T = 52.44_wp
  print '(a,f3.1,a,f8.3,a,es9.2)', 'Mach ', M, '  T = ', T, ' K ', T
end program
```

```julia run
using Printf
M, T = 6.0, 52.44
@printf("Mach %.1f  T = %8.3f K  %.2e\n", M, T, T)
```

```rust run
fn main() {
    let (m, t) = (6.0_f64, 52.44_f64);
    println!("Mach {m:.1}  T = {t:8.3} K  {t:.2e}");
}
```

## Define a function with two results

```python run
def isentropic(M, g=1.4):
    t = 1 + (g - 1)/2*M**2
    return t, t**(g/(g - 1))

T, p = isentropic(2)
print(T, round(p, 4))
```

```matlab run
function [t, p] = isentropic(M, g)
  t = 1 + (g - 1)/2*M.^2;
  p = t.^(g/(g - 1));
end
[T, p] = isentropic(2, 1.4)
```

```c run
#include <math.h>
#include <stdio.h>
typedef struct { double T, p; } Ratio;
Ratio isentropic(double M, double g) {
    double t = 1 + (g - 1) / 2 * M * M;
    return (Ratio){ t, pow(t, g / (g - 1)) };
}
int main(void) {
    Ratio r = isentropic(2, 1.4);
    printf("%g %.4f\n", r.T, r.p);
}
```

```cpp run
#include <cmath>
#include <iostream>
#include <utility>
std::pair<double, double> isentropic(double M, double g = 1.4) {
    double t = 1 + (g - 1) / 2 * M * M;
    return {t, std::pow(t, g / (g - 1))};
}
int main() {
    auto [T, p] = isentropic(2);
    std::cout << T << ' ' << p << '\n';
}
```

```fortran run
program p
  implicit none
  integer, parameter :: wp = kind(1.0d0)
  real(wp) :: tr, pr
  call isentropic(2.0_wp, 1.4_wp, tr, pr)
  print '(f4.2,f8.4)', tr, pr
contains
  pure subroutine isentropic(M, g, t, p)
    real(wp), intent(in)  :: M, g
    real(wp), intent(out) :: t, p
    t = 1 + (g - 1)/2*M**2
    p = t**(g/(g - 1))
  end subroutine
end program
```

```julia run
function isentropic(M; g=1.4)
    t = 1 + (g - 1)/2*M^2
    return t, t^(g/(g - 1))
end
T, p = isentropic(2)
println(T, " ", round(p, digits=4))
```

```rust run
fn isentropic(m: f64, g: f64) -> (f64, f64) {
    let t = 1.0 + (g - 1.0) / 2.0 * m * m;
    (t, t.powf(g / (g - 1.0)))
}
fn main() {
    let (t, p) = isentropic(2.0, 1.4);
    println!("{t} {p:.4}");
}
```

## Loop, test, and grow a list

```python run
odd = []
for i in range(1, 11):
    if i % 2:
        odd.append(i**2)
print(odd)
print([i**2 for i in range(1, 11) if i % 2])   # the same in one line
```

```matlab run
odd = [];
for i = 1:10
  if mod(i, 2) == 1
    odd(end + 1) = i^2;
  end
end
disp(odd)
i = 1:2:10; disp(i.^2)          % without a loop
```

```c run
#include <stdio.h>
int main(void) {
    int odd[10], n = 0;                 /* C arrays do not grow */
    for (int i = 1; i <= 10; i++)
        if (i % 2) odd[n++] = i * i;
    for (int k = 0; k < n; k++) printf("%d ", odd[k]);
    puts("");
}
```

```cpp run
#include <iostream>
#include <vector>
int main() {
    std::vector<int> odd;
    for (int i = 1; i <= 10; ++i)
        if (i % 2) odd.push_back(i * i);
    for (int v : odd) std::cout << v << ' ';
    std::cout << '\n';
}
```

```fortran run
program p
  implicit none
  integer, allocatable :: odd(:)
  integer :: i
  allocate(odd(0))
  do i = 1, 10
    if (mod(i, 2) == 1) odd = [odd, i**2]
  end do
  print '(*(i0,1x))', odd
end program
```

```julia run
odd = Int[]
for i in 1:10
    if isodd(i)
        push!(odd, i^2)
    end
end
println(odd)
println([i^2 for i in 1:10 if isodd(i)])
```

```rust run
fn main() {
    let mut odd = Vec::new();
    for i in 1..=10 {
        if i % 2 == 1 { odd.push(i * i); }
    }
    println!("{odd:?}");
    let same: Vec<i32> = (1..=10).filter(|i| i % 2 == 1).map(|i| i * i).collect();
    println!("{same:?}");
}
```

## Vector arithmetic

```python run
import numpy as np
x = np.linspace(0, 1, 5)
y = x**2 + 1
print(y, x @ y, y.max(), y.argmax())
```

```matlab run
x = linspace(0, 1, 5);
y = x.^2 + 1;
[m, k] = max(y);
disp(y), disp([dot(x, y) m k])      % k counts from 1
```

```c run
#include <stdio.h>
int main(void) {
    enum { N = 5 };
    double x[N], y[N], dot = 0;
    int k = 0;
    for (int i = 0; i < N; i++) {
        x[i] = i / (N - 1.0);
        y[i] = x[i] * x[i] + 1;
        dot += x[i] * y[i];
        if (y[i] > y[k]) k = i;
    }
    printf("%g %g %d\n", dot, y[k], k);
}
```

```cpp run
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>
int main() {
    std::vector<double> x(5), y(5);
    for (std::size_t i = 0; i < x.size(); ++i) x[i] = i / 4.0;
    std::transform(x.begin(), x.end(), y.begin(), [](double v) { return v * v + 1; });
    auto m = std::max_element(y.begin(), y.end());
    std::cout << std::inner_product(x.begin(), x.end(), y.begin(), 0.0)
              << ' ' << *m << ' ' << m - y.begin() << '\n';
}
```

```fortran run
program p
  implicit none
  integer, parameter :: wp = kind(1.0d0)
  integer :: i
  real(wp) :: x(5), y(5)
  x = [(real(i, wp)/4, i = 0, 4)]
  y = x**2 + 1
  print '(5f7.4)', y
  print '(2f7.4,i3)', dot_product(x, y), maxval(y), maxloc(y)
end program
```

```julia run
using LinearAlgebra
x = range(0, 1, length=5)
y = x.^2 .+ 1
println(y)
println(dot(x, y), " ", findmax(y))     # index counts from 1
```

```rust run
fn main() {
    let x: Vec<f64> = (0..5).map(|i| i as f64 / 4.0).collect();
    let y: Vec<f64> = x.iter().map(|v| v * v + 1.0).collect();
    let dot: f64 = x.iter().zip(&y).map(|(a, b)| a * b).sum();
    let max = y.iter().cloned().fold(f64::MIN, f64::max);
    println!("{y:?} {dot} {max}");
}
```

## Two-dimensional arrays

```python run
import numpy as np
A = np.zeros((2, 3))
A[0, 2] = 5                  # row 0, column 2
A[1, :] = [1, 2, 3]
print(A.shape, A.sum(axis=0))
# rows are contiguous in memory
```

```matlab run
A = zeros(2, 3);
A(1, 3) = 5;                 % row 1, column 3
A(2, :) = [1 2 3];
size(A), sum(A, 1)
% columns are contiguous in memory
```

```c run
#include <stdio.h>
#include <stdlib.h>
int main(void) {
    int ni = 2, nj = 3;
    double *A = calloc(ni * nj, sizeof *A);       /* one block, by hand */
    if (!A) return 1;
    A[0 * nj + 2] = 5;
    for (int j = 0; j < nj; j++) A[1 * nj + j] = j + 1;
    for (int j = 0; j < nj; j++) printf("%g ", A[j] + A[nj + j]);
    puts("");
    free(A);
}
```

```cpp run
#include <iostream>
#include <vector>
struct Matrix {
    int ni, nj;
    std::vector<double> a;
    Matrix(int ni, int nj) : ni(ni), nj(nj), a(ni * nj) {}
    double& operator()(int i, int j) { return a[i * nj + j]; }
};
int main() {
    Matrix A(2, 3);
    A(0, 2) = 5;
    for (int j = 0; j < 3; ++j) A(1, j) = j + 1;
    for (int j = 0; j < 3; ++j) std::cout << A(0, j) + A(1, j) << ' ';
    std::cout << '\n';
}
```

```fortran run
program p
  implicit none
  integer, parameter :: wp = kind(1.0d0)
  real(wp) :: A(2, 3)
  A = 0
  A(1, 3) = 5
  A(2, :) = [1, 2, 3]
  print *, shape(A)
  print '(3f5.1)', sum(A, dim=1)
  ! columns are contiguous: the first index runs in the inner loop
end program
```

```julia run
A = zeros(2, 3)
A[1, 3] = 5
A[2, :] = [1, 2, 3]
println(size(A), " ", sum(A, dims=1))
# columns are contiguous, as in Fortran
```

```rust run
fn main() {
    let mut a = [[0.0; 3]; 2];             // size fixed; use the ndarray package for large ones
    a[0][2] = 5.0;
    a[1] = [1.0, 2.0, 3.0];
    let sum: Vec<f64> = (0..3).map(|j| a[0][j] + a[1][j]).collect();
    println!("{} x {} {:?}", a.len(), a[0].len(), sum);
    // rows are contiguous, as in C
}
```

## Solve a linear system

```python run
import numpy as np
A = np.array([[4., 1, 0], [1, 3, -1], [0, -1, 2]])
b = np.array([1., 2, 3])
x = np.linalg.solve(A, b)
print(x, np.linalg.norm(A @ x - b) < 1e-12)
```

```matlab run
A = [4 1 0; 1 3 -1; 0 -1 2]; b = [1; 2; 3];
x = A\b
norm(A*x - b) < 1e-12
```

```c run
#include <math.h>
#include <stdio.h>
#define N 3
int main(void) {                       /* or call LAPACKE_dgesv */
    double A[N][N + 1] = {{4, 1, 0, 1}, {1, 3, -1, 2}, {0, -1, 2, 3}}, x[N];
    for (int k = 0; k < N; k++) {
        int p = k;
        for (int i = k + 1; i < N; i++) if (fabs(A[i][k]) > fabs(A[p][k])) p = i;
        for (int j = 0; j <= N; j++) { double t = A[k][j]; A[k][j] = A[p][j]; A[p][j] = t; }
        for (int i = k + 1; i < N; i++) {
            double f = A[i][k] / A[k][k];
            for (int j = k; j <= N; j++) A[i][j] -= f * A[k][j];
        }
    }
    for (int i = N - 1; i >= 0; i--) {
        x[i] = A[i][N];
        for (int j = i + 1; j < N; j++) x[i] -= A[i][j] * x[j];
        x[i] /= A[i][i];
    }
    printf("%.6f %.6f %.6f\n", x[0], x[1], x[2]);
}
```

```cpp run
#include <Eigen/Dense>
#include <iostream>
int main() {
    Eigen::Matrix3d A{{4, 1, 0}, {1, 3, -1}, {0, -1, 2}};
    Eigen::Vector3d b{1, 2, 3};
    Eigen::Vector3d x = A.partialPivLu().solve(b);
    std::cout << x.transpose() << '\n' << ((A * x - b).norm() < 1e-12) << '\n';
}
```

```fortran run
program p
  implicit none
  integer, parameter :: wp = kind(1.0d0)
  real(wp) :: A(3,3), x(3), f
  integer :: i, k
  A = reshape([4,1,0, 1,3,-1, 0,-1,2]*1.0_wp, [3,3])
  x = [1, 2, 3]
  ! elimination without pivoting, fine for this matrix. use LAPACK's dgesv in real work
  do k = 1, 2
    do i = k + 1, 3
      f = A(i,k)/A(k,k)
      A(i,k:) = A(i,k:) - f*A(k,k:);  x(i) = x(i) - f*x(k)
    end do
  end do
  do i = 3, 1, -1
    x(i) = (x(i) - dot_product(A(i,i+1:), x(i+1:)))/A(i,i)
  end do
  print '(3f10.6)', x
end program
```

```julia run
using LinearAlgebra
A = [4.0 1 0; 1 3 -1; 0 -1 2]; b = [1.0, 2, 3]
x = A \ b
println(x, " ", norm(A*x - b) < 1e-12)
```

```rust run
fn main() {                                // in practice: the nalgebra package
    let mut a = [[4.0, 1.0, 0.0, 1.0], [1.0, 3.0, -1.0, 2.0], [0.0, -1.0, 2.0, 3.0]];
    let n = a.len();
    for k in 0..n {
        let p = (k..n).max_by(|&i, &j| f64::abs(a[i][k]).total_cmp(&f64::abs(a[j][k]))).unwrap();
        a.swap(k, p);
        for i in k + 1..n {
            let f = a[i][k] / a[k][k];
            for j in k..=n { a[i][j] -= f * a[k][j]; }
        }
    }
    let mut x = vec![0.0; n];
    for i in (0..n).rev() {
        let known: f64 = (i + 1..n).map(|j| a[i][j] * x[j]).sum();
        x[i] = (a[i][n] - known) / a[i][i];
    }
    println!("{x:.6?}");
}
```

## Integrate an ODE

```python run
from scipy.integrate import solve_ivp
s = solve_ivp(lambda t, y: [y[1], -y[0]], (0, 10), [1, 0], rtol=1e-9, atol=1e-9)
print(s.y[0, -1])            # cos(10) = -0.839072
```

```matlab run
f = @(t, y) [y(2); -y(1)];
[t, y] = ode45(f, [0 10], [1; 0], odeset('RelTol', 1e-9, 'AbsTol', 1e-9));
fprintf('%.6f\n', y(end, 1))
```

```c run
#include <stdio.h>
static void f(const double y[2], double d[2]) { d[0] = y[1]; d[1] = -y[0]; }
int main(void) {
    double y[2] = {1, 0}, a[2], b[2], c[2], d[2], t[2], h = 0.01;
    for (int n = 0; n < 1000; n++) {               /* classical RK4 */
        f(y, a);
        for (int i = 0; i < 2; i++) t[i] = y[i] + h / 2 * a[i];
        f(t, b);
        for (int i = 0; i < 2; i++) t[i] = y[i] + h / 2 * b[i];
        f(t, c);
        for (int i = 0; i < 2; i++) t[i] = y[i] + h * c[i];
        f(t, d);
        for (int i = 0; i < 2; i++) y[i] += h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]);
    }
    printf("%.6f\n", y[0]);
}
```

```cpp run
#include <array>
#include <cstdio>
using State = std::array<double, 2>;
State operator+(State a, const State& b) { a[0] += b[0]; a[1] += b[1]; return a; }
State operator*(double s, State a) { a[0] *= s; a[1] *= s; return a; }
int main() {
    auto f = [](const State& y) { return State{y[1], -y[0]}; };
    State y{1, 0};
    const double h = 0.01;
    for (int n = 0; n < 1000; ++n) {
        State a = f(y), b = f(y + h / 2 * a), c = f(y + h / 2 * b), d = f(y + h * c);
        y = y + h / 6 * (a + 2 * b + 2 * c + d);
    }
    std::printf("%.6f\n", y[0]);
}
```

```fortran run
program p
  implicit none
  integer, parameter :: wp = kind(1.0d0)
  real(wp) :: y(2) = [1, 0], h = 0.01_wp, a(2), b(2), c(2), d(2)
  integer :: n
  do n = 1, 1000
    a = f(y);  b = f(y + h/2*a);  c = f(y + h/2*b);  d = f(y + h*c)
    y = y + h/6*(a + 2*b + 2*c + d)
  end do
  print '(f10.6)', y(1)
contains
  pure function f(y) result(d)
    real(wp), intent(in) :: y(2)
    real(wp) :: d(2)
    d = [y(2), -y(1)]
  end function
end program
```

```julia run
f(y) = [y[2], -y[1]]
function rk4(f, y, h, n)
    for _ in 1:n
        a = f(y); b = f(y + h/2*a); c = f(y + h/2*b); d = f(y + h*c)
        y += h/6*(a + 2b + 2c + d)
    end
    return y
end
println(rk4(f, [1.0, 0.0], 0.01, 1000)[1])     # in practice: DifferentialEquations.jl
```

```rust run
fn f(y: [f64; 2]) -> [f64; 2] { [y[1], -y[0]] }
fn add(y: [f64; 2], s: f64, d: [f64; 2]) -> [f64; 2] { [y[0] + s * d[0], y[1] + s * d[1]] }
fn main() {
    let (mut y, h) = ([1.0, 0.0], 0.01);
    for _ in 0..1000 {                     // classical RK4
        let a = f(y);
        let b = f(add(y, h / 2.0, a));
        let c = f(add(y, h / 2.0, b));
        let d = f(add(y, h, c));
        for i in 0..2 { y[i] += h / 6.0 * (a[i] + 2.0 * b[i] + 2.0 * c[i] + d[i]); }
    }
    println!("{:.6}", y[0]);
}
```

## Read numbers from text

```python run
text = "x p\n0.1 101.2\n0.2 99.8\n"
rows = [[float(v) for v in l.split()] for l in text.splitlines()[1:]]
print(rows)
# from a file: np.loadtxt("a.txt", skiprows=1)
```

```matlab run
text = sprintf('x p\n0.1 101.2\n0.2 99.8\n');
c = textscan(text, '%f %f', 'HeaderLines', 1);
rows = [c{:}]
% from a file: readmatrix('a.txt')
```

```c run
#include <stdio.h>
#include <string.h>
int main(void) {
    const char *text = "x p\n0.1 101.2\n0.2 99.8\n";
    const char *s = strchr(text, '\n') + 1;           /* skip the header */
    double x, p;
    int used;
    while (sscanf(s, "%lf %lf%n", &x, &p, &used) == 2) {
        printf("%g %g\n", x, p);
        s += used;
    }
    /* from a file: fgets(line, sizeof line, f), then fscanf(f, "%lf %lf", &x, &p) */
}
```

```cpp run
#include <iostream>
#include <sstream>
#include <string>
int main() {
    std::istringstream in("x p\n0.1 101.2\n0.2 99.8\n");   // or std::ifstream in("a.txt")
    std::string header;
    std::getline(in, header);
    for (double x, p; in >> x >> p;) std::cout << x << ' ' << p << '\n';
}
```

```fortran run
program p
  implicit none
  integer, parameter :: wp = kind(1.0d0)
  character(20) :: lines(3) = [character(20) :: 'x p', '0.1 101.2', '0.2 99.8']
  real(wp) :: x, pr
  integer :: i
  do i = 2, 3
    read(lines(i), *) x, pr
    print '(f4.1,f7.1)', x, pr
  end do
  ! from a file: open(newunit=u, file='a.txt'); read(u, *); read(u, *, iostat=ios) x, pr
end program
```

```julia run
text = "x p\n0.1 101.2\n0.2 99.8\n"
rows = [parse.(Float64, split(l)) for l in split(strip(text), "\n")[2:end]]
println(rows)
# from a file: using DelimitedFiles; readdlm("a.txt", skipstart=1)
```

```rust run
fn main() {
    let text = "x p\n0.1 101.2\n0.2 99.8\n";       // or std::fs::read_to_string("a.txt")
    let rows: Vec<Vec<f64>> = text.lines().skip(1)
        .map(|l| l.split_whitespace().map(|v| v.parse().unwrap()).collect())
        .collect();
    println!("{rows:?}");
}
```

## Group data in one object

```python run
from dataclasses import dataclass

@dataclass
class Gas:
    gamma: float = 1.4
    R: float = 287.05
    def sound(self, T):
        return (self.gamma*self.R*T)**0.5

air = Gas()
print(air, round(air.sound(300), 2))
```

```matlab run
air.gamma = 1.4;                     % a struct. classes need their own file
air.R = 287.05;
sound = @(g, T) sqrt(g.gamma*g.R*T);
fprintf('%.2f\n', sound(air, 300))
```

```c run
#include <math.h>
#include <stdio.h>
typedef struct { double gamma, R; } Gas;
double sound(const Gas *g, double T) { return sqrt(g->gamma * g->R * T); }
int main(void) {
    Gas air = { .gamma = 1.4, .R = 287.05 };
    printf("%.2f\n", sound(&air, 300));
}
```

```cpp run
#include <cmath>
#include <cstdio>
class Gas {
public:
    explicit Gas(double gamma = 1.4, double R = 287.05) : gamma_(gamma), R_(R) {}
    double sound(double T) const { return std::sqrt(gamma_ * R_ * T); }
private:
    double gamma_, R_;
};
int main() { std::printf("%.2f\n", Gas{}.sound(300)); }
```

```fortran run
module gas_mod
  implicit none
  integer, parameter :: wp = kind(1.0d0)
  type :: gas
    real(wp) :: gamma = 1.4_wp, R = 287.05_wp
  contains
    procedure :: sound
  end type
contains
  pure real(wp) function sound(self, T)
    class(gas), intent(in) :: self
    real(wp), intent(in) :: T
    sound = sqrt(self%gamma*self%R*T)
  end function
end module
program p
  use gas_mod
  implicit none
  type(gas) :: air
  print '(f7.2)', air%sound(300.0_wp)
end program
```

```julia run
Base.@kwdef struct Gas
    γ::Float64 = 1.4
    R::Float64 = 287.05
end
sound(g::Gas, T) = sqrt(g.γ*g.R*T)
air = Gas()
println(round(sound(air, 300), digits=2))
```

```rust run
struct Gas { gamma: f64, r: f64 }
impl Gas {
    fn sound(&self, t: f64) -> f64 { (self.gamma * self.r * t).sqrt() }
}
fn main() {
    let air = Gas { gamma: 1.4, r: 287.05 };
    println!("{:.2}", air.sound(300.0));
}
```

## Handle an error

```python run
def area_ratio(M):
    if M <= 0:
        raise ValueError(f"Mach number must be positive, got {M}")
    return (1/M)*((1 + 0.2*M*M)/1.2)**3

try:
    area_ratio(-1)
except ValueError as e:
    print("caught:", e)
print(area_ratio(2))
```

```matlab run
function r = area_ratio(M)
  if M <= 0
    error('gas:mach', 'Mach number must be positive, got %g', M)
  end
  r = 1/M*((1 + 0.2*M^2)/1.2)^3;
end
try
  area_ratio(-1);
catch e
  disp(['caught: ' e.message])
end
area_ratio(2)
```

```c run
#include <stdio.h>
/* returns 0 if all is well. the result goes through the pointer */
int area_ratio(double M, double *r) {
    if (M <= 0) return 1;
    double t = (1 + 0.2 * M * M) / 1.2;
    *r = t * t * t / M;
    return 0;
}
int main(void) {
    double r;
    if (area_ratio(-1, &r)) fprintf(stdout, "error: Mach number must be positive\n");
    if (!area_ratio(2, &r)) printf("%g\n", r);
}
```

```cpp run
#include <iostream>
#include <stdexcept>
double area_ratio(double M) {
    if (M <= 0) throw std::invalid_argument("Mach number must be positive");
    double t = (1 + 0.2 * M * M) / 1.2;
    return t * t * t / M;
}
int main() {
    try { area_ratio(-1); }
    catch (const std::invalid_argument& e) { std::cout << "caught: " << e.what() << '\n'; }
    std::cout << area_ratio(2) << '\n';
}
```

```fortran run
program p
  implicit none
  integer, parameter :: wp = kind(1.0d0)
  real(wp) :: r
  integer :: ierr
  call area_ratio(-1.0_wp, r, ierr)
  if (ierr /= 0) print *, 'error: Mach number must be positive'
  call area_ratio(2.0_wp, r, ierr)
  print '(f7.4)', r
contains
  subroutine area_ratio(M, r, ierr)
    real(wp), intent(in) :: M
    real(wp), intent(out) :: r
    integer, intent(out) :: ierr
    r = 0;  ierr = 1
    if (M <= 0) return
    r = ((1 + 0.2_wp*M**2)/1.2_wp)**3/M;  ierr = 0
  end subroutine
end program
```

```julia run
function area_ratio(M)
    M > 0 || throw(DomainError(M, "Mach number must be positive"))
    return ((1 + 0.2M^2)/1.2)^3/M
end
try
    area_ratio(-1)
catch e
    println("caught: ", e.msg)
end
println(area_ratio(2))
```

```rust run
fn area_ratio(m: f64) -> Result<f64, String> {
    if m <= 0.0 { return Err(format!("Mach number must be positive, got {m}")); }
    Ok(((1.0 + 0.2 * m * m) / 1.2).powi(3) / m)
}
fn main() {
    match area_ratio(-1.0) { Ok(r) => println!("{r}"), Err(e) => println!("error: {e}") }
    println!("{}", area_ratio(2.0).unwrap());
}
```

## Differences that bite

| | Python | MATLAB | C, C++ | Fortran | Julia |
|---|---|---|---|---|---|
| First index | 0 | 1 | 0 | 1 (you may choose) | 1 |
| Contiguous in memory | rows (NumPy) | columns | rows | columns | columns |
| Power | `**` | `^`, `.^` | `pow` | `**` | `^`, `.^` |
| Not equal | `!=` | `~=` | `!=` | `/=` | `!=` |
| `1/2` | 0.5 | 0.5 | 0 | 0 | 0.5 |
| Assignment of an array | same object | copy | C: not allowed, C++: copy | copy | same object |
| Upper and lower case | different | different | different | the same | different |
| Comment | `#` | `%` | `//`, `/* */` | `!` | `#` |
