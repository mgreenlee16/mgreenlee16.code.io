---
title: Fortran basics
blurb: The language of DPLR, LAURA and much other research code, in its modern form.
mins: 45
---
## Why learn it

NASA's hypersonic codes [DPLR](https://ntrs.nasa.gov/citations/20110006930) and [LAURA](https://software.nasa.gov/software/LAR-19734-1) are written in Fortran. So is [LAPACK](https://www.netlib.org/lapack/), which NumPy and MATLAB use for linear algebra. Modern Fortran (90 and later) is a clean language with excellent arrays. You will meet old Fortran 77 too: see [Reading legacy codes](@practice/legacy-codes).

```fortran run
program shock
    implicit none
    integer, parameter :: dp = kind(1.0d0)
    real(dp) :: M, p
    integer :: i

    do i = 1, 3
        M = 2.0_dp * i
        p = 1 + 2.8_dp / 2.4_dp * (M**2 - 1)
        print '(a, f5.1, a, f8.3)', 'M = ', M, '   p2/p1 = ', p
    end do
end program shock
```

```bash
gfortran -O2 -Wall -fcheck=all shock.f90 -o shock
```

- `implicit none` makes you declare everything. Without it, a misspelled name becomes a new variable. Always write it.
- `dp` is the kind for double precision. `1.0` is a **single** precision constant; `1.0_dp` is double.
- Fortran ignores upper and lower case. `!` starts a comment and `&` continues a line.
- `**` is power. `7/2` is 3, as in C.

## Types and operators

| Declaration | Meaning |
|---|---|
| `integer :: n` | integer |
| `real(dp) :: x` | double |
| `logical :: ok` | `.true.` or `.false.` |
| `character(len=20) :: name` | fixed-length text. Use `trim(name)` |
| `complex(dp) :: z` | complex, built in |
| `real(dp), parameter :: g = 1.4_dp` | constant |

Compare with `==`, `/=`, `<`, `>`. Combine with `.and.`, `.or.`, `.not.`.

> [!warn]
> `real :: x = 0.1` as an initial value in a procedure makes `x` keep its value between calls (it is `save`d). Set starting values in a separate statement.

## Arrays

```fortran run
program arrays
    implicit none
    integer, parameter :: dp = kind(1.0d0)
    real(dp) :: a(5), b(2, 3)
    real(dp), allocatable :: u(:)
    integer :: i, n

    a = [1, 2, 3, 4, 5]
    print '(5f6.1)', a**2
    print *, 'sum', nint(sum(a)), ' max at', maxloc(a)
    print '(3f6.1)', a(2:4)
    print '(5f6.1)', merge(a, 0.0_dp, a > 2)

    b = reshape([1, 2, 3, 4, 5, 6], [2, 3])
    print '(3f6.1)', b(1, :)
    print *, shape(b)

    n = 5
    allocate(u(0:n))                    ! you choose the bounds
    u = [(sin(0.1_dp * i), i = 0, n)]
    print '(a, f8.5)', 'du/dx ', (u(2) - u(0)) / 0.2_dp
    deallocate(u)
end program arrays
```

Indices start at 1 unless you say otherwise. Arrays are stored **by column**: the first index moves fastest, so it goes in the inner loop. Whole-array operations need no loop. `allocatable` arrays free themselves when they go out of scope.

## Control flow

```fortran run
program flow
    implicit none
    integer, parameter :: dp = kind(1.0d0)
    real(dp) :: x, new
    integer :: it
    character(len=8) :: scheme

    x = 1
    do it = 1, 50
        new = 0.5_dp * (x + 2 / x)
        if (abs(new - x) < 1e-12_dp) exit
        x = new
    end do
    print '(f12.9, i4)', new, it

    scheme = 'roe'
    select case (trim(scheme))
    case ('roe', 'hllc')
        print *, 'flux difference'
    case default
        print *, 'other'
    end select
end program flow
```

`exit` leaves a loop (C's `break`) and `cycle` skips to the next pass. `do while (test)` also exists. `where (p < 0) p = 0` acts on part of an array.

## Input and output

```fortran run
program files
    implicit none
    integer, parameter :: dp = kind(1.0d0)
    integer :: u, ios, n
    real(dp) :: a, cl

    open(newunit=u, file='polar.dat', status='replace', action='write')
    write(u, '(2f10.4)') 0.0_dp, 0.01_dp
    write(u, '(2f10.4)') 4.0_dp, 0.45_dp
    close(u)

    open(newunit=u, file='polar.dat', status='old', action='read')
    n = 0
    do
        read(u, *, iostat=ios) a, cl
        if (ios /= 0) exit
        n = n + 1
        print '(f5.1, es12.4)', a, cl
    end do
    close(u)
    print *, n, ' lines'
end program files
```

| Format | Prints |
|---|---|
| `i5` | integer, width 5 |
| `f8.3` | decimal |
| `es12.4` | scientific |
| `a` | text |
| `3f8.2` | three numbers |
| `*` | whatever the compiler likes |

Many codes read a **namelist**: `&inputs mach = 6.0, aoa = 0.0 /` with `read(u, nml=inputs)`.

:::challenge fortran Thomas algorithm
Complete the subroutine that solves a tridiagonal system. `a` is below the diagonal, `b` on it, `c` above it. `d` comes in as the right side and goes out as the answer.
---start
module tri
    implicit none
    integer, parameter :: dp = kind(1.0d0)
contains
    subroutine thomas(a, b, c, d)
        real(dp), intent(in) :: a(:), b(:), c(:)
        real(dp), intent(inout) :: d(:)
        real(dp) :: w(size(d)), m
        integer :: i, n
        n = size(d)
        w = b
        ! forward elimination, then back substitution

    end subroutine thomas
end module tri

program test
    use tri
    implicit none
    real(dp) :: d(4)
    d = [1, 0, 0, 1]
    call thomas([0._dp, -1._dp, -1._dp, -1._dp], [2._dp, 2._dp, 2._dp, 2._dp], &
                [-1._dp, -1._dp, -1._dp, 0._dp], d)
    print '(4f8.4)', d
end program test
---expect
1.0000 1.0000 1.0000 1.0000
---solution
module tri
    implicit none
    integer, parameter :: dp = kind(1.0d0)
contains
    subroutine thomas(a, b, c, d)
        real(dp), intent(in) :: a(:), b(:), c(:)
        real(dp), intent(inout) :: d(:)
        real(dp) :: w(size(d)), m
        integer :: i, n
        n = size(d)
        w = b
        do i = 2, n
            m = a(i) / w(i-1)
            w(i) = w(i) - m * c(i-1)
            d(i) = d(i) - m * d(i-1)
        end do
        d(n) = d(n) / w(n)
        do i = n - 1, 1, -1
            d(i) = (d(i) - c(i) * d(i+1)) / w(i)
        end do
    end subroutine thomas
end module tri

program test
    use tri
    implicit none
    real(dp) :: d(4)
    d = [1, 0, 0, 1]
    call thomas([0._dp, -1._dp, -1._dp, -1._dp], [2._dp, 2._dp, 2._dp, 2._dp], &
                [-1._dp, -1._dp, -1._dp, 0._dp], d)
    print '(4f8.4)', d
end program test
:::

## Check yourself

??? Write the line that every program unit should have so that undeclared names are errors.
~ implicit none
! It goes before the declarations.

??? Declare a double precision (`dp`) allocatable array `u` with two dimensions.
~ real(dp), allocatable :: u(:,:)
~ real(dp), allocatable :: u(:, :)
~ real(dp), dimension(:,:), allocatable :: u
~ real(dp), allocatable, dimension(:,:) :: u
! Then `allocate(u(nx, ny))`.

??? Write the header of a loop with `i` from `n` down to 1.
~ do i = n, 1, -1
! It ends with `end do`.

??? Write the Fortran constant one tenth in kind `dp`.
~ 0.1_dp
~ 1.0e-1_dp
~ .1_dp
! Plain `0.1` is single precision and is already wrong in the ninth digit.

??? Compile `flux.f90` into the program `flux` with gfortran, optimization level 2 and all run-time checks.
~$ gfortran -O2 -fcheck=all flux.f90 -o flux
~$ gfortran -O2 -fcheck=all -o flux flux.f90
~$ gfortran -fcheck=all -O2 flux.f90 -o flux
~$ gfortran -fcheck=all -O2 -o flux flux.f90
! `-fcheck=all` catches indices out of bounds. Leave it out of production builds.

??? In `u(i, j)`, which index should the inner loop use?
* i
- j
! Fortran stores by column, so the first index is contiguous.
