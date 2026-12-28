---
title: Legacy codes
blurb: Build, understand and change old Fortran and C safely, without breaking what works.
mins: 35
---
## Respect first

Old codes hold decades of testing and physics. They also have global variables, six-letter names, and comments from 1987. Your job: make it run, protect it with a test, then change a little at a time.

## The first day

1. Ask a person who uses it. An hour of theirs saves a week of yours.
2. **Read the makefile** and the main program. Skip the rest.
3. Build it unchanged.
4. Run a case with a known answer. Save the output as **reference**.
5. Put it in Git **before** you change anything. Check first whether you may copy it.

```bash
gfortran -std=legacy -O2 -ffixed-line-length-132 -o code *.f
gfortran -g -fcheck=all -fbacktrace -ffpe-trap=invalid,zero,overflow -finit-real=snan -std=legacy -o code_dbg *.f
```

| Error | Cause and flag |
|---|---|
| `Type mismatch in argument` | loose old calls: `-fallow-argument-mismatch` |
| Results differ from the 1990s | real precision: `-fdefault-real-8` |
| Works with one compiler only | uninitialized variables: `-finit-local-zero`, `SAVE` |
| Cannot read an old file | byte order: `-fconvert=big-endian` |
| `relocation truncated` | huge arrays: `-mcmodel=medium` |

## Reading old Fortran

```fortran run args=-ffixed-form
      PROGRAM OLD
C     FIXED FORM: CODE IN COLUMNS 7-72, C IN COLUMN 1 IS A COMMENT
      IMPLICIT REAL*8 (A-H,O-Z)
      COMMON /GAS/ GAM, RGAS
      GAM  = 1.4D0
      RGAS = 287.05D0
      DO 10 I = 1, 3
         XM = 2.0D0*I
         CALL ISEN(XM, TR, PR)
         WRITE(*,100) XM, TR, PR
   10 CONTINUE
  100 FORMAT(1X,'M =',F5.2,3X,'T0/T =',F8.4,3X,'P0/P =',1PE12.5)
      END
      SUBROUTINE ISEN(XM, TR, PR)
      IMPLICIT REAL*8 (A-H,O-Z)
      COMMON /GAS/ GAM, RGAS
      TR = 1.D0 + 0.5D0*(GAM-1.D0)*XM**2
      PR = TR**(GAM/(GAM-1.D0))
      RETURN
      END
```

- **Implicit typing**: names starting with I to N are integers, the rest real. A typo creates a new variable.
- **COMMON** blocks are global memory. The order must match in every routine.
- Column 6 not blank: the line continues.
- `GO TO`, arithmetic `IF (X) 10,20,30`: jump by negative, zero, positive.
- `EQUIVALENCE`: two names for the same memory.

Tools: `grep -n "CALL " *.f`, call graphs with **Doxygen** or `cflow`, `ctags`, **fprettify** for layout.

## Change safely

1. Write a **test script** that runs three cases and compares with the reference.
2. One small change. Test. Commit. Repeat.
3. First only changes that must give **identical** output: names, layout, `implicit none`.
4. Then changes to numerics, each with a reason and a new reference.
5. Wrap instead of rewriting: call it from Python with `f2py` or a script that writes input files.

```bash file=check.sh
#!/usr/bin/env bash
set -euo pipefail
for c in flatplate cone blunt; do
  (cd "tests/$c" && ../../code < in.txt > out.txt)
  python3 compare.py "tests/$c/out.txt" "tests/$c/ref.txt" --rtol 1e-8 || { echo "FAILED: $c"; exit 1; }
done
echo "all cases match"
```

Bitwise differences after a compiler change are normal. Growing differences are not.

> [!aero]
> Input decks with fixed columns fail silently: a number one column too far to the right is read as another value. Write decks with a script and format strings, and check the echo that most codes print of what they **read**.

:::challenge python Fixed-width input card
Write `card(values, width=10, dec=4)`: one line with each float right-aligned in `width` columns, in `dec` decimals. If a number does not fit, use scientific notation with `width-7` decimals (`f"{v:{width}.{width-7}E}"`).
---start
def card(values, width=10, dec=4):
    ...
---test
assert card([1.0, -2.5]) == "    1.0000   -2.5000"
assert card([1234567.891]) == " 1.235E+06", repr(card([1234567.891]))
assert len(card([1e12, 3.0, 0.1])) == 30
print(card([6.0, 1234567.891, 0.05]))
---solution
def card(values, width=10, dec=4):
    out = ""
    for v in values:
        s = f"{v:{width}.{dec}f}"
        if len(s) > width:
            s = f"{v:{width}.{width-7}E}"
        out += s
    return out
:::

## Check yourself

??? In old Fortran without `IMPLICIT NONE`, what type is the variable `MACH`?
~ integer
~ INTEGER
! It starts with M. `MACH = 6.5` stores 6. That is why old codes write `XMACH` or `AMACH`.

??? Which gfortran flag checks array bounds at run time?
~ -fcheck=bounds
~ -fcheck=all
~ -fbounds-check
! Always do one run with it.

??? Which gfortran flag stops the program at the first NaN or division by zero? Write it with `invalid` and `zero`.
~ -ffpe-trap=invalid,zero
~ -ffpe-trap=zero,invalid
! Add `-g -fbacktrace` to see the line.

??? Write a grep command that finds, with line numbers, every call of `ISEN` in all `.f` files, ignoring case.
~$ grep -in "call isen" *.f
~$ grep -ni "call isen" *.f
~$ grep -n -i "call isen" *.f
! Add `-r` to search folders.

??? Why should the first commit contain the code exactly as you got it?
& Then every change can be seen and undone, and you can always rebuild the original to compare. If results differ later, `git bisect` finds the commit. It also separates the original authors' work from yours, which matters for credit and for legal questions.
+ Baseline to compare with and return to
+ History shows what you changed
