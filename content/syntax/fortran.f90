program main
  !@library
  use, intrinsic :: iso_fortran_env, only: wp => real64
  !@end
  implicit none
  !@struct
  type :: gas
    real(wp) :: gamma, R
  end type

  type(gas) :: air = gas(1.4_wp, 287.0_wp)
  !@variables
  integer  :: n = 4
  real(wp) :: mach = 6.0_wp
  logical  :: hot = .true.
  !@text
  character(4)  :: name = 'cone'
  character(20) :: label
  !@array
  real(wp), allocatable :: u(:)
  !@end
  real(wp), allocatable :: v(:), w(:), z(:), part(:), A(:,:)
  real(wp) :: B(2,2), x(2), lo, hi, r, p, s, h, first, last
  integer :: i, k, q, m, total, f, ipiv(2), info
  logical :: ok
  character(10) :: flow
  external :: dgesv
  call limits([3.0_wp, 1.0_wp, 4.0_wp], lo, hi)
  !@text+
  label = name // '-01'
  !@array+
  u = [1.0_wp, 2.0_wp, 3.0_wp, 4.0_wp]
  !@struct+
  print *, air%gamma
  !@print
  print '(a,f5.2,a,i0)', 'M = ', mach, ', n = ', n
  !@if
  if (mach > 5) then
    flow = 'hypersonic'
  else if (mach > 1) then
    flow = 'supersonic'
  else
    flow = 'subsonic'
  end if
  !@for
  total = 0
  do i = 1, n              ! 1, 2, 3, 4
    total = total + (i - 1)
  end do
  !@while
  r = 1.0_wp
  do while (r > 1e-3_wp)
    r = r / 2
  end do
  !@logic
  ok = mach > 5 .and. .not. (n == 3 .or. n /= 4)
  !@power
  p = mach**3
  s = sqrt(mach)
  !@divide
  q = 7 / 2                ! 3
  m = mod(7, 2)            ! 1
  h = 7.0_wp / 2           ! 3.5
  !@zeros
  allocate(z(4))
  z = 0
  !@ends
  first = u(1)
  last = u(size(u))
  !@slice
  part = u(1:3)            ! first three
  !@length
  k = size(u)
  !@each
  v = 2 * u + 1
  w = u * u                ! element by element
  !@append
  u = [u, 5.0_wp]
  !@matrix
  allocate(A(2, 3))
  A = 0
  A(1, 2) = 5              ! row 1, column 2
  !@solve
  B = reshape([2.0_wp, 0.0_wp, 0.0_wp, 4.0_wp], [2, 2])
  x = [2.0_wp, 8.0_wp]
  ! LAPACK: link with -llapack
  call dgesv(2, 1, B, 2, ipiv, x, 2, info)
  !@file
  open(newunit=f, file='out.txt', action='write')
  write(f, '(f0.3)') mach
  close(f)
  !@error
  if (mach <= 0) error stop 'Mach must be positive'
  !@comment
  ! one line
  ! several lines: a mark on each
  !@end
  if (.not. hot .or. h /= 3.5_wp) stop 2
  write(*, '(a,21(1x,f0.3),4a)') 'CHECK', area(2.0_wp, 1), lo, hi, air%gamma, real(total, wp), merge(1.0_wp, 0.0_wp, ok), p, s, &
    real(q, wp), real(m, wp), first, last, sum(part), &
    real(k, wp), sum(v), sum(w), real(size(u), wp), sum(A), x, sum(z), ' ', trim(label), ' ', trim(flow)
contains
  !@function
  real(wp) function area(d, n)
    real(wp), intent(in) :: d
    integer, intent(in) :: n
    area = n * 3.14159_wp * d**2 / 4
  end function
  !@two
  subroutine limits(u, lo, hi)
    real(wp), intent(in)  :: u(:)
    real(wp), intent(out) :: lo, hi
    lo = minval(u)
    hi = maxval(u)
  end subroutine
  !@end
end program
