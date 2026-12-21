"use strict";
/* Sentence translation, filtered by level and tense, with review of wrong sentences. */

const sent = { index: 0, tenseFilters: [], onlyWrong: false };

function sentencePool() {
  const wrong = profileData().sentenceWrong;
  return ordered(DATA.sentences).filter(s => inLevel(s) &&
    (!sent.tenseFilters.length || s.tenses.some(t => sent.tenseFilters.includes(t))) &&
    (!sent.onlyWrong || wrong.includes(s.id)));
}

function renderSentences(section) {
  const scrollY = window.scrollY;
  const available = tenseOrder(unique(DATA.sentences.filter(inLevel).flatMap(s => s.tenses)));
  sent.tenseFilters = sent.tenseFilters.filter(t => available.includes(t));
  const pool = sentencePool();
  const item = pool.length ? pool[sent.index % pool.length] : null;
  const itEs = state.direction === "it-es";
  const source = item ? (itEs ? item.it[0] : item.es[0]) : "Nessuna frase disponibile per questa selezione.";
  const targets = item ? (itEs ? item.es : item.it) : [];
  const wrongCount = profileData().sentenceWrong.length;
  const dis = item ? "" : "disabled";

  section.innerHTML = `<div class="panel">
    <div class="muted">FRASI · ${pool.length ? sent.index % pool.length + 1 : 0} / ${pool.length}${item ? " · " + esc(levelLabel(item.level)) : ""}</div>
    <div class="sentencefilters">${tenseFilterHtml(available, sent.tenseFilters, "Tempi da allenare")}
      <label class="inlinecheck"><span><input type="checkbox" id="onlyWrongSentences" ${sent.onlyWrong ? "checked" : ""}> Solo frasi sbagliate (${wrongCount})</span></label>
      <button class="directiontoggle" id="switchSentence">Inverti direzione</button></div>
    <h2>Traduci ${itEs ? "in spagnolo" : "in italiano"}</h2>
    <div class="sentence">${esc(source)}${item ? ` <button class="sound" data-say="${esc(item.es[0])}" aria-label="Ascolta la frase spagnola">🔊</button>` : ""}</div>
    ${item ? `<div class="muted">${item.tenses.map(t => esc(TENSES[t])).join(" · ")}</div>` : ""}
    <textarea class="sentenceanswer" id="sentenceAnswer" placeholder="Scrivi la traduzione… (Invio per verificare)" ${dis}></textarea>
    <div class="rowbuttons"><button class="primary" id="checkSentence" ${dis}>Verifica</button>
      <button class="secondary" id="showSentence" ${dis}>Mostra soluzione</button>
      <button class="secondary" id="nextSentence" ${dis}>Frase successiva →</button>
      <button class="secondary" id="randomSentence" ${dis}>Casuale</button></div>
    <div id="sentenceResult"></div></div>`;

  bindTenseFilter(section, sel => { sent.tenseFilters = sel; sent.index = 0; renderSentences(section); });
  $("#onlyWrongSentences").onchange = e => { sent.onlyWrong = e.target.checked; sent.index = 0; renderSentences(section); };
  $("#switchSentence").onclick = () => { state.direction = itEs ? "es-it" : "it-es"; saveUi(); renderSentences(section); };
  if (item) {
    const panel = section.querySelector(".panel");
    const showResult = (entered, ok) => {
      const others = targets.slice(1);
      $("#sentenceResult").innerHTML = `<div class="sentence-answer-result ${ok === null ? "" : ok ? "is-correct" : "is-wrong"}">` +
        `<span class="entered-sentence">${esc(entered || "—")}</span><strong>${esc(targets[0])}</strong>` +
        (others.length ? `<span class="muted">Anche corretto: ${others.map(esc).join(" · ")}</span>` : "") + `</div>`;
      panel.classList.toggle("is-correct", ok === true);
      panel.classList.toggle("is-wrong", ok === false);
    };
    const check = () => {
      const entered = $("#sentenceAnswer").value, ok = matches(entered, targets);
      setInList("sentenceWrong", item.id, !ok);
      showResult(entered, ok);
    };
    $("#checkSentence").onclick = check;
    $("#sentenceAnswer").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); check(); } };
    $("#showSentence").onclick = () => showResult($("#sentenceAnswer").value, null);
    $("#nextSentence").onclick = () => { sent.index++; renderSentences(section); };
    $("#randomSentence").onclick = () => { sent.index = Math.floor(Math.random() * pool.length); renderSentences(section); };
  }
  window.scrollTo(0, scrollY);
}

registerPage({
  id: "sentences",
  label: "Frasi",
  render: (section, opts) => { if (opts.orderChanged) sent.index = 0; renderSentences(section); },
  next: () => { sent.index++; renderSentences(document.getElementById("page-sentences")); },
});
