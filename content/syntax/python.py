#@library
import numpy as np
import matplotlib.pyplot as plt
#@end
from dataclasses import dataclass


#@function
def area(d, n=1):
    return n * 3.14159 * d**2 / 4
#@two
def limits(u):
    return min(u), max(u)

lo, hi = limits([3, 1, 4])
#@struct
@dataclass
class Gas:
    gamma: float
    R: float

air = Gas(1.4, 287.0)
print(air.gamma)
#@variables
n = 4            # integer
mach = 6.0       # real number
hot = True
#@text
name = "cone"
label = name + "-01"
#@print
print(f"M = {mach:.2f}, n = {n}")
#@if
if mach > 5:
    flow = "hypersonic"
elif mach > 1:
    flow = "supersonic"
else:
    flow = "subsonic"
#@for
total = 0
for i in range(n):       # 0, 1, 2, 3
    total += i
#@while
r = 1.0
while r > 1e-3:
    r = r / 2
#@logic
ok = mach > 5 and not (n == 3 or n != 4)
#@power
p = mach**3
s = np.sqrt(mach)
#@divide
q = 7 // 2       # 3
m = 7 % 2        # 1
h = 7 / 2        # 3.5
#@array
u = np.array([1.0, 2.0, 3.0, 4.0])
#@zeros
z = np.zeros(4)
#@ends
first = u[0]
last = u[-1]
#@slice
part = u[0:3]            # first three
#@length
k = len(u)
#@each
v = 2 * u + 1
w = u * u                # element by element
#@append
u = np.append(u, 5.0)    # a list has .append
#@matrix
A = np.zeros((2, 3))
A[0, 1] = 5.0            # row 1, column 2
#@solve
B = np.array([[2.0, 0.0], [0.0, 4.0]])
x = np.linalg.solve(B, [2.0, 8.0])
#@file
with open("out.txt", "w") as f:
    f.write(f"{mach:.3f}\n")
#@error
if mach <= 0:
    raise ValueError("Mach must be positive")
#@comment
# one line
"""several lines, often used to describe a function"""
#@end
print("CHECK", *(f"{t:.3f}" for t in [area(2), lo, hi, air.gamma, total, ok, p, s, q, m, first, last, part.sum(), k, v.sum(), w.sum(), len(u), A.sum(), x[0], x[1], z.sum()]), label, flow)
