//@library
use std::fs::File;
use std::io::Write;
// others are named in Cargo.toml
//@function
fn area(d: f64, n: i32) -> f64 {
    n as f64 * 3.14159 * d.powi(2) / 4.0
}
//@two
fn limits(u: &[f64]) -> (f64, f64) {
    let lo = u.iter().cloned().fold(f64::INFINITY, f64::min);
    let hi = u.iter().cloned().fold(f64::NEG_INFINITY, f64::max);
    (lo, hi)
}
//@end
fn main() -> Result<(), Box<dyn std::error::Error>> {
    let (lo, hi) = limits(&[3.0, 1.0, 4.0]);
    //@struct
    struct Gas { gamma: f64, r: f64 }

    let air = Gas { gamma: 1.4, r: 287.0 };
    println!("{}", air.gamma);
    //@variables
    let n: i32 = 4;
    let mach = 6.0;          // f64
    let hot = true;          // let mut allows changes
    //@text
    let name = "cone";
    let label = format!("{name}-01");
    //@print
    println!("M = {mach:.2}, n = {n}");
    //@if
    let flow = if mach > 5.0 {
        "hypersonic"
    } else if mach > 1.0 {
        "supersonic"
    } else {
        "subsonic"
    };
    //@for
    let mut total = 0;
    for i in 0..n {          // 0, 1, 2, 3
        total += i;
    }
    //@while
    let mut r = 1.0;
    while r > 1e-3 {
        r = r / 2.0;
    }
    //@logic
    let ok = mach > 5.0 && !(n == 3 || n != 4);
    //@power
    let p = f64::powi(mach, 3);
    let s = f64::sqrt(mach);
    //@divide
    let q = 7 / 2;           // 3
    let m = 7 % 2;           // 1
    let h = 7.0 / 2.0;       // 3.5
    //@array
    let mut u = vec![1.0, 2.0, 3.0, 4.0];
    //@zeros
    let z = vec![0.0; 4];
    //@ends
    let first = u[0];
    let last = u[u.len() - 1];
    //@slice
    let part = u[0..3].to_vec();     // first three
    //@length
    let k = u.len();
    //@each
    let v: Vec<f64> = u.iter().map(|x| 2.0 * x + 1.0).collect();
    let w: Vec<f64> = u.iter().map(|x| x * x).collect();
    //@append
    u.push(5.0);
    //@matrix
    let mut a = [[0.0; 3]; 2];
    a[0][1] = 5.0;           // row 1, column 2
    //@solve
    // nothing built in: use the nalgebra
    // or ndarray-linalg package
    //@file
    let mut f = File::create("out.txt")?;
    writeln!(f, "{mach:.3}")?;
    //@error
    if mach <= 0.0 {
        return Err("Mach must be positive".into());
    }
    //@comment
    // one line
    /* several
       lines */
    //@end
    if !hot || h != 3.5 || air.r != 287.0 { std::process::exit(2) }
    let sz: f64 = z.iter().sum();
    print!("CHECK");
    for t in [area(2.0, 1), lo, hi, air.gamma, total as f64, ok as i32 as f64, p, s, q as f64, m as f64, first, last, part.iter().sum(), k as f64, v.iter().sum(), w.iter().sum(), u.len() as f64, a.iter().flatten().sum(), 1.0, 2.0, sz] { print!(" {t:.3}"); }
    println!(" {label} {flow}");
    Ok(())
}
