---
title: Reading and processing data
blurb: Files, tables, filtering, spectra and Tecplot output, as used for tunnel and CFD data.
mins: 35
---
## Files

```matlab run
A = [0 0.01; 4 0.45; 8 0.88];
dlmwrite('polar.csv', A);
B = dlmread('polar.csv');
B(:, 2)'
x = 1:3; note = 'run 12';
save('run.mat', 'x', 'note')
clear
load('run.mat')
note
```

| Task | MATLAB |
|---|---|
| numbers only | `readmatrix('f.csv')`, `writematrix(A, 'f.csv')` |
| columns with names | `T = readtable('f.csv')` |
| skip lines | `readmatrix(f, 'NumHeaderLines', 3)` |
| MAT files | `save`, `load`. Use `'-v7.3'` above 2 GB, which is HDF5 |
| HDF5 | `h5read('f.h5', '/u')`, `h5disp('f.h5')` |
| many files | `d = dir('runs/*.csv'); for k = 1:numel(d) ... fullfile(d(k).folder, d(k).name)` |

`readmatrix` and `readtable` are MATLAB functions. Octave uses `dlmread`, `csvread` or its `io` package.

## Tables

```matlab
T = readtable('runs.csv');
T.ld = T.cl ./ T.cd;
T(T.mach > 5 & T.cd < 0.03, :)
G = groupsummary(T, 'mach', 'mean', 'cd');
T = sortrows(T, 'cd');
writetable(T, 'out.csv')
```

## Text files by hand

```matlab run
fid = fopen('zone.dat', 'w');
fprintf(fid, 'VARIABLES = "x" "p"\nZONE I=3\n');
fprintf(fid, '%g %g\n', [0 1 2; 101 99 97]);
fclose(fid);

fid = fopen('zone.dat', 'r');
fgetl(fid);
z = fgetl(fid);
n = sscanf(z, 'ZONE I=%d');
D = fscanf(fid, '%f', [2 n])';
fclose(fid);
D
```

That is an ASCII Tecplot file. `fscanf` fills by column, so read with the shape `[2 n]` and transpose.

## Filtering and spectra

```matlab run fig
pkg load signal
fs = 1000; t = (0:1/fs:2-1/fs)';
randn('seed', 1);
p = sin(2*pi*60*t) + 0.5*sin(2*pi*210*t) + 0.8*randn(size(t));
[Pxx, f] = pwelch(p, hanning(512), 0.5, 512, fs);
[~, k] = max(Pxx);
fprintf('strongest peak near %.0f Hz\n', f(k));
semilogy(f, Pxx)
xlabel('Frequency (Hz)'), ylabel('PSD'), grid on
```

(`pkg load signal` is only for Octave. MATLAB wants the overlap in samples: `pwelch(p, hann(512), 256, 512, fs)`.) The theory of windows, averaging and aliasing is in [Signals and spectra](@data/signals).

A zero-phase low-pass filter, which does not delay the signal:

```matlab
[b, a] = butter(4, 100/(fs/2));     % 4th order, 100 Hz
y = filtfilt(b, a, p);
```

## Interpolation

`interp1(x, y, xq)` is linear. Add `'pchip'` or `'spline'`. Points outside give `NaN` unless you add `'extrap'`. `scatteredInterpolant(x, y, v)` handles unstructured CFD points. `griddata` does the same in one call.

:::challenge matlab Boundary-layer thickness
Given heights `y` and velocities `u` (increasing), print the height where `u` reaches 99% of its last value, by linear interpolation, with `%.4f`.
---start
y = [0 1 2 3 4 5 6];
u = [0 0.33 0.63 0.85 0.955 0.9915 1];
% use interp1 with u as the known coordinate
---expect
4.9589
---solution
y = [0 1 2 3 4 5 6];
u = [0 0.33 0.63 0.85 0.955 0.9915 1];
d = interp1(u, y, 0.99*u(end));
fprintf('%.4f\n', d);
---hint
Swap the roles: ask for `y` as a function of `u`.
:::

## Check yourself

??? Read the numeric file `scan.csv` into the matrix `A` with the modern MATLAB function.
~ A = readmatrix('scan.csv');
~ A = readmatrix("scan.csv");
! It skips header lines on its own in most files.

??? Save the variables `x` and `cp` in `case1.mat`.
~ save('case1.mat', 'x', 'cp')
~ save("case1.mat", "x", "cp")
~ save case1.mat x cp
! `load('case1.mat')` brings them back.

??? Interpolate the data `x`, `y` at the points `xq` with a method that does not overshoot near a shock.
~ interp1(x, y, xq, 'pchip')
~ interp1(x, y, xq, "pchip")
~ interp1(x, y, xq)
~ interp1(x, y, xq, 'linear')
! `'spline'` would overshoot.

??? Write the call that filters `p` with coefficients `b`, `a` without adding a delay.
~ filtfilt(b, a, p)
! It runs the filter forward and backward, so the order doubles.

??? In a table `T`, make a new column `ld` equal to column `cl` divided by column `cd`, row by row.
~ T.ld = T.cl ./ T.cd;
! Columns behave like ordinary vectors.
