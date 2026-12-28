---
title: Functions
blurb: Function files, several outputs, anonymous functions, default arguments and input checks.
mins: 30
---
## Function files

Save this as `isentropic.m`. The file name must match the function name.

```matlab run
function [T0T, p0p] = isentropic(M, g)
%ISENTROPIC Total to static ratios.
%   [T0T, p0p] = isentropic(M, g). g defaults to 1.4.
    if nargin < 2
        g = 1.4;
    end
    T0T = 1 + (g - 1)/2*M.^2;
    p0p = T0T.^(g/(g - 1));
end

[t, p] = isentropic([2 6])
t = isentropic(6, 1.3)
```

- Several outputs go in square brackets. A caller may ask for fewer.
- `nargin` and `nargout` count the arguments. Skip an output with `~`: `[~, p] = isentropic(6);`
- The first comment block is what `help isentropic` shows.
- Variables inside a function are private. Scripts share the workspace, which is why bugs hide in scripts.
- In MATLAB, functions inside a script file must come at the **end** of the file (from R2024a they may be anywhere). Octave wants them before they are used, as here. An Octave script that begins with `function` also needs a statement such as `1;` on its first line, or Octave takes the file for a function file.

## Anonymous functions

```matlab run
q = @(rho, V) 0.5*rho.*V.^2;
q(1.225, 100)
k = 2;
f = @(x) k*x;      % remembers k = 2
k = 100;
f(3)
fzero(@(M) (1 + 0.2*M^2)^3.5 - 100, [1 10])
integral(@(x) exp(-x.^2), 0, Inf)
```

`@sin` is a handle to an existing function. Handles are how you pass a function to `ode45`, `fzero`, `integral` or `fminsearch`. For `integral`, the function must accept vectors, so use the dots.

## Checking arguments

```matlab
function cd = drag(D, q, S)
    arguments
        D (:,1) double
        q (1,1) double {mustBePositive}
        S (1,1) double {mustBePositive} = 1
    end
    cd = D/(q*S);
end
```

The `arguments` block (MATLAB R2019b and later, not in Octave) checks sizes and types and sets defaults. In any version you can write `error('drag:input', 'q must be positive')` or `assert(q > 0, 'q must be positive')`.

## Structures

```matlab run
s.mach = 6;
s.T = 52.8;
s.name = 'cone';
s
fieldnames(s)'
runs(1) = struct('M', 4, 'cd', 0.021);
runs(2) = struct('M', 6, 'cd', 0.017);
[runs.cd]
```

Pass one structure of parameters to a function instead of twelve arguments.

`try ... catch e ... end` handles errors: `e.message` has the text.

:::challenge matlab Bisection
Write `bisect(f, a, b)`: return the root of `f` between `a` and `b`, where it changes sign, by halving the interval until it is shorter than 1e-10.
---start
function r = bisect(f, a, b)
    r = a;
end
fprintf('%.6f\n', bisect(@(x) x^2 - 2, 0, 2));
fprintf('%.6f\n', bisect(@(x) cos(x) - x, 0, 1));
fprintf('%.6f\n', bisect(@(x) 3 - x, 0, 10));
---expect
1.414214
0.739085
3.000000
---solution
function r = bisect(f, a, b)
    fa = f(a);
    while b - a > 1e-10
        m = (a + b)/2;
        if sign(f(m)) == sign(fa)
            a = m;
        else
            b = m;
        end
    end
    r = (a + b)/2;
end
fprintf('%.6f\n', bisect(@(x) x^2 - 2, 0, 2));
fprintf('%.6f\n', bisect(@(x) cos(x) - x, 0, 1));
fprintf('%.6f\n', bisect(@(x) 3 - x, 0, 10));
---hint
Do not assume which side is negative. Compare the sign at the middle with the sign at `a`.
:::

## Check yourself

??? Write the first line of a function `polar` with input `alpha` and two outputs `cl` and `cd`.
~ function [cl, cd] = polar(alpha)
~ function [cl cd] = polar(alpha)
! Save it in `polar.m`.

??? Write an anonymous function `area` of `d` that gives $\pi d^2/4$ for each element.
~ area = @(d) pi*d.^2/4;
~ area = @(d) pi/4*d.^2;
~ area = @(d) pi*(d.^2)/4;
! The dot lets it work on vectors.

??? Call `[m, k] = max(x)` but keep only the position `k`.
~ [~, k] = max(x);
! `~` throws an output away.

??? Find the root of the handle `f` between 1 and 10 with a built-in function.
~ fzero(f, [1 10])
~ fzero(f, [1, 10])
! An interval with a sign change is safer than one starting guess.

??? Inside a function, which built-in variable says how many inputs the caller gave?
~ nargin
! `nargout` counts the outputs.
