---
title: Julia
blurb: MATLAB-like syntax with C-like speed. Multiple dispatch, fast loops and a strong ODE library.
mins: 35
---
## A first look

```julia run
isentropic(M, γ=1.4) = 1 + (γ - 1) / 2 * M^2
println(isentropic(6))
println(isentropic.([2, 4, 6]))          # the dot applies it to each element

function total_pressure(M; γ=1.4)
    T = isentropic(M, γ)
    return T^(γ / (γ - 1))
end
println(round(total_pressure(2), digits=3))

x = range(0, 1, length=5)
for (i, v) in enumerate(x)
    print(i, ":", v, " ")
end
println()
println([k^2 for k in 1:4 if k != 3])
```

- Indices start at 1 and storage is by column, as in MATLAB and Fortran.
- Every block closes with `end`.
- Greek letters work: type `\gamma` and press Tab.
- `f.(x)`, `x .+ 1` and `@. a = b + c^2` broadcast.
- Loops are fast. You do not have to vectorize.
- Functions that change their arguments end in `!`, such as `sort!`.

## Types and multiple dispatch

Julia picks the method from the types of **all** arguments:

```julia run
abstract type Flux end
struct Upwind <: Flux end
struct Central <: Flux end

face(::Upwind, l, r) = l
face(::Central, l, r) = (l + r) / 2

struct Freestream
    mach::Float64
    T::Float64
end
speed(f::Freestream) = f.mach * sqrt(1.4 * 287.05 * f.T)

println(face(Upwind(), 1.0, 3.0), " ", face(Central(), 1.0, 3.0))
println(round(speed(Freestream(6, 52.8)), digits=1), " m/s")
```

## Linear algebra

```julia run
using LinearAlgebra
A = [4.0 -1 0; -1 4 -1; 0 -1 4]
b = [1.0, 2, 3]
x = A \ b
println(norm(A * x - b) < 1e-14)
println(round.(eigvals(A), digits=4))
T = SymTridiagonal(fill(2.0, 4), fill(-1.0, 3))    # stores only the diagonals
println(T \ [1.0, 0, 0, 1])
```

## A fast loop

```julia run
function sweep!(v, u)
    n, m = size(u)
    @inbounds for j in 2:m-1, i in 2:n-1       # i is the inner loop
        v[i, j] = 0.25 * (u[i-1, j] + u[i+1, j] + u[i, j-1] + u[i, j+1])
    end
    return v
end

function solve(n; tol=1e-8)
    u = zeros(n, n); u[:, end] .= 1
    v = copy(u)
    for it in 1:100_000
        sweep!(v, u)
        maximum(abs, v .- u) < tol && return v, it
        u, v = v, u
    end
    error("did not converge")
end

u, it = solve(31)
println(round(u[16, 16], digits=5))
```

Put code in functions, not at the top level: the compiler specializes functions. Avoid abstract field types in structs. `@btime` from BenchmarkTools measures time and allocations.

## Packages

In the REPL press `]` for package mode: `add DifferentialEquations Plots`. `Project.toml` and `Manifest.toml` record versions.

| Package | For |
|---|---|
| DifferentialEquations.jl | the widest choice of ODE, SDE and DAE solvers |
| ModelingToolkit.jl | equation-based models |
| ForwardDiff.jl, Enzyme.jl | automatic differentiation |
| JuMP.jl | optimization |
| Trixi.jl, Oceananigans.jl | CFD, with GPU support |
| Makie.jl, Plots.jl | plotting |

```julia
using DifferentialEquations
f(u, p, t) = [u[2], -p * u[1]]
sol = solve(ODEProblem(f, [1.0, 0.0], (0.0, 10.0), 4.0), Tsit5(); reltol=1e-8)
```

:::challenge julia RK4 for any state
Write `rk4(f, y, t, h)`, one classical Runge–Kutta step. It must work when `y` is a number and when it is a vector.
---start
function rk4(f, y, t, h)
    return y
end
---test
@assert abs(rk4((y, t) -> -y, 1.0, 0.0, 0.1) - exp(-0.1)) < 1e-7
let y = [1.0, 0.0]
    for i in 1:100
        y = rk4((y, t) -> [y[2], -y[1]], y, (i - 1) * 0.01, 0.01)
    end
    @assert abs(y[1] - cos(1)) < 1e-9
end
println("RK4 works for numbers and vectors")
---solution
function rk4(f, y, t, h)
    k1 = f(y, t)
    k2 = f(y .+ h/2 .* k1, t + h/2)
    k3 = f(y .+ h/2 .* k2, t + h/2)
    k4 = f(y .+ h .* k3, t + h)
    return y .+ h/6 .* (k1 .+ 2 .* k2 .+ 2 .* k3 .+ k4)
end
:::

## Check yourself

??? Apply the function `f` to every element of the array `x`.
~ f.(x)
~ map(f, x)
! The dot works with any function, including yours.

??? Write a one-line definition of `q(rho, V)` that returns half rho V squared.
~ q(rho, V) = 0.5 * rho * V^2
~ q(rho, V) = rho * V^2 / 2
~ q(rho, V) = 0.5rho * V^2
! A number directly in front of a name means multiplication.

??? By custom, what character ends the name of a function that changes its arguments?
~ !
! `push!`, `sort!` and `mul!` all follow it.

??? Solve $Ax = b$ in Julia.
~ A \ b
~ x = A \ b
! As in MATLAB.

??? Give one reason to choose Julia over Python for a new solver, and one reason not to.
& For: plain loops run at compiled speed, so the solver needs no second language. Against: fewer people and packages in industry, the first run waits for compilation, and flight and production tools rarely use it.
+ One real strength, such as compiled loops or dispatch
+ One real weakness, such as a smaller community or compile delay
