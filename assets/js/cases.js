/* cases.js: writes OpenFOAM cases, SU2 configs with meshes, and Slurm scripts. Loads in Node so the tests can run the results. */
(function (root) {
  "use strict";
  const g = (v, d = 6) => String(+(+v).toPrecision(d));
  const head = (cls, obj, loc) => `FoamFile
{
    version     2.0;
    format      ascii;
    class       ${cls};
${loc ? `    location    "${loc}";\n` : ""}    object      ${obj};
}
`;
  const dict = (obj, loc, s, cls = "dictionary") => head(cls, obj, loc) + "\n" + s.trim() + "\n";
  const field = (name, cls, dim, val, bc) => head(cls, name, "0") + `\ndimensions      ${dim};\n\ninternalField   uniform ${val};\n\nboundaryField\n{\n` + Object.entries(bc).map(([p, l]) => `    ${p}\n    {\n${l.map(x => `        ${x}`).join("\n")}\n    }\n`).join("") + "}\n";
  const vS = "volScalarField", vV = "volVectorField", E = ["type            empty;"], Z = ["type            zeroGradient;"], fix = v => ["type            fixedValue;", `value           uniform ${v};`];
  const ctrl = o => dict("controlDict", "system", `
application     ${o.app};

startFrom       startTime;
startTime       0;
stopAt          endTime;
endTime         ${o.end};          // ${o.endNote}
deltaT          ${o.dt};${o.adj ? `
adjustTimeStep  yes;
maxCo           ${o.adj};         // the time step adapts to keep the Courant number below this` : ""}

writeControl    ${o.adj ? "adjustableRunTime" : o.steady ? "timeStep" : "runTime"};
writeInterval   ${o.write};
purgeWrite      0;
writeFormat     ascii;
writePrecision  8;
timeFormat      general;
runTimeModifiable true;
${o.fn || ""}`);
  const mesh = (v, b, e, p) => dict("blockMeshDict", "system", `
scale   1;

vertices
(
${v.map((x, i) => `    (${x.map(q => g(q)).join(" ")})    // ${i}`).join("\n")}
);

blocks
(
${b.map(x => "    " + x).join("\n")}
);

edges
(
${e.map(x => "    " + x).join("\n")}
);

boundary
(
${Object.entries(p).map(([n, [t, f]]) => `    ${n}\n    {\n        type ${t};\n        faces\n        (\n${f.map(x => `            (${x.join(" ")})`).join("\n")}\n        );\n    }`).join("\n")}
);

mergePatchPairs
(
);
`);
  // growth of a geometric layer: returns the ratio last/first cell so that the first cell is y1 over n cells filling H
  function grade(H, n, y1) { let lo = 1 + 1e-9, hi = 3; for (let i = 0; i < 200; i++) { const r = (lo + hi) / 2, s = y1 * (Math.pow(r, n) - 1) / (r - 1); if (s > H) hi = r; else lo = r; } return Math.pow(lo, n - 1); }

  function foam(o) {
    const F = {}, run = ["#!/bin/bash", "# Runs the case from a clean start. Source OpenFOAM first.", "cd \"${0%/*}\" || exit 1", "set -e"]; let about = "";
    if (o.kind === "cavity") {
      const nu = 1 / o.Re; const n = o.n;
      F["system/blockMeshDict"] = mesh([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 0.1], [1, 0, 0.1], [1, 1, 0.1], [0, 1, 0.1]], [`hex (0 1 2 3 4 5 6 7) (${n} ${n} 1) simpleGrading (1 1 1)`], [], { movingWall: ["wall", [[3, 7, 6, 2]]], fixedWalls: ["wall", [[0, 4, 7, 3], [2, 6, 5, 1], [1, 5, 4, 0]]], frontAndBack: ["empty", [[0, 3, 2, 1], [4, 5, 6, 7]]] });
      F["0/U"] = field("U", vV, "[0 1 -1 0 0 0 0]", "(0 0 0)", { movingWall: fix("(1 0 0)"), fixedWalls: ["type            noSlip;"], frontAndBack: E }); F["0/p"] = field("p", vS, "[0 2 -2 0 0 0 0]", "0", { movingWall: Z, fixedWalls: Z, frontAndBack: E });
      F["constant/transportProperties"] = dict("transportProperties", "constant", `transportModel  Newtonian;\n\nnu              ${g(nu)};    // lid speed 1, box size 1, so Re = 1/nu = ${o.Re}`); const dt = 0.5 / n;
      F["system/controlDict"] = ctrl({ app: "icoFoam", end: o.Re > 500 ? 60 : 20, endNote: "seconds, about when the flow stops changing", dt: g(dt, 3), write: 5 });
      F["system/fvSchemes"] = dict("fvSchemes", "system", "ddtSchemes      { default Euler; }\ngradSchemes     { default Gauss linear; }\ndivSchemes      { default none; div(phi,U) Gauss linear; }\nlaplacianSchemes { default Gauss linear orthogonal; }\ninterpolationSchemes { default linear; }\nsnGradSchemes   { default orthogonal; }"); F["system/fvSolution"] = dict("fvSolution", "system", "solvers\n{\n    p\n    {\n        solver          PCG;\n        preconditioner  DIC;\n        tolerance       1e-06;\n        relTol          0.05;\n    }\n    pFinal\n    {\n        $p;\n        relTol          0;\n    }\n    U\n    {\n        solver          smoothSolver;\n        smoother        symGaussSeidel;\n        tolerance       1e-06;\n        relTol          0;\n    }\n}\n\nPISO\n{\n    nCorrectors     2;\n    nNonOrthogonalCorrectors 0;\n    pRefCell        0;    // every wall is closed, so pressure needs a reference\n    pRefValue       0;\n}");
      run.push("blockMesh > log.blockMesh", "icoFoam > log.icoFoam", "tail -n 5 log.icoFoam"); about = `Lid-driven cavity at Re = ${o.Re} on a ${n} × ${n} mesh.`;
    } else if (o.kind === "plate") {
      const { U, nu, L, yp } = o, Re = U * L / nu, cf = 0.026 / Math.pow(Re, 1 / 7), ut = U * Math.sqrt(cf / 2), y1 = 2 * yp * nu / ut, H = 0.15 * L, ny = 70, gr = grade(H, ny, y1), k = 1.5 * (0.001 * U) ** 2, om = k / (0.009 * nu), wf = yp > 5, w = wf ? ["type            omegaWallFunction;", `value           uniform ${g(om)};`] : ["type            omegaWallFunction;", `value           uniform ${g(6 * nu / (0.075 * (y1 / 2) ** 2))};`];
      const xs = -0.1 * L, V = z => [[xs, 0, z], [0, 0, z], [L, 0, z], [xs, H, z], [0, H, z], [L, H, z]], d = 0.05 * L;
      F["system/blockMeshDict"] = mesh([...V(0), ...V(d)], [`hex (0 1 4 3 6 7 10 9) (25 ${ny} 1) simpleGrading (0.1 ${g(gr)} 1)`, `hex (1 2 5 4 7 8 11 10) (100 ${ny} 1) simpleGrading (20 ${g(gr)} 1)`], [], { inlet: ["patch", [[0, 6, 9, 3]]], outlet: ["patch", [[2, 5, 11, 8]]], plate: ["wall", [[1, 2, 8, 7]]], upstream: ["symmetryPlane", [[0, 1, 7, 6]]], top: ["patch", [[3, 9, 10, 4], [4, 10, 11, 5]]], frontAndBack: ["empty", [[0, 3, 4, 1], [1, 4, 5, 2], [6, 7, 10, 9], [7, 8, 11, 10]]] });
      const B = (inl, wall, top, out) => ({ inlet: inl, outlet: out || Z, plate: wall, upstream: ["type            symmetryPlane;"], top: top || Z, frontAndBack: E }), io = v => ["type            inletOutlet;", `inletValue      uniform ${v};`, `value           uniform ${v};`];
      F["0/U"] = field("U", vV, "[0 1 -1 0 0 0 0]", `(${g(U)} 0 0)`, B(fix(`(${g(U)} 0 0)`), ["type            noSlip;"])); F["0/p"] = field("p", vS, "[0 2 -2 0 0 0 0]", "0", B(Z, Z, fix("0"), fix("0")));
      F["0/k"] = field("k", vS, "[0 2 -2 0 0 0 0]", g(k), B(fix(g(k)), wf ? ["type            kqRWallFunction;", `value           uniform ${g(k)};`] : fix("1e-12"), io(g(k)), io(g(k)))); F["0/omega"] = field("omega", vS, "[0 0 -1 0 0 0 0]", g(om), B(fix(g(om)), w, io(g(om)), io(g(om))));
      F["0/nut"] = field("nut", vS, "[0 2 -1 0 0 0 0]", g(k / om), B(["type            calculated;", "value           uniform 0;"], wf ? ["type            nutUSpaldingWallFunction;", "value           uniform 0;"] : ["type            nutLowReWallFunction;", "value           uniform 0;"], ["type            calculated;", "value           uniform 0;"], ["type            calculated;", "value           uniform 0;"]));
      F["constant/transportProperties"] = dict("transportProperties", "constant", `transportModel  Newtonian;\n\nnu              ${g(nu)};    // Re_L = ${g(Re, 3)}`); F["constant/turbulenceProperties"] = dict("turbulenceProperties", "constant", "simulationType  RAS;\n\nRAS\n{\n    RASModel        kOmegaSST;\n    turbulence      on;\n    printCoeffs     on;\n}");
      F["system/controlDict"] = ctrl({ app: "simpleFoam", end: 2000, endNote: "iterations, not seconds: this solver is steady", dt: 1, write: 500, steady: true, fn: `
functions
{
    wallShearStress1
    {
        type            wallShearStress;
        libs            (fieldFunctionObjects);
        patches         (plate);
        writeControl    writeTime;
    }
    yPlus1
    {
        type            yPlus;
        libs            (fieldFunctionObjects);
        writeControl    writeTime;
    }
    drag
    {
        type            forceCoeffs;
        libs            (forces);
        patches         (plate);
        rho             rhoInf;      // incompressible: density is not solved for
        rhoInf          1;
        liftDir         (0 1 0);
        dragDir         (1 0 0);
        CofR            (0 0 0);
        pitchAxis       (0 0 1);
        magUInf         ${g(U)};
        lRef            ${g(L)};
        Aref            ${g(L * d)};     // length times mesh thickness
        writeControl    timeStep;
        writeInterval   10;
    }
}
` });
      F["system/fvSchemes"] = dict("fvSchemes", "system", "ddtSchemes      { default steadyState; }\ngradSchemes     { default Gauss linear; }\ndivSchemes\n{\n    default         none;\n    div(phi,U)      bounded Gauss linearUpwind grad(U);   // second order\n    div(phi,k)      bounded Gauss limitedLinear 1;\n    div(phi,omega)  bounded Gauss limitedLinear 1;\n    div((nuEff*dev2(T(grad(U))))) Gauss linear;\n}\nlaplacianSchemes { default Gauss linear corrected; }\ninterpolationSchemes { default linear; }\nsnGradSchemes   { default corrected; }\nwallDist        { method meshWave; }");
      F["system/fvSolution"] = dict("fvSolution", "system", "solvers\n{\n    p\n    {\n        solver          GAMG;\n        smoother        GaussSeidel;\n        tolerance       1e-08;\n        relTol          0.05;\n    }\n    \"(U|k|omega)\"\n    {\n        solver          smoothSolver;\n        smoother        symGaussSeidel;\n        tolerance       1e-10;\n        relTol          0.1;\n    }\n}\n\nSIMPLE\n{\n    consistent      yes;     // SIMPLEC\n    nNonOrthogonalCorrectors 0;\n    residualControl\n    {\n        p               1e-6;\n        U               1e-7;\n        \"(k|omega)\"     1e-6;\n    }\n}\n\nrelaxationFactors\n{\n    equations\n    {\n        U               0.9;\n        \"(k|omega)\"     0.8;\n    }\n}");
      run.push("blockMesh > log.blockMesh", "checkMesh > log.checkMesh", "simpleFoam > log.simpleFoam", "tail -n 5 log.simpleFoam"); about = `Turbulent flat plate, Re_L = ${g(Re, 3)}, k-omega SST, first cell center at y+ ≈ ${yp} (${g(y1 / 2, 3)} m).`; F.__meta = { cf, Re, y1 };
    } else if (o.kind === "wedge") {
      const { M, T, p, th } = o, R = 287.05, a = Math.sqrt(1.4 * R * T), U = M * a, t = th * Math.PI / 180, n = o.n, h = Math.tan(t);
      const V = z => [[-0.3, 0, z], [0, 0, z], [1, h, z], [-0.3, 1, z], [0, 1, z], [1, 1 + 0.4 * h, z]], fr = Math.round(0.3 * n);
      F["system/blockMeshDict"] = mesh([...V(0), ...V(0.05)], [`hex (0 1 4 3 6 7 10 9) (${fr} ${n} 1) simpleGrading (1 1 1)`, `hex (1 2 5 4 7 8 11 10) (${n} ${n} 1) simpleGrading (1 1 1)`], [], { inlet: ["patch", [[0, 6, 9, 3], [3, 9, 10, 4], [4, 10, 11, 5]]], outlet: ["patch", [[2, 5, 11, 8]]], wedgeWall: ["patch", [[1, 2, 8, 7]]], floor: ["symmetryPlane", [[0, 1, 7, 6]]], frontAndBack: ["empty", [[0, 3, 4, 1], [1, 4, 5, 2], [6, 7, 10, 9], [7, 8, 11, 10]]] });
      const B = (v, w) => ({ inlet: fix(v), outlet: Z, wedgeWall: w, floor: ["type            symmetryPlane;"], frontAndBack: E }); F["0/U"] = field("U", vV, "[0 1 -1 0 0 0 0]", `(${g(U)} 0 0)`, B(`(${g(U)} 0 0)`, ["type            slip;"])); F["0/p"] = field("p", vS, "[1 -1 -2 0 0 0 0]", g(p), B(g(p), Z)); F["0/T"] = field("T", vS, "[0 0 0 1 0 0 0]", g(T), B(g(T), Z));
      F["constant/thermophysicalProperties"] = dict("thermophysicalProperties", "constant", "thermoType\n{\n    type            hePsiThermo;\n    mixture         pureMixture;\n    transport       const;\n    thermo          hConst;\n    equationOfState perfectGas;\n    specie          specie;\n    energy          sensibleInternalEnergy;\n}\n\nmixture\n{\n    specie\n    {\n        molWeight       28.9645;\n    }\n    thermodynamics\n    {\n        Cp              1004.7;\n        Hf              0;\n    }\n    transport\n    {\n        mu              0;     // inviscid\n        Pr              1;\n    }\n}"); F["constant/turbulenceProperties"] = dict("turbulenceProperties", "constant", "simulationType  laminar;");
      const tf = 5 / U; F["system/controlDict"] = ctrl({ app: "rhoCentralFoam", end: g(tf, 3), endNote: "seconds: about four flow-through times", dt: g(0.05 / n / (U + a), 2), write: g(tf / 5, 3), adj: 0.2 });
      F["system/fvSchemes"] = dict("fvSchemes", "system", "fluxScheme      Kurganov;\n\nddtSchemes      { default Euler; }\ngradSchemes     { default Gauss linear; }\ndivSchemes      { default none; div(tauMC) Gauss linear; }\nlaplacianSchemes { default Gauss linear corrected; }\ninterpolationSchemes\n{\n    default         linear;\n    reconstruct(rho) vanLeer;    // the limiters that keep the shock clean\n    reconstruct(U)  vanLeerV;\n    reconstruct(T)  vanLeer;\n}\nsnGradSchemes   { default corrected; }"); F["system/fvSolution"] = dict("fvSolution", "system", "solvers\n{\n    \"(rho|rhoU|rhoE)\"\n    {\n        solver          diagonal;\n    }\n    U\n    {\n        solver          smoothSolver;\n        smoother        GaussSeidel;\n        nSweeps         2;\n        tolerance       1e-09;\n        relTol          0.01;\n    }\n    e\n    {\n        $U;\n        tolerance       1e-10;\n        relTol          0;\n    }\n}");
      run.push("blockMesh > log.blockMesh", "rhoCentralFoam > log.rhoCentralFoam", "tail -n 5 log.rhoCentralFoam"); about = `Inviscid Mach ${M} flow over a ${th} degree wedge. Inflow speed ${g(U, 5)} m/s.`; F.__meta = { U };
    } else {
      const { Re, U } = o, D = 1, nu = U * D / Re, r = 0.5, R2 = 15, c = Math.SQRT1_2, n = o.n, V = z => [[r * c, r * c, z], [-r * c, r * c, z], [-r * c, -r * c, z], [r * c, -r * c, z], [R2 * c, R2 * c, z], [-R2 * c, R2 * c, z], [-R2 * c, -R2 * c, z], [R2 * c, -R2 * c, z]], A = [[1, 0], [0, 1], [-1, 0], [0, -1]], bl = [], ed = [], cy = [], far = [], fb = [], nr = n;
      // vertices: 0-3 inner, 4-7 outer at z=0; 8-15 at z=1. Block i joins corner i and i+1
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; bl.push(`hex (${i} ${4 + i} ${4 + j} ${j} ${8 + i} ${12 + i} ${12 + j} ${8 + j}) (${nr} ${Math.round(n / 2)} 1) simpleGrading (40 1 1)`); for (const z of [0, 1]) { const m = A[(i + 1) % 4]; ed.push(`arc ${i + 8 * z} ${j + 8 * z} (${g(r * m[0])} ${g(r * m[1])} ${z})`, `arc ${4 + i + 8 * z} ${4 + j + 8 * z} (${g(R2 * m[0])} ${g(R2 * m[1])} ${z})`); } cy.push([i, 8 + i, 8 + j, j]); far.push([4 + i, 4 + j, 12 + j, 12 + i]); fb.push([i, j, 4 + j, 4 + i], [8 + i, 12 + i, 12 + j, 8 + j]); }
      F["system/blockMeshDict"] = mesh([...V(0), ...V(1)], bl, ed, { cylinder: ["wall", cy], inlet: ["patch", [far[0], far[1], far[2]]], outlet: ["patch", [far[3]]], frontAndBack: ["empty", fb] });
      F["0/U"] = field("U", vV, "[0 1 -1 0 0 0 0]", `(${g(U)} 0 0)`, { cylinder: ["type            noSlip;"], inlet: fix(`(${g(U)} 0 0)`), outlet: ["type            inletOutlet;", "inletValue      uniform (0 0 0);", `value           uniform (${g(U)} 0 0);`], frontAndBack: E }); F["0/p"] = field("p", vS, "[0 2 -2 0 0 0 0]", "0", { cylinder: Z, inlet: Z, outlet: fix("0"), frontAndBack: E });
      F["constant/transportProperties"] = dict("transportProperties", "constant", `transportModel  Newtonian;\n\nnu              ${g(nu)};    // Re = U D / nu = ${Re}, D = 1`); F["constant/turbulenceProperties"] = dict("turbulenceProperties", "constant", "simulationType  laminar;");
      F["system/controlDict"] = ctrl({ app: "pimpleFoam", end: g(150 / U), endNote: "seconds: long enough for vortex shedding to settle", dt: g(0.01 / U), write: g(10 / U), adj: 0.8, fn: `
functions
{
    forceCoeffs1
    {
        type            forceCoeffs;
        libs            (forces);
        patches         (cylinder);
        rho             rhoInf;
        rhoInf          1;
        liftDir         (0 1 0);
        dragDir         (1 0 0);
        CofR            (0 0 0);
        pitchAxis       (0 0 1);
        magUInf         ${g(U)};
        lRef            1;
        Aref            1;       // diameter times mesh thickness
        writeControl    timeStep;
        writeInterval   5;
    }
}
` }); F["system/fvSchemes"] = dict("fvSchemes", "system", "ddtSchemes      { default backward; }\ngradSchemes     { default Gauss linear; }\ndivSchemes\n{\n    default         none;\n    div(phi,U)      Gauss linearUpwind grad(U);\n    div((nuEff*dev2(T(grad(U))))) Gauss linear;\n}\nlaplacianSchemes { default Gauss linear corrected; }\ninterpolationSchemes { default linear; }\nsnGradSchemes   { default corrected; }"); F["system/fvSolution"] = dict("fvSolution", "system", "solvers\n{\n    \"(p|pFinal)\"\n    {\n        solver          GAMG;\n        smoother        GaussSeidel;\n        tolerance       1e-06;\n        relTol          0.01;\n    }\n    \"(U|UFinal)\"\n    {\n        solver          smoothSolver;\n        smoother        symGaussSeidel;\n        tolerance       1e-07;\n        relTol          0;\n    }\n}\n\nPIMPLE\n{\n    nOuterCorrectors 1;       // 1 makes this the PISO algorithm\n    nCorrectors     2;\n    nNonOrthogonalCorrectors 0;\n}"); run.push("blockMesh > log.blockMesh", "pimpleFoam > log.pimpleFoam", "tail -n 5 log.pimpleFoam"); about = `Laminar vortex shedding behind a cylinder at Re = ${Re}. Expect a Strouhal number near ${g(0.212 * (1 - 21.2 / Re), 3)}.`;
    }
    const meta = F.__meta || {}; delete F.__meta; F["Allrun"] = run.join("\n") + "\n"; F["Allclean"] = "#!/bin/bash\n# Deletes results and the mesh, keeps the setup.\ncd \"${0%/*}\" || exit 1\nrm -rf log.* [1-9]* 0.[0-9]* [0-9]*e-* processor* constant/polyMesh postProcessing\n"; return { files: F, about, meta };
  }

  // ---------- SU2 ----------
  function su2mesh(X, Y, ni, nj, marks) { const id = (i, j) => j * (ni + 1) + i, L = ["NDIME= 2", `NELEM= ${ni * nj}`]; let e = 0; for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) L.push(`9 ${id(i, j)} ${id(i + 1, j)} ${id(i + 1, j + 1)} ${id(i, j + 1)} ${e++}`); L.push(`NPOIN= ${(ni + 1) * (nj + 1)}`); for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) L.push(`${X(i, j).toPrecision(12)} ${Y(i, j).toPrecision(12)} ${id(i, j)}`); L.push(`NMARK= ${marks.length}`); for (const [n, s] of marks) { L.push(`MARKER_TAG= ${n}`, `MARKER_ELEMS= ${s.length}`); s.forEach(([a, b]) => L.push(`3 ${id(...a)} ${id(...b)}`)); } return L.join("\n") + "\n"; }
  const seg = (n, f) => Array.from({ length: n }, (_, i) => [f(i), f(i + 1)]);
  function su2(o) {
    const F = {}, visc = o.kind !== "wedge", th = o.th * Math.PI / 180; let about, mk, conv, extra = ""; const R = 287.058, mu = 1.716e-5 * Math.pow(o.T / 273.15, 1.5) * (273.15 + 110.4) / (o.T + 110.4), U = o.M * Math.sqrt(1.4 * R * o.T);
    if (!visc) {
      const n = o.n, ni = Math.round(1.3 * n), i0 = Math.round(0.3 * n), x = i => i <= i0 ? -0.3 * (1 - i / i0) : (i - i0) / (ni - i0), w = s => s > 0 ? s * Math.tan(th) : 0; F["mesh.su2"] = su2mesh(i => x(i), (i, j) => { const b = w(x(i)); return b + (1.1 + 0.3 * b - b) * j / n; }, ni, n, [["symmetry", seg(i0, i => [i, 0])], ["wall", seg(ni - i0, i => [i0 + i, 0])], ["outlet", seg(n, j => [ni, j])], ["inlet", seg(n, j => [0, n - j]).concat(seg(ni, i => [ni - i, n]))]]);
      const q = o.p, Tt = o.T * (1 + 0.2 * o.M ** 2), Pt = q * Math.pow(1 + 0.2 * o.M ** 2, 3.5); void Tt; void Pt; mk = `% Slip wall, for inviscid flow\nMARKER_EULER= ( wall )\nMARKER_SYM= ( symmetry )\n% Name, static temperature (K), static pressure (Pa), velocity x, y, z (m/s)\nMARKER_SUPERSONIC_INLET= ( inlet, ${g(o.T)}, ${g(q)}, ${g(U)}, 0.0, 0.0 )\nMARKER_SUPERSONIC_OUTLET= ( outlet, 0.0 )\nMARKER_PLOTTING= ( wall )\nMARKER_MONITORING= ( wall )`; about = `Inviscid Mach ${o.M} flow over a ${o.th} degree wedge.`;
    } else {
      const turb = o.kind === "rans", L = 1, Re = o.Re, nx = 80, n0 = 20, ny = o.n, d = turb ? 0.38 / Math.pow(Re, 0.2) : 5 / Math.sqrt(Re) * (1 + 0.1 * o.M ** 2), H = Math.max(0.3, 6 * d), cf = turb ? 0.026 / Math.pow(Re, 1 / 7) : 0.664 / Math.sqrt(Re), y1 = turb ? 0.8 / (Re * Math.sqrt(cf / 2)) : d / 25, gr = grade(H, ny, y1), r = Math.pow(gr, 1 / (ny - 1)), y = j => y1 * (Math.pow(r, j) - 1) / (r - 1), st = 1.045, sx = i => (Math.pow(st, i) - 1) / (Math.pow(st, nx) - 1), s0 = i => -0.25 * (Math.pow(1.2, n0 - i) - 1) / (Math.pow(1.2, n0) - 1), X = i => i < n0 ? s0(i) : sx(i - n0) * L, sup = o.M > 1;
      F["mesh.su2"] = su2mesh(i => X(i), (i, j) => y(j) * (j === ny ? H / y(ny) : 1), nx + n0, ny, [["symmetry", seg(n0, i => [i, 0])], ["wall", seg(nx, i => [n0 + i, 0])], ["outlet", seg(ny, j => [nx + n0, j])], ["farfield", seg(ny, j => [0, ny - j]).concat(seg(nx + n0, i => [nx + n0 - i, ny]))]]);
      const Raw = 1 + (turb ? 0.89 : 0.85) * 0.2 * o.M ** 2, Tw = o.tw * o.T * Raw, rho = Re * mu / U; void rho; mk = `${o.tw >= 1 ? "% Adiabatic wall: zero heat flux\nMARKER_HEATFLUX= ( wall, 0.0 )" : `% Cold wall: name, temperature in K (${o.tw} times the adiabatic wall temperature)\nMARKER_ISOTHERMAL= ( wall, ${g(Tw, 5)} )`}\nMARKER_SYM= ( symmetry )\nMARKER_FAR= ( farfield${sup ? "" : ", outlet"} )${sup ? "\nMARKER_SUPERSONIC_OUTLET= ( outlet, 0.0 )" : ""}\nMARKER_PLOTTING= ( wall )\nMARKER_MONITORING= ( wall )`; about = `${turb ? "Turbulent (SA)" : "Laminar"} flat plate, Mach ${o.M}, Re_L = ${g(Re, 3)}.`;
    }
    conv = o.M > 1.2 ? "HLLC" : visc ? "ROE" : "JST"; const cfl = o.M > 4 ? 2 : visc ? 10 : 5, muscl = true;
    F["case.cfg"] = `% ${about}
% Run with:  SU2_CFD case.cfg      or in parallel:  mpirun -n 4 SU2_CFD case.cfg

% ---------------- Physics ----------------
SOLVER= ${!visc ? "EULER" : o.kind === "rans" ? "RANS" : "NAVIER_STOKES"}
KIND_TURB_MODEL= ${o.kind === "rans" ? "SA" : "NONE"}
MATH_PROBLEM= DIRECT
RESTART_SOL= NO

% ---------------- Freestream ----------------
MACH_NUMBER= ${o.M}
AOA= 0.0
FREESTREAM_TEMPERATURE= ${g(o.T)}
${visc ? `% Density follows from the Reynolds number
INIT_OPTION= REYNOLDS
REYNOLDS_NUMBER= ${g(o.Re)}
REYNOLDS_LENGTH= 1.0` : `INIT_OPTION= TD_CONDITIONS
FREESTREAM_PRESSURE= ${g(o.p)}`}

% ---------------- Reference values ----------------
REF_ORIGIN_MOMENT_X= 0.0
REF_ORIGIN_MOMENT_Y= 0.0
REF_ORIGIN_MOMENT_Z= 0.0
REF_LENGTH= 1.0
REF_AREA= 1.0
% Solve in scaled variables, so the residuals are easy to compare between cases
REF_DIMENSIONALIZATION= FREESTREAM_VEL_EQ_MACH

% ---------------- Boundary conditions ----------------
${mk}

% ---------------- Numerics ----------------
NUM_METHOD_GRAD= WEIGHTED_LEAST_SQUARES
CONV_NUM_METHOD_FLOW= ${conv}
${conv === "JST" ? "JST_SENSOR_COEFF= ( 0.5, 0.02 )" : `MUSCL_FLOW= ${muscl ? "YES" : "NO"}
SLOPE_LIMITER_FLOW= ${o.M > 1.2 ? "VENKATAKRISHNAN\nVENKAT_LIMITER_COEFF= 0.05" : "NONE"}`}
TIME_DISCRE_FLOW= EULER_IMPLICIT${o.kind === "rans" ? "\nCONV_NUM_METHOD_TURB= SCALAR_UPWIND\nMUSCL_TURB= NO\nTIME_DISCRE_TURB= EULER_IMPLICIT" : ""}
CFL_NUMBER= ${cfl}
CFL_ADAPT= YES
% Factor down, factor up, smallest CFL, largest CFL
CFL_ADAPT_PARAM= ( 0.1, 1.2, ${Math.min(1, cfl)}, ${o.M > 4 ? 50 : 500} )
LINEAR_SOLVER= FGMRES
LINEAR_SOLVER_PREC= ILU
LINEAR_SOLVER_ERROR= 1E-4
LINEAR_SOLVER_ITER= 10

% ---------------- Stopping ----------------
ITER= ${o.iter || 3000}
CONV_FIELD= RMS_DENSITY
CONV_RESIDUAL_MINVAL= -10
CONV_STARTITER= 10

% ---------------- Files ----------------
MESH_FILENAME= mesh.su2
MESH_FORMAT= SU2
TABULAR_FORMAT= CSV
VOLUME_OUTPUT= ( COORDINATES, SOLUTION, PRIMITIVE )
% NO also writes pressure, temperature, skin friction and heat flux to surface.csv
WRT_RESTART_COMPACT= NO
OUTPUT_FILES= ( RESTART, PARAVIEW, SURFACE_CSV )
OUTPUT_WRT_FREQ= 500
SCREEN_OUTPUT= ( INNER_ITER, RMS_DENSITY, RMS_ENERGY, LIFT, DRAG )
HISTORY_OUTPUT= ( ITER, RMS_RES, AERO_COEFF )
${extra}`;
    return { files: F, about, meta: { U, mu } };
  }

  // ---------- Slurm ----------
  function slurm(o) {
    const h = Math.floor(o.hours), m = Math.round((o.hours - h) * 60), t = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`, tot = o.nodes * o.tasks, W = [];
    if (o.tasks * o.threads > o.cores) W.push(`This asks for ${o.tasks * o.threads} cores on each node, but a node has ${o.cores}.`); else if (o.tasks * o.threads < o.cores && o.nodes > 1) W.push(`Each node uses ${o.tasks * o.threads} of its ${o.cores} cores. Fill nodes before you add more.`); if (o.cells && o.cells / tot < 20000 && tot > 1) W.push(`That is ${Math.round(o.cells / tot).toLocaleString("en-US")} cells per task. Below about 20,000, communication usually costs more than it saves.`); if (o.hours > 24) W.push("Long jobs wait longer in the queue. Consider a shorter limit with restarts.");
    const s = `#!/bin/bash
#SBATCH --job-name=${o.name}
#SBATCH --account=${o.account}          # your allocation; run "slist" or ask your group
${o.part ? `#SBATCH --partition=${o.part}\n` : ""}#SBATCH --nodes=${o.nodes}
#SBATCH --ntasks-per-node=${o.tasks}      # MPI ranks on each node
#SBATCH --cpus-per-task=${o.threads}        # OpenMP threads for each rank
#SBATCH --time=${t}           # hours:minutes:seconds, then the job is killed
${o.gpu ? `#SBATCH --gpus-per-node=${o.gpu}\n` : ""}#SBATCH --output=%x-%j.out         # %x is the job name, %j the job number

set -euo pipefail                  # stop at the first error
module purge
module load ${o.mods}

export OMP_NUM_THREADS=$SLURM_CPUS_PER_TASK
cd "$SLURM_SUBMIT_DIR"

echo "Started $(date) on $SLURM_JOB_NODELIST with $SLURM_NTASKS tasks"
srun ${o.prog}
echo "Finished $(date)"
`; return { files: { "job.sh": s }, warn: W, hours: tot * o.threads * o.hours };
  }
  // ---------- zip, stored without compression ----------
  function zip(files, dir) { const enc = new TextEncoder(), T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; }, L = [], C = []; let off = 0; const u = (n, v) => Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 255); for (const [f, s] of Object.entries(files)) { const nm = enc.encode(dir + "/" + f), d = enc.encode(s), h = [...u(2, 0), ...u(2, 0), ...u(2, 0), ...u(2, 0x5A21), ...u(4, crc(d)), ...u(4, d.length), ...u(4, d.length), ...u(2, nm.length), ...u(2, 0)]; L.push(new Uint8Array([0x50, 0x4B, 3, 4, 20, 0, ...h]), nm, d); C.push(new Uint8Array([0x50, 0x4B, 1, 2, 20, 3, 20, 0, ...h, ...u(2, 0), ...u(2, 0), ...u(2, 0), ...u(4, (/^All/.test(f) ? 0x81ED : 0x81A4) << 16), ...u(4, off)]), nm); off += 30 + nm.length + d.length; } const cs = C.reduce((a, b) => a + b.length, 0), n = Object.keys(files).length; const parts = [...L, ...C, new Uint8Array([0x50, 0x4B, 5, 6, 0, 0, 0, 0, ...u(2, n), ...u(2, n), ...u(4, cs), ...u(4, off), 0, 0])], out = new Uint8Array(parts.reduce((a, b) => a + b.length, 0)); let p = 0; for (const b of parts) { out.set(b, p); p += b.length; } return out; }
  root.CASES = { foam, su2, slurm, zip }; if (typeof module !== "undefined") module.exports = root.CASES;
})(typeof window !== "undefined" ? window : globalThis);
