---
title: The Linux shell
blurb: Move around, search logs, chain commands and control jobs. Every open-source solver and every cluster is driven from here.
mins: 45
---
## Why the shell

OpenFOAM, SU2, Eilmer and every cluster are driven by typing commands. The program that reads them is the **shell**, usually `bash`. On Windows, install WSL (Windows Subsystem for Linux) to get a real Ubuntu shell. On a Mac, Terminal runs `zsh`, which behaves almost the same.

A command has a name, then options, then arguments, separated by spaces:

```bash
ls -l results
```

`ls` is the program, `-l` is an option (long listing) and `results` is what it acts on. A path that starts with `/` is **absolute**. Anything else is **relative** to the folder you are in.

| Path | Meaning |
|---|---|
| `.` | this folder |
| `..` | the folder above |
| `~` | your home folder |
| `/` | the top of the file system |

## Files and folders

```bash run
mkdir -p case/system case/0
cd case
echo "endTime 200;" > system/controlDict
echo "U inf 100" > 0/U
cp -r 0 0.orig
ls
cat system/controlDict
mv system/controlDict system/controlDict.old
ls system
pwd | sed 's|.*/||'
```

| Command | What it does |
|---|---|
| `pwd` | print the current folder |
| `ls -lah` | list everything, with sizes a human can read |
| `cd folder`, `cd ..`, `cd -` | go in, go up, go back to the last place |
| `mkdir -p a/b/c` | make folders, including missing parents |
| `cp file new`, `cp -r dir new` | copy a file, copy a folder |
| `mv old new` | move or rename |
| `rm file`, `rm -r dir` | delete. There is no trash can |
| `less file` | page through a file: `/word` searches, `q` quits |
| `du -sh *` | how big each item is |
| `df -h` | how full the disk is |

> [!warn]
> `rm -r` does not ask and cannot be undone. Run `ls` with the same pattern first, and never put a space inside a path: `rm -r results /old` deletes two things, and the second one is an absolute path.

## Searching text

Solver logs are long text files. These four commands read them:

```bash run
cat > log.txt <<'END'
Time = 1
Solving for Ux, Initial residual = 0.51
Solving for p, Initial residual = 0.92
Time = 2
Solving for Ux, Initial residual = 0.11
Solving for p, Initial residual = 0.35
END
grep "for p" log.txt
echo "--- count"
grep -c "Time" log.txt
echo "--- last residual"
grep "for p" log.txt | tail -n 1 | awk '{print $NF}'
```

- `grep pattern file` prints the matching lines. Add `-i` to ignore case, `-n` for line numbers, `-v` for lines that do *not* match, `-r` to search a folder, `-A 3` to show 3 lines after.
- `head -n 5` and `tail -n 5` print the start and end. `tail -f log` keeps printing as the file grows, which is how you watch a run.
- `awk '{print $2}'` prints the second column. `$NF` is the last one.
- `sed 's/old/new/g' file` replaces text. With `-i` it changes the file itself.

## Pipes and redirection

A **pipe** `|` sends the output of one program into the next. A **redirect** sends it to a file.

| Syntax | Effect |
|---|---|
| `cmd > file` | write output to file, replacing it |
| `cmd >> file` | add to the end |
| `cmd 2> err` | write only the errors |
| `cmd > log 2>&1` | write both to `log` |
| `cmd1 && cmd2` | run the second only if the first worked |
| `cmd \| tee log` | show it and save it |

```bash run
printf "alpha,cl\n4,0.44\n0,0.01\n8,0.86\n" > polar.csv
tail -n +2 polar.csv | sort -t, -k1 -n | cut -d, -f2 > cl.txt
cat cl.txt
wc -l < cl.txt
```

## Wildcards, variables and quotes

`*` matches anything, `?` one character. The *shell* expands them before the program starts. Variables are set with no spaces around `=` and read with a dollar sign.

```bash run
touch a1.dat a2.dat b1.dat
echo a*.dat
MACH=6
echo "Mach $MACH"
echo 'Mach $MACH'
N=$(ls *.dat | wc -l)
echo "there are $N files"
```

Double quotes keep spaces together and still expand variables. Single quotes keep everything literal. Quote `"$file"` whenever a name may contain a space.

## Running programs and jobs

The shell looks for programs in the folders listed in `PATH`. A program in the current folder needs `./` in front: `./Allrun`. It must also be executable: `chmod +x Allrun`.

| Keys or command | Effect |
|---|---|
| Ctrl+C | stop the running program |
| Ctrl+Z, then `bg` | pause it, then continue in the background |
| `cmd &` | start in the background |
| `jobs`, `kill %1` | list and stop background jobs |
| `ps aux \| grep SU2`, `kill PID` | find and stop any process |
| `nohup cmd > log 2>&1 &` | keep running after you log out |
| `top` or `htop` | what is using the CPU |
| Tab, up arrow, Ctrl+R | complete a name, repeat, search history |

Settings you want in every session go in `~/.bashrc`, for example `source /opt/openfoam/etc/bashrc` or `alias ll='ls -lah'`. Run `source ~/.bashrc` to load changes.

## Remote machines

```bash
ssh user@cluster.example.edu
scp cone.su2 user@cluster.example.edu:runs/
rsync -av --progress user@cluster.example.edu:runs/cone/ ./cone/
```

`rsync` copies only what changed, so it can resume a broken transfer. Use `tmux` on the remote machine: it keeps your session alive if the connection drops. `tmux` starts it, Ctrl+B then D leaves it running, and `tmux attach` returns.

:::lab shell {"g":"files"}

## Check yourself

??? Write the command that shows the last 20 lines of `log.simpleFoam` and keeps following it as it grows.
~$ tail -n 20 -f log.simpleFoam
~$ tail -f -n 20 log.simpleFoam
~$ tail -20f log.simpleFoam
~$ tail -fn 20 log.simpleFoam
~$ tail -fn20 log.simpleFoam
! `-f` means follow. Press Ctrl+C to stop following; the solver keeps running.

??? Write one command that prints how many lines of `log.txt` contain the word `FATAL`.
~$ grep -c FATAL log.txt
~$ grep -c "FATAL" log.txt
~$ grep FATAL log.txt | wc -l
~$ grep "FATAL" log.txt | wc -l
! `-c` counts matching lines, so there is no need to look at them.

??? Run `./solver` so that both its normal output and its errors go to `run.log`.
~$ ./solver > run.log 2>&1
~$ ./solver &> run.log
~$ ./solver >run.log 2>&1
! `2>&1` sends errors (stream 2) to wherever normal output (stream 1) goes. It must come after the redirect to the file.

??? Copy the folder `0` to `0.orig`.
~$ cp -r 0 0.orig
~$ cp -R 0 0.orig
~$ cp -a 0 0.orig
! Without `-r`, `cp` refuses to copy a folder.

??? Print the second column of a space-separated file `forces.dat` with `awk`.
~$ awk '{print $2}' forces.dat
~$ awk '{ print $2 }' forces.dat
! awk splits each line on spaces; the columns are numbered from 1 and `$0` is the whole line.

??? You type `Allrun` in a case folder and get "command not found", though the file is there. What are the two likely reasons and fixes?
& The current folder is not in `PATH`, so it must be started as `./Allrun`. It may also lack execute permission, which gives "Permission denied" and is fixed with `chmod +x Allrun`.
+ The shell only searches the folders in PATH, so you need `./Allrun`
+ The file must be executable: `chmod +x Allrun`
