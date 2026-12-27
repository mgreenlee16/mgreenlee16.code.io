---
title: Classes, packages and tests
blurb: Turn a pile of scripts into a package other people can install, trust and use.
mins: 40
---
## Classes and dataclasses

```python run
from dataclasses import dataclass
import math

@dataclass(frozen=True)
class Freestream:
    """Calorically perfect freestream state."""
    mach: float
    T: float
    p: float
    gamma: float = 1.4
    R: float = 287.05

    def __post_init__(self):
        if self.T <= 0 or self.p <= 0:
            raise ValueError("T and p must be positive")

    @property
    def a(self):
        return math.sqrt(self.gamma * self.R * self.T)

    @property
    def u(self):
        return self.mach * self.a

    @property
    def rho(self):
        return self.p / (self.R * self.T)

    def unit_reynolds(self):
        mu = 1.716e-5 * (self.T/273.15)**1.5 * (273.15 + 110.4)/(self.T + 110.4)
        return self.rho * self.u / mu

f = Freestream(mach=6, T=52.8, p=600)
print(f)
print(f"{f.u:.0f} m/s, Re/m = {f.unit_reynolds():.2e}")
```

`@dataclass` writes the constructor, the printout and the comparison for you. `frozen=True` stops changes. `@property` makes a method look like a value. Special methods such as `__add__`, `__len__` and `__call__` let your objects work with operators and built-ins.

Do not write a class for everything. A function that takes numbers and returns numbers is easier to test.

## Inheritance

```python run
from abc import ABC, abstractmethod

class Limiter(ABC):
    @abstractmethod
    def __call__(self, r): ...

class Minmod(Limiter):
    def __call__(self, r):
        return max(0.0, min(1.0, r))

class VanLeer(Limiter):
    def __call__(self, r):
        return (r + abs(r)) / (1 + abs(r))

for lim in (Minmod(), VanLeer()):
    print(type(lim).__name__, lim(0.5), lim(-1), lim(3))
```

## Modules and packages

Any `.py` file is a module: `gas.py` is used with `import gas` or `from gas import Freestream`. A package is a folder:

```text
aerotools/
├── pyproject.toml
├── README.md
├── src/aerotools/
│   ├── __init__.py
│   └── gas.py
└── tests/
    └── test_gas.py
```

```ini file=pyproject.toml
[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[project]
name = "aerotools"
version = "0.1.0"
dependencies = ["numpy>=1.26", "scipy"]
```

`pip install -e .` installs it so that your edits take effect at once.

Put the part that runs behind this test, so that importing the file does not start it:

```python
if __name__ == "__main__":
    main()
```

## Tests with pytest

```python file=tests/test_gas.py
import pytest
from aerotools.gas import Freestream

def test_speed_of_sound():
    assert Freestream(1, 288.15, 101325).a == pytest.approx(340.3, rel=1e-3)

@pytest.mark.parametrize("T", [0, -10])
def test_rejects_bad_temperature(T):
    with pytest.raises(ValueError):
        Freestream(6, T, 100)
```

Run `pytest` in the project folder. It finds every `test_*.py`. Good things to test: exact solutions, limits, symmetry, conservation, and every bug you have fixed.

## Type hints and tidy code

```python
def cp(p: np.ndarray, p_inf: float, q_inf: float) -> np.ndarray:
    """Pressure coefficient."""
    return (p - p_inf) / q_inf
```

Hints are not checked when the program runs. Editors and `mypy` use them to find mistakes. `ruff check` finds common errors and `ruff format` lays the code out. Record exact versions with `pip freeze > requirements.txt`, `uv lock` or `conda env export`.

## Debugging

`breakpoint()` stops the program and opens `pdb`: `n` next, `s` step in, `p x` print, `c` continue, `q` quit. In a notebook, `%debug` opens it after an error.

:::challenge python A polynomial class
Write a class `Poly` that holds coefficients, lowest power first. Support calling it, `p(x)`, by Horner's rule; `p.deriv()`, which returns a new `Poly`; and `p + q`.
---start
class Poly:
    def __init__(self, c):
        self.c = list(c)
---test
p = Poly([1, 0, 3])
assert p(2) == 13, "1 + 3*4"
assert p.deriv()(2) == 12, "6x at 2"
assert Poly([5]).deriv()(10) == 0, "a constant has derivative zero"
q = p + Poly([0, 1, 0, 2])
assert q(1) == 7 and p.c == [1, 0, 3], "sum of different lengths, inputs unchanged"
print("Poly works")
---solution
from itertools import zip_longest

class Poly:
    def __init__(self, c):
        self.c = list(c)

    def __call__(self, x):
        r = 0
        for a in reversed(self.c):
            r = r * x + a
        return r

    def deriv(self):
        return Poly([i * a for i, a in enumerate(self.c)][1:] or [0])

    def __add__(self, other):
        return Poly([a + b for a, b in zip_longest(self.c, other.c, fillvalue=0)])
:::

## Check yourself

??? Write the decorator line that turns a class into a dataclass.
~ @dataclass
~ @dataclass()
~ @dataclasses.dataclass
! It writes `__init__`, `__repr__` and `__eq__` from the annotated fields.

??? Write the `if` line that is true only when the file is run as a script, not imported.
~ if __name__ == "__main__":
! Put the call to `main()` under it.

??? In a pytest test, write the assertion that `cl` equals 0.45 within pytest's default tolerance.
~ assert cl == pytest.approx(0.45)
! The default is a relative tolerance of 1e-6. Pass `rel=` or `abs=` to change it.

??? Install the package in the current folder in editable mode.
~$ pip install -e .
~$ python -m pip install -e .
~$ python3 -m pip install -e .
! Your edits take effect without reinstalling.

??? Write the first line of the method that makes the object `p` callable as `p(x)`.
~ def __call__(self, x):
! Special methods have two underscores on each side.
