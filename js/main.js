"use strict";
/* Start-up: builds the navigation and page sections from PAGES, wires the top bar. Loaded last. */

function showPage(id, opts) {
  const page = PAGES.find(p => p.id === id) || PAGES[0];
  state.page = page.id;
  for (const p of PAGES) {
    document.getElementById("page-" + p.id).hidden = p.id !== page.id;
    document.getElementById("nav-" + p.id).classList.toggle("navactive", p.id === page.id);
  }
  page.render(document.getElementById("page-" + page.id), Object.assign({ navigated: true }, opts));
}

/** Redraw the visible page after a change of level or profile. */
function refresh(opts) {
  const page = PAGES.find(p => p.id === state.page);
  page.render(document.getElementById("page-" + page.id), opts || {});
}

function renderTopBar() {
  $("#profile").innerHTML = Object.keys(db).map(n => `<option ${n === state.profile ? "selected" : ""}>${esc(n)}</option>`).join("");
  $("#level").innerHTML = `<option value="all">Tutti i livelli</option>` +
    DATA.levels.map(l => `<option value="${esc(l)}" ${l === state.level ? "selected" : ""}>${esc(levelLabel(l))}</option>`).join("");
}

(function start() {
  if (state.level !== "all" && !DATA.levels.includes(state.level)) state.level = "all";
  const nav = $("#nav"), pages = $("#pages");
  for (const p of PAGES) {
    const b = document.createElement("button");
    b.id = "nav-" + p.id;
    b.textContent = p.label;
    b.onclick = () => showPage(p.id);
    nav.appendChild(b);
    const s = document.createElement("section");
    s.id = "page-" + p.id;
    s.hidden = true;
    pages.appendChild(s);
    if (p.mount) p.mount(s);
  }
  renderTopBar();

  $("#profile").onchange = e => { state.profile = e.target.value; saveUi(); refresh({ profileChanged: true }); };
  $("#addProfile").onclick = () => {
    const name = (prompt("Nome del nuovo profilo:") || "").trim();
    if (!name) return;
    state.profile = name;
    profileData();
    save(); saveUi(); renderTopBar(); refresh({ profileChanged: true });
  };
  $("#level").onchange = e => { state.level = e.target.value; saveUi(); refresh({ levelChanged: true }); };
  $("#order").value = state.order;
  $("#order").onchange = e => { state.order = e.target.value; reshuffle(); saveUi(); refresh({ orderChanged: true }); };
  $("#reshuffle").onclick = () => {
    state.order = "random"; $("#order").value = "random"; reshuffle(); saveUi(); refresh({ orderChanged: true });
  };
  $("#topNext").onclick = () => {
    const page = PAGES.find(p => p.id === state.page);
    if (page.next) page.next();
  };
  // One listener for every 🔊 button, including the ones created later.
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-say]");
    if (b) speak(b.dataset.say);
  });

  showPage(PAGES.some(p => p.id === state.page) ? state.page : PAGES[0].id);

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  }
})();
