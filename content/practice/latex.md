---
title: LaTeX and technical writing
blurb: Papers, equations, references, Beamer, and sentences that engineers want to read.
mins: 35
---
## A paper

```latex file=paper.tex
\documentclass[11pt]{article}
\usepackage[margin=1in]{geometry}
\usepackage{amsmath,siunitx,graphicx,booktabs}
\usepackage[hidelinks]{hyperref}
\usepackage[capitalise]{cleveref}
\title{Wall-Temperature Effects on Second-Mode Growth}
\author{A. Student}
\begin{document}
\maketitle
\begin{abstract}
One paragraph: problem, method, main number, meaning.
\end{abstract}
\section{Method}\label{sec:method}
The amplification factor is
\begin{equation}
  N(f, x) = \int_{x_0}^{x} -\alpha_i(f, x')\,\mathrm{d}x'.
  \label{eq:N}
\end{equation}
Conditions are $M = 6$ and $T_0 = \SI{430}{K}$ (\cref{tab:cond}).
\begin{table}[htb]
  \centering
  \caption{Freestream conditions.}\label{tab:cond}
  \begin{tabular}{lS[table-format=3.1]}
    \toprule
    Quantity & {Value} \\
    \midrule
    $T_\infty$ (\si{K}) & 52.4 \\
    \bottomrule
  \end{tabular}
\end{table}
\begin{figure}[htb]
  \centering
  \includegraphics[width=0.6\linewidth]{figs/nfactor.pdf}
  \caption{$N$ factors at $x = \SI{0.3}{m}$. Lines: PSE. Symbols: measurement.}
  \label{fig:N}
\end{figure}
Growth follows \cref{eq:N} \cite{Mack1984}.
\bibliographystyle{plain}
\bibliography{refs}
\end{document}
```

```bash
latexmk -pdf paper.tex        # runs LaTeX and BibTeX as often as needed
```

**Overleaf** runs it in the browser. AIAA and most journals offer a template: start from it.

## Math you use daily

| Write | To get |
|---|---|
| `\frac{\partial u}{\partial t}` | $\frac{\partial u}{\partial t}$ |
| `\nabla \cdot \mathbf{u}` | $\nabla\cdot\mathbf u$ |
| `\overline{u'v'}` | $\overline{u'v'}$ |
| `\left( \frac{a}{b} \right)` | $\left(\frac ab\right)$ |
| `\begin{bmatrix} a & b \\ c & d \end{bmatrix}` | $\begin{bmatrix}a&b\\c&d\end{bmatrix}$ |
| `\begin{align} a &= b \\ c &= d \end{align}` | aligned equations |
| `Re_\infty`, `C_{p,\mathrm{max}}` | $Re_\infty$, $C_{p,\mathrm{max}}$ |

## References

Keep one `.bib` file. **Zotero** with Better BibTeX fills it for you.

```latex file=refs.bib
@article{Malik1990,
  author  = {Malik, M. R.},
  title   = {Numerical Methods for Hypersonic Boundary Layer Stability},
  journal = {Journal of Computational Physics},
  volume  = {86}, number = {2}, pages = {376--413}, year = {1990}
}
```

Check every entry against the paper itself. Generated citations, from any tool, are often wrong.

## Writing

1. **Result first.** "Cooling the wall from 0.8 to 0.3 of recovery temperature raised the peak frequency by 15%", not "The effect of wall cooling was investigated".
2. One idea in each paragraph, stated in its first sentence.
3. Figures tell the story. Make them first, then write around them.
4. Captions that can be understood alone.
5. Numbers with units and uncertainty.
6. Say what did not work and what you did not check.
7. Past tense for what you did, present for what is true.

Structure of a report: summary, introduction (gap and aim), method, verification, results, discussion, conclusion.

**Slides** (Beamer or PowerPoint): one message per slide as its title, large fonts, one figure.

## Check yourself

??? Write LaTeX for $\frac{\partial \rho}{\partial t}$.
~ \frac{\partial \rho}{\partial t}
~ \frac{\partial\rho}{\partial t}
! `\dfrac` gives the large form in text.

??? Write the LaTeX command that refers to the equation labeled `eq:N`, using cleveref.
~ \cref{eq:N}
~ \Cref{eq:N}
! It writes "Eq. (1)" by itself.

??? Write the shell command that builds `thesis.tex` into a PDF with latexmk.
~$ latexmk -pdf thesis.tex
~$ latexmk -pdf thesis
! `latexmk -c` cleans up.

??? Write LaTeX for $\overline{u'v'}$.
~ \overline{u'v'}
~ \overline{u' v'}
! `\bar` is only wide enough for one letter.

??? Rewrite: "An investigation of grid convergence was performed and it was found that results were good."
& For example: "Halving the grid spacing changed the peak heat flux by 1.2%, so the fine grid is used below." It states what was done, gives the number, and says what follows from it.
+ Active and direct
+ Gives a specific number
+ States the consequence
