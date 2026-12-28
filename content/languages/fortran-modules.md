---
title: Fortran modules, types and C
blurb: Organize real Fortran programs, use derived types and call to and from C and Python.
mins: 40
---
## Modules

A module holds procedures, types and constants. `use` brings them in, and the compiler then checks every call.

```fortran run
module gas_mod
    implicit none
    private
    public :: dp, gas, sound_speed
    integer, parameter :: dp = kind(1.0d0)

    type :: gas
        real(dp) :: gamma = 1.4_dp
        real(dp) :: r = 287.05_dp
    contains
        procedure :: sound_speed
    end type gas
contains
    pure elemental function sound_speed(self, t) result(a)
        class(gas), intent(in) :: self
        real(dp), intent(in) :: t
        real(dp) :: a
        a = sqrt(self%gamma * self%r * t)
    end function sound_speed
end module gas_mod

program main
    use gas_mod, only: dp, gas
    implicit none
    type(gas) :: air
    print '(3f9.2)', air%sound_speed([200.0_dp, 288.15_dp, 1000.0_dp])
end program main
```

- `%` reaches a member of a derived type: `air%gamma`.
- `private` hides everything except what is `public`.
- `use ..., only:` says where each name comes from.
- `pure` promises no side effects. `elemental` works on one number and automatically on whole arrays.

Compile modules first: `gfortran gas.f90 main.f90`. The compiler writes `gas_mod.mod`, which the next file needs. With CMake or `fpm` (the Fortran package manager) the order is worked out for you.

## Subroutines and functions

```fortran run
module residual_mod
    implicit none
    integer, parameter :: dp = kind(1.0d0)
contains
    subroutine jacobi(u, change, steps)
        real(dp), intent(inout) :: u(:, :)
        real(dp), intent(out) :: change
        integer, intent(in), optional :: steps
        real(dp) :: v(size(u, 1), size(u, 2))
        integer :: i, j, k, n
        n = 1
        if (present(steps)) n = steps
        do k = 1, n
            v = u
            do concurrent (j = 2:size(u, 2)-1, i = 2:size(u, 1)-1)
                u(i, j) = 0.25_dp * (v(i-1, j) + v(i+1, j) + v(i, j-1) + v(i, j+1))
            end do
        end do
        change = maxval(abs(u - v))
    end subroutine jacobi
end module residual_mod

program main
    use residual_mod
    implicit none
    real(dp) :: t(21, 21), r
    t = 0
    t(:, 21) = 1
    call jacobi(t, r, steps=2000)
    print '(a, f8.5, a, l2)', 'center ', t(11, 11), '  converged', r < 1e-10_dp
end program main
```

`intent(in)`, `intent(out)` and `intent(inout)` say how each argument is used, and the compiler enforces it. Arguments are passed by reference: a subroutine can change the caller's variables. `u(:, :)` receives the shape with the array.

> [!warn]
> Old code passes arrays without a shape, from outside a module. Then the compiler cannot check the calls, and a wrong argument count or type gives nonsense. Putting the routine in a module fixes that.

## Calling C, and being called

```fortran file=flux.f90
module flux_c
    use iso_c_binding
    implicit none
contains
    subroutine burgers(n, u, f) bind(c, name="burgers")
        integer(c_int), value :: n
        real(c_double), intent(in) :: u(n)
        real(c_double), intent(out) :: f(n)
        f = 0.5_c_double * u**2
    end subroutine burgers
end module flux_c
```

The matching C declaration is `void burgers(int n, const double *u, double *f);`. `bind(c)` fixes the name and `value` passes by value.

From Python, `python -m numpy.f2py -c flux.f90 -m flux` builds an importable module.

## LAPACK

```fortran
call dgesv(n, 1, a, n, ipiv, b, n, info)     ! solves A x = b. link with -llapack -lblas
if (info /= 0) error stop "singular matrix"
```

The names have a pattern: `d` double, `ge` general, `sv` solve. `dgeev` finds eigenvalues, `dgtsv` solves tridiagonal systems and `dgemm` multiplies matrices. NumPy, MATLAB and Eigen can all call these same routines.

## Parallel Fortran

OpenMP uses `!$omp parallel do` before a loop. MPI uses `use mpi_f08`. Coarrays, `real :: u(n)[*]`, are parallelism built into the language. `do concurrent` tells the compiler that the passes are independent, and NVIDIA's compiler can run it on a GPU.

## Check yourself

??? Import only the names `dp` and `gas` from the module `gas_mod`.
~ use gas_mod, only: dp, gas
~ use gas_mod, only : dp, gas
~ use gas_mod, only: gas, dp
! `use` comes before `implicit none`.

??? Declare the argument `u`, a one-dimensional `dp` array of any length that the routine reads but does not change.
~ real(dp), intent(in) :: u(:)
~ real(dp), dimension(:), intent(in) :: u
~ real(dp), intent(in), dimension(:) :: u
! The length travels with the array: `size(u)`.

??? `flow` is a derived type variable with a member `mach`. Write how you read it.
~ flow%mach
! The percent sign does the job of C's dot.

??? Call the subroutine `update` with the arguments `u` and `dt`.
~ call update(u, dt)
! Subroutines need `call`. Functions are used in expressions.

??? Which keyword makes a function written for one number work on arrays too?
~ elemental
~ impure elemental
~ pure elemental
! It must not have side effects unless marked `impure`.

??? You move an old subroutine into a module, and the compiler now reports "Type mismatch in argument". Why is that good news?
& Inside a module the compiler knows the interface, so it can check every call. The mismatch was there before, but it was silent and passed wrong data.
+ Modules give the compiler an explicit interface
+ The bug already existed and was hidden
