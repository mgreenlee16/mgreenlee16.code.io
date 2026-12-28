---
title: Matrices and indexing
blurb: Pick out rows, columns and conditions. The skill that makes MATLAB code short.
mins: 35
---
## Building matrices

```matlab run
A = [1 2 3; 4 5 6]
size(A)
B = zeros(2, 3); C = ones(3); I = eye(2)
D = [A; 7 8 9];
numel(D)
diag([1 2 3])
```

Also: `rand`, `randn`, `repmat(x, m, n)`, `reshape(v, m, n)`, `magic(4)`.

## Indexing

Indices start at **1**. `A(row, column)`. A colon alone means all.

```matlab run
A = [11 12 13 14; 21 22 23 24; 31 32 33 34];
A(2, 3)
A(2, :)
A(:, end)'
A(1:2, [1 4])
A(end, 1:2:end)
A(5)
```

Data is stored **by column**, so `A(5)` is the fifth value going down the columns: 22. `A(:)` turns a matrix into one long column. For speed, put the row index in the inner loop.

## Changing and removing

```matlab run
x = [5 6 7 8];
x(2) = 60;
x(end+1) = 9;
x(1) = []
A = zeros(3);
A(2, :) = [1 2 3];
A(:, 1) = 9
```

`x(end+1) = ...` in a loop copies the whole array each time. If you know the length, create it first with `zeros`.

## Logical indexing

```matlab run
p = [3 -1 4 -5 9];
p < 0
p(p < 0) = 0
sum(p > 3)
find(p > 3)
any(p == 0), all(p >= 0)
```

A comparison gives an array of 0 and 1. Used as an index, it keeps the elements where it is 1. `find` gives positions instead.

## Reductions

`sum`, `mean`, `max`, `min`, `std`, `cumsum`, `prod` and `sort` work **down each column**. Give a second argument to choose: `sum(A, 2)` adds along rows and `sum(A, 'all')` adds everything. `max` needs an empty slot: `max(A, [], 2)`.

```matlab run
A = [1 5 3; 9 2 4];
sum(A)
sum(A, 2)
[m, k] = max(A(:, 1))
[s, order] = sort([3 1 2])
```

## Implicit expansion

A row and a column combine into a matrix, like NumPy's broadcasting:

```matlab run
x = 0:3;
y = (0:2)';
x + 10*y
A = [1 200; 3 400];
A - mean(A)
```

`[X, Y] = meshgrid(x, y)` builds full coordinate matrices for contour plots. `X` changes along columns and `Y` along rows.

## Finite differences

```matlab run
x = linspace(0, pi, 101);
u = sin(x);
h = x(2) - x(1);
du = (u(3:end) - u(1:end-2)) / (2*h);
fprintf('largest error %.2e\n', max(abs(du - cos(x(2:end-1)))));
```

`diff(u)` gives the differences between neighbors and is one element shorter.

:::challenge matlab A Laplace step
`U` is a matrix. Write one line that sets the interior of `V` to the average of the four neighbors in `U`, without loops.
---start
U = zeros(5); U(1, :) = 1; U(:, 5) = 2;
V = U;
% one line here
disp(V)
---expect
1.0000   1.0000   1.0000   1.0000   2.0000
0        0.2500   0.2500   0.7500   2.0000
0        0        0        0.5000   2.0000
0        0        0        0.5000   2.0000
0        0        0        0        2.0000
---solution
U = zeros(5); U(1, :) = 1; U(:, 5) = 2;
V = U;
V(2:end-1, 2:end-1) = 0.25*(U(1:end-2, 2:end-1) + U(3:end, 2:end-1) + U(2:end-1, 1:end-2) + U(2:end-1, 3:end));
disp(V)
:::

## Check yourself

??? Write the expression for the last column of `A`.
~ A(:, end)
! `end` is the size of that dimension.

??? Set every negative element of `rho` to 1e-6, in one statement.
~ rho(rho < 0) = 1e-6;
! The comparison makes a logical mask of the same size.

??? Write the largest element of the whole matrix `A` in one expression. Any correct form.
~ max(A(:))
~ max(A, [], 'all')
~ max(max(A))
~ max(A, [], "all")
! `max(A)` alone gives one value per column.

??? Write the sum of each **row** of `A`.
~ sum(A, 2)
! Dimension 2 runs along a row.

??? With `u` a vector, write the central second difference at the interior points, without dividing by $h^2$.
~ u(3:end) - 2*u(2:end-1) + u(1:end-2)
~ u(1:end-2) - 2*u(2:end-1) + u(3:end)
~ diff(u, 2)
~ diff(u,2)
! `diff(u, 2)` is the short form.

??? In a 10 by 20 matrix, what is the row number of element `A(35)`?
= 5 ~ 0
! Columns have 10 elements, so 35 is in column 4, row 5.
