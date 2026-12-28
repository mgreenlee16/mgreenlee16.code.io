---
title: Fast, tidy and tested MATLAB
blurb: Vectorizing, the profiler, classes, tests, MEX and calling other languages.
mins: 35
---
## Speed

1. **Preallocate.** `x = zeros(1, n)` before a loop that fills it.
2. **Work down columns.** The inner loop runs over the first index.
3. **Vectorize** simple formulas. MATLAB's compiler makes many plain loops fast, so measure first.
4. **Profile**: `profile on; main; profile viewer`.
5. `parfor` spreads independent passes over cores (Parallel Computing Toolbox).

```matlab run
n = 4000;
x = rand(1, n);
tic; y = []; for i = 1:n, y(end+1) = x(i)^2; end; t1 = toc;
tic; z = x.^2; t2 = toc;
isequal(size(y), size(z)) && max(abs(y - z)) < 1e-15
t1 > 5*t2
```

`tic` and `toc` time a block. `timeit(@() f(x))` repeats it for a better number.

## Style

- Write functions, not scripts. One job each.
- Put units in names or comments: `alt_m`, `gamma_deg`.
- Keep constants in one structure or function.
- No `clear all; close all; clc` at the top of functions.
- Never call a variable `sum`, `max`, `i` or `path`: it hides the built-in.

## Tests

```matlab
function tests = test_isentropic
    tests = functiontests(localfunctions);
end
function testKnownValue(t)
    [T, p] = isentropic(2);
    verifyEqual(t, T, 1.8, 'RelTol', 1e-12);
    verifyEqual(t, p, 7.824, 'RelTol', 1e-3);
end
```

Run every test in the folder with `runtests`. In any version, a script full of `assert(abs(a - b) < tol)` is a good start.

## Classes

```matlab file=Gas.m
classdef Gas
    properties
        gamma (1,1) double = 1.4
        R (1,1) double = 287.05
    end
    methods
        function obj = Gas(g, R)
            if nargin > 0, obj.gamma = g; obj.R = R; end
        end
        function a = soundSpeed(obj, T)
            a = sqrt(obj.gamma*obj.R*T);
        end
    end
end
```

`air = Gas; air.soundSpeed(300)`. A plain `classdef` is copied when assigned. `classdef Gas < handle` is shared, like a pointer.

## Other languages

- **MEX**: compile C or C++ into a MATLAB function with `mex flux.c`.
- **MATLAB Coder** turns MATLAB into C for embedded targets.
- `system('SU2_CFD case.cfg')` runs a program and returns its status.
- `py.numpy.linspace(0, 1, 5)` calls Python. `matlab.engine` calls MATLAB from Python.

```c file=axpy.c
#include "mex.h"
/* y = axpy(a, x) returns a*x */
void mexFunction(int nlhs, mxArray *plhs[], int nrhs, const mxArray *prhs[])
{
    double a = mxGetScalar(prhs[0]);
    size_t m = mxGetM(prhs[1]), n = mxGetN(prhs[1]);
    const double *x = mxGetPr(prhs[1]);
    plhs[0] = mxCreateDoubleMatrix(m, n, mxREAL);
    double *y = mxGetPr(plhs[0]);
    for (size_t i = 0; i < m * n; i++) y[i] = a * x[i];
}
```

## Toolboxes an aerospace student meets

| Toolbox | Functions |
|---|---|
| Control System | `tf`, `ss`, `bode`, `rlocus`, `lqr`, `step` |
| Aerospace | `atmosisa`, `quat2dcm`, `dcm2angle`, `lla2ecef` |
| Optimization | `fmincon`, `fsolve`, `lsqnonlin` |
| Signal Processing | `pwelch`, `butter`, `spectrogram` |
| Symbolic Math | `syms`, `diff`, `int`, `solve`, `matlabFunction` |
| Simulink, Stateflow | block diagrams: see [Simulink basics](@gnc/simulink-basics) |
| PDE | finite elements |

## Check yourself

??? Create a row vector `res` of `n` zeros before a loop fills it.
~ res = zeros(1, n);
! Growing it inside the loop copies the array on each pass.

??? Write the two words that start and read a stopwatch, in order, separated by a space.
~ tic toc
! `t = toc` stores the time in seconds.

??? Compile the C file `flux.c` into a function MATLAB can call.
~ mex flux.c
~ mex('flux.c')
! The result is called as `flux(...)`.

??? Vectorize this loop into one statement:
```matlab
for i = 1:n
    q(i) = 0.5*rho(i)*V(i)^2;
end
```
~ q = 0.5*rho.*V.^2;
~ q = 0.5.*rho.*V.^2;
! Both `rho` and `V` are vectors, so both operators need the dot.

??? For a matrix, which loop order is faster in MATLAB, and why?
& Put the row index in the inner loop. MATLAB stores matrices by column, so moving down a column reads neighboring memory and uses the cache well.
+ The first index goes in the inner loop
+ Storage is by column, so neighbors in memory are used together
