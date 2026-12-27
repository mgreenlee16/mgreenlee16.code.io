---
title: Git and GitHub
blurb: Save every working version, try ideas on branches, and share code without emailing zip files.
mins: 40
---
## What Git gives you

Git records snapshots of a folder, called **commits**. You can go back to any of them, compare them, and keep several lines of work, called **branches**, at once. GitHub is a website that stores a copy and adds pull requests, issues and automatic tests.

Three places matter:

1. The **working folder**: your files as they are now.
2. The **staging area**: what will go into the next commit.
3. The **repository**: every commit so far, in the hidden `.git` folder.

## First repository

```bash run
git init -q -b main demo && cd demo
git config user.name "Student" && git config user.email "student@example.com"
echo "MACH= 6.0" > cone.cfg
git status --short
git add cone.cfg
git commit -q -m "Add cone case at Mach 6"
echo "CFL_NUMBER= 2" >> cone.cfg
git diff | tail -n 3
git commit -q -am "Start with a small CFL number"
git log --format="%s"
```

Set your real name and email once with `git config --global user.name "..."`.

| Command | What it does |
|---|---|
| `git status` | what changed, what is staged |
| `git add file` | stage a file. `git add -p` stages piece by piece |
| `git commit -m "message"` | save the staged snapshot |
| `git diff` | changes not yet staged. `--staged` shows the staged ones |
| `git log --oneline --graph` | history on one line each |
| `git show abc123` | what one commit changed |
| `git blame file` | who last changed each line, and in which commit |

Write messages that say what the commit does: "Fix heat flux sign at isothermal walls", not "update".

## Branches and merging

```bash run
git init -q -b main demo && cd demo
git config user.name S && git config user.email s@example.com
echo "cells 40" > mesh.txt && git add . && git commit -q -m "Coarse mesh"
git switch -q -c finer-mesh
echo "cells 80" > mesh.txt && git commit -q -am "Refine mesh"
git switch -q main
cat mesh.txt
git merge -q finer-mesh
cat mesh.txt
git branch
```

A branch is a movable label on a commit, so making one costs nothing. Work on a branch, merge when it is good.

If both branches changed the same lines, the merge stops with a **conflict** and marks the file:

```text
<<<<<<< HEAD
cells 60
=======
cells 80
>>>>>>> finer-mesh
```

Edit the file to what it should be, delete the three marker lines, then `git add mesh.txt` and `git commit`. To give up instead, run `git merge --abort`.

## Undoing things

| Situation | Command |
|---|---|
| Throw away edits to a file | `git restore file` |
| Unstage a file, keep the edits | `git restore --staged file` |
| Fix the last commit (not yet pushed) | `git commit --amend` |
| Undo a pushed commit safely | `git revert abc123` |
| Put edits aside for a moment | `git stash`, later `git stash pop` |
| Look at an old version | `git switch --detach abc123` |
| Find a lost commit | `git reflog` |
| Find the commit that broke something | `git bisect` |

> [!warn]
> `git reset --hard` and `git restore` destroy uncommitted work. Commit first: almost anything committed can be recovered with `git reflog`.

## GitHub

```bash
git clone https://github.com/su2code/SU2.git
git remote -v
git switch -c my-fix
git push -u origin my-fix
git pull
```

`clone` copies a repository, `push` uploads your commits, `pull` downloads and merges. To suggest a change to a project you do not own: **fork** it, push a branch to your fork, and open a **pull request**.

## Git for simulation work

- Commit inputs, scripts and small results. Do not commit meshes, restart files or volume solutions.
- Put patterns for those in `.gitignore`: `*.vtu`, `restart*.dat`, `log.*`, `processor*/`, `[1-9]*/`.
- Never commit passwords, keys, or anything export controlled or proprietary. Deleting a file later does not remove it from the history.
- Tag the exact code behind a paper: `git tag -a v1.0 -m "Code for the AIAA paper"`.
- Large files that must travel with the repository can use Git LFS; published data belongs in an archive with a DOI, such as Zenodo or Purdue's PURR.

:::lab shell {"g":"git"}

## Check yourself

??? Stage every changed file that Git already tracks and commit with the message `Fix inlet`, in one command.
~$ git commit -am "Fix inlet"
~$ git commit -a -m "Fix inlet"
! `-a` stages tracked files only. New files still need `git add`.

??? Create a branch named `sa-model` and switch to it.
~$ git switch -c sa-model
~$ git checkout -b sa-model
! Both work. `git switch` is newer and does only this job.

??? You edited `case.cfg` but want the last committed version back.
~$ git restore case.cfg
~$ git checkout -- case.cfg
~$ git checkout case.cfg
! The edits are gone for good, so check `git diff` first.

??? Upload the branch `finer-mesh` to the remote `origin` for the first time, so that later a plain `git push` works.
~$ git push -u origin finer-mesh
~$ git push --set-upstream origin finer-mesh
! `-u` links your branch to the remote one.

??? You pushed a bad commit `a1b2c3d` that teammates already pulled. Which command undoes it without rewriting history?
~$ git revert a1b2c3d
! `revert` adds a new commit that does the opposite. Rewriting shared history would break everyone else's copy.

??? Which files belong in the repository of a CFD study? Choose every correct answer.
* The SU2 config file
- A 4 GB restart file
* The script that makes the plots
* The mesh generation script
- Log files
! Keep what is small and needed to reproduce the result. Generated files can be made again.
