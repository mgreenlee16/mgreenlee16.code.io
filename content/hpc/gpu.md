---
title: GPU programming
blurb: How a GPU works, CUDA, Kokkos, directives and JAX, with the same heat problem in each.
mins: 45
verify: docs
---
> [!warn]
> This site has no GPU to test on. The CUDA program was **compiled** with NVIDIA's compiler, not executed. The Kokkos, OpenACC, OpenMP and JAX programs were executed on a CPU and all gave the same number. Nothing here claims a speed.

## A different machine

A CPU has a few strong cores. A GPU runs the **same instruction** on very many pieces of data at once, and it has its own memory. That suits explicit CFD: the same formula in every cell.

NVIDIA's advice, in order of importance for a solver:

1. **Keep the data on the GPU.** Copies between the CPU's and the GPU's memory are slow. Copy at the start and at the end, not in every step.
2. **Combine small copies** into one large copy.
3. **Neighboring threads should read neighboring numbers.** That is why solvers usually store one array for each variable.
4. **Avoid branches.** Threads run in groups. If threads of one group take different branches, the group runs both, one after the other.

> [!check]
> [CUDA Best Practices Guide](https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html): read the items marked "High Priority".

## Get a GPU for free

Google Colab runs notebooks in the browser and can give you a GPU. It is not guaranteed, and a session lasts at most 12 hours. The Purdue clusters also have GPU nodes: ask your research group.

> [!check]
> [Colab FAQ](https://research.google.com/colaboratory/faq.html). In a notebook, `!nvidia-smi` shows the GPU you were given.

## CUDA

```cpp file=heat.cu
#include <cstdio>
#include <utility>

__global__ void step(const double *u, double *v, int nx, int ny, double r)
{
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    int j = blockIdx.y * blockDim.y + threadIdx.y;
    if (i < 1 || j < 1 || i >= nx - 1 || j >= ny - 1) return;
    int k = j * nx + i;
    v[k] = u[k] + r * (u[k - 1] + u[k + 1] + u[k - nx] + u[k + nx] - 4 * u[k]);
}

int main()
{
    const int nx = 1024, ny = 1024;
    double *u, *v;
    cudaMalloc(&u, nx * ny * sizeof(double));
    cudaMalloc(&v, nx * ny * sizeof(double));
    cudaMemset(u, 0, nx * ny * sizeof(double));
    cudaMemset(v, 0, nx * ny * sizeof(double));
    dim3 block(16, 16), grid((nx + 15) / 16, (ny + 15) / 16);
    for (int n = 0; n < 1000; n++) {
        step<<<grid, block>>>(u, v, nx, ny, 0.2);
        std::swap(u, v);
    }
    cudaDeviceSynchronize();
    cudaFree(u);
    cudaFree(v);
}
```

```bash
nvcc -O3 heat.cu -o heat
```

- The function marked `__global__` is a **kernel**. Every thread runs it once.
- Threads come in **blocks**, blocks in a **grid**: `<<<grid, block>>>`.
- Each thread works out its own cell from `blockIdx`, `blockDim` and `threadIdx`.
- `cudaMalloc` reserves memory on the GPU. A normal pointer cannot read it: use `cudaMemcpy`.

> [!check]
> [Introduction to CUDA C++](https://docs.nvidia.com/cuda/cuda-programming-guide/02-basics/intro-to-cuda-cpp.html) and [writing kernels](https://docs.nvidia.com/cuda/cuda-programming-guide/02-basics/writing-cuda-kernels.html). On Colab, compile and run this file. To compare with the programs below, use 64 × 64 cells, 10 steps, and a 1 in the middle.

## One source for all: Kokkos

**Kokkos** is a C++ library. The same source compiles for GPUs of several makers and for plain CPUs.

```cpp file=heat_kokkos.cpp
#include <Kokkos_Core.hpp>
#include <cmath>
#include <cstdio>
int main(int argc, char *argv[])
{
    Kokkos::ScopeGuard guard(argc, argv);
    const int nx = 64, ny = 64;
    const double r = 0.2;
    Kokkos::View<double**> u("u", nx, ny), v("v", nx, ny);
    Kokkos::parallel_for("start", Kokkos::MDRangePolicy<Kokkos::Rank<2>>({0, 0}, {nx, ny}),
        KOKKOS_LAMBDA(int i, int j) { u(i, j) = (i == nx/2 && j == ny/2) ? 1.0 : 0.0; });
    for (int n = 0; n < 10; n++) {
        Kokkos::parallel_for("step", Kokkos::MDRangePolicy<Kokkos::Rank<2>>({1, 1}, {nx - 1, ny - 1}),
            KOKKOS_LAMBDA(int i, int j) {
                v(i, j) = u(i, j) + r*(u(i-1, j) + u(i+1, j) + u(i, j-1) + u(i, j+1) - 4*u(i, j));
            });
        Kokkos::kokkos_swap(u, v);
    }
    double big = 0;
    Kokkos::parallel_reduce("largest", Kokkos::MDRangePolicy<Kokkos::Rank<2>>({0, 0}, {nx, ny}),
        KOKKOS_LAMBDA(int i, int j, double &m) { if (u(i, j) > m) m = u(i, j); },
        Kokkos::Max<double>(big));
    std::printf("largest value after 10 steps: %.7f\n", big);
}
```

It printed:

```text
largest value after 10 steps: 0.0384763
```

- `View` is an array. Kokkos chooses its memory layout for the machine.
- `parallel_for` runs a loop, `parallel_reduce` collects one number.
- The names `"start"`, `"step"` and `"largest"` appear in profilers.

> [!check]
> [Compiler Explorer](https://godbolt.org) has Kokkos: choose C++, the compiler x86-64 gcc 14.2, add the library Kokkos, and turn on "Execute the code". It gave the same number there.

## Directives

With **directives** you keep your loops and add comments that a compiler understands.

```fortran file=heat_acc.f90
program heat
  implicit none
  integer, parameter :: n = 64
  real(8) :: u(n,n), v(n,n)
  integer :: i, j, k
  u = 0; u(n/2,n/2) = 1; v = 0
  !$acc data copy(u) create(v)
  do k = 1, 10
     !$acc parallel loop collapse(2) present(u, v)
     do j = 2, n-1
        do i = 2, n-1
           v(i,j) = u(i,j) + 0.2d0*(u(i-1,j) + u(i+1,j) + u(i,j-1) + u(i,j+1) - 4*u(i,j))
        end do
     end do
     !$acc parallel loop collapse(2) present(u, v)
     do j = 2, n-1
        do i = 2, n-1
           u(i,j) = v(i,j)
        end do
     end do
  end do
  !$acc end data
  print '(a,f10.7)', 'largest value after 10 steps:', maxval(u)
end program
```

```cpp file=heat_omp.cpp
#include <algorithm>
#include <cstdio>
#include <vector>
int main()
{
    const int n = 64;
    std::vector<double> a(n*n, 0.0), b(n*n, 0.0);
    double *u = a.data(), *v = b.data();
    u[n/2*n + n/2] = 1.0;
    #pragma omp target data map(tofrom: u[0:n*n]) map(alloc: v[0:n*n])
    for (int k = 0; k < 10; k++) {
        #pragma omp target teams distribute parallel for collapse(2)
        for (int j = 1; j < n - 1; j++)
            for (int i = 1; i < n - 1; i++) {
                int c = j*n + i;
                v[c] = u[c] + 0.2*(u[c-1] + u[c+1] + u[c-n] + u[c+n] - 4*u[c]);
            }
        #pragma omp target teams distribute parallel for collapse(2)
        for (int j = 1; j < n - 1; j++)
            for (int i = 1; i < n - 1; i++)
                u[j*n + i] = v[j*n + i];
    }
    std::printf("largest value after 10 steps: %.7f\n", *std::max_element(a.begin(), a.end()));
}
```

```bash
gfortran -O2 -fopenacc heat_acc.f90 -o heat_acc && ./heat_acc
g++ -O2 -fopenmp heat_omp.cpp -o heat_omp && ./heat_omp
```

Both print 0.0384763. `data copy(u) create(v)` and `target data map(...)` keep the arrays on the GPU for the whole loop, which is rule 1.

> [!check]
> Run both commands on your own computer. Without a GPU, GCC runs them on the CPU, and the answer is the same.

## Python with JAX

```python file=heat_jax.py
from functools import partial
import jax, jax.numpy as jnp
@partial(jax.jit, static_argnums=2)
def run(u, r, steps):
    def step(u, _):
        lap = u[:-2, 1:-1] + u[2:, 1:-1] + u[1:-1, :-2] + u[1:-1, 2:] - 4*u[1:-1, 1:-1]
        return u.at[1:-1, 1:-1].add(r * lap), None
    return jax.lax.scan(step, u, None, length=steps)[0]
u = jnp.zeros((64, 64)).at[32, 32].set(1.0)
print(f"largest value after 10 steps: {run(u, 0.2, 10).max():.7f}", jax.devices()[0].platform)
```

```text
largest value after 10 steps: 0.0384763 cpu
```

`jit` compiles the function. `scan` is a loop inside the compiled code. The same file uses a GPU when there is one, and then prints `gpu`.

> [!check]
> `pip install jax`, or open a notebook on Colab. The check below needs only NumPy.

## The same answer everywhere

```python run file=heat_numpy.py
import numpy as np
u = np.zeros((64, 64)); u[32, 32] = 1.0
for _ in range(10):
    u[1:-1, 1:-1] += 0.2*(u[:-2, 1:-1] + u[2:, 1:-1] + u[1:-1, :-2] + u[1:-1, 2:] - 4*u[1:-1, 1:-1])
print(f"largest value after 10 steps: {u.max():.7f}")
```

This is how you start any GPU port: a small case, a number to compare, then the port. Only after the numbers agree do you measure time.

> [!check]
> Press Run and compare with the outputs above.

## Check yourself

??? In the CUDA kernel above, `u` has `nx` points per row. Write the index of the cell above, in row `j + 1`, given `k`.
~ k + nx
! `k - nx` is the row below.

??? In CUDA, which keyword marks a function that runs on the GPU and is launched from the CPU?
~ __global__
! `__device__` marks a helper that is called from GPU code.

??? A field of 10 million doubles is copied to the GPU over a link that you measured at 25 GB/s. How many milliseconds does it take?
= 3.2 ~ 2% ms
! $8\times10^7/2.5\times10^{10}$ s. Once in each time step adds up quickly.

??? In Fortran with OpenACC, write the directive for a parallel loop over two nested loops.
~ !$acc parallel loop collapse(2)
! Add `present(u, v)` when the data is already on the GPU.

??? Write the command that compiles `heat.f90` with OpenACC using gfortran, with output `heat`.
~$ gfortran -fopenacc heat.f90 -o heat
~$ gfortran -O2 -fopenacc heat.f90 -o heat
~$ gfortran -O3 -fopenacc heat.f90 -o heat
! Without the flag, the directives are only comments.

??? Which data layout usually lets neighboring threads read neighboring numbers?
- Array of structs
* Struct of arrays
! One array for each variable.

??? A colleague's GPU port is slower than the CPU version. Name three things you would check.
& Whether data is copied between CPU and GPU at every step, whether many small copies could be one, whether threads read scattered memory, and whether kernels branch heavily. Also check that the slow part really runs on the GPU and that the problem is large enough.
+ Copies between host and device each step
+ Memory access pattern or layout
+ One more: branching, serial parts, too little work
