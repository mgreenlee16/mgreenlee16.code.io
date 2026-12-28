// How tracks and pages are grouped: the menus of the top bar, the lessons page and the home page.
const { LANGS } = require("../content/langs.js");
exports.GROUPS = [
  { id: "languages", title: "Programming languages", tracks: ["python", "matlab", "c", "cpp", "languages"] },
  { id: "simulation", title: "Simulation", tracks: ["cfd", "hypersonics", "openfoam", "su2", "ansys", "fea", "gnc"] },
  { id: "skills", title: "Skills and tools", tracks: ["foundations", "numerics", "hpc", "design", "data", "practice"] },
];
const T = (id, t, s) => [t, "lessons.html#" + id, s];
exports.MENUS = [
  { t: "Languages", cols: [["Learn one", LANGS.map(l => [l.name, `lang/${l.id}.html`]).concat([["JavaScript, SQL and more", "learn/languages/web.html"]])], ["Between languages", [["Compare two languages", "compare.html", "The same code side by side"], ["Find a topic in each", "compare.html#topics", "Arrays, files, errors and more"], ["Which one to learn", "learn/languages/choosing.html", "By job and by course"]]]] },
  { t: "Simulation", cols: [["CFD", [T("cfd", "CFD theory"), T("hypersonics", "Hypersonic CFD"), T("openfoam", "OpenFOAM"), T("su2", "SU2"), T("ansys", "Ansys and commercial CFD")]], ["Structures and control", [T("fea", "Finite elements"), T("gnc", "GNC and Simulink")]]] },
  { t: "Skills", cols: [["Computing", [T("foundations", "Shell, Git and compilers"), T("numerics", "Numerical methods"), T("hpc", "Parallel computing")]], ["Engineering", [T("design", "Geometry, meshing, design"), T("data", "Data and machine learning"), T("practice", "Papers, codes and career")]]] },
  { t: "Practice", cols: [["Test yourself", [["Questions", "practice.html", "Mostly written answers"], ["Coding exercises", "practice.html#exercises", "Whole functions, checked"], ["Flashcards", "cards.html", "Commands and syntax"]]], ["Try things", [["Playground", "playground.html", "Write and run any code"], ["Interactive labs", "labs.html", "Simulations in the page"]]]] },
  { t: "Guide", cols: [["Find your way", [["All lessons", "lessons.html"], ["Study plans", "plans.html"], ["Tool atlas", "atlas.html"], ["About this site", "about.html"]]]] },
];
