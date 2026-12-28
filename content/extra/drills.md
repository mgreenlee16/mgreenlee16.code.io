# foundations
??? List the files in this folder with sizes in readable units, including hidden ones.
~$ ls -lah
~$ ls -alh
~$ ls -lha
~$ ls -hal
! `-l` long, `-a` all, `-h` readable sizes.

??? Copy the folder `case1` with everything in it to `case2`.
~$ cp -r case1 case2
~$ cp -R case1 case2
~$ cp -a case1 case2
! `-a` also keeps dates and permissions.

??? Find all files that end in `.csv` in this folder and below.
~$ find . -name "*.csv"
~$ find . -name '*.csv'
~$ find -name "*.csv"
! Quote the pattern, or the shell expands it first.

??? Show the last 20 lines of `solver.log`.
~$ tail -n 20 solver.log
~$ tail -20 solver.log
! Add `-f` to follow it.

??? Print the third column of `forces.dat` with awk.
~$ awk '{print $3}' forces.dat
~$ awk '{ print $3 }' forces.dat
! Use `-F,` for a CSV file.

??? Replace every `M=5` by `M=6` in `run.cfg`, in place, with sed.
~$ sed -i 's/M=5/M=6/g' run.cfg
~$ sed -i "s/M=5/M=6/g" run.cfg
! On a Mac: `sed -i '' ...`.

??? Run `./solve`, and write both output and errors to `log`.
~$ ./solve > log 2>&1
~$ ./solve &> log
! The order matters: redirect output first, then `2>&1`.

??? Count the lines in `data.txt`.
~$ wc -l data.txt
~$ wc -l < data.txt

??? Commit the staged changes with the message `Add grid study`.
~$ git commit -m "Add grid study"
~$ git commit -m 'Add grid study'

??? Create a branch `limiter` and switch to it.
~$ git switch -c limiter
~$ git checkout -b limiter

??? Show a compact Git history, one line per commit.
~$ git log --oneline
! Add `--graph --all` to see branches.

??? Take `main.c` out of the staging area but keep your changes.
~$ git restore --staged main.c
~$ git reset main.c
~$ git reset HEAD main.c

??? What does `chmod 600 id_ed25519` do?
* Only you can read and write the key
- Everyone can read the key
- The key becomes executable
- The key is deleted after use
! 6 is read plus write for the owner, then 0 for group and others.

??? You pushed a bad commit to a shared branch. What should you do?
- `git reset --hard HEAD~1` and force-push
* `git revert` the commit and push
- Delete the branch
- `git stash` and push
! Revert adds a new commit. It does not rewrite history that others have.

??? Which goes into `.gitignore` for a CFD project?
* Solution files of several GB
- The input files
- The post-processing scripts
- The README
! Keep what makes the results, not the results.

??? What does `make` compare to decide what to rebuild?
* File times
- File sizes
- Git commits
- Checksums of the output
! A target older than one of its prerequisites is rebuilt.

# c
??? Declare an integer `n` with value 10.
~ int n = 10;

??? Write a `for` loop header where `i` goes from 0 to `n-1`.
~ for (int i = 0; i < n; i++)
~ for (int i = 0; i < n; ++i)

??? Print the double `x` with 4 decimals and a newline.
~ printf("%.4f\n", x);

??? Read a double from the keyboard into `x`.
~ scanf("%lf", &x);
! `%f` would be for a `float`. Check that the result is 1.

??? Allocate an array `a` of `n` doubles on the heap, in one line with its declaration.
~ double *a = malloc(n * sizeof *a);
~ double *a = malloc(n * sizeof(double));
~ double *a = malloc(n*sizeof(double));
~ double *a = (double *)malloc(n * sizeof(double));

??? Release the memory `a`.
~ free(a);

??? Write the prototype of a function `norm` that takes a pointer to constant doubles `x` and an `int n`, and returns a double.
~ double norm(const double *x, int n);
~ double norm(const double x[], int n);

??? Set the value that pointer `p` points to, to 3.5.
~ *p = 3.5;
~ p[0] = 3.5;

??? Access member `rho` through the pointer `s` to a struct.
~ s->rho
~ (*s).rho

??? Compile `a.c` with all common warnings, debug symbols and the math library into `a`.
~$ gcc -Wall -Wextra -g a.c -o a -lm
~$ gcc -Wall -g a.c -o a -lm
~$ gcc -g -Wall a.c -o a -lm
~$ gcc -Wall -Wextra -g -o a a.c -lm
~$ gcc -Wall -g -o a a.c -lm

??? What does `7/2` give in C?
= 3 ~ 0
! Integer division cuts off.

??? What does `printf("%d", 17 % 5);` print?
= 2 ~ 0
! The remainder: $17-3\cdot5$.

??? Write the index of element (i, j) in a flat array for a grid with `nj` columns, stored by rows.
~ i*nj + j
~ i * nj + j
~ j + i*nj

??? Open `out.txt` for writing in the variable `f`.
~ FILE *f = fopen("out.txt", "w");
! Check for `NULL`.

??? Define a constant macro `N` with value 100.
~ #define N 100
! No semicolon.

??? Write the condition that strings `a` and `b` are equal.
~ strcmp(a, b) == 0
~ !strcmp(a, b)
~ strcmp(a,b) == 0
! `a == b` compares addresses.

??? What is wrong with `int *f(void) { int a = 5; return &a; }`?
- Nothing
- `a` must be a double
* It returns the address of a variable that no longer exists
- The function needs an argument
! Locals live on the stack until the function returns.

??? Which loop is faster for a large array `A[i][j]` in C?
* `i` outside, `j` inside
- `j` outside, `i` inside
- Both are the same
! Rows are contiguous, so the inner loop should move along a row.

??? What does `const double *p` promise?
- `p` never points elsewhere
* The value is not changed through `p`
- The memory is freed by itself
- `p` is never `NULL`
! `double *const p` would fix the pointer itself.

# cpp
??? Declare a vector `v` of `n` doubles, all zero.
~ std::vector<double> v(n);
~ std::vector<double> v(n, 0.0);
~ vector<double> v(n);

??? Add the value `x` at the end of the vector `v`.
~ v.push_back(x);
~ v.emplace_back(x);

??? Write a range-based `for` header that reads each element `x` of `v` without a copy.
~ for (const auto& x : v)
~ for (const auto &x : v)
~ for (auto const& x : v)
~ for (const double& x : v)

??? Write the signature of a function `sum` that takes a vector of doubles by constant reference and returns a double.
~ double sum(const std::vector<double>& v)
~ double sum(const std::vector<double> &v)
~ double sum(std::vector<double> const& v)
~ /double sum\(const std::vector<double>\s?&\s?\w+\)/

??? Write a lambda that captures `a` by value and returns `a*x` for a double `x`.
~ [a](double x) { return a*x; }
~ [a](double x) { return a * x; }
~ [=](double x) { return a*x; }

??? Sort the vector `v`.
~ std::sort(v.begin(), v.end());
~ std::ranges::sort(v);

??? Create a unique pointer `p` to a `Mesh` built with the argument `n`.
~ auto p = std::make_unique<Mesh>(n);
~ std::unique_ptr<Mesh> p = std::make_unique<Mesh>(n);

??? Write the declaration of a pure virtual function `flux` that takes a double `u`, returns a double, and does not change the object.
~ virtual double flux(double u) const = 0;

??? Print `x` and a new line with the standard stream.
~ std::cout << x << '\n';
~ std::cout << x << "\n";
~ std::cout << x << std::endl;

??? Throw a runtime error with the message `bad mesh`.
~ throw std::runtime_error("bad mesh");

??? Mark a member function `size()` that returns an `int` as not changing the object. Write its declaration.
~ int size() const;

??? Configure a CMake project in the folder `build` with optimization.
~$ cmake -B build -DCMAKE_BUILD_TYPE=Release
~$ cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
! Then `cmake --build build -j`.

??? Which pointer allows exactly one owner?
* `std::unique_ptr`
- `std::shared_ptr`
- `std::weak_ptr`
- `T*`
! It cannot be copied, only moved.

??? When may `v.push_back(x)` make a pointer into `v` invalid?
- Never
* When the vector grows past its capacity
- Only when `x` is negative
- Only in debug builds
! The elements then move to a new block. `reserve` avoids this.

??? Why does a base class with virtual functions need a virtual destructor?
- For speed
* So that deleting through a base pointer also destroys the derived part
- So that it can be copied
- The compiler refuses to build without one
! Without it, such a delete is undefined behavior.

# python
??? Print `x` with 3 decimals, using an f-string.
~ print(f"{x:.3f}")
~ print(f'{x:.3f}')

??? Make the list of squares of the numbers 0 to 9 in one expression.
~ [i**2 for i in range(10)]
~ [x**2 for x in range(10)]
~ [i*i for i in range(10)]
~ [n**2 for n in range(10)]

??? Get the last element of the list `a`.
~ a[-1]

??? Loop over the list `names` with index `i` and value `n`. Write the header.
~ for i, n in enumerate(names):

??? Open `run.csv` for reading as `f` so that it closes by itself.
~ with open("run.csv") as f:
~ with open('run.csv') as f:
~ with open("run.csv", "r") as f:

??? Make 101 equally spaced points from 0 to 1 with NumPy.
~ np.linspace(0, 1, 101)
~ np.linspace(0.0, 1.0, 101)

??? Multiply the matrices `A` and `B`.
~ A @ B
~ np.matmul(A, B)
~ A.dot(B)
~ np.dot(A, B)

??? Select the elements of the array `p` that are larger than 2.
~ p[p > 2]
~ p[p>2]

??? Give the mean of each column of the 2-D array `A`.
~ A.mean(axis=0)
~ A.mean(0)
~ np.mean(A, axis=0)

??? Turn the 1-D array `x` into a column of shape (n, 1).
~ x[:, None]
~ x[:, np.newaxis]
~ x.reshape(-1, 1)

??? Central difference of `u` with spacing `dx` at all interior points. Write the expression with slices.
~ (u[2:] - u[:-2])/(2*dx)
~ (u[2:]-u[:-2])/(2*dx)
~ (u[2:] - u[:-2]) / (2 * dx)

??? With SciPy, find the root of `f` between 1 and 2.
~ brentq(f, 1, 2)
~ scipy.optimize.brentq(f, 1, 2)
~ optimize.brentq(f, 1, 2)

??? Plot `y` against `x` in matplotlib as a red dashed line.
~ plt.plot(x, y, "r--")
~ plt.plot(x, y, 'r--')
~ plt.plot(x, y, "--r")

??? Read `runs.csv` into a pandas table `df`.
~ df = pd.read_csv("runs.csv")
~ df = pd.read_csv('runs.csv')

??? Raise a `ValueError` with the message `M must exceed 1`.
~ raise ValueError("M must exceed 1")
~ raise ValueError('M must exceed 1')

??? `b = a[1:3]` for a NumPy array `a`, then `b[0] = 9`. What happens to `a`?
- Nothing
* `a[1]` becomes 9
- An error
- `a` loses two elements
! Slices are views. A Python list would be copied.

??? Shapes (5, 3) and (3,) are added. What is the result?
* Shape (5, 3)
- Shape (3,)
- An error
- Shape (5, 1)
! Trailing dimensions match, so the vector is used for each row.

??? What is a good first step when a loop over an array is slow?
- Rewrite it in C++
* Profile, then use whole-array operations
- Use more threads
- Use single precision
! Often one line takes most of the time.

# matlab
??? Create a row vector `x` from 0 to 1 in steps of 0.1.
~ x = 0:0.1:1;
~ x = 0:0.1:1
~ x = 0:.1:1;

??? Square each element of `x`.
~ x.^2

??? Solve $Ax=b$ for `x`.
~ x = A\b;
~ x = A\b

??? Get the last element of `x`.
~ x(end)

??? Get the whole third row of `A`.
~ A(3, :)
~ A(3,:)

??? Make a 3-by-4 matrix of zeros.
~ zeros(3, 4)
~ zeros(3,4)

??? Define an anonymous function `f` for $x^2+1$ that works on arrays.
~ f = @(x) x.^2 + 1;
~ f = @(x) x.^2 + 1
~ f = @(x) x.^2+1;

??? Write the first line of a function file `area` that takes `r` and returns `A`.
~ function A = area(r)

??? Select all elements of `T` above 300.
~ T(T > 300)
~ T(T>300)

??? Integrate `f` from `t = 0` to 5 with initial value `y0` with the standard solver, into `t, y`.
~ [t, y] = ode45(f, [0 5], y0);
~ [t, y] = ode45(f, [0 5], y0)
~ [t,y] = ode45(f,[0 5],y0);
~ [t, y] = ode45(f, [0, 5], y0);

??? Print `x` with 2 decimals and a newline.
~ fprintf('%.2f\n', x)
~ fprintf('%.2f\n', x);
~ fprintf("%.2f\n", x)

??? Load the table `runs.csv` into `T`.
~ T = readtable('runs.csv');
~ T = readtable('runs.csv')
~ T = readtable("runs.csv");

??? Plot `y` against `x` as blue circles without a line.
~ plot(x, y, 'bo')
~ plot(x, y, "bo")
~ plot(x,y,'bo')
~ plot(x, y, 'ob')

??? Write the element-by-element product of `a` and `b`.
~ a.*b
~ a .* b

??? What does `A*B` do for two 3-by-3 matrices?
* Matrix product
- Element product
- Cross product
- An error
! The element product is `A.*B`.

??? Why preallocate `y = zeros(n, 1)` before a loop?
* Growing an array copies it again and again
- MATLAB needs it for plots
- It makes the loop parallel
- It raises precision

??? Which solver suits a stiff ODE?
- `ode45`
* `ode15s`
- `ode113`
- `ode23`
! The others are explicit or meant for nonstiff problems.

# languages
??? Fortran: declare an allocatable rank-2 real array `u` of kind `wp`.
~ real(wp), allocatable :: u(:,:)
~ real(wp), allocatable :: u(:, :)
~ real(wp), allocatable, dimension(:,:) :: u

??? Fortran: write the header of a loop with `i` from 1 to `n`.
~ do i = 1, n
~ do i=1,n

??? Fortran: write the condition "`a` is not equal to `b`".
~ a /= b
~ a .ne. b

??? Fortran: allocate `u` with size `ni` by `nj`.
~ allocate(u(ni, nj))
~ allocate(u(ni,nj))

??? Julia: apply `sin` to each element of `x`.
~ sin.(x)

??? Julia: add the element `v` to the array `a`.
~ push!(a, v)

??? Rust: declare a changeable variable `n` with value 0.
~ let mut n = 0;

??? Rust: write the signature of a function `area` that takes `r` as `f64` and returns `f64`.
~ fn area(r: f64) -> f64

??? Which Fortran loop order is fastest for `a(i,j)`?
* `j` outside, `i` inside
- `i` outside, `j` inside
- No difference
! The first index is contiguous.

??? What does the Rust borrow checker prevent?
* Two writers, or a writer and readers, of the same data at once
- Division by zero
- Slow loops
- Rounding errors

??? A Julia function is slow in the first call only. Why?
* It is compiled then
- The data is loaded from disk
- Threads must start
- It is always slow, timing is random

# hpc
??? Write the OpenMP pragma for a parallel `for` loop that sums into `s`.
~ #pragma omp parallel for reduction(+:s)
~ #pragma omp parallel for reduction(+ : s)

??? Set the number of OpenMP threads to 8 for this shell.
~$ export OMP_NUM_THREADS=8

??? Write the MPI call that stores this process's number in `rank`.
~ MPI_Comm_rank(MPI_COMM_WORLD, &rank);

??? Submit the script `job.sh` to Slurm.
~$ sbatch job.sh

??? Write the Slurm line that asks for 2 hours.
~ #SBATCH --time=02:00:00
~ #SBATCH --time=2:00:00
~ #SBATCH -t 02:00:00
~ #SBATCH -t 2:00:00

??? Write the Slurm line that asks for 64 tasks.
~ #SBATCH --ntasks=64
~ #SBATCH -n 64

??? Compile `heat.c` with OpenMP and optimization level 3 into `heat`.
~$ gcc -O3 -fopenmp heat.c -o heat
~$ gcc -fopenmp -O3 heat.c -o heat
~$ gcc -O3 -fopenmp -o heat heat.c
~$ gcc -fopenmp -O3 -o heat heat.c

??? A code is 95% parallel. What is the largest possible speedup?
= 20 ~ 0
! $1/(1-p)$.

??? Two threads execute `s += x` on a shared `s` without protection. What can happen?
* Some additions are lost
- The program always stops
- The sum is too large by a factor of two
- Nothing, additions are atomic
! It is a race. Use a reduction.

??? What limits strong scaling of a CFD code first on many nodes?
- Disk space
* Halo exchange compared with work per process
- The number of variables
- The compiler
! The surface of each part shrinks more slowly than its volume.

??? A stencil code reaches 5% of peak speed on a CPU. What is the usual limit?
* Memory bandwidth
- Clock rate
- Division
- The operating system

# numerics
??? Write one forward Euler step for $y'=f(t,y)$ in Python: update `y` with step `h`.
~ y = y + h*f(t, y)
~ y += h*f(t, y)
~ y = y + h * f(t, y)

??? Write a Newton step in Python for `f` and derivative `df`: update `x`.
~ x = x - f(x)/df(x)
~ x -= f(x)/df(x)
~ x = x - f(x) / df(x)

??? Errors are 0.04 and 0.0025 on meshes with $h$ and $h/2$. What is the order?
= 4 ~ 0
! $\log_2 16$.

??? Second derivative of `u` with spacing `dx` at interior points: write the NumPy expression.
~ (u[2:] - 2*u[1:-1] + u[:-2])/dx**2
~ (u[:-2] - 2*u[1:-1] + u[2:])/dx**2
~ (u[2:]-2*u[1:-1]+u[:-2])/dx**2

??? With SciPy, solve the sparse system `A x = b` directly.
~ x = spsolve(A, b)
~ x = scipy.sparse.linalg.spsolve(A, b)
~ spsolve(A, b)
! `A` should be in CSC or CSR format.

??? Explicit diffusion, $\nu=10^{-4}$, $\Delta x=0.01$. What is the largest stable time step?
= 0.5 ~ 1% s
! $\Delta x^2/2\nu$.

??? What does halving $\Delta x$ cost in 3-D with an explicit, advection-limited scheme?
- 2 times
- 8 times
* 16 times
- 4 times
! $2^3$ cells and twice the steps.

??? Which matrix suits conjugate gradients?
* Symmetric positive definite
- Any square matrix
- Nonsymmetric
- Singular

??? Which method is stable for stiff decay with any step?
- Forward Euler
- RK4
* Backward Euler
- Adams–Bashforth

# cfd
??? Write a first-order upwind step in NumPy for speed `a > 0`, with `c = a*dt/dx`, for the elements from 1 on.
~ u[1:] = u[1:] - c*(u[1:] - u[:-1])
~ u[1:] -= c*(u[1:] - u[:-1])
~ u[1:] = u[1:] - c*(u[1:]-u[:-1])
! NumPy evaluates the right side first, so this is safe.

??? Write the minmod limiter of `a` and `b` as a NumPy expression.
~ np.where(a*b > 0, np.where(abs(a) < abs(b), a, b), 0)
~ np.where(a*b > 0, np.sign(a)*np.minimum(abs(a), abs(b)), 0)
~ 0.5*(np.sign(a) + np.sign(b))*np.minimum(abs(a), abs(b))
~ np.where(a*b <= 0, 0, np.where(abs(a) < abs(b), a, b))

??? Write pressure `p` from conserved variables `rho`, `rhou`, `E` in 1-D, with `g` for γ.
~ p = (g - 1)*(E - 0.5*rhou**2/rho)
~ (g - 1)*(E - 0.5*rhou**2/rho)
~ p = (g-1)*(E - 0.5*rhou**2/rho)
~ p = (g - 1)*(E - rhou**2/(2*rho))

??? $u=300$, $a=340$ m/s, $\Delta x=1$ mm, CFL 0.8. What is the time step in s?
= 1.25e-6 ~ 1% s
! $0.8\cdot10^{-3}/640$.

??? $u_\tau=2$ m/s, $\nu=1.5\times10^{-5}$ m²/s. At what height in µm is $y^+=1$?
= 7.5 ~ 1%
! $\nu/u_\tau$.

??? Name the three conserved quantities of the 1-D Euler equations and give the flux of each.
& Mass $\rho$ with flux $\rho u$. Momentum $\rho u$ with flux $\rho u^2+p$. Total energy per volume $E$ with flux $(E+p)u$.
+ $\rho$ and $\rho u$
+ $\rho u$ and $\rho u^2+p$
+ $E$ and $(E+p)u$

??? Residuals fall by six orders. What does this prove?
- The answer is right
* The discrete equations are nearly solved
- The mesh is fine enough
- The turbulence model is right
! Modeling and discretization errors remain.

??? A second-order linear scheme shows wiggles at a shock. What helps?
* A limiter
- A larger time step
- More digits
- A finer mesh alone

??? Which quantity jumps across a contact surface?
* Density
- Pressure
- Normal velocity
- All three

??? What does RANS model?
* All turbulent scales
- Only the smallest scales
- Nothing
- Only the walls

# openfoam
??? Write the command that creates the mesh from `blockMeshDict`.
~$ blockMesh

??? Check the mesh for errors.
~$ checkMesh

??? Split the case for parallel running.
~$ decomposePar

??? Run `simpleFoam` on 4 cores.
~$ mpirun -np 4 simpleFoam -parallel
~$ mpirun -n 4 simpleFoam -parallel
! Without `-parallel`, four separate serial runs start.

??? Write the two entries of a fixed inlet velocity of 10 m/s in x (type and value).
~ type fixedValue; value uniform (10 0 0);

??? Write the entry in `controlDict` that adjusts the time step by itself.
~ adjustTimeStep yes;
~ adjustTimeStep true;
~ adjustTimeStep on;
! Together with `maxCo`.

??? Write the `divSchemes` entry for `div(phi,U)` with bounded, second-order upwind using `grad(U)`.
~ div(phi,U) bounded Gauss linearUpwind grad(U);

??? Write the boundary type for the front and back planes of a 2-D case.
~ type empty;
~ empty

??? Where does the viscosity of a simple incompressible case go?
- `system/controlDict`
* `constant`, in the transport properties file
- `0/U`
- `system/fvSchemes`

??? The Courant number of `icoFoam` climbs above 1 and the run diverges. What is the first step?
* A smaller time step
- A finer mesh
- Higher-order schemes
- More cores
! A finer mesh alone would make it worse.

??? `checkMesh` reports a non-orthogonality of 75°. What helps in `fvSchemes`?
* A limited correction for Laplacian and `snGrad`
- `div` schemes with central differences
- A larger `deltaT`
- Nothing, it is a perfect mesh

# su2
??? Write the SU2 line for a Mach number of 6.
~ MACH_NUMBER= 6.0
~ MACH_NUMBER= 6
~ MACH_NUMBER = 6.0
~ MACH_NUMBER = 6

??? Write the SU2 line that makes marker `wall` isothermal at 300 K.
~ MARKER_ISOTHERMAL= ( wall, 300.0 )
~ MARKER_ISOTHERMAL= ( wall, 300 )
~ MARKER_ISOTHERMAL= (wall, 300.0)

??? Write the SU2 line for the inviscid flux scheme AUSM.
~ CONV_NUM_METHOD_FLOW= AUSM

??? Run `cone.cfg` with SU2 on 8 processes.
~$ mpirun -n 8 SU2_CFD cone.cfg
~$ mpirun -np 8 SU2_CFD cone.cfg

??? Write the SU2 line that turns on second-order reconstruction of the flow.
~ MUSCL_FLOW= YES

??? Write the SU2 line for a symmetry plane called `axis`.
~ MARKER_SYM= ( axis )
~ MARKER_SYM= (axis)

??? What does the discrete adjoint give you?
* The gradient of one output with respect to all design variables
- A finer mesh
- The unsteady solution
- A turbulence model
! Its cost hardly depends on the number of variables.

??? A Mach 6 run fails in the first iterations. What do you try first?
* First order and a low CFL number
- A larger CFL number
- A central scheme without dissipation
- A longer domain

??? Why does SU2 need markers?
* They connect mesh boundaries to boundary conditions
- They set the units
- They speed up the solver
- They store the restart

# ansys
??? Write the Fluent text command that initializes with hybrid initialization.
~ /solve/initialize/hyb-initialization
~ solve/initialize/hyb-initialization

??? Write the Fluent text command for 500 iterations.
~ /solve/iterate 500
~ solve/iterate 500

??? Write the first line that each Fluent UDF file needs.
~ #include "udf.h"

??? Start Fluent in 3-D double precision with 16 processes, without a window, with the journal `run.jou`.
~$ fluent 3ddp -g -t16 -i run.jou
~$ fluent 3ddp -t16 -g -i run.jou

??? Write the UDF macro for the x coordinate vector `x` of face `f` on thread `t` (centroid).
~ F_CENTROID(x, f, t);
~ F_CENTROID(x,f,t);

??? Which Fluent solver is the first choice at Mach 6?
- Pressure-based, segregated
* Density-based, implicit
- Pressure-based with SIMPLE
- Either, without energy

??? What is a journal file for?
* Repeating the same commands without the mouse
- Storing the solution
- Mesh quality
- The license

??? A compiled UDF differs from an interpreted one because it
* is built by a C compiler before the run
- needs no compiler
- works only in 2-D
- cannot use macros

# hypersonics
??? Write $T_0/T$ in Python for `M` and `g`.
~ 1 + (g - 1)/2*M**2
~ 1 + 0.5*(g - 1)*M**2
~ 1 + (g-1)/2*M**2

??? $M=6$, $T_0=430$ K, $\gamma=1.4$. What is the static temperature in K?
= 52.4 ~ 1% K
! $430/(1+0.2\cdot36)=430/8.2$.

??? Newtonian $C_p$ at 7° inclination?
= 0.0297 ~ 1%
! $2\sin^27°$.

??? Total pressure is 1 MPa at Mach 6. What is the static pressure in Pa?
= 633 ~ 1% Pa
! $p_0/p=8.2^{3.5}=1579$.

??? Sutherland's law in SI units for air: write the Python expression for `T`.
~ 1.458e-6*T**1.5/(T + 110.4)
~ 1.716e-5*(T/273.15)**1.5*(273.15 + 110.4)/(T + 110.4)
~ 1.716e-5*(T/273.15)**1.5*(273.15+111)/(T+111)
! Below about 110 K other laws are better.

??? Growth from $A_0$ to $50A_0$. What is $N$?
= 3.91 ~ 1%
! $\ln50$.

??? Explain why a blunt nose reduces peak heating, and what it costs.
& Heating scales with one over the square root of the nose radius, since the velocity gradient at the stagnation point falls and the boundary layer is thicker. The detached bow shock heats the air rather than the body. The cost is wave drag, and an entropy layer that affects transition downstream.
+ $q\propto1/\sqrt{R_n}$ or lower velocity gradient
+ More drag or entropy layer

??? What does cooling the wall do to the second mode?
* Makes it grow faster
- Damps it
- Changes nothing
- Removes it above Mach 5
! It damps the first mode.

??? A coarse mesh at the wall usually gives which heating error?
- Always too high
- Always zero
* It depends, so the mesh must be refined until it stops changing
- Always too low

??? Why does a real gas have a thinner shock layer?
* Vibration and chemistry take up energy, so density rises more
- The viscosity is zero
- The Mach number falls
- The wall is hotter

??? What does a quiet tunnel reduce?
* Sound radiated from turbulent nozzle-wall layers
- Test time
- Mach number
- Wall temperature

# fea
??? Write the assembly line in NumPy that adds `ke` at the degrees of freedom `dof` of `K`.
~ K[np.ix_(dof, dof)] += ke

??? With SciPy, get eigenvalues and shapes for symmetric `K` and `M`.
~ w2, phi = eigh(K, M)
~ w, v = eigh(K, M)
~ eigh(K, M)
~ scipy.linalg.eigh(K, M)

??? Write the CalculiX lines for a static step up to the solver keyword: two keywords.
~ *STEP *STATIC

??? Tip deflection of a cantilever: write the formula in Python with `P, L, E, I`.
~ P*L**3/(3*E*I)
~ P*L**3/(3*E*I)

??? Euler buckling load of a pinned column: write it in Python with `np.pi`, `E, I, L`.
~ np.pi**2*E*I/L**2

??? Bar with $E=200$ GPa under 100 MPa. What is the strain?
= 5e-4 ~ 1%
! $\sigma/E=10^8/2\times10^{11}$.

??? Write the APDL command that switches on large deflection.
~ NLGEOM,ON
~ NLGEOM,1

??? The stress at a sharp inner corner grows with each refinement. Why?
- The solver has a bug
* The exact linear solution is infinite there
- The units are wrong
- The load is too large

??? Which element is a poor choice for bending?
* 4-node tetrahedron
- 10-node tetrahedron
- 20-node hexahedron
- Shell
! Its strain is constant, so it locks.

??? A linear buckling factor of 1.2 for a thin cylinder means what?
- It is safe
* It may fail far below that load
- It fails at exactly 1.2
- It yields at 1.2
! Small imperfections matter for thin shells.

# gnc
??? In MATLAB, create $\dfrac{10}{s^2+3s+10}$ in `G`.
~ G = tf(10, [1 3 10]);
~ G = tf(10, [1 3 10])
~ G = tf([10], [1 3 10])

??? In MATLAB, close the loop around `L` with unit feedback.
~ T = feedback(L, 1)
~ T = feedback(L, 1);
~ feedback(L, 1)
~ feedback(L,1)

??? In MATLAB, get the poles of `T`.
~ pole(T)

??? In MATLAB, place the poles of `A - B*K` at the vector `p`.
~ K = place(A, B, p)
~ K = place(A, B, p);
~ K = place(A,B,p)

??? In Python, write the Kalman covariance update with gain `K` and measurement matrix `H` for `P`, using `I`.
~ P = (I - K @ H) @ P
~ P = (I - K@H) @ P

??? Damping ratio 0.5. What is the step overshoot in percent?
= 16.3 ~ 1%
! $\exp(-\pi\zeta/\sqrt{1-\zeta^2})$.

??? In MATLAB, run the Simulink model `glider` until 30 s and return `out`.
~ out = sim('glider', 'StopTime', '30');
~ out = sim('glider', 'StopTime', '30')
~ out = sim("glider", "StopTime", "30");

??? What does the integral term remove?
* Steady error for constant commands and disturbances
- Noise
- Overshoot
- Delay

??? Which axis is unstable for free spin?
- Largest inertia
* Middle inertia
- Smallest inertia
- None

??? You raise R in a Kalman filter. What happens?
* The estimate trusts the sensor less and is smoother
- It trusts the sensor more
- The gain grows
- Nothing

??? Why test with hardware in the loop?
* To find timing and interface errors before flight
- To replace simulation
- To tune the CFD
- To save paper

# design
??? In XFOIL, load the airfoil file `s1223.dat`.
~ LOAD s1223.dat
~ load s1223.dat

??? Make a 2-D mesh of `wedge.geo` in SU2 format as `wedge.su2`.
~$ gmsh -2 wedge.geo -o wedge.su2
~$ gmsh wedge.geo -2 -o wedge.su2
~$ gmsh -2 -o wedge.su2 wedge.geo
~$ gmsh -2 wedge.geo -format su2 -o wedge.su2

??? In Gmsh, put 51 points on curves 1 and 3.
~ Transfinite Curve {1, 3} = 51;
~ Transfinite Curve {1,3} = 51;
~ Transfinite Line {1, 3} = 51;

??? Minimize `f` from `x0` with SciPy's SLSQP.
~ minimize(f, x0, method="SLSQP")
~ minimize(f, x0, method='SLSQP')
~ r = minimize(f, x0, method="SLSQP")

??? Set logarithmic axes in both directions in matplotlib for `x`, `y` with one plot call.
~ plt.loglog(x, y)
~ ax.loglog(x, y)

??? Why is a complex step better than finite differences?
* No subtraction of nearly equal numbers
- It is faster
- It works for integer variables
- It needs no function calls

??? A vortex-lattice method misses which part of drag?
- Induced drag
* Skin friction and separation
- None
- Lift
! Add friction from another source.

??? What is the best color map for a pressure field?
- Rainbow (`jet`)
* One with even steps in brightness, such as `viridis`
- Random colors
- Only red

# data
??? Frequencies that belong to `np.fft.rfft(x)` for `n` samples at rate `fs`: write the call.
~ np.fft.rfftfreq(n, 1/fs)
~ np.fft.rfftfreq(n, d=1/fs)

??? Design a fourth-order Butterworth low-pass at `fc` with SciPy as second-order sections.
~ sos = signal.butter(4, fc, fs=fs, output="sos")
~ signal.butter(4, fc, fs=fs, output="sos")
~ sos = butter(4, fc, fs=fs, output="sos")
~ sos = signal.butter(4, fc, "low", fs=fs, output="sos")

??? Standard error of the mean of `x` in NumPy.
~ x.std(ddof=1)/np.sqrt(len(x))
~ np.std(x, ddof=1)/np.sqrt(len(x))
~ x.std(ddof=1)/len(x)**0.5

??? Economy SVD of `X` in NumPy.
~ U, s, Vt = np.linalg.svd(X, full_matrices=False)
~ np.linalg.svd(X, full_matrices=False)

??? Relative uncertainties of 3% and 4% in two factors of a product. What is the total in percent?
= 5 ~ 0
! Root sum of squares.

??? Validation loss rises while training loss falls. What is this?
* Overfitting
- Underfitting
- Convergence
- A unit error

??? A 300 kHz wave is sampled at 400 kHz. Where does it appear?
* At 100 kHz
- At 300 kHz
- At 200 kHz
- Nowhere
! $|300-400|$.

??? Which error does averaging many readings not reduce?
* A wrong calibration
- Electronic noise
- Turbulent fluctuation
- Round-off of the display

# practice
??? Write LaTeX for $\frac{\partial^2 u}{\partial y^2}$.
~ \frac{\partial^2 u}{\partial y^2}
~ \frac{\partial^{2} u}{\partial y^{2}}

??? Write the LaTeX command that cites the key `Malik1990`.
~ \cite{Malik1990}
~ \citep{Malik1990}

??? Run all Python tests quietly.
~$ pytest -q
~$ python -m pytest -q

??? Compile `old.f` with gfortran, bounds checks and traceback into `old`.
~$ gfortran -g -fcheck=all -fbacktrace old.f -o old
~$ gfortran -fcheck=all -fbacktrace old.f -o old
~$ gfortran -g -fbacktrace -fcheck=all old.f -o old
~$ gfortran -fcheck=bounds -fbacktrace old.f -o old

??? Which comes first?
* Verification
- Validation
- Both together
- Neither is needed
! Without a known numerical error, a comparison with experiment cannot say what is wrong.

??? A figure in your report should be
* made by a script that is kept with the data
- a screenshot
- redrawn by hand
- in JPEG for lines

??? You get a code marked as export-controlled. May you paste a part of it into a website to compile it?
* No
- Yes, if it is short
- Yes, if you delete it later
- Yes, without comments

