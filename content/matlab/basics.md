---
title: MATLAB basics
blurb: The desktop, variables, arithmetic, scripts, loops and formatted output.
mins: 35
---
## Where to run it

Purdue's site license covers students, including MATLAB Online, which runs in a browser with nothing to install: see [Purdue's instructions](https://service.purdue.edu/TDClient/32/Purdue/KB/Article/1865/MATLAB-Licensing-Toolboxes). **GNU Octave** is free and runs nearly all of the code in this track. The outputs shown here were made with Octave, so the spacing can differ a little from MATLAB's.

| Window | For |
|---|---|
| Command Window | try one line at a time |
| Editor | scripts and functions, `.m` files |
| Workspace | the variables that exist now |
| Current Folder | the files MATLAB can see |

`help sin` and `doc sin` explain any function. `clear` removes variables, `clc` clears the screen and `close all` closes figures.

## Values

```matlab run
mach = 6
T = 52.8;            % a semicolon hides the output
a = sqrt(1.4*287.05*T);
u = mach*a
name = "cone";
ok = mach > 5
```

- `%` starts a comment and `...` continues a line.
- Every number is a double unless you say otherwise.
- `pi`, `inf`, `NaN`, `eps` and `i` are built in. Do not use `i` as a loop variable in code with complex numbers.
- Trigonometric functions use radians. `sind`, `cosd` and `tand` use degrees.
- `log` is the natural logarithm. `log10` is base ten.

## Vectors

```matlab run
x = [1 2 3]
y = [1; 2; 3];
z = 0:0.5:2
w = linspace(0, 1, 5)
x.^2
size(y)
```

`:` goes by step and `linspace` by count. Square brackets join things: spaces or commas side by side, semicolons one above the other.

> [!key]
> `*`, `/` and `^` are **matrix** operations. `.*`, `./` and `.^` work **element by element**. When you write a formula for a vector of data, you almost always want the dot.

## Decisions and loops

```matlab run
M = [0.4 1.1 3 7];
for k = 1:numel(M)
    if M(k) < 0.8
        r = 'subsonic';
    elseif M(k) < 1.2
        r = 'transonic';
    elseif M(k) < 5
        r = 'supersonic';
    else
        r = 'hypersonic';
    end
    fprintf('%4.1f  %s\n', M(k), r);
end

x = 1; err = 1; it = 0;
while err > 1e-12 && it < 50
    new = 0.5*(x + 2/x);
    err = abs(new - x);
    x = new;
    it = it + 1;
end
fprintf('sqrt(2) = %.12f after %d steps\n', x, it);
```

Comparisons are `==`, `~=`, `<`, `<=`, `>`, `>=`. `&&` and `||` combine single true/false values. `&` and `|` work element by element on arrays. Text cases use `switch`:

```matlab run
scheme = 'roe';
switch lower(scheme)
    case {'roe', 'hllc'}
        disp('flux difference')
    case 'ausm'
        disp('flux splitting')
    otherwise
        error('unknown scheme %s', scheme)
end
```

## Printing

`fprintf('%8.3f\n', x)` formats like C. `disp(x)` prints without the name. `num2str`, `sprintf` and `"M = " + mach` build text. `format long` shows 15 digits.

:::challenge matlab Dynamic pressure table
Print one line for each altitude in `h = [0 10000 20000]` with the altitude as `%5d` and the dynamic pressure as `%10.1f`, separated by one space. Use $\rho = 1.225\,e^{-h/7200}$ and $V = 300$ m/s, and the elementwise operators.
---start
h = [0 10000 20000];
V = 300;
% compute q for all altitudes at once, then print in a loop
---expect
    0    55125.0
10000    13745.5
20000     3427.5
---solution
h = [0 10000 20000];
V = 300;
rho = 1.225*exp(-h/7200);
q = 0.5*rho*V^2;
for k = 1:numel(h)
    fprintf('%5d %10.1f\n', h(k), q(k));
end
:::

## Check yourself

??? Make a row vector `x` from 0 to 10 in steps of 0.25, with no output shown.
~ x = 0:0.25:10;
~ x = [0:0.25:10];
! The order is start : step : end.

??? `M` is a vector. Write the statement that sets `T` to $1 + 0.2M^2$ for every element.
~ T = 1 + 0.2*M.^2;
~ T = 1 + 0.2.*M.^2;
! Without the dot, `M^2` tries a matrix power and fails.

??? Write the condition "x is not equal to 0".
~ x ~= 0
~ ~(x == 0)
! Octave also accepts `!=`. MATLAB does not.

??? Print the value of `cd` with 4 decimals and a new line using `fprintf`.
~ fprintf('%.4f\n', cd);
~ fprintf("%.4f\n", cd);
! `cd` works as a variable, but it also hides the change-folder command. `CD` is a safer name.

??? How many elements does `0:0.1:1` have?
= 11 ~ 0
! Both ends are included.

??? You get "Matrix dimensions must agree" or "Incorrect dimensions for matrix multiplication" on the line `q = 0.5*rho*V^2`, where `rho` and `V` are 1 by 50 vectors. What is wrong?
& `rho*V` and `V^2` are matrix operations, which are not defined for two row vectors. Use elementwise operators: `q = 0.5*rho.*V.^2`.
+ `*` and `^` are matrix operations
+ The fix is `.*` and `.^`
