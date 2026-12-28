---
title: Clusters and Slurm
blurb: Log in, submit, watch and cancel jobs, choose resources well, and move data.
mins: 40
---
## How a cluster is built

You log in to a **login node**, shared by everyone, for editing and submitting. The work runs on **compute nodes**, handed out by a scheduler, usually **Slurm**. Never run a solver on the login node.

```bash
ssh user@cluster.example.edu
module avail                      # software you can load
module load gcc openmpi
module list
sinfo                             # partitions and node states
```

| Storage | Use |
|---|---|
| home | small, backed up: source, scripts |
| scratch | large and fast, **deleted after some weeks**: running cases |
| project or depot | shared by the group, long term |

> [!purdue]
> Purdue's Rosen Center for Advanced Computing (RCAC) runs the community clusters and the storage that goes with them. Ask your research group which cluster and account to use, and read the user guide for its partition names. National machines are open to US students through ACCESS allocations.

## A job script

```bash file=job.sh
#!/bin/bash
#SBATCH --job-name=cone_m6
#SBATCH --account=mygroup
#SBATCH --partition=cpu
#SBATCH --nodes=2
#SBATCH --ntasks-per-node=64
#SBATCH --time=12:00:00
#SBATCH --mem=0
#SBATCH --output=%x.%j.out
#SBATCH --mail-type=END,FAIL

set -euo pipefail
module load gcc openmpi
cd "$SLURM_SUBMIT_DIR"
srun SU2_CFD cone.cfg
```

The `#SBATCH` lines must come before any command. `%x` is the job's name and `%j` its number. `--mem=0` asks for all the memory of the node.

:::lab slurm-builder

| Command | Does |
|---|---|
| `sbatch job.sh` | submit |
| `squeue -u $USER` | my jobs. `PD` pending, `R` running |
| `scancel 123456` | stop one |
| `sacct -j 123456 --format=JobID,Elapsed,MaxRSS,State` | what it used |
| `seff 123456` | efficiency summary, where installed |
| `salloc -N 1 -t 1:00:00` | an interactive session |
| `scontrol show job 123456` | all details |

Reasons for waiting: `Priority` and `Resources` are normal, `QOSMax...` means you hit a limit, and `Dependency` means it waits for another job.

## Arrays: one script, many cases

```bash file=sweep.sh
#!/bin/bash
#SBATCH --array=0-8%3
#SBATCH --ntasks=32
#SBATCH --time=4:00:00
aoa=(0 2 4 6 8 10 12 14 16)
a=${aoa[$SLURM_ARRAY_TASK_ID]}
mkdir -p "A$a" && cd "A$a"
sed "s/@AOA@/$a/" ../template.cfg > case.cfg
srun SU2_CFD case.cfg
```

`%3` runs at most three at once. To chain jobs: `sbatch --dependency=afterok:123456 post.sh`.

## Asking for the right amount

- **Time**: a bit more than you need. Short jobs start sooner because they fit into gaps.
- **Cores**: start from cells per core (20,000 to 50,000 for implicit finite volume) and check scaling once.
- **Checkpoints**: write restart files so that a job that runs out of time can go on.
- Test with a small case in the `debug` partition before you submit a big one.

Core-hours are cores times hours. A 20 million cell RANS case on 512 cores for 10 hours uses 5,120.

## Moving data

```bash
rsync -avP results/ user@cluster.example.edu:/scratch/user/results/
scp user@cluster.example.edu:/scratch/user/run/surface.csv .
tar czf run12.tar.gz run12/
```

`rsync` copies only what changed and continues after a break. Globus is better for terabytes. Keep a program alive after you disconnect with `tmux`: `tmux new -s run`, detach with Ctrl+b then d, return with `tmux attach -t run`.

Set up keys once: `ssh-keygen -t ed25519`, then `ssh-copy-id user@host`. A `~/.ssh/config` entry saves typing.

> [!warn]
> Export-controlled work (ITAR, EAR, CUI) may only go on systems approved for it. Ask before you copy anything.

:::challenge bash Write the case list
Write a script that creates the folders `M4`, `M5` and `M6`. In each, write a file `job.txt` with the two lines `mach=<number>` and `cores=<number times 16>`. Then print each file's second line, in order.
---start
for m in 4 5 6; do
    :
done
---expect
cores=64
cores=80
cores=96
---solution
for m in 4 5 6; do
    mkdir -p "M$m"
    printf 'mach=%d\ncores=%d\n' "$m" "$((m * 16))" > "M$m/job.txt"
done
for m in 4 5 6; do
    sed -n 2p "M$m/job.txt"
done
---hint
`$((m * 16))` does arithmetic. `sed -n 2p file` prints line 2.
:::

## Check yourself

??? Submit the script `job.sh`.
~$ sbatch job.sh
! It prints the job number.

??? Write the `#SBATCH` line that asks for 4 nodes.
~ #SBATCH --nodes=4
~ #SBATCH -N 4
~ #SBATCH -N4
! It must come before the first command.

??? Write the `#SBATCH` line that sets a limit of one day and 6 hours, using the form days-hours:minutes:seconds.
~ #SBATCH --time=1-06:00:00
~ #SBATCH -t 1-06:00:00
~ #SBATCH --time=1-6:00:00
! `30:00:00` means the same.

??? Show only your own jobs in the queue.
~$ squeue -u $USER
~$ squeue --me
~$ squeue --user=$USER
! `squeue --start` guesses when they will begin.

??? Submit an array job with `job.sh` for task numbers 1 to 20, at most 5 at once, from the command line.
~$ sbatch --array=1-20%5 job.sh
! Inside, `$SLURM_ARRAY_TASK_ID` is the number.

??? Copy the folder `run` to `/scratch/user/` on the machine `hpc`, showing progress and able to continue after a break, with `rsync` and the flags `-avP`.
~$ rsync -avP run hpc:/scratch/user/
~$ rsync -avP run hpc:/scratch/user
! A slash after the source name, `run/`, would copy the contents without the folder.

??? A 12-million-cell mesh should have about 30,000 cells per core, on nodes with 64 cores. How many full nodes do you ask for? Round up.
= 7 ~ 0
! 400 cores, 6.25 nodes.
