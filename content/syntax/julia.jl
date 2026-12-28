#@library
using LinearAlgebra
using Printf
#@function
function area(d, n=1)
    return n * 3.14159 * d^2 / 4
end
#@two
limits(u) = (minimum(u), maximum(u))

lo, hi = limits([3, 1, 4])
#@struct
struct Gas
    gamma::Float64
    R::Float64
end

air = Gas(1.4, 287.0)
println(air.gamma)
#@variables
n = 4            # integer
mach = 6.0       # real number
hot = true
#@text
name = "cone"
label = name * "-01"
#@print
@printf("M = %.2f, n = %d\n", mach, n)
#@if
if mach > 5
    flow = "hypersonic"
elseif mach > 1
    flow = "supersonic"
else
    flow = "subsonic"
end
#@for
total = 0
for i in 1:n             # 1, 2, 3, 4
    global total += i - 1
end
#@while
r = 1.0
while r > 1e-3
    global r = r / 2
end
#@logic
ok = mach > 5 && !(n == 3 || n != 4)
#@power
p = mach^3
s = sqrt(mach)
#@divide
q = 7 ÷ 2        # 3, or div(7, 2)
m = 7 % 2        # 1
h = 7 / 2        # 3.5
#@array
u = [1.0, 2.0, 3.0, 4.0]
#@zeros
z = zeros(4)
#@ends
first1 = u[1]
last1 = u[end]
#@slice
part = u[1:3]            # first three
#@length
k = length(u)
#@each
v = 2 .* u .+ 1
w = u .* u               # the dot means element by element
#@append
push!(u, 5.0)
#@matrix
A = zeros(2, 3)
A[1, 2] = 5.0            # row 1, column 2
#@solve
B = [2.0 0.0; 0.0 4.0]
x = B \ [2.0, 8.0]
#@file
open("out.txt", "w") do f
    @printf(f, "%.3f\n", mach)
end
#@error
if mach <= 0
    throw(ArgumentError("Mach must be positive"))
end
#@comment
# one line
#= several
   lines =#
#@end
print("CHECK"); for t in [area(2), lo, hi, air.gamma, total, ok, p, s, q, m, first1, last1, sum(part), k, sum(v), sum(w), length(u), sum(A), x[1], x[2], sum(z)]; @printf(" %.3f", t); end; println(" ", label, " ", flow)
