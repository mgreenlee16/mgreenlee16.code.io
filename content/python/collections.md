---
title: Lists, dictionaries and comprehensions
blurb: The built-in containers, how to choose between them, and compact ways to build them.
mins: 35
---
## The four containers

| Type | Written | Ordered | Can change | Use for |
|---|---|---|---|---|
| list | `[1, 2]` | yes | yes | a sequence |
| tuple | `(1, 2)` | yes | no | a fixed record, several return values |
| dict | `{"M": 6}` | by insertion | yes | look up by name |
| set | `{1, 2}` | no | yes | unique items, membership |

## Lists and slices

```python run
res = [0.5, 0.1, 0.02]
res.append(0.004)
print(res[0], res[-1], len(res))
print(res[1:3], res[::-1])
res[0] = 1.0
res.extend([1e-3, 2e-4])
print(sorted(res), max(res), 0.1 in res)
last = res.pop()
print(last, res)
```

A slice `a[start:stop:step]` includes `start` and leaves out `stop`. Any part may be missing. Negative indices count from the end.

> [!warn]
> `b = a` does not copy a list. Both names refer to the same one, so changing `b` changes `a`. Copy with `b = a.copy()` or `a[:]`, and nested lists with `copy.deepcopy(a)`.

## Dictionaries

```python run
cfg = {"MACH_NUMBER": 6.0, "AOA": 0.0}
cfg["CFL_NUMBER"] = 5
print(cfg["MACH_NUMBER"], cfg.get("REYNOLDS", "not set"))
for key, value in cfg.items():
    print(f"{key}= {value}")
print("AOA" in cfg, list(cfg))
runs = {(6, 0): 0.012, (6, 2): 0.015}         # tuples can be keys
print(runs[6, 2])
merged = cfg | {"AOA": 2.0}
print(merged["AOA"], cfg["AOA"])
```

`cfg["TYPO"]` raises `KeyError`. `get` returns a default instead.

## Comprehensions

```python run
machs = [2, 4, 6, 8]
print([1 + 0.2*M**2 for M in machs])
print([M for M in machs if M > 5])
print({M: round(1 + 0.2*M**2, 1) for M in machs})
total = sum(x*x for x in range(1000))         # a generator: no list is built
print(total)
grid = [(i, j) for i in range(2) for j in range(3)]
print(grid)
```

Read one from the middle: *for* each item, *if* it passes, take the *expression*. If it does not fit on a line, write a loop.

## Unpacking and useful tools

```python run
from collections import Counter, defaultdict, namedtuple
from itertools import product

first, *rest = [1, 2, 3]
print(first, rest)

Run = namedtuple("Run", "mach aoa cd")
r = Run(6, 0, 0.012)
print(r.mach, r)

faces = defaultdict(list)
for cell, f in [(0, "a"), (1, "a"), (1, "b")]:
    faces[f].append(cell)
print(dict(faces))
print(Counter("AACGTA").most_common(1))
print([f"M{m}_A{a}" for m, a in product([4, 6], [0, 2])])
```

`sorted(runs, key=lambda r: r.cd)` sorts by any rule. `zip(*rows)` turns rows into columns.

## Speed

`x in some_list` scans the whole list. `x in some_set` takes the same time whatever the size. For numbers, use NumPy arrays, not lists.

:::challenge python Parse an SU2 config
Write `parse(text)`, which turns config text into a dictionary. Skip blank lines and lines that start with `%`. Keys and values are stripped strings, except that values that are valid numbers become floats.
---start
def parse(text):
    cfg = {}
    for line in text.splitlines():
        pass
    return cfg
---test
t = """% a comment
MACH_NUMBER= 6.0

SOLVER= RANS
MARKER_FAR= ( farfield )
CFL_NUMBER=5
"""
c = parse(t)
assert c.get("MACH_NUMBER") == 6.0 and isinstance(c["MACH_NUMBER"], float), "numbers become floats"
assert c["SOLVER"] == "RANS", "text stays text"
assert c["MARKER_FAR"] == "( farfield )"
assert c["CFL_NUMBER"] == 5.0
assert len(c) == 4, "comments and blank lines are skipped"
print("config parsed")
---solution
def parse(text):
    cfg = {}
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("%"):
            continue
        key, value = line.split("=", 1)
        value = value.strip()
        try:
            value = float(value)
        except ValueError:
            pass
        cfg[key.strip()] = value
    return cfg
:::

## Check yourself

??? Write a list comprehension that converts every string `s` in the list `words` to a float.
~ [float(s) for s in words]
! `list(map(float, words))` does the same.

??? Write the slice of `x` that leaves out the first and the last element.
~ x[1:-1]
! These are the interior points of a grid.

??? Get the value of `"AOA"` from the dictionary `cfg`, or 0 if it is missing, without raising an error.
~ cfg.get("AOA", 0)
~ cfg.get("AOA", 0.0)
! Plain `cfg["AOA"]` would raise `KeyError`.

??? Write the header of a loop over the keys `k` and values `v` of the dictionary `cfg`.
~ for k, v in cfg.items():
~ for (k, v) in cfg.items():
! Looping over `cfg` itself gives only the keys.

??? What does this print?
```python
a = [1, 2, 3]
b = a
b.append(4)
print(len(a))
```
= 4 ~ 0
! `b = a` makes a second name, not a copy.

??? Sort the list of dictionaries `runs` by the value under `"cd"`, smallest first, giving a new list. Use a lambda with parameter `r`.
~ sorted(runs, key=lambda r: r["cd"])
! `runs.sort(key=...)` sorts in place instead.
