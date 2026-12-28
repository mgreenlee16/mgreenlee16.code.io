---
title: Research software
blurb: Tests, continuous integration, environments, releases, and AI assistants used responsibly.
mins: 40
---
## Code that others can run

```text
bl-stability/
  README.md        what it does, install, one example, how to cite
  LICENSE          MIT or BSD-3 are common. without one nobody may use it
  pyproject.toml
  src/blstab/__init__.py  meanflow.py  lst.py
  tests/test_lst.py
  examples/
  CITATION.cff
```

```text file=pyproject.toml
[project]
name = "blstab"
version = "0.1.0"
requires-python = ">=3.10"
dependencies = ["numpy>=1.26", "scipy>=1.11"]

[project.optional-dependencies]
dev = ["pytest", "ruff"]

[build-system]
requires = ["setuptools>=68"]
build-backend = "setuptools.build_meta"
```

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
pytest -q
```

## Tests for science

| Test | Example |
|---|---|
| Exact solution | Blasius $f''(0)=0.4696$ |
| Published number | Malik's eigenvalue to 4 digits |
| Order of accuracy | error falls by 4 when $h$ halves |
| Conservation | mass in = mass out |
| Symmetry | mirrored input gives mirrored output |
| Regression | today's result = last month's, within tolerance |

```python run file=test_example.py
import math
def simpson(f, a, b, n):
    h = (b - a)/n
    return h/3*(f(a) + f(b) + 4*sum(f(a + i*h) for i in range(1, n, 2)) + 2*sum(f(a + i*h) for i in range(2, n, 2)))

def test_exact_for_cubics():
    assert math.isclose(simpson(lambda x: x**3 - x, 0, 2, 2), 2.0, rel_tol=1e-12)

def test_order_is_four():
    e = [abs(simpson(math.sin, 0, math.pi, n) - 2) for n in (8, 16)]
    assert 3.9 < math.log2(e[0]/e[1]) < 4.1

for name, t in list(globals().items()):          # pytest finds and runs these for you
    if name.startswith("test_"): t(); print("passed", name)
```

**Continuous integration** runs tests on every push:

```yaml file=.github/workflows/test.yml
name: tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: {python-version: "3.12"}
      - run: pip install -e ".[dev]"
      - run: pytest -q
```

## Reproduce a result in a year

- Commit hash, input files, versions (`pip freeze > lock.txt`), machine and compiler in every result folder.
- One script from raw data to figure.
- Tag the version used for a paper: `git tag -a paper-v1 -m "AIAA submission"`. **Zenodo** gives a tagged GitHub release a DOI.

```python run
import json, platform, sys, datetime, hashlib
def provenance(inputs):
    """Save this next to every result."""
    import numpy
    return {"when": datetime.date(2027, 1, 15).isoformat(), "python": sys.version.split()[0], "numpy": numpy.__version__,
            "system": platform.system(), "inputs": {k: hashlib.sha256(v.encode()).hexdigest()[:12] for k, v in inputs.items()}}
print(json.dumps(provenance({"case.cfg": "MACH_NUMBER= 6.0"}), indent=1))
```

## AI assistants

Useful for: explaining errors, first drafts of scripts, tests, translating between languages, unfamiliar APIs. Rules that protect you:

1. **You** are responsible for every line. Do not use code that you cannot explain.
2. Check numbers against a known answer. Wrong code often looks right: sign errors, wrong units, invented options.
3. Never paste **export-controlled, proprietary or unpublished** material into a tool your lab has not approved.
4. Follow the course's policy and the journal's rules on disclosure.
5. While you are learning, write it yourself first, then compare. Reading an answer feels like learning and is not.

## Code review

Small pull requests, one topic each. As reviewer: understand the goal, run it, ask questions, be kind. Look for missing tests, unclear names, silent failures and units.

:::challenge python Regression test with tolerance
Write `compare(new, ref, rtol)`: for dictionaries of floats, return a sorted list of keys that are missing in `new` or differ by more than `rtol` relative to the reference (absolute, if the reference is 0).
---start
def compare(new, ref, rtol):
    ...
---test
ref = {"CL": 0.5, "CD": 0.0, "q": 100.0}
assert compare({"CL": 0.5001, "CD": 0.0, "q": 100.0}, ref, 1e-3) == []
assert compare({"CL": 0.52, "CD": 0.1}, ref, 1e-3) == ["CD", "CL", "q"]
print("comparison works")
---solution
def compare(new, ref, rtol):
    bad = []
    for k, r in ref.items():
        if k not in new or abs(new[k] - r) > rtol*(abs(r) if r else 1):
            bad.append(k)
    return sorted(bad)
:::

## Check yourself

??? Write the command that installs the package in the current folder in editable mode.
~$ pip install -e .
~$ python -m pip install -e .
! Changes to the source take effect at once.

??? Write a pytest assertion that `x` equals 0.4696 within `1e-4` absolute, using `pytest.approx`.
~ assert x == pytest.approx(0.4696, abs=1e-4)
! Or `math.isclose(x, 0.4696, abs_tol=1e-4)`.

??? Write the Git command that creates an annotated tag `v1.0` with the message `first release`.
~$ git tag -a v1.0 -m "first release"
~$ git tag -a v1.0 -m 'first release'
! Push it with `git push origin v1.0`.

??? A repository is public but has no license. May others use the code?
* No, all rights stay with the author by default
- Yes, public means free
- Yes, for non-commercial use
! Add a license file on day one.

??? An assistant wrote a script that computes heat flux. What do you do before you use its result?
& Read it line by line until you can explain it. Check units, signs, constants and formulas against a textbook. Run it on a case with a known answer, such as a flat-plate solution or a hand calculation, and on limits such as zero temperature difference. Then add these checks as tests.
+ Understand every line
+ Check formula, units, constants
+ Verify on a known case
