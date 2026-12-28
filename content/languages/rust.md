---
title: Rust
blurb: Memory safety without a garbage collector. Ownership, borrowing and results, for systems and flight software.
mins: 35
---
## Why it matters

Rust compiles to code as fast as C, but the compiler rejects use after free, data races and null pointers. Space startups, embedded teams and operating systems use it more each year.

```rust run
fn stagnation(t: f64, mach: f64) -> f64 {
    t * (1.0 + 0.2 * mach * mach)     // no semicolon: this value is returned
}

fn main() {
    let t = 52.8;
    let mut total = 0.0;              // mut: may change
    for m in 1..=3 {                  // 1, 2, 3
        total += stagnation(t, m as f64);
    }
    println!("{total:.2}");
    let regime = if t > 100.0 { "warm" } else { "cold" };
    println!("{regime}");
}
```

Variables cannot change unless you write `mut`. There are no automatic number conversions: write `m as f64`. Types are `f64`, `f32`, `i32`, `u64`, `usize` for indices, `bool`, `&str` and `String`.

## Ownership and borrowing

Every value has one owner. Assigning or passing a `Vec` **moves** it. To let a function look at it, lend a reference:

```rust run
fn mean(x: &[f64]) -> f64 {
    x.iter().sum::<f64>() / x.len() as f64
}

fn scale(x: &mut Vec<f64>, k: f64) {
    for v in x.iter_mut() {
        *v *= k;
    }
}

fn main() {
    let mut u = vec![1.0, 2.0, 3.0];
    println!("{}", mean(&u));
    scale(&mut u, 10.0);
    println!("{:?}", u);
    let v = u;                        // u is moved and can no longer be used
    println!("{}", v.len());
}
```

> [!key]
> At any moment you may have **many readers or one writer**, never both. The compiler proves it. That rule alone removes data races.

```rust fails
fn main() {
    let a = vec![1, 2, 3];
    let b = a;
    println!("{:?}", a);
}
```

## Structs, traits, enums

```rust run
trait Flux {
    fn face(&self, l: f64, r: f64) -> f64;
}
struct Upwind;
struct Blend {
    k: f64,
}
impl Flux for Upwind {
    fn face(&self, l: f64, _r: f64) -> f64 { l }
}
impl Flux for Blend {
    fn face(&self, l: f64, r: f64) -> f64 { (1.0 - self.k) * l + self.k * r }
}

enum Boundary {
    Wall { temperature: f64 },
    Farfield,
}

fn describe(b: &Boundary) -> String {
    match b {
        Boundary::Wall { temperature } => format!("wall at {temperature} K"),
        Boundary::Farfield => "farfield".to_string(),
    }
}

fn main() {
    let list: Vec<Box<dyn Flux>> = vec![Box::new(Upwind), Box::new(Blend { k: 0.5 })];
    for f in &list {
        println!("{}", f.face(1.0, 3.0));
    }
    println!("{}", describe(&Boundary::Wall { temperature: 300.0 }));
    println!("{}", describe(&Boundary::Farfield));
}
```

`match` must cover every case, so adding a new boundary type makes the compiler list every place that needs an update.

## Errors are values

```rust run
fn read_mach(s: &str) -> Result<f64, String> {
    let m: f64 = s.trim().parse().map_err(|_| format!("'{s}' is not a number"))?;
    if m <= 0.0 {
        return Err("Mach number must be positive".into());
    }
    Ok(m)
}

fn main() {
    for s in ["6.0", "fast", "-1"] {
        match read_mach(s) {
            Ok(m) => println!("ok {m}"),
            Err(e) => println!("error: {e}"),
        }
    }
}
```

`?` returns early if there was an error. `Option<T>` is `Some(x)` or `None`: there is no null. `unwrap()` crashes on failure; keep it for quick tests.

## Cargo

```bash
cargo new solver
cd solver
cargo run --release
cargo test
cargo add ndarray rayon
```

`rayon` makes a loop parallel by changing `iter()` to `par_iter()`. `#![no_std]` programs run on microcontrollers.

:::challenge rust Fix the ownership error
`total` takes its vector away from `main`, so this does not compile. Change it to borrow a slice, and fix the calls.
---start
fn total(x: Vec<f64>) -> f64 {
    x.iter().sum()
}

fn main() {
    let u = vec![1.0, 2.5, 4.0];
    println!("{}", total(u));
    println!("{}", total(u) / u.len() as f64);
}
---expect
7.5
2.5
---solution
fn total(x: &[f64]) -> f64 {
    x.iter().sum()
}

fn main() {
    let u = vec![1.0, 2.5, 4.0];
    println!("{}", total(&u));
    println!("{}", total(&u) / u.len() as f64);
}
:::

## Check yourself

??? Declare a variable `n` that starts at 0 and may change.
~ let mut n = 0;
! Without `mut` the first `n += 1` is a compile error.

??? Write the signature of a function `norm` that borrows a slice of `f64` called `x` and returns an `f64`. Stop before the opening brace.
~ fn norm(x: &[f64]) -> f64
! `&[f64]` accepts a `&Vec<f64>` and a part of an array.

??? Write the header of a loop over `i` from 0 up to, but not including, `n`.
~ for i in 0..n {
~ for i in 0..n
! `0..=n` would include `n`.

??? Convert the integer `i` to `f64`.
~ i as f64
~ f64::from(i)
~ (i as f64)
! Rust never converts numbers on its own.

??? Which command builds with optimization and runs the program?
~$ cargo run --release
~$ cargo run -r
! A plain `cargo run` is a debug build and can be 50 times slower.
