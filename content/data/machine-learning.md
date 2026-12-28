---
title: Machine learning
blurb: Train, validate and test, regression models, a neural network from scratch, and PyTorch.
mins: 55
---
## What it is good for here

Surrogates for expensive simulations, denoising, classification of flow images, finding patterns in large data. It does **not** replace physics where you have no data.

:::lab regression

## The rule

Split the data into three parts: **train** to fit, **validation** to choose the model, **test** once, at the end. If test points influence any choice, the test means nothing.

For physical data, split by **case**: whole runs or whole airfoils. Random points from the same run leak the answer.

## Models to try first

| Model | Good for |
|---|---|
| Linear or ridge regression | baseline. Always do this |
| **Gaussian process** | < 1,000 points, smooth, gives uncertainty |
| Random forest, gradient boosting | tables of mixed features |
| Neural network | much data, images, fields |

```python run fig file=gp.py
import numpy as np
import matplotlib.pyplot as plt
# Gaussian process regression from scratch: 7 "expensive" runs
f = lambda x: np.sin(3*x) + 0.5*x
X = np.array([0.1, 0.5, 1.0, 1.6, 2.3, 2.7, 3.6]); y = f(X)
k = lambda a, b, l, s=1.5: s**2*np.exp(-0.5*(a[:, None] - b[None])**2/l**2)
def nll(l):                                              # how badly the length scale explains the data
    K = k(X, X, l) + 1e-6*np.eye(len(X)); L = np.linalg.cholesky(K)
    a = np.linalg.solve(L, y); return 0.5*a @ a + np.log(np.diag(L)).sum()
ls = np.linspace(0.2, 2, 100); l = ls[np.argmin([nll(v) for v in ls])]
x = np.linspace(0, 4.5, 200)
K = k(X, X, l) + 1e-6*np.eye(len(X)); Ks = k(x, X, l)
mean = Ks @ np.linalg.solve(K, y)
std = np.sqrt(np.maximum(1.5**2 - np.einsum("ij,ji->i", Ks, np.linalg.solve(K, Ks.T)), 0))
print(f"length scale {l:.2f}; at x = 1.3: {np.interp(1.3, x, mean):.3f} +/- {2*np.interp(1.3, x, std):.3f}, true {f(1.3):.3f}")
print(f"at x = 4.4, outside the data: {np.interp(4.4, x, mean):.2f} +/- {2*np.interp(4.4, x, std):.2f}, true {f(4.4):.2f}")
plt.plot(x, f(x), "--", label="truth"); plt.plot(x, mean, label="mean"); plt.fill_between(x, mean - 2*std, mean + 2*std, alpha=0.25)
plt.plot(X, y, "ko"); plt.legend(); plt.show()
```

Outside the data its uncertainty grows, which is why it is used in Bayesian optimization. But look at $x=4.4$: the truth is outside even that wide band. No model knows what it has never seen.

## A neural network, from scratch

$$z=\tanh(xW_1+b_1),\qquad\hat y=zW_2+b_2$$

Backpropagation is the chain rule from the loss back to the weights: the same reverse mode as an adjoint.

```python run file=net.py
import numpy as np
rng = np.random.default_rng(0)
x = rng.uniform(-1, 1, (400, 2)); y = np.sin(3*x[:, :1])*x[:, 1:] + 0.02*rng.normal(size=(400, 1))
tr, va = slice(0, 300), slice(300, 400)
n = 32
P = [rng.normal(0, 1/np.sqrt(2), (2, n)), np.zeros(n), rng.normal(0, 1/np.sqrt(n), (n, 1)), np.zeros(1)]
def forward(P, x):
    z = np.tanh(x @ P[0] + P[1]); return z, z @ P[2] + P[3]
def grads(P, x, y):
    z, yh = forward(P, x)
    d = 2*(yh - y)/len(x)                          # dloss / dyh
    dz = d @ P[2].T*(1 - z**2)
    return [x.T @ dz, dz.sum(0), z.T @ d, d.sum(0)]
# check one derivative against a finite difference before training
g = grads(P, x, y); loss = lambda: np.mean((forward(P, x)[1] - y)**2)
P[0][1, 3] += 1e-6; a = loss(); P[0][1, 3] -= 2e-6; b = loss(); P[0][1, 3] += 1e-6
print(f"gradient check: {g[0][1, 3]:.8f} against {(a - b)/2e-6:.8f}")
m = [0*p for p in P]; v = [0*p for p in P]
for step in range(1, 3001):                        # Adam
    for i, gi in enumerate(grads(P, x[tr], y[tr])):
        m[i] = 0.9*m[i] + 0.1*gi; v[i] = 0.999*v[i] + 0.001*gi**2
        P[i] = P[i] - 0.01*m[i]/(1 - 0.9**step)/(np.sqrt(v[i]/(1 - 0.999**step)) + 1e-8)
    if step in (1, 100, 1000, 3000):
        e = [np.sqrt(np.mean((forward(P, x[s])[1] - y[s])**2)) for s in (tr, va)]
        print(f"step {step:4d}  RMS error: train {e[0]:.4f}, validation {e[1]:.4f}")
```

The noise is 0.02, so no model can do better than that on new data.

## The same in PyTorch

```bash
pip install torch
```

```python file=net_torch.py
import torch
from torch import nn
torch.manual_seed(0)
x = 2*torch.rand(400, 2) - 1
y = torch.sin(3*x[:, :1])*x[:, 1:] + 0.02*torch.randn(400, 1)
x_train, y_train, x_val, y_val = x[:300], y[:300], x[300:], y[300:]
net = nn.Sequential(nn.Linear(2, 32), nn.Tanh(), nn.Linear(32, 1))
opt = torch.optim.Adam(net.parameters(), lr=0.01)
for step in range(3000):
    opt.zero_grad()
    loss = nn.functional.mse_loss(net(x_train), y_train)
    loss.backward()
    opt.step()
net.eval()
with torch.no_grad():
    print(f"train RMS {loss.sqrt():.4f}")
    print(f"validation RMS {nn.functional.mse_loss(net(x_val), y_val).sqrt():.4f}")
```

It printed, with version 2.16 on a CPU:

```text
train RMS 0.0220
validation RMS 0.0203
```

That is the size of the noise, as with the network written by hand. The five lines in the loop are the core of nearly all training code. Learn them by heart.

> [!check]
> Run it: the numbers may differ slightly in another version. Then delete `opt.zero_grad()` and see the training go wrong. [PyTorch's optimization tutorial](https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html) explains each line.

`scikit-learn` covers everything smaller: `make_pipeline(StandardScaler(), Ridge()).fit(X, y)`.

## Good habits

1. Scale inputs and outputs to mean 0, standard deviation 1, with numbers from the **training** set.
2. Use dimensionless inputs: $Re$, $M$, $T_w/T_e$.
3. Beat a simple baseline first.
4. Watch validation loss, and stop when it rises.
5. Fix seeds and repeat with several.
6. Say where the training data ends.

:::challenge python Standardize without leaking
Write `standardize(train, test)`: scale both arrays (n, features) with mean and standard deviation of `train` only. Return the two arrays. Features with zero deviation are only shifted.
---start
import numpy as np

def standardize(train, test):
    ...
---test
a, b = standardize(np.array([[0., 5], [2, 5]]), np.array([[4., 6]]))
assert np.allclose(a, [[-1, 0], [1, 0]]) and np.allclose(b, [[3, 1]]), (a, b)
print("no leak")
---solution
import numpy as np

def standardize(train, test):
    m, s = train.mean(0), train.std(0)
    s = np.where(s == 0, 1, s)
    return (train - m)/s, (test - m)/s
:::

## Check yourself

??? A layer maps 20 inputs to 50 outputs with bias. How many parameters does it have?
= 1050 ~ 0
! $20\cdot50+50$.

??? In PyTorch, which call computes the gradients of `loss`?
~ loss.backward()
! Then `opt.step()` changes the weights.

??? In PyTorch, write the line that clears old gradients of the optimizer `opt`.
~ opt.zero_grad()
! Gradients add up otherwise.

??? With scikit-learn, split `X`, `y` into 80% training and 20% test data. Write the line with outputs `Xa, Xb, ya, yb`.
~ Xa, Xb, ya, yb = train_test_split(X, y, test_size=0.2)
~ Xa, Xb, ya, yb = train_test_split(X, y, test_size=.2)
~ Xa, Xb, ya, yb = train_test_split(X, y, train_size=0.8)
! Use `GroupShuffleSplit` when points come from the same run.

??? Training loss falls, validation loss rises. What is this called, and name one remedy.
& Overfitting: the model learns noise and details of the training set. Remedies: more data, a smaller model, regularization (weight decay, dropout), early stopping, or data augmentation.
+ Overfitting
+ One valid remedy

??? A model predicts heating with 2% error on random test points, but 40% on a new Mach number. Explain.
& Random test points came from the same runs as the training data, so they test interpolation, and information leaked. The new Mach number asks for extrapolation, for which nothing in the data constrains the network. Split by run or condition, use dimensionless physics-based features, and state the valid range.
+ Random split leaks: interpolation only
+ Extrapolation to a new condition
+ Split by case
