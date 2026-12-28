1;
%@function
function a = area(d, n)
    a = n * 3.14159 * d^2 / 4;
end
%@two
function [lo, hi] = limits(u)
    lo = min(u);
    hi = max(u);
end
%@end
[lo, hi] = limits([3 1 4]);
%@library
addpath('mylib')         % a folder of your own .m files
%@struct
air.gamma = 1.4;
air.R = 287;
disp(air.gamma)
%@variables
n = 4;                   % a double, like every number
k8 = int32(4);           % a real integer
mach = 6.0;
hot = true;
%@text
name = 'cone';
label = [name '-01'];
%@print
fprintf('M = %.2f, n = %d\n', mach, n)
%@if
if mach > 5
    flow = 'hypersonic';
elseif mach > 1
    flow = 'supersonic';
else
    flow = 'subsonic';
end
%@for
total = 0;
for i = 1:n              % 1, 2, 3, 4
    total = total + (i - 1);
end
%@while
r = 1.0;
while r > 1e-3
    r = r / 2;
end
%@logic
ok = mach > 5 && ~(n == 3 || n ~= 4);
%@power
p = mach^3;
s = sqrt(mach);
%@divide
q = floor(7 / 2);        % 3
m = mod(7, 2);           % 1
h = 7 / 2;               % 3.5
%@array
u = [1 2 3 4];
%@zeros
z = zeros(1, 4);
%@ends
first = u(1);
last = u(end);
%@slice
part = u(1:3);           % first three
%@length
k = numel(u);
%@each
v = 2 * u + 1;
w = u .* u;              % the dot means element by element
%@append
u(end+1) = 5;
%@matrix
A = zeros(2, 3);
A(1, 2) = 5;             % row 1, column 2
%@solve
B = [2 0; 0 4];
x = B \ [2; 8];
%@file
f = fopen('out.txt', 'w');
fprintf(f, '%.3f\n', mach);
fclose(f);
%@error
if mach <= 0
    error('Mach must be positive')
end
%@comment
% one line
%{
several lines
%}
%@end
fprintf('CHECK'); fprintf(' %.3f', [area(2, 1), lo, hi, air.gamma, total, ok, p, s, q, m, first, last, sum(part), k, sum(v), sum(w), numel(u), sum(A(:)), x(1), x(2), sum(z)]); fprintf(' %s %s\n', label, flow);
