---
title: Python basics
blurb: Variables, control flow, functions and formatted output, for someone who already thinks in equations.
mins: 40
---
## Running Python

Install [Miniforge](https://conda-forge.org/download/) or use `uv` or your system's Python. Keep one **environment** for each project so that versions do not clash:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install numpy scipy matplotlib pandas jupyterlab
python script.py
```

Use scripts for work you will repeat and Jupyter notebooks for exploring. Every example here runs in this page: press Run, or Edit and change it.

## Values and names

```python run
mach = 6.0
case = "cone"
nose_radius_mm = 0.1
steady = True
print(type(mach), type(case), type(steady))
print(mach**2, 7 / 2, 7 // 2, 7 % 2)
x, y = 1, 2
x, y = y, x
print(x, y)
big = 2**100
print(big)
```

You do not declare types: a name can refer to anything. `/` always gives a decimal number, `//` rounds down, and `**` is power. Integers never overflow.

## Blocks are set by indentation

```python run
def regime(M):
    """Return the flow regime for a Mach number."""
    if M < 0.8:
        return "subsonic"
    elif M < 1.2:
        return "transonic"
    elif M < 5:
        return "supersonic"
    return "hypersonic"

for M in [0.3, 1.0, 2.5, 7]:
    print(f"{M:4.1f}  {regime(M)}")
```

Use four spaces. Python has `and`, `or`, `not`, and chained comparisons: `0 < x < 1` means what it says.

## Loops

```python run
for i in range(3):
    print(i, end=" ")
print()
for i in range(10, 0, -3):
    print(i, end=" ")
print()
names = ["cl", "cd", "cm"]
values = [0.45, 0.012, -0.05]
for i, (n, v) in enumerate(zip(names, values)):
    print(i, n, v)

err, it = 1.0, 0
x = 1.0
while err > 1e-12 and it < 50:
    new = 0.5 * (x + 2 / x)
    err = abs(new - x)
    x = new
    it += 1
print(x, it)
```

`range(a, b, s)` stops before `b`. Loop over the things themselves, not over indices, whenever you can.

## Functions

```python run
import math

def isentropic(M, gamma=1.4):
    """Return T0/T and p0/p."""
    T = 1 + (gamma - 1) / 2 * M**2
    return T, T**(gamma / (gamma - 1))

T, p = isentropic(6)
print(round(T, 3), round(p, 1))
print(isentropic(6, gamma=1.3))
area = lambda d: math.pi * d**2 / 4
print(f"{area(0.24):.5f}")
```

Arguments may be given by position or by name. A function can return several values as a tuple.

> [!warn]
> Never use a list as a default argument: `def f(x, log=[])`. The same list is shared by every call. Write `log=None` and create it inside.

## f-strings

| Write | Get |
|---|---|
| `f"{x}"` | the value |
| `f"{x:.3f}"` | 3 decimals |
| `f"{x:.2e}"` | scientific |
| `f"{x:8.2f}"` | width 8 |
| `f"{n:,}"` | 1,234,567 |
| `f"{x:.1%}"` | percent |
| `f"{x=}"` | `x=3.2`, handy for debugging |

## Errors

```python run
def read_mach(s):
    try:
        M = float(s)
    except ValueError:
        return f"{s!r} is not a number"
    if M <= 0:
        raise ValueError("Mach number must be positive")
    return M

print(read_mach("6.0"), read_mach("fast"))
try:
    read_mach("-1")
except ValueError as e:
    print("caught:", e)
```

Read a traceback from the bottom: the last line says what went wrong, and the lines above say where. Catch only the errors you expect; a bare `except:` hides bugs.

:::challenge python Oblique shock angle
Write `beta(M, theta)`, which returns the weak shock angle in degrees for a wedge angle `theta` in degrees and $\gamma=1.4$. Solve

$$\tan\theta = 2\cot\beta\,\frac{M^2\sin^2\beta-1}{M^2(\gamma+\cos2\beta)+2}$$

by bisection between the Mach angle $\sin^{-1}(1/M)$ and 60 degrees. The left end gives a smaller deflection than `theta` and the right end a larger one in the tested cases.
---start
import math

def beta(M, theta, g=1.4):
    ...
---test
for M, th, b in [(3, 20, 37.7636), (2, 10, 39.3139), (6, 15, 22.6726)]:
    r = beta(M, th)
    assert r is not None and abs(r - b) < 0.01, f"beta({M}, {th}) gave {r}, expected {b}"
print("shock angles are right")
---solution
import math

def beta(M, theta, g=1.4):
    def turn(b):
        return math.degrees(math.atan(2 / math.tan(b) * (M**2 * math.sin(b)**2 - 1)
                                      / (M**2 * (g + math.cos(2*b)) + 2)))
    lo, hi = math.asin(1 / M), math.radians(60)
    for _ in range(60):
        mid = (lo + hi) / 2
        if turn(mid) < theta:
            lo = mid
        else:
            hi = mid
    return math.degrees(lo)
---hint
Work in radians inside the function. At each step keep the half where the deflection crosses `theta`.
:::

## Check yourself

??? Write the first line of a function `drag` with parameters `q`, `S` and `cd`, where `cd` defaults to 0.02.
~ def drag(q, S, cd=0.02):
! Parameters with defaults come last.

??? Write the f-string that shows `T` with one decimal followed by a space and the letter K.
~ f"{T:.1f} K"
! The part after the colon is the format.

??? Write the header of a loop that gives both the index `i` and the item `x` of the list `data`.
~ for i, x in enumerate(data):
~ for (i, x) in enumerate(data):
! Clearer than `range(len(data))`.

??? What is `sum(range(1, 10, 3))`?
= 12 ~ 0
! 1 + 4 + 7. The stop value 10 is not included.

??? Write a statement that raises a `ValueError` with the message `bad mesh`.
~ raise ValueError("bad mesh")
! The caller can catch it with `except ValueError`.

??? Fix this function so that each call starts with an empty log:
```python
def run(x, log=[]):
    log.append(x)
    return log
```
& Use `def run(x, log=None):` and put `if log is None: log = []` as the first line of the body. The default list is created once, when the function is defined, so all calls share it.
+ The default becomes `None`
+ A new list is created inside the function
+ The reason: defaults are evaluated once
