---
title: MPI
blurb: Many processes, each with its own memory, that send messages. How every large CFD code runs.
mins: 50
---
## Processes and ranks

MPI starts many copies of your program. Each has its own memory and a number, its **rank**. They share nothing and cooperate by sending messages, so it works across thousands of machines.

```c run mpi=4
#include <mpi.h>
#include <stdio.h>

int main(int argc, char **argv)
{
    int rank, size;
    MPI_Init(&argc, &argv);
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_size(MPI_COMM_WORLD, &size);

    double mine = rank + 1, total;
    MPI_Reduce(&mine, &total, 1, MPI_DOUBLE, MPI_SUM, 0, MPI_COMM_WORLD);
    if (rank == 0)
        printf("%d ranks, total %g\n", size, total);
    MPI_Finalize();
    return 0;
}
```

```bash
mpicc -O2 hello.c -o hello
mpirun -np 4 ./hello
```

## Collective calls

Every rank must call them.

| Call | Does | CFD use |
|---|---|---|
| `MPI_Bcast` | one to all | the input file |
| `MPI_Reduce` | combine to one | print a residual |
| `MPI_Allreduce` | combine, everyone gets it | global time step, dot products |
| `MPI_Gather`, `MPI_Scatter` | collect, deal out | small output |
| `MPI_Barrier` | wait for all | timing. Rarely needed |

```c
double dt_local = cfl * dx / smax, dt;
MPI_Allreduce(&dt_local, &dt, 1, MPI_DOUBLE, MPI_MIN, MPI_COMM_WORLD);
```

## Ghost cells

Each rank owns a block of the mesh and keeps a layer of **ghost cells** that copy its neighbors' edge cells. Before each step the ghosts are refreshed: the **halo exchange**.

```text
rank 0:  [g][ owned cells ][g]
                         ↕
rank 1:                 [g][ owned cells ][g]
```

```c run mpi=4
#include <math.h>
#include <mpi.h>
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char **argv)
{
    int rank, size;
    MPI_Init(&argc, &argv);
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_size(MPI_COMM_WORLD, &size);

    int N = 64, n = N / size;                       /* interior points per rank */
    double *u = calloc(n + 2, sizeof *u), *v = calloc(n + 2, sizeof *v), big = 1;
    int left  = rank > 0 ? rank - 1 : MPI_PROC_NULL;
    int right = rank < size - 1 ? rank + 1 : MPI_PROC_NULL;
    if (rank == size - 1) u[n + 1] = v[n + 1] = 1;  /* u(0) = 0 and u(1) = 1 */

    int it = 0;
    for (; it < 100000 && big > 1e-10; it++) {
        MPI_Sendrecv(&u[1], 1, MPI_DOUBLE, left, 0, &u[n + 1], 1, MPI_DOUBLE, right, 0,
                     MPI_COMM_WORLD, MPI_STATUS_IGNORE);
        MPI_Sendrecv(&u[n], 1, MPI_DOUBLE, right, 1, &u[0], 1, MPI_DOUBLE, left, 1,
                     MPI_COMM_WORLD, MPI_STATUS_IGNORE);
        double d = 0;
        for (int i = 1; i <= n; i++) {
            v[i] = 0.5 * (u[i - 1] + u[i + 1]);
            d = fmax(d, fabs(v[i] - u[i]));
        }
        if (rank == size - 1) v[n + 1] = 1;
        double *t = u; u = v; v = t;
        MPI_Allreduce(&d, &big, 1, MPI_DOUBLE, MPI_MAX, MPI_COMM_WORLD);
    }
    int first = rank * n + 1;                       /* exact answer is a straight line */
    double e = 0, err;
    for (int i = 1; i <= n; i++) e = fmax(e, fabs(u[i] - (first + i - 1) / (double)(N + 1)));
    MPI_Reduce(&e, &err, 1, MPI_DOUBLE, MPI_MAX, 0, MPI_COMM_WORLD);
    if (rank == 0) printf("converged: %d, error below 1e-6: %d\n", big <= 1e-10, err < 1e-6);
    free(u); free(v);
    MPI_Finalize();
    return 0;
}
```

`MPI_PROC_NULL` as a neighbor means "nobody", so the ends need no special case.

## Deadlock

```c
MPI_Send(...to right...);     // every rank waits for its partner to receive
MPI_Recv(...from left...);    // nobody ever gets here
```

This may work for small messages and hang for large ones. Use `MPI_Sendrecv`, or non-blocking calls:

```c
MPI_Request r[4];
MPI_Irecv(ghostL, n, MPI_DOUBLE, left,  0, comm, &r[0]);
MPI_Irecv(ghostR, n, MPI_DOUBLE, right, 1, comm, &r[1]);
MPI_Isend(edgeR,  n, MPI_DOUBLE, right, 0, comm, &r[2]);
MPI_Isend(edgeL,  n, MPI_DOUBLE, left,  1, comm, &r[3]);
/* update the interior cells while the messages travel */
MPI_Waitall(4, r, MPI_STATUSES_IGNORE);
/* now update the cells next to the ghosts */
```

## Scaling

- **Strong scaling**: the same mesh on more cores. Work per rank falls with volume but messages with surface, so it stops paying at some point. For implicit finite-volume codes that is about 10,000 to 50,000 cells per core.
- **Weak scaling**: the mesh grows with the cores. Global sums (`Allreduce`) limit it.

Efficiency is $E = T_1/(p\,T_p)$. METIS, ParMETIS and Scotch split an unstructured mesh so that parts are equal and few faces are cut.

In Python use `mpi4py`: `comm.Allreduce(a, b, op=MPI.SUM)`. For files use parallel HDF5 or MPI-IO, not one file per rank.

:::challenge c Block limits
Write `void block(int N, int size, int rank, int *first, int *count)`: split `N` cells over `size` ranks so that counts differ by at most one, with the larger blocks first.
---start
#include <stdio.h>
#include <assert.h>

void block(int N, int size, int rank, int *first, int *count)
{
    *first = 0;
    *count = 0;
}
---test
int main(void)
{
    int f, c;
    block(10, 4, 0, &f, &c); assert(f == 0 && c == 3);
    block(10, 4, 1, &f, &c); assert(f == 3 && c == 3);
    block(10, 4, 2, &f, &c); assert(f == 6 && c == 2);
    block(10, 4, 3, &f, &c); assert(f == 8 && c == 2);
    block(8, 4, 3, &f, &c);  assert(f == 6 && c == 2);
    puts("blocks cover the mesh once");
}
---solution
#include <stdio.h>
#include <assert.h>

void block(int N, int size, int rank, int *first, int *count)
{
    int base = N / size, extra = N % size;
    *count = base + (rank < extra);
    *first = rank * base + (rank < extra ? rank : extra);
}
:::

## Check yourself

??? Write the call that stores this process's number in `rank`, for the communicator with all processes.
~ MPI_Comm_rank(MPI_COMM_WORLD, &rank);
! `MPI_Comm_size` gives how many there are.

??? Write the call that finds the smallest `dt_local` over all ranks and gives it to every rank in `dt`. Both are doubles.
~ MPI_Allreduce(&dt_local, &dt, 1, MPI_DOUBLE, MPI_MIN, MPI_COMM_WORLD);
! With `MPI_Reduce` only one rank would know the answer.

??? Start `./euler` with 64 processes.
~$ mpirun -np 64 ./euler
~$ mpirun -n 64 ./euler
~$ mpiexec -n 64 ./euler
~$ srun -n 64 ./euler
! On a Slurm cluster `srun` is usual.

??? A case takes 800 s on 1 core and 20 s on 64 cores. What is the parallel efficiency, in percent?
= 62.5 ~ 1% %
! $800/(64\times20)$.

??? A cube of $100^3$ cells is on one rank with one ghost layer on each side. How many ghost cells does it have, not counting edges and corners?
= 60000 ~ 0
! Six faces of 10,000. That is 6% of the cells. With $20^3$ cells it would be 30%.

??? Two ranks both call `MPI_Send` to each other and then `MPI_Recv`. What can happen, and how do you fix it?
& A deadlock: each send may wait until the other side receives, and neither gets there. It may pass with small messages that the library buffers. Use `MPI_Sendrecv`, or non-blocking `MPI_Irecv` and `MPI_Isend` with `MPI_Waitall`.
+ Both wait forever: a deadlock
+ Small messages can hide it
+ Use Sendrecv or non-blocking calls
