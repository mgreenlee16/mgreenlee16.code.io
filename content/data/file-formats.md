---
title: Scientific files and data management
blurb: CSV, HDF5, NetCDF, CGNS, MATLAB files and Parquet, metadata, and folders that make sense in a year.
mins: 30
---
## Choose

| Format | Good | Bad |
|---|---|---|
| CSV | readable by all | slow, large, loses digits |
| NumPy `.npy`, `.npz` | fast, simple | Python only |
| **HDF5** `.h5` | big arrays, compression, attributes, any language | needs a library |
| NetCDF `.nc` | HDF5 with named dimensions | |
| CGNS | CFD standard, on HDF5 | complicated |
| VTK | visualization | |
| MATLAB `.mat` | v7.3 is HDF5 | older versions are not |
| Parquet | big tables | not for n-D arrays |
| `.tdms`, `.wdf` | LabVIEW, scopes | need `nptdms` or vendor tools |

## HDF5

A file with folders (**groups**), arrays (**datasets**) and notes (**attributes**).

```python check file=h5_demo.py
import h5py
import numpy as np
rng = np.random.default_rng(0)
with h5py.File("run012.h5", "w") as f:
    f.attrs["tunnel"] = "example"; f.attrs["p0_Pa"] = 1.0e6; f.attrs["T0_K"] = 430.0
    g = f.create_group("sensors/PCB03")
    d = g.create_dataset("pressure", data=rng.normal(size=1_000_000).astype("f4"), chunks=True, compression="gzip")
    d.attrs["units"] = "Pa"; d.attrs["fs_Hz"] = 5.0e6; d.attrs["x_m"] = 0.310
with h5py.File("run012.h5", "r") as f:
    d = f["sensors/PCB03/pressure"]
    part = d[1000:1005]                          # reads only this piece from disk
    print(d.shape, d.dtype, d.attrs["units"], d.attrs["x_m"], part.shape)
    f.visit(print)
```

```matlab file=read_h5.m
p  = h5read('run012.h5', '/sensors/PCB03/pressure', 1001, 5);   % start, count: from 1
fs = h5readatt('run012.h5', '/sensors/PCB03/pressure', 'fs_Hz');
h5disp('run012.h5')
```

> [!warn]
> MATLAB and Fortran store columns first, C and Python rows first. A 2-D dataset written in Python appears **transposed** in MATLAB.

MATLAB files: `scipy.io.loadmat("a.mat")` up to v7, `h5py` for v7.3 (`save('a.mat', '-v7.3')`).

Binary from C or Fortran:

```python run
import numpy as np, io, struct
# a Fortran unformatted record: 4-byte length, data, 4-byte length
data = np.arange(6, dtype="<f8")
rec = struct.pack("<i", data.nbytes) + data.tobytes() + struct.pack("<i", data.nbytes)
f = io.BytesIO(rec)
n, = struct.unpack("<i", f.read(4))
a = np.frombuffer(f.read(n), "<f8")
assert struct.unpack("<i", f.read(4))[0] == n
print(a, " as (i, j) in Fortran order:\n", a.reshape(3, 2, order="F"))
```

`scipy.io.FortranFile` does this for you. Many legacy files are **big-endian**: `">f8"`.

## Order in your folders

```text
2027_cone_tunnel/
  README.md            who, what, when, how to run
  raw/                 never edited. read-only
    run012.h5
  processed/           made by scripts, can be deleted
  scripts/  01_convert.py  02_spectra.py
  figs/
  run_log.csv          run, date, p0, T0, model, wall temperature, notes
```

- Names sort and explain: `2027-03-14_run012_M6_7deg.h5`. No spaces.
- Dates as `YYYY-MM-DD`.
- Raw data are **read-only** (`chmod a-w`), with checksums (`sha256sum`).
- **3-2-1 backup**: three copies, two media, one elsewhere.
- Big files do not belong in Git. Use a server, Globus, Zenodo, or Git LFS.
- Ask who owns the data and whether it may leave the lab's machines.

:::challenge python Parse a run log
Write `runs_with(text, key, value)`: from CSV text with a header, a list of `run` numbers (int) where the float in column `key` equals `value` within 1%.
---start
def runs_with(text, key, value):
    ...
---test
log = "run,p0_kPa,T0_K,notes\n12,1000,430,ok\n13,1005,431,ok\n14,700,428,\"valve late, repeat\"\n"
assert runs_with(log, "p0_kPa", 1000) == [12, 13]
assert runs_with(log, "p0_kPa", 700) == [14]
print("log works")
---solution
import csv, io
def runs_with(text, key, value):
    return [int(r["run"]) for r in csv.DictReader(io.StringIO(text))
            if abs(float(r[key]) - value) <= 0.01*abs(value)]
:::

## Check yourself

??? With h5py, open `a.h5` for reading as `f` in a `with` statement. Write the line.
~ with h5py.File("a.h5", "r") as f:
~ with h5py.File('a.h5', 'r') as f:
~ with h5py.File("a.h5") as f:
! Mode `"w"` deletes an existing file. `"a"` adds to it.

??? With h5py, read the full dataset `/mean/U` from `f` into a NumPy array `U`.
~ U = f["mean/U"][:]
~ U = f["/mean/U"][:]
~ U = f["mean/U"][()]
~ U = f["/mean/U"][()]
~ U = f['mean/U'][:]
! Without `[:]` you only get a handle to the file.

??? 5 MHz, 4 channels, 3 s, 16-bit samples. How many megabytes ($10^6$ bytes)?
= 120 ~ 0 MB
! $5\cdot10^6\cdot4\cdot3\cdot2$.

??? In the shell, compute the SHA-256 checksum of `run012.h5`.
~$ sha256sum run012.h5
~$ shasum -a 256 run012.h5
! Store it with the data to detect damage.

??? Why keep raw data read-only and make processed data by script?
& Mistakes in processing can always be repaired from untouched raw data. A script documents each step, so results can be reproduced, checked by others and repeated with other parameters. Manual edits in a spreadsheet leave no trace.
+ Raw data can always be reprocessed
+ Scripts document and reproduce
