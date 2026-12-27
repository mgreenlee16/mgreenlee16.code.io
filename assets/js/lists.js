UI.$$(".ll a").forEach(a => { if (UI.P.done(a.dataset.id)) { a.parentNode.classList.add("on"); a.querySelector("i").title = "Done"; } });
