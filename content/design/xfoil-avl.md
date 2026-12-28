---
title: XFOIL and AVL
blurb: Fast airfoil and aircraft analysis from the command line, scripted and compared.
mins: 40
---
:::lab airfoil

## XFOIL

A panel method coupled with an integral boundary layer and $e^N$ transition. Seconds per polar. Good for attached flow below about Mach 0.7 and chord Reynolds numbers of $10^5$ to $10^7$.

```xfoil file=polar.txt
NACA 2412
PANE
OPER
VISC 1e6
MACH 0.0
ITER 200
PACC
polar.txt

ASEQ -2 14 1
PACC

QUIT
```

```bash
xfoil < polar.txt > log.txt
```

| Command | Does |
|---|---|
| `LOAD file.dat` | read coordinates |
| `PPAR` | number of panels: use 160 to 200 |
| `VISC 1e6` | Reynolds number, viscous mode |
| `VPAR`, then `N 9` | $N_{crit}$: 9 for a clean tunnel, 4 to 6 noisy, 11 to 13 gliders |
| `VPAR`, then `XTR 0.05 0.05` | trip transition |
| `ALFA 4`, `CL 0.5`, `ASEQ a b d` | operating point |
| `PACC` | start or stop saving a polar |
| `CPWR file` | save $C_p$ |

Computed for this lesson with XFOIL 6.99, NACA 2412, $Re=10^6$, $N_{crit}=9$:

| α | $C_L$ | $C_D$ | $C_m$ |
|---|---|---|---|
| 0° | 0.237 | 0.00564 | −0.052 |
| 4° | 0.715 | 0.00693 | −0.057 |
| 8° | 1.088 | 0.01234 | −0.045 |
| 12° | 1.409 | 0.02001 | −0.027 |
| 14° | 1.492 | 0.02821 | −0.013 |

> [!tip]
> The packaged XFOIL on Ubuntu 24.04 stopped with "Floating-point exception" when it wrote a polar file, and it wants a display. If yours does this, run single `ALFA` points and read the numbers from the screen output, with `xvfb-run -a xfoil < input.txt` on a machine without a screen. Or compile XFOIL yourself.

If a point does not converge: smaller α steps starting from a converged point, more panels, `INIT` in the `OPER` menu.

## Read a polar

```python run file=polar.py
import numpy as np
text = """
   alpha    CL        CD       CDp       CM     Top_Xtr  Bot_Xtr
  ------ -------- --------- --------- -------- -------- --------
   0.000   0.2371   0.00564   0.00122  -0.0520   0.6517   0.6795
   2.000   0.4496   0.00578   0.00166  -0.0481   0.5256   0.9675
   4.000   0.7146   0.00693   0.00230  -0.0573   0.3980   1.0000
   6.000   0.9019   0.00905   0.00360  -0.0505   0.2121   1.0000
   8.000   1.0875   0.01234   0.00611  -0.0445   0.0660   1.0000
"""
rows = text.split("------\n")[-1]
a, cl, cd, *_ = np.loadtxt(rows.strip().splitlines(), unpack=True)
i = np.argmax(cl/cd)
print(f"slope {np.polyfit(np.radians(a[:4]), cl[:4], 1)[0]:.2f} per rad (thin airfoil 6.28)")
print(f"best L/D {cl[i]/cd[i]:.0f} at {a[i]:.0f} deg")
```

These are XFOIL's numbers from the runs above. Watch transition on the upper surface (`Top_Xtr`) move from 65% to 7% of the chord as α grows.

A relative: [**NeuralFoil**](https://github.com/peterdsharpe/NeuralFoil), a network trained on XFOIL runs, in Python (`pip install neuralfoil`). It gave $C_L=0.717$, $C_D=0.0071$ for the 4° point above.

## AVL

**Athena Vortex Lattice** calculates whole aircraft: lift, trim and stability derivatives. Input is a text file:

```text file=uav.avl
Small UAV
0.0                      ! Mach
0  0  0.0                ! symmetry flags
0.50  0.25  2.0          ! Sref  Cref  Bref
0.04  0.0  0.0           ! moment reference: the center of gravity
0.020                    ! profile drag
#
SURFACE
Wing
8  1.0  24  1.0          ! Nchord  Cspace  Nspan  Sspace
YDUPLICATE
0.0
SECTION
0.0  0.0  0.0   0.25  2.0          ! x y z of the leading edge, chord, twist
NACA
2412
SECTION
0.0  1.0  0.05  0.25  0.0
NACA
2412
CONTROL
aileron  1.0  0.75  0. 0. 0.  -1.0
```

The commands inside AVL:

```text
avl uav
 oper
 a a 4          (alpha is set by alpha = 4 deg)
 x              (execute)
 st             (stability derivatives and neutral point)
```

`a c 0.7` instead sets alpha so that $C_L=0.7$. `ft` prints the total forces, `t` plots the loads in the Trefftz plane.

This input was run through **OptVL**, a Python package that contains AVL:

```bash
pip install optvl
```

```python file=run_avl.py
from optvl import OVLSolver

avl = OVLSolver(geo_file="uav.avl")
avl.set_variable("alpha", 4.0)
avl.execute_run()
f, d = avl.get_total_forces(), avl.get_stab_derivs()
print(f"CL {f['CL']:.4f}  CD {f['CD']:.4f}  Cm {f['Cm']:.4f}  e {f['e']:.3f}")
print(f"CL_alpha {d['dCL/dalpha']:.3f}  Cm_alpha {d['dCm/dalpha']:.3f} per rad")
print(f"neutral point {d['neutral point']:.4f} m, static margin {100*d['static margin']:.1f}%")
```

```text
CL 0.5788  CD 0.0335  Cm -0.1015  e 0.989
CL_alpha 4.540  Cm_alpha -0.421 per rad
neutral point 0.0632 m, static margin 9.3%
```

**Static margin** $=\dfrac{x_{np}-x_{cg}}{\bar c}$. Positive is stable: the nose drops when α grows. This wing alone is stable because the center of gravity, 0.04 m, is ahead of the neutral point. Move it to 0.07 m and AVL gives −2.7%: unstable.

> [!check]
> Install OptVL and run it: change the center of gravity in the file and predict the static margin first. By hand: $(0.0632-0.04)/0.25=9.3\%$. The commands are in the [AVL manual](https://web.mit.edu/drela/Public/web/avl/avl_doc.txt), and [AVL's primer](https://web.mit.edu/drela/Public/web/avl/AVL_User_Primer.pdf) works through an example.

:::challenge python Write XFOIL input
Write `xfoil_input(airfoil, Re, alphas)`: the text that sets the NACA airfoil (`NACA 2412`), enters `OPER`, sets `VISC`, `ITER 200`, one `ALFA` line for each angle, then an empty line and `QUIT`. One command per line, and a newline at the end.
---start
def xfoil_input(airfoil, Re, alphas):
    ...
---test
t = xfoil_input("0012", 500000, [0, 2.5])
assert t.split("\n") == ["NACA 0012", "OPER", "VISC 500000", "ITER 200", "ALFA 0", "ALFA 2.5", "", "QUIT", ""], repr(t)
print(t)
---solution
def xfoil_input(airfoil, Re, alphas):
    lines = [f"NACA {airfoil}", "OPER", f"VISC {Re}", "ITER 200"]
    lines += [f"ALFA {a}" for a in alphas]
    lines += ["", "QUIT"]
    return "\n".join(lines) + "\n"
:::

## Check yourself

??? In XFOIL's OPER menu, write the command that turns on viscous mode at $Re=3\times10^6$.
~ VISC 3e6
~ VISC 3000000
~ visc 3e6
! `VISC` again turns it off.

??? Write the XFOIL command for a sweep from 0 to 10° in steps of 0.5°.
~ ASEQ 0 10 0.5
~ ASEQ 0 10 .5
! `CSEQ` sweeps lift coefficient.

??? $x_{np}=0.13$ m, $x_{cg}=0.10$ m, mean chord 0.25 m. What is the static margin in percent?
= 12 ~ 1% %
! Positive: stable.

??? Which $N_{crit}$ does XFOIL's manual give for an average wind tunnel?
= 9 ~ 0
! The manual lists 12 to 14 for a sailplane, 10 to 12 for a clean tunnel, 4 to 8 for a dirty one.

??? In AVL's OPER menu, write the command that sets alpha so that $C_L=0.5$.
~ a c 0.5
~ a c .5
! Variable, constraint, value.

??? XFOIL says $C_{L,max}=1.6$. A tunnel at the same Reynolds number says 1.45. Which do you trust, and why?
& The tunnel, if the test was done well. XFOIL's integral boundary-layer method is least accurate near stall, where separation is large, and usually predicts too much maximum lift. Check turbulence level, wall and 3-D effects of the test. Use XFOIL for trends in the attached range.
+ XFOIL is weak near stall and tends to overpredict
+ Check test conditions such as turbulence or 3-D effects
