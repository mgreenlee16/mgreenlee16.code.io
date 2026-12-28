---
title: GPU programming
blurb: How a GPU differs from a CPU, CUDA, Kokkos, OpenACC and JAX, and when it is worth it.
mins: 40
---
## A different machine

A CPU has a few dozen strong cores. A GPU has thousands of weak ones that run the **same instruction** on different data, and memory with about ten times the bandwidth. It suits CFD well: the same formula on millions of cells.

| | CPU node | One data-center GPU |
|---|---|---|
| Threads | 64–200 | tens of thousands |
| Memory | 256–1000 GB | 40–190 GB |
| Bandwidth | 200–800 GB/s | 2000–8000 GB/s |
| Good at | branches, mixed work | the same work on much data |

The rules follow from that:

1. **Data must be on the GPU.** The link to the CPU is slow, 30–60 GB/s. Copy once at the start and once at the end, not every step.
2. **Use a struct of arrays.**
3. **No races**: thousands of threads write at once.
4. **Few branches** inside kernels: threads in a group that take different branches wait for each other.
5. **Give it enough work**: below about 100,000 cells per GPU it is mostly idle.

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

Compile with `nvcc -O3 heat.cu -o heat`. The function marked `__global__` is a **kernel**: it runs once for each thread, and each thread works out which cell it owns. `<<<grid, block>>>` says how many threads to launch. This example was not run here because this machine has no GPU.

AMD's **HIP** is nearly the same with `hip` in place of `cuda`. Intel uses **SYCL**.

## One source for all: Kokkos

```cpp
Kokkos::View<double**> u("u", nx, ny), v("v", nx, ny);
Kokkos::parallel_for("step",
    Kokkos::MDRangePolicy<Kokkos::Rank<2>>({1, 1}, {nx - 1, ny - 1}),
    KOKKOS_LAMBDA(int i, int j) {
        v(i, j) = u(i, j) + r * (u(i-1, j) + u(i+1, j) + u(i, j-1) + u(i, j+1) - 4 * u(i, j));
    });
double big;
Kokkos::parallel_reduce("change", n, KOKKOS_LAMBDA(int k, double &m) {
    m = std::max(m, std::abs(v.data()[k] - u.data()[k]));
}, Kokkos::Max<double>(big));
```

It compiles for NVIDIA, AMD, Intel and plain CPUs, and picks the memory layout for each. RAJA is similar. New solvers from the US national laboratories mostly use one of these.

## Directives and Python

OpenACC, common for Fortran: `!$acc parallel loop collapse(2) present(u, v)`. OpenMP: `#pragma omp target teams distribute parallel for`. In Python, `cupy` replaces `numpy`, and JAX compiles whole functions:

```python
import jax, jax.numpy as jnp
from functools import partial

@partial(jax.jit, static_argnums=2)
def run(u, r, steps):
    def step(u, _):
        lap = u[:-2, 1:-1] + u[2:, 1:-1] + u[1:-1, :-2] + u[1:-1, 2:] - 4*u[1:-1, 1:-1]
        return u.at[1:-1, 1:-1].add(r * lap), None
    return jax.lax.scan(step, u, None, length=steps)[0]
```

## CFD on GPUs today

Fluent has a native GPU solver. FUN3D, US3D, PyFR, NekRS, AMReX codes and STREAmS all run on GPUs. SU2 and OpenFOAM have partial or outside support. A modern GPU does the work of several CPU nodes for explicit methods, less for implicit ones with much communication.

## Check yourself

??? In the CUDA kernel above, `u` has `nx` points per row. Write the index of the cell above, in row `j + 1`, given `k`.
~ k + nx
! `k - nx` is the row below.

??? In CUDA, which keyword marks a function that runs on the GPU and is launched from the CPU?
~ __global__
! `__device__` marks a helper that is called from GPU code.

??? A field of 10 million doubles is copied to the GPU over a 40 GB/s link. How many milliseconds does it take?
= 2 ~ 2% ms
! $8\times10^7/4\times10^{10}$ s. A kernel that updates it takes under 0.1 ms, so copying at each step would dominate.

??? Which data layout is usually better on a GPU?
- Array of structs
* Struct of arrays
! Neighboring threads then read neighboring numbers.

??? A colleague's GPU port is slower than the CPU version. Name three things you would check.
& Whether data is copied between CPU and GPU at every step, whether the problem is large enough to fill the GPU, and whether parts of the loop still run on the CPU. Also the data layout, single against double precision on a consumer card, and heavy branching.
+ Copies between host and device each step
+ Too little work per GPU
+ One more: layout, branching, serial parts, or slow double precision
