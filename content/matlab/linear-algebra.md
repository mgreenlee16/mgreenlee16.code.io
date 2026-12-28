---
title: Linear algebra in MATLAB
blurb: The backslash, eigenvalues, least squares and sparse matrices.
mins: 30
---
## Solving systems

```matlab run
A = [4 -1 0; -1 4 -1; 0 -1 4];
b = [1; 2; 3];
x = A\b
norm(A*x - b) < 1e-14
cond(A)
```

`A\b` picks a method for you: triangular, Cholesky, LU, or QR for least squares. `inv(A)*b` is slower and less accurate. `b/A` solves $xA = b$.

`cond(A)` tells how many digits you may lose: about $\log_{10}$ of it. A warning "matrix is close to singular" means the model has a problem, such as a missing constraint.

To solve many times with the same matrix, factor once: `dA = decomposition(A)` in MATLAB, or `[L, U, P] = lu(A)` anywhere, then `x = U\(L\(P*b))`.

## Eigenvalues

```matlab run
K = [2 -1; -1 1];  Mm = eye(2);
[V, D] = eig(K, Mm);
w = sqrt(diag(D))'
V
A = [0 1; -4 -0.8];
eig(A)
```

The first is a vibration problem, $K\phi = \omega^2 M\phi$. The second gives the poles of a system $\dot x = Ax$: negative real parts mean stable. `eigs(A, 6, 'smallestabs')` finds a few eigenvalues of a large sparse matrix.

## Least squares

```matlab run
al = (0:2:8)';
cl = [0.02; 0.23; 0.44; 0.67; 0.86];
A = [ones(size(al)) al];
c = A\cl
p = polyfit(al, cl, 1)
R2 = 1 - sum((cl - A*c).^2)/sum((cl - mean(cl)).^2)
polyval(p, 5)
```

`polyfit` gives the highest power first.

## Sparse matrices

A 2-D mesh of 100 by 100 points has 10,000 unknowns and only five entries per row.

```matlab run
n = 50; h = 1/(n + 1);
e = ones(n, 1);
D = spdiags([e -2*e e], -1:1, n, n)/h^2;
I = speye(n);
A = -(kron(D, I) + kron(I, D));
x = (1:n)'*h;
[X, Y] = meshgrid(x, x);
F = 2*pi^2*sin(pi*X).*sin(pi*Y);
u = reshape(A\F(:), n, n);
fprintf('%d unknowns, %d nonzeros, error %.1e\n', n^2, nnz(A), max(max(abs(u - sin(pi*X).*sin(pi*Y)))));
```

`spy(A)` draws the pattern. Build sparse matrices from lists, `sparse(i, j, v, m, n)`, where repeated pairs are **added**. That is exactly what finite element assembly needs. Never fill a sparse matrix entry by entry in a loop. For large systems use `pcg`, `gmres` or `bicgstab` with `ilu` or `ichol`.

:::challenge matlab Assemble springs
Three unit springs join nodes 1–2, 2–3 and 3–4. Assemble the 4 by 4 stiffness matrix with one call to `sparse` using index lists, and print it with `full`. Each spring adds `[1 -1; -1 1]` at its two nodes.
---start
conn = [1 2; 2 3; 3 4];
I = []; J = []; V = [];
for e = 1:size(conn, 1)
    % append four rows, columns and values
end
K = sparse(I, J, V, 4, 4);
disp(full(K))
---expect
 1 -1  0  0
-1  2 -1  0
 0 -1  2 -1
 0  0 -1  1
---solution
conn = [1 2; 2 3; 3 4];
I = []; J = []; V = [];
for e = 1:size(conn, 1)
    a = conn(e, 1); b = conn(e, 2);
    I = [I a a b b];
    J = [J a b a b];
    V = [V 1 -1 -1 1];
end
K = sparse(I, J, V, 4, 4);
disp(full(K))
:::

## Check yourself

??? Solve $Ax = b$.
~ x = A\b
~ x = A \ b
~ A\b
~ mldivide(A, b)
! Read it as "A divided into b".

??? Get the eigenvectors `V` and the diagonal matrix of eigenvalues `D` of `A`.
~ [V, D] = eig(A)
~ [V D] = eig(A)
! With one output, `eig` returns only the values, as a vector.

??? Fit a straight line to `x`, `y` with `polyfit` and store the coefficients in `p`.
~ p = polyfit(x, y, 1)
! `p(1)` is the slope and `p(2)` the intercept.

??? Build an `n` by `n` sparse matrix `K` from the lists `I`, `J`, `V`, adding repeated entries.
~ K = sparse(I, J, V, n, n)
! Duplicates are summed. This is the core of FEM assembly.

??? `cond(A)` is 1e10 and you work in double precision. About how many correct digits can you expect in `A\b`?
= 6 ~ 20%
! Doubles have about 16, and you lose about 10.

??? Why should you not write `x = inv(A)*b`?
& It does about three times the work of a factorization, it is less accurate, and the inverse of a sparse matrix is dense, so it can run out of memory. `A\b` factors the matrix and solves directly.
+ It costs more work
+ It is less accurate
+ The inverse of a sparse matrix is full
