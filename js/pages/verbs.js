"use strict";
/* Conjugation trainer: two random questions per verb, then the full table; review of wrong forms. */

const verbsPage = { tenseFilters: [], quiz: null };

/** Tenses of a verb that can be asked, restricted to the selected filters. */
function askableTenses(verb) {
  const forms = DATA.conjugations[verb].forms;
  return tenseOrder(Object.keys(forms)).filter(t => !verbsPage.tenseFilters.length || verbsPage.tenseFilters.includes(t));
}
function randomQuestion(verb, tenses) {
  const forms = DATA.conjugations[verb].forms;
  const tense = tenses[Math.floor(Math.random() * tenses.length)];
  const person = Math.floor(Math.random() * forms[tense].length);
  return { verb, tense, person, answer: forms[tense][person] };
}
const conjKey = q => q.verb + "|" + q.tense + "|" + q.person;

function startQuiz(verb) {
  const available = askableTenses(verb);
  if (!available.length) return;
  const q1 = randomQuestion(verb, available);
  const rest = available.filter(t => t !== q1.tense);
  const q2 = randomQuestion(verb, rest.length ? rest : available);
  verbsPage.quiz = { verb, review: false, questions: [q1, q2], step: 0, answers: [] };
  renderQuiz();
}
function startReview() {
  // Only forms that still exist in the data (a verb could have been removed from the sources).
  const items = profileData().conjWrong.filter(q => {
    const e = DATA.conjugations[q.verb];
    return e && e.forms[q.tense] && e.forms[q.tense][q.person] !== undefined;
  }).map(q => Object.assign({}, q, { answer: DATA.conjugations[q.verb].forms[q.tense][q.person] }));
  if (!items.length) return;
  verbsPage.quiz = { verb: null, review: true, questions: shuffle(items).slice(0, 10), step: 0, answers: [] };
  renderQuiz();
}

function renderQuiz() {
  const quiz = verbsPage.quiz, q = quiz.questions[quiz.step], el = $("#page-verbs");
  const title = quiz.review ? "RIPASSO ERRORI" : "VERIFICA CONIUGAZIONE";
  el.innerHTML = `<div class="panel"><div class="muted">${title} · DOMANDA ${quiz.step + 1} DI ${quiz.questions.length}</div>
    <h2>${esc(q.verb)}</h2><div class="quizprompt">${esc(TENSES[q.tense])} · ${esc(personsFor(q.tense)[q.person])}</div>
    <input id="conjAnswer" class="quizinput" placeholder="Scrivi la forma…" autocomplete="off" autocapitalize="off">
    <div class="rowbuttons"><button class="primary" id="submitConj">Verifica</button><button class="secondary" id="skipConj">Salta</button></div></div>`;
  $("#submitConj").onclick = () => answerConj(false);
  $("#skipConj").onclick = () => answerConj(true);
  $("#conjAnswer").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); answerConj(false); } };
  $("#conjAnswer").focus({ preventScroll: true });
}

function answerConj(skip) {
  const quiz = verbsPage.quiz, q = quiz.questions[quiz.step];
  const input = skip ? "" : $("#conjAnswer").value.trim();
  const ok = matches(input, [q.answer]);
  quiz.answers.push({ q, input, ok });
  const p = profileData();
  p.conjWrong = p.conjWrong.filter(x => conjKey(x) !== conjKey(q));
  if (!ok) p.conjWrong.push({ verb: q.verb, tense: q.tense, person: q.person, answer: q.answer });
  save();
  quiz.step++;
  if (quiz.step < quiz.questions.length) renderQuiz(); else renderQuizResult();
}

function renderQuizResult() {
  const quiz = verbsPage.quiz;
  const rows = quiz.answers.map(a =>
    `<div class="quiz-answer-row ${a.ok ? "is-correct" : "is-wrong"}"><b>${quiz.review ? esc(a.q.verb) + " · " : ""}${esc(TENSES[a.q.tense])} · ${esc(personsFor(a.q.tense)[a.q.person])}</b>` +
    `<span>La tua risposta: ${esc(a.input || "—")}</span><strong>${esc(a.q.answer)}</strong></div>`).join("");
  const remaining = profileData().conjWrong.length;
  $("#page-verbs").innerHTML = quiz.review
    ? `<div class="panel"><h2>Ripasso completato</h2><p>Forme ancora da ripassare: ${remaining}.</p>${rows}
        <div class="rowbuttons">${remaining ? `<button class="primary" id="againQuiz">Continua il ripasso</button>` : ""}<button class="secondary" id="backVerbs">Tutti i verbi</button></div></div>`
    : `<div class="panel"><h2>Coniugazione: ${esc(quiz.verb)}</h2><p>Hai completato le due domande. Ecco la panoramica delle forme.</p>${rows}${verbTable(quiz.verb)}
        <div class="rowbuttons"><button class="primary" id="againQuiz">Altre due domande</button><button class="secondary" id="backVerbs">Tutti i verbi</button></div></div>`;
  const again = $("#againQuiz");
  if (again) again.onclick = () => quiz.review ? startReview() : startQuiz(quiz.verb);
  $("#backVerbs").onclick = renderVerbsHome;
}

function renderVerbsHome() {
  verbsPage.quiz = null;
  const el = $("#page-verbs"), verbs = Object.keys(DATA.conjugations);
  const available = tenseOrder(unique(verbs.flatMap(v => Object.keys(DATA.conjugations[v].forms))));
  const button = v => `<button class="secondary" data-verb="${esc(v)}" ${askableTenses(v).length ? "" : "disabled"}>${esc(v)}</button>`;
  const irregular = verbs.filter(v => !DATA.conjugations[v].generated), regular = verbs.filter(v => DATA.conjugations[v].generated);
  const wrong = profileData().conjWrong.length;
  el.innerHTML = `<div class="panel"><h2>Allenamento dei verbi</h2>
    <p class="muted">Seleziona uno o più tempi. Verranno chieste esclusivamente forme appartenenti ai tempi selezionati.</p>
    ${tenseFilterHtml(available, verbsPage.tenseFilters, "")}
    <p class="muted">Scegli un verbo. Prima della tabella dovrai rispondere a due domande casuali.</p>
    <h3>Verbi modello e irregolari</h3><div class="verbpicker">${irregular.map(button).join(" ")}</div>
    ${regular.length ? `<h3>Altri verbi regolari</h3><div class="verbpicker">${regular.map(button).join(" ")}</div>` : ""}
    <div class="rowbuttons"><button class="primary" id="reviewConj" ${wrong ? "" : "disabled"}>Ripassa errori (${wrong})</button></div></div>`;
  bindTenseFilter(el, sel => { verbsPage.tenseFilters = sel; renderVerbsHome(); });
  el.querySelectorAll("[data-verb]").forEach(b => { b.onclick = () => startQuiz(b.dataset.verb); });
  $("#reviewConj").onclick = startReview;
}

registerPage({
  id: "verbs",
  label: "Verbi",
  render: (section, opts) => { if (opts.navigated || opts.profileChanged || !verbsPage.quiz) renderVerbsHome(); },
  next: renderVerbsHome,
});
