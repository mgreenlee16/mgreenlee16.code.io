---
title: Shell scripts and automation
blurb: Turn a list of commands into a script that runs a parameter sweep, checks for failure and collects the results.
mins: 35
---
## A script that fails loudly

```bash run
cat > hello.sh <<'END'
#!/usr/bin/env bash
set -euo pipefail

name=${1:-world}
echo "Hello, $name"
END
chmod +x hello.sh
./hello.sh
./hello.sh Purdue
```

- The first line, the **shebang**, says which program runs the script.
- `set -e` stops at the first failing command, `-u` stops when a variable is not set, and `pipefail` notices failures inside a pipe. Start every script with this line.
- `$1`, `$2` are the arguments, `$#` is how many, `"$@"` is all of them, and `${1:-world}` gives a default.

## Loops, tests and functions

```bash run
for M in 4 6 8; do
    if (( M >= 5 )); then
        kind=hypersonic
    else
        kind=supersonic
    fi
    echo "Mach $M is $kind"
done

i=0
while [ $i -lt 3 ]; do
    i=$((i + 1))
done
echo "i = $i"

half() { awk -v x="$1" 'BEGIN { print x / 2 }'; }
half 7
```

| Test | True when |
|---|---|
| `[ -f file ]`, `[ -d dir ]` | the file, or folder, exists |
| `[ -z "$x" ]` | `x` is empty |
| `[ "$a" = "$b" ]` | the text is equal |
| `[ "$a" -lt "$b" ]` | integer less than (`-eq -ne -le -gt -ge`) |
| `(( a < b ))` | integer arithmetic |
| `[[ $f == *.csv ]]` | pattern match, only in bash |

The spaces inside `[ ... ]` are required. Bash has integers only, so use `awk`, `bc` or Python for decimals.

## A parameter sweep

This is the pattern to copy: one template, one folder for each case, and a table at the end.

```bash run
cat > template.cfg <<'END'
MACH_NUMBER= @MACH@
AOA= @AOA@
END

for mach in 4 6; do
    for aoa in 0 2; do
        dir=run_M${mach}_A${aoa}
        mkdir -p "$dir"
        sed -e "s/@MACH@/$mach/" -e "s/@AOA@/$aoa/" template.cfg > "$dir/case.cfg"
        # (cd "$dir" && SU2_CFD case.cfg > log)   # the real solver goes here
        echo "drag 0.0${mach}${aoa}" > "$dir/log"
    done
done

echo "mach,aoa,cd" > results.csv
for dir in run_*; do
    m=${dir#run_M}; m=${m%_A*}
    a=${dir##*_A}
    echo "$m,$a,$(awk '/drag/ {print $2}' "$dir/log")" >> results.csv
done
cat results.csv
```

`${var#pattern}` removes from the front and `${var%pattern}` from the end. A name like `cone.su2` gives `${f%.su2}` = `cone`.

> [!tip]
> `( cd dir && command )` in round brackets runs in a subshell, so the script stays where it was.

## Many runs at once

```bash
# eight cases at a time
ls -d run_* | xargs -P 8 -I{} sh -c 'cd {} && SU2_CFD case.cfg > log 2>&1'
```

On a cluster use a Slurm job array instead. See [Clusters](@hpc/clusters).

## Regular expressions

`grep -E`, `sed -E`, Python's `re` and MATLAB's `regexp` share this small language:

| Pattern | Matches |
|---|---|
| `.` | any character |
| `^`, `$` | start, end of the line |
| `[0-9]+` | one or more digits |
| `a*`, `a?` | zero or more, zero or one |
| `(cat\|dog)` | either |
| `\.` | a real dot |
| `[^,]*` | everything up to a comma |

```bash run
echo "Cd = 1.25e-02 (converged)" | grep -oE "[-+]?[0-9]+\.?[0-9]*([eE][-+]?[0-9]+)?"
```

## Beyond 50 lines

When a script needs arrays, decimals or real error handling, write it in Python. `subprocess.run(["SU2_CFD", "case.cfg"], check=True)` starts a program and raises an error if it fails. `make`, Snakemake and `just` rerun only the steps whose inputs changed. Run `shellcheck script.sh` to find quoting mistakes. `cron` runs a script on a schedule.

:::challenge bash Collect the residuals
The files `a.log` and `b.log` hold solver output. Print one line for each file, in the form `a 0.002`: the name without `.log`, a space, then the last number on the **last** line that contains `residual`.
---start
printf 'residual = 0.5\nresidual = 0.002\ndone\n' > a.log
printf 'residual = 0.9\nresidual = 0.07\n' > b.log
# your loop here
---expect
a 0.002
b 0.07
---solution
printf 'residual = 0.5\nresidual = 0.002\ndone\n' > a.log
printf 'residual = 0.9\nresidual = 0.07\n' > b.log
for f in *.log; do
    echo "${f%.log} $(grep residual "$f" | tail -n 1 | awk '{print $NF}')"
done
---hint
`${f%.log}` drops the ending. `$( ... )` puts a command's output into the line.
:::

## Check yourself

??? Write the line, near the top of a bash script, that stops on errors, on unset variables and on failures inside pipes.
~$ set -euo pipefail
! Without it a script carries on after a failed step and gives results from old files.

??? Write the first line of a `for` loop, including `; do`, that sets `f` to each file ending in `.su2`.
~$ for f in *.su2; do
! Quote `"$f"` inside the loop in case a name has a space.

??? `f=cone_fine.su2`. Write the expansion, in double quotes, that gives `cone_fine`.
~$ "${f%.su2}"
~$ "${f%.*}"
! `%` removes the shortest match from the end.

??? Write the test, with single square brackets, that is true when the folder `0.orig` exists.
~$ [ -d 0.orig ]
~$ [ -d "0.orig" ]
! `-f` tests for a regular file, `-e` for anything.

??? In a script, what does `"$@"` stand for?
- The number of arguments
* All arguments, each kept as its own word
- The name of the script
! The count is `$#` and the script's name is `$0`.
