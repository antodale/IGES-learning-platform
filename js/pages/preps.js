"use strict";
/* Verb + preposition constructions (Italian sentence -> Spanish) and the al/del exercise. */

const preps = { index: 0, onlyWrong: false };

function prepPool() {
  const wrong = profileData().prepWrong;
  return ordered(DATA.verbPreps).filter(x => inLevel(x) && (!preps.onlyWrong || wrong.includes(x.id)));
}

function renderPreps(section) {
  const pool = prepPool(), item = pool.length ? pool[preps.index % pool.length] : null;
  const wrongCount = profileData().prepWrong.length, dis = item ? "" : "disabled";
  section.innerHTML = `<div class="panel">
    <div class="muted">VERBI + PREPOSIZIONI · ${item ? preps.index % pool.length + 1 : 0} / ${pool.length}${item ? " · " + esc(levelLabel(item.level)) : ""}</div>
    <div class="sentencefilters"><label class="inlinecheck"><span><input type="checkbox" id="onlyWrongPreps" ${preps.onlyWrong ? "checked" : ""}> Solo costruzioni sbagliate (${wrongCount})</span></label></div>
    <h2>Traduci in spagnolo</h2>
    ${item ? `<p class="sentence">${esc(item.exampleIt[0])}</p><p class="muted">Costruzione: ${esc(item.it)} · includi la preposizione corretta.</p>`
           : `<p class="sentence">Nessuna costruzione per questa selezione.</p>`}
    <input id="verbPrepAnswer" class="quizinput" placeholder="Traduzione spagnola…" autocomplete="off" autocapitalize="off" ${dis}>
    <div class="rowbuttons"><button class="primary" id="checkVerbPrep" ${dis}>Verifica</button>
      <button class="secondary" id="showVerbPrep" ${dis}>Mostra la soluzione</button>
      <button class="secondary" id="nextVerbPrep" ${dis}>Prossima →</button></div>
    <div id="verbPrepResult" class="quizresult"></div></div>
    <div class="grammarbox"><h3>Contrazioni e combinazioni</h3><div id="prepsContraction"></div></div>
    <div class="grammarbox"><h3>Riepilogo delle costruzioni verbali</h3>${DATA.verbPreps.filter(inLevel).map(x => `<p><b>${esc(x.es)}</b> → ${esc(x.it)}</p>`).join("")}</div>`;

  $("#onlyWrongPreps").onchange = e => { preps.onlyWrong = e.target.checked; preps.index = 0; renderPreps(section); };
  mountContractionExercise($("#prepsContraction"));
  if (!item) return;
  const solution = `<b>${esc(item.exampleEs[0])}</b> <button class="sound" data-say="${esc(item.exampleEs[0])}" aria-label="Ascolta">🔊</button> · ${esc(item.es)}`;
  const check = () => {
    const ok = matches($("#verbPrepAnswer").value, item.exampleEs);
    setInList("prepWrong", item.id, !ok);
    $("#verbPrepResult").innerHTML = (ok ? "✓ Corretto: " : "Correzione: ") + solution;
  };
  $("#checkVerbPrep").onclick = check;
  $("#verbPrepAnswer").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); check(); } };
  $("#showVerbPrep").onclick = () => { $("#verbPrepResult").innerHTML = solution; };
  $("#nextVerbPrep").onclick = () => { preps.index++; renderPreps(section); };
}

registerPage({
  id: "preps",
  label: "Preposizioni",
  render: (section, opts) => { if (opts.orderChanged) preps.index = 0; renderPreps(section); },
  next: () => { preps.index++; renderPreps(document.getElementById("page-preps")); },
});
