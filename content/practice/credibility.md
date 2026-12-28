---
title: Credibility, ethics and export control
blurb: Can someone act on your result? Checks, honest reporting, and rules that carry personal penalties.
mins: 30
---
## Before you show a result

| Question | Evidence |
|---|---|
| Is the code right? | verification against an exact solution |
| Is this solution accurate? | iterations, three meshes, error band |
| Is the model right for this flow? | validation on a similar case |
| Are the inputs right? | conditions, geometry, material, units |
| Does it make sense? | hand estimate, limits, trends |

NASA-STD-7009 and ASME V&V 10/20 turn this into formal credibility levels.

**Estimate first.** Write down the answer you expect before you run. If the code disagrees by a factor of two, one of them is wrong, and you will learn which.

```python run
# five-minute check of a CFD claim: "peak heating on a 5 mm nose at Mach 6, 1 MPa, 430 K is 900 kW/m2"
import math
f = 1 + 0.2*36; T, p = 430/f, 1.0e6/f**3.5
rho, V = p/(287.05*T), 6*math.sqrt(1.4*287.05*T)
hot = 1.7415e-4*math.sqrt(rho/0.005)*V**3                 # Sutton-Graves, cold wall
print(f"cold-wall estimate {hot/1e3:.0f} kW/m2, times (T0-Tw)/T0 = {(430 - 300)/430:.2f} for a 300 K wall: {hot*130/430/1e3:.0f} kW/m2")
```

900 is ten times too high. Look for a units error or a wall-temperature mistake. (This correlation is meant for much higher speeds, so expect only the right order. The [Fay–Riddell formula](@hypersonics/heat-flux) gives 92.)

## Honesty

- Report the mesh that did not converge.
- Never tune inputs until the plot fits and then call it a prediction.
- Fit and prediction get different names.
- Do not hide runs. Say how many you made and how you chose.
- Credit people, codes and data. Learn your field's rules for authorship **before** the paper.

If you find an error in your published result, tell your advisor the same day. It is common, and hiding it is what ends careers.

## Export control

In the US, **ITAR** (defense articles, State Department) and **EAR** (dual use, Commerce Department) limit who may receive certain **information**, not only hardware. Hypersonics is close to both.

- Showing controlled technical data to a foreign person counts as an export, even in your own lab (**deemed export**).
- Published, openly available work and general science taught in courses are normally outside the rules (**fundamental research**, public domain). A sponsor's contract can change that.
- Taking a laptop abroad, sharing a repository, a cloud folder, a screenshot or a prompt to an AI service can all be exports.
- Penalties are personal.

> [!warn]
> This is an overview and not legal advice. Ask your advisor and your university's export control office **before** you share. Asking is normal and never held against you.

Also: **CUI** markings, nondisclosure agreements, code licenses. Read what you sign.

## Safety

Results may be used by people near hardware. State limits: "valid for angles below 5°, no fatigue considered". Speak up if someone uses your numbers outside them.

## Check yourself

??? Which regulation covers defense articles and technical data in the US: ITAR or EAR?
~ ITAR
! EAR covers dual-use items.

??? What do you call sharing controlled information with a foreign person inside the US?
~ deemed export
~ a deemed export
! It needs the same permission as sending it abroad.

??? A colleague asks for the input deck of a restricted code by e-mail. What do you do?
* Check with the advisor or export control office first
- Send it, since you both work at the same university
- Send it encrypted
! Encryption does not change who may receive it.

??? You adjusted the turbulence constant until heating matched the test, and the same constant then fits two other tests. How do you describe this?
& The first case is a calibration, not a validation. State that the constant was adjusted to that data set, give the old and new value, and present the other two cases as predictions with the constant fixed, with uncertainty. Say over which range of conditions this was tested.
+ First case is calibration
+ Other cases are predictions with the constant fixed
+ State the range

??? Your boss needs a number in an hour, and the fine mesh is still running. What do you deliver?
& The coarse-mesh result with an estimate of its error, a hand estimate as a cross-check, a clear statement of what is missing, and the time when the better number comes. Do not present it as final, and do not refuse to say anything.
+ Preliminary number with an uncertainty
+ Says what is not yet done
