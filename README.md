# Learn Code

Lessons, labs and written practice in programming, CFD, FEA and GNC, for an aerospace engineer who works on aerodynamics and hypersonics. A static site: open `index.html`, or publish the folder with GitHub Pages.

| Part | What is in it |
|---|---|
| Lessons | 144 lessons in 18 tracks: tools, C, C++, Python, MATLAB, Fortran, Julia, Rust and others, parallel computing, numerics, CFD, OpenFOAM, SU2, Ansys, hypersonics, FEA, GNC and Simulink, design tools, data, professional practice |
| Labs | 37 interactive models, from a shock tube and a boundary-layer solver to a block-diagram simulator, a terminal and OpenFOAM, SU2 and Slurm file builders |
| Questions | 970, of which about 90% are free response: exact syntax, commands, numbers and explanations. More with fresh numbers are generated |
| Exercises | 104 coding tasks with checks |
| Reference | flashcards, the same tasks in seven languages, a tool atlas, study plans, a playground |

## Running code

Python runs in the page with Pyodide, loaded from cdn.jsdelivr.net. C, C++, Fortran, Julia and Rust are sent to godbolt.org when the reader presses Run. MATLAB code is sent to sagecell.sagemath.org, which runs it in GNU Octave. Code with plots or the control package opens in octave-online.net instead. The Open in menu passes code to OnlineGDB, Compiler Explorer, Octave Online and MATLAB Online. Progress is kept in the browser only.

## Folders

- `content/<track>/<lesson>.md`: the lessons. `content/extra/`: comparison, drills, plans, about. `content/cards.js`, `content/atlas.js`: data.
- `content/outputs.json`: recorded output of every example. `assets/figs/`: recorded plots.
- `src/`: tracks, labs, page templates and the lesson parser. `scripts/`: build and record.
- `assets/js/`: site code. `num.js` holds the numerics of the labs.
- `src/groups.js`: the menus of the top bar and the groups of tracks. `content/langs.js`: facts and topics per language. `content/syntax/`: one whole program per language, cut into the syntax sheet.
- `learn/`, `labs/`, `lang/`, `*.html` and `assets/js/data-*.js` are **built**. Do not edit them by hand.

## Commands

```bash
npm install          # only to rebuild the editor bundle or fonts
npm run build        # writes all pages
npm run record c/    # runs the code of one track and stores the output (needs its compilers)
npm test             # questions, links, engines
node tests/syntax.js   # runs the seven programs behind the syntax sheet
PYODIDE=/path node tests/live.js godbolt   # presses every Run and Check button against the real services (also: matlab, python)
npm run browser      # every page in Chromium at two sizes (needs Playwright)
```

`tests/python.js` runs all Python code in the browser's Python. See the comment at its top.

An exercise can also have a `---need` part: lines of `pattern || message` that the source must match. A leading `!` means that it must not match.

## Writing a lesson

Add the slug to `src/tracks.js` and create `content/<track>/<slug>.md`:

````markdown
---
title: Pointers
blurb: One sentence for lists and search.
mins: 30
---
Text with $math$, a [link](@c/functions) and callouts:

> [!warn] Read this first.

```c run
int main(void) { return 0; }
```

:::lab sod {"flux": "hllc"}

??? Write the address of `x`.
~ &x
! `&` gives the address.
````

- Code fence flags: `run` records the output and shows a Run button, `check` only records it. Also `args=`, `file=`, `mpi=4`, `exit=1`, `fails`, `quiet`, `fig`.
- Questions start with `???` and end at a blank line. Typed code: `~ answer`, one line for each accepted version. Shell command: `~$ command`. Number: `= 3.14 ~ 1% unit`. Written: `& model answer` and at least two `+ point` lines. Multiple choice: `- wrong`, `* right`. `! ` starts the explanation.
- Exercise: `:::challenge python Title`, the task, then `---start`, `---test` or `---expect`, `---solution`, `---hint`, and `:::`.

After a change: `npm run record <track>/`, `npm run build`, `npm test`.

## Licenses

See `LICENSE` for this site. KaTeX and CodeMirror are MIT. The fonts are under the SIL Open Font License.
