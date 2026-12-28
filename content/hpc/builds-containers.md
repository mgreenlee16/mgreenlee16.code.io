---
title: Building software and containers
blurb: Install a solver from source, manage environments with Spack and conda, and freeze a setup in a container.
mins: 35
---
## The usual recipe

```bash
git clone --recursive https://github.com/su2code/SU2.git
cd SU2
git checkout v8.3.0
./meson.py build --prefix=$HOME/apps/su2 -Dwith-mpi=enabled --buildtype=release
./ninja -C build install
```

| Build system | Configure, build, install |
|---|---|
| CMake | `cmake -S . -B build`, `cmake --build build -j`, `cmake --install build` |
| Autotools | `./configure --prefix=...`, `make -j8`, `make install` |
| Meson | `meson setup build`, `ninja -C build install` |
| Make only | edit `Makefile` or `make.inc`, `make -j8` |
| OpenFOAM | `source etc/bashrc`, `./Allwmake -j` |

Install in your home folder with `--prefix`; you need no administrator rights. Then tell the shell:

```bash
export PATH="$HOME/apps/su2/bin:$PATH"
export LD_LIBRARY_PATH="$HOME/apps/lib:$LD_LIBRARY_PATH"
export PYTHONPATH="$HOME/apps/su2/bin:$PYTHONPATH"
```

## When it fails

| Message | Usually means |
|---|---|
| `fatal error: hdf5.h: No such file` | headers missing: load the module, or add `-I` |
| `cannot find -lhdf5` | library missing at link time: add `-L` |
| `undefined reference to dgesv_` | link order, or a library not listed |
| `error while loading shared libraries` | found when linking, not when running: `LD_LIBRARY_PATH` or rpath |
| `version GLIBCXX_3.4.30 not found` | built with a newer compiler than the one now loaded |
| `Illegal instruction` | built with `-march=native` on another CPU |

`ldd ./program` lists the shared libraries and which are missing. Read the **first** error, and rebuild with one job so that messages do not mix. Use the same compiler and MPI for everything.

## Make

```make
CC = mpicc
CFLAGS = -O2 -Wall -MMD
OBJ = main.o flux.o mesh.o

solver: $(OBJ)
	$(CC) $^ -o $@ -lm

clean:
	rm -f $(OBJ) $(OBJ:.o=.d) solver

-include $(OBJ:.o=.d)
.PHONY: clean
```

`$@` is the target, `$^` all its sources and `$<` the first one. Recipe lines start with a **tab**, not spaces.

## Package managers

**conda** or **mamba**, from conda-forge, for Python and many solvers:

```bash
mamba create -n cfd python=3.12 numpy scipy matplotlib su2 openfoam
mamba activate cfd
mamba env export > environment.yml
```

**Spack** builds from source for the machine you are on, with any mix of compilers:

```bash
git clone --depth=1 https://github.com/spack/spack.git
. spack/share/spack/setup-env.sh
spack install su2 %gcc ^openmpi
spack load su2
```

## Containers

A container holds a whole Linux system with your program in it, so it runs the same everywhere.

```docker file=Dockerfile
FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ gfortran make cmake libopenmpi-dev openmpi-bin python3-numpy \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY . .
RUN cmake -S . -B build -DCMAKE_BUILD_TYPE=Release && cmake --build build -j
ENTRYPOINT ["./build/solver"]
```

```bash
docker build -t mysolver .
docker run --rm -v "$PWD:/work" -w /work mysolver case.cfg
```

`-v` shares a folder with the container. Clusters do not allow Docker, because it needs administrator rights. They use **Apptainer** (once called Singularity), which reads the same images:

```bash
apptainer pull docker://ubuntu:24.04
apptainer exec solver.sif ./solver case.cfg
mpirun -np 64 apptainer exec solver.sif ./solver case.cfg
```

## Continuous integration

GitHub can build and test each push:

```yaml file=.github/workflows/test.yml
name: test
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: sudo apt-get update && sudo apt-get install -y libopenmpi-dev
      - run: cmake -S . -B build && cmake --build build -j
      - run: ctest --test-dir build --output-on-failure
```

## Check yourself

??? List the shared libraries that `./solver` needs, and see which are missing.
~$ ldd ./solver
~$ ldd solver
! Look for "not found".

??? Add `$HOME/apps/bin` to the front of `PATH` for this session.
~$ export PATH="$HOME/apps/bin:$PATH"
~$ export PATH=$HOME/apps/bin:$PATH
~$ PATH=$HOME/apps/bin:$PATH
! Put the line in `~/.bashrc` to keep it.

??? In a Makefile recipe, which variable means the target's name?
~ $@
! `$<` is the first source and `$^` all of them.

??? Build a Docker image called `cfd` from the Dockerfile in the current folder.
~$ docker build -t cfd .
~$ docker build . -t cfd
! The dot is the folder that is sent to the build.

??? Run the program `solver` in the image `cfd.sif` with Apptainer.
~$ apptainer exec cfd.sif solver
~$ singularity exec cfd.sif solver
! `apptainer shell cfd.sif` opens a prompt inside.

??? A solver stops with "error while loading shared libraries: libhdf5.so.310: cannot open shared object file". It was compiled yesterday. What do you do?
& The program was linked but the loader cannot find the library now, most often because the module that provides it is not loaded in this session or job. Load the same modules as at build time, check with `ldd`, or add the library's folder to `LD_LIBRARY_PATH` or to the rpath when linking.
+ It is a run-time search problem, not a compile problem
+ Load the same modules or set the library path
+ Check with `ldd`
