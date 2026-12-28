---
title: Signals and spectra
blurb: Sampling, windows, Welch's method, coherence and filters, for wind-tunnel sensors.
mins: 45
---
## Sampling

- Sample above **twice** the highest frequency present (Nyquist). In practice 2.5 to 10 times.
- An analog **anti-alias filter** comes before the converter. After sampling, aliased energy cannot be removed.
- Frequency resolution $\Delta f=f_s/N=1/T$: longer record, finer lines.

A second-mode wave at 300 kHz needs $f_s\ge1$ MHz, better 2 to 5 MHz, and a sensor that responds that fast (PCB 132: 11 kHz to about 1 MHz).

## Power spectral density

Units: Pa²/Hz. The area under it is the variance. The raw FFT of a random signal never gets smoother with longer records. **Welch's method** cuts the record into windows and averages:

$$\text{random error}\approx\frac1{\sqrt{n_{avg}}}$$

:::lab psd

```python run fig file=psd.py
import numpy as np
import matplotlib.pyplot as plt
from scipy import signal
fs, T = 2e6, 0.05
rng = np.random.default_rng(7)
t = np.arange(int(fs*T))/fs
# a made-up sensor signal: broadband noise plus wave packets near 270 kHz
sos = signal.butter(2, [240e3, 300e3], "bandpass", fs=fs, output="sos")
packets = signal.sosfilt(sos, rng.normal(size=t.size))*3
p = rng.normal(0, 10, t.size) + 12*packets
f, P = signal.welch(p, fs, window="hann", nperseg=2048, noverlap=1024)
print(f"resolution {f[1]/1e3:.2f} kHz, averages {2*t.size//2048 - 1}")
print(f"variance {p.var():.1f}, area under the PSD {np.trapezoid(P, f):.1f} Pa^2")
band = (f > 150e3) & (f < 450e3)
print(f"peak at {f[band][P[band].argmax()]/1e3:.0f} kHz")
near = (f > 220e3) & (f < 320e3); floor = np.median(P[(f > 500e3) & (f < 900e3)])
print(f"RMS of the waves {np.sqrt(np.trapezoid(P[near] - floor, f[near])):.1f} Pa")
for n, c in ((256, "C1"), (2048, "C0")):
    ff, PP = signal.welch(p, fs, nperseg=n); plt.semilogy(ff/1e3, PP, c, label=f"segments of {n}")
plt.xlabel("kHz"); plt.ylabel("Pa$^2$/Hz"); plt.legend(); plt.show()
```

| Choice | More | Less |
|---|---|---|
| Segment length | finer frequency, noisier | smoother, peaks smeared |
| Overlap 50% (Hann) | more averages | wasted data |

**Windows**: Hann for general use, flat top for amplitudes of tones, none for transients that fit in the record.

In MATLAB: `[P, f] = pwelch(p, hann(2048), 1024, 2048, fs);`.

## Two sensors

```python run
import numpy as np
from scipy import signal
fs = 1e6; rng = np.random.default_rng(1); n = 200000
sos = signal.butter(4, [100e3, 200e3], "bandpass", fs=fs, output="sos")
s = signal.sosfilt(sos, rng.normal(size=n))
delay = 12                                                      # samples the wave needs from A to B
a = s + 0.3*rng.normal(size=n); b = np.roll(s, delay) + 0.3*rng.normal(size=n)
f, C = signal.coherence(a, b, fs, nperseg=1024)
f, X = signal.csd(a, b, fs, nperseg=1024)
use = (f > 110e3) & (f < 190e3)
slope = np.polyfit(f[use], np.unwrap(np.angle(X[use])), 1)[0]
tau = -slope/(2*np.pi)
print(f"coherence in the band {C[use].mean():.2f}, outside {C[f > 300e3].mean():.3f}")
print(f"delay {tau*1e6:.2f} us, wave speed for 10 mm spacing {0.010/tau:.0f} m/s")
```

**Coherence** tells how much of B is linearly related to A. The **phase slope** of the cross spectrum gives the delay and from it the phase speed.

Beyond stationary signals: spectrogram, wavelets (`cwt`), **bispectrum** (nonlinear interactions), **POD** and **SPOD** for image series.

## Filters

`sosfiltfilt` runs forward and backward: no phase shift, for offline analysis only. Always use second-order sections (`output="sos"`), since high-order `b, a` forms lose accuracy.

:::challenge python Band RMS
Write `band_rms(x, fs, f1, f2)`: the RMS of the part of `x` between `f1` and `f2` (inclusive) from the FFT, by Parseval's theorem, without a window. Remove the mean first.
---start
import numpy as np

def band_rms(x, fs, f1, f2):
    ...
---test
fs = 1000; t = np.arange(1000)/fs
x = 5 + 2*np.sin(2*np.pi*50*t) + 1*np.sin(2*np.pi*200*t)
assert abs(band_rms(x, fs, 40, 60) - 2/2**.5) < 1e-9
assert abs(band_rms(x, fs, 150, 250) - 1/2**.5) < 1e-9
print("RMS in both bands is right")
---solution
import numpy as np

def band_rms(x, fs, f1, f2):
    x = x - x.mean()
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1/fs)
    P = 2*np.abs(X)**2/len(x)**2
    P[0] /= 2
    if len(x) % 2 == 0:
        P[-1] /= 2
    return np.sqrt(P[(f >= f1) & (f <= f2)].sum())
:::

## Check yourself

??? $f_s=5$ MHz, segments of 4096 samples. What is the frequency resolution in kHz?
= 1.22 ~ 1% kHz
! $f_s/N$.

??? You average 100 independent segments. What is the random error of the PSD in percent?
= 10 ~ 0 %
! It does not depend on the segment length.

??? In SciPy, write the call for a PSD of `p` at rate `fs` with a segment length of 8192, returning `f, P`.
~ f, P = signal.welch(p, fs, nperseg=8192)
~ f, P = welch(p, fs, nperseg=8192)
~ f, P = signal.welch(p, fs=fs, nperseg=8192)
! Default window: Hann with 50% overlap.

??? In MATLAB, the same: write the call with a Hann window of 8192, half overlap, and FFT length 8192.
~ [P, f] = pwelch(p, hann(8192), 4096, 8192, fs);
~ [P, f] = pwelch(p, hann(8192), 4096, 8192, fs)
~ [P,f] = pwelch(p,hann(8192),4096,8192,fs);
! Order of inputs: signal, window, overlap, FFT length, rate.

??? A signal at 700 kHz is sampled at 1 MHz without a filter. At which frequency does it appear, in kHz?
= 300 ~ 0 kHz
! $|700-1000|$: right where you look for second-mode waves.

??? The spectrum shows a sharp line at 285 kHz in the run and also with the tunnel off. What is it?
& Electronic noise, for example from a switching power supply or radio, because it is present without flow. Second-mode waves form a broad peak that moves with unit Reynolds number and grows downstream. Always record tunnel-off noise with the same settings, and mark or subtract such lines.
+ Present without flow, so electrical
+ Wave peaks are broad and shift with conditions
