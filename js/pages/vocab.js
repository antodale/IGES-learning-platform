"use strict";
/* Vocabulary trainer: filters, flash card, answer check, review of wrong and skipped words. */

const vocab = {
  group: "all", theme: "all", mode: "all", kind: "all", query: "",
  currentId: null, index: 0,
  show: false,          // solution visible
  lastResult: null,     // true / false after "Verifica", null after "Mostra soluzione"
  lastInput: "",
  savedTraining: false, savedOrder: [],
  holdId: null,         // in review modes, keep a just-solved word on screen until "Prossima"
  nextId: null,
  keepFocus: false,
};
const THEMES = unique(DATA.vocab.flatMap(v => v.themes)).sort((a, b) => a.localeCompare(b, "it"));

// Accepted article forms. A word article needs a space after it, so "imparare" never loses its "i".
const ARTICLE_RE = /^(?:(?:el|la|los|las|un|una|il|lo|gli|le|i|uno)\s+|(?:l|un)['’]\s*)/i;
const formsOf = s => String(s || "").split(/\s*[,;]\s*/).map(x => x.trim()).filter(Boolean);
const singularOf = s => formsOf(s)[0] || String(s || "").trim();
const pluralOf = s => formsOf(s).slice(1).join(", ");
const feminineOf = s => { const x = singularOf(s); return /o$/i.test(x) ? x.slice(0, -1) + "a" : x; };

/** Answers accepted for a word: singular form, each "a / b" alternative, each also without article. */
function acceptedFor(v, direction) {
  const raw = direction === "it-es" ? v.es : v.it;
  const out = [];
  for (const alt of singularOf(raw).split(/\s+\/\s+/)) {
    out.push(alt);
    const bare = alt.replace(ARTICLE_RE, "");
    if (bare && bare !== alt) out.push(bare);
  }
  return unique(out);
}

/** Conjugation table name for a verb entry ("participar en" -> "participar"), if one exists. */
function matchVerb(v) {
  if (v.group !== "Verben") return null;
  const first = v.es.toLowerCase().trim().split(/[ ,;]/)[0];
  return DATA.conjugations[first] ? first : null;
}

function vocabList() {
  const p = profileData(), q = clean(vocab.query);
  let result = DATA.vocab.filter(v =>
    (!vocab.savedTraining || p.saved.includes(v.id)) &&
    inLevel(v) &&
    (vocab.group === "all" || v.group === vocab.group) &&
    (vocab.group !== "Konjunktionen" || vocab.kind === "all" || v.kind === vocab.kind) &&
    (vocab.theme === "all" || v.themes.includes(vocab.theme)) &&
    (!q || clean([v.es, v.it, v.de].join(" ")).includes(q)) &&
    (vocab.mode === "all" ||
      (vocab.mode === "wrong" && (p.wrong.includes(v.id) || vocab.holdId === v.id)) ||
      (vocab.mode === "skipped" && (p.skipped.includes(v.id) || vocab.holdId === v.id))));
  if (vocab.savedTraining && vocab.savedOrder.length) {
    const order = new Map(vocab.savedOrder.map((id, i) => [id, i]));
    result.sort((a, b) => (order.has(a.id) ? order.get(a.id) : 1e9) - (order.has(b.id) ? order.get(b.id) : 1e9));
    return result;
  }
  return ordered(result);
}

function resetCard() {
  vocab.currentId = null; vocab.index = 0; vocab.show = false; vocab.lastResult = null; vocab.lastInput = "";
}

function mountVocab(section) {
  section.innerHTML = `<div class="filters">
    <label>Categoria<select id="group"></select></label>
    <label>Tema<select id="theme"></select></label>
    <label>Ripasso<select id="mode"><option value="all">Tutte le parole</option><option value="wrong">Risposte errate</option><option value="skipped">Parole saltate</option></select></label>
    <label hidden>Tipo di congiunzione<select id="conjFilter"></select></label>
    <label class="searchlabel">Cerca<input id="search" placeholder="Cerca una parola…" autocomplete="off"></label>
  </div><div id="count" class="count"></div><article id="card"></article>`;
  $("#group").innerHTML = `<option value="all">Tutte le parole</option>` +
    Object.keys(GROUP_LABELS).map(g => `<option value="${esc(g)}">${esc(GROUP_LABELS[g])}</option>`).join("");
  $("#theme").innerHTML = `<option value="all">Tutti i temi</option>` +
    THEMES.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
  $("#conjFilter").innerHTML = `<option value="all">Tutte</option>` +
    Object.keys(CONJ_KIND_LABELS).map(k => `<option value="${k}">${esc(CONJ_KIND_LABELS[k])}</option>`).join("");
  const onFilter = (key, el) => () => { vocab[key] = el.value; vocab.savedTraining = false; resetCard(); renderVocab(); };
  $("#group").onchange = onFilter("group", $("#group"));
  $("#theme").onchange = onFilter("theme", $("#theme"));
  $("#mode").onchange = onFilter("mode", $("#mode"));
  $("#conjFilter").onchange = onFilter("kind", $("#conjFilter"));
  $("#search").oninput = onFilter("query", $("#search"));
}

function renderVocab() {
  const savedScroll = window.scrollY;
  const hadInputFocus = document.activeElement && document.activeElement.id === "answer";
  $("#group").value = vocab.group; $("#theme").value = vocab.theme; $("#mode").value = vocab.mode;
  $("#conjFilter").value = vocab.kind; $("#conjFilter").closest("label").hidden = vocab.group !== "Konjunktionen";
  if ($("#search").value !== vocab.query) $("#search").value = vocab.query;

  const arr = vocabList(), p = profileData(), card = $("#card");
  $("#count").textContent = `${arr.length} parole · ${Object.keys(p.done).length} ripassate` +
    (vocab.savedTraining ? " · allenamento parole salvate" : "");
  if (!arr.length) {
    card.className = "";
    card.innerHTML = `<div class="empty">Nessuna parola in questa selezione.<br>Modifica i filtri o il livello.</div>`;
    return;
  }
  if (!arr.some(v => v.id === vocab.currentId)) vocab.currentId = arr[Math.min(vocab.index, arr.length - 1)].id;
  const v = arr.find(x => x.id === vocab.currentId);
  vocab.index = arr.indexOf(v);

  const itEs = state.direction === "it-es";
  const source = itEs ? v.it : v.es, target = itEs ? v.es : v.it;
  const targetSing = singularOf(target), targetPlural = pluralOf(target);
  const targetLabel = itEs ? "ESPAÑOL" : "ITALIANO", promptLabel = itEs ? "ITALIANO" : "ESPAÑOL";
  let extras = v.group === "Substantive" && targetPlural ? `<span class="inline-extra">Plurale: ${esc(targetPlural)}</span>` : "";
  const fem = v.group === "Adjektive" ? feminineOf(target) : "";
  if (fem && fem !== targetSing) extras += `<span class="inline-extra feminine">${esc(fem)}</span>`;
  const firstWord = singularOf(v.es).split(" ")[0];
  const related = v.group === "Verben" ? DATA.verbPreps.filter(x => x.es.split(" ")[0] === firstWord) : [];
  const prepHtml = related.length ? `<div class="verb-preps-hint"><small>PREPOSIZIONI DA IMPARARE CON IL VERBO</small>` +
    related.map(x => `<p><b>${esc(x.es)}</b> · ${esc(x.it)}</p>`).join("") + `</div>` : "";
  const verb = matchVerb(v);
  const verbOverview = verb ? `<details class="quickconj"><summary>Coniugazione rapida · ${esc(verb)}</summary>${verbTable(verb, true)}</details>` : "";
  const saved = p.saved.includes(v.id);
  const say = esc(singularOf(v.es));
  const feedback = vocab.lastResult === null ? "Soluzione mostrata." : vocab.lastResult ? "Risposta corretta." : "Confronta la tua risposta con la soluzione.";

  card.className = vocab.lastResult === null ? "" : "resultcard " + (vocab.lastResult ? "is-correct" : "is-wrong");
  card.innerHTML = `<div class="cardtop"><span>${esc(GROUP_LABELS[v.group] || v.group)} · ${esc(levelLabel(v.level))}</span><span>${vocab.index + 1} / ${arr.length}</span></div>
    <div class="directionbar"><span>${promptLabel} → ${targetLabel}</span><div class="topcardactions">
      <button class="bookmark ${saved ? "active" : ""}" id="bookmark">${saved ? "★ Salvato" : "☆ Segna"}</button>
      <button class="directiontoggle" id="switchDirection">Inverti direzione</button></div></div>
    <div class="prompt">${esc(singularOf(source))} <button class="sound prompt-sound" data-say="${say}" aria-label="Ascolta la pronuncia">🔊</button></div>
    <div class="dehint">TEDESCO · ${esc(v.de)}</div>
    <input id="answer" class="answer" autocomplete="off" autocapitalize="off" enterkeyhint="done" placeholder="${itEs ? "Traduci in spagnolo…" : "Traduci in italiano…"}">
    <div class="cardactions">${vocab.show
      ? `<button class="primary" id="nextFromSolution">Prossima →</button>`
      : `<button class="primary" id="check">Verifica</button><button class="secondary" id="showSolution">Mostra soluzione</button>`}</div>
    ${vocab.show ? `<div class="answerbox"><div class="solutionline"><small>${targetLabel}</small><div class="solutionvalues"><strong>${esc(targetSing)}</strong>${extras}</div>
      <button class="sound vocab-sound" data-say="${say}" aria-label="Ascolta">🔊</button></div>
      <div class="entered-answer"><small>LA TUA RISPOSTA</small><span>${esc(vocab.lastInput || "—")}</span></div></div>
      <div class="feedback ${vocab.lastResult === null ? "neutral" : vocab.lastResult ? "good" : "bad"}">${feedback}</div>${prepHtml}` : ""}
    ${verbOverview}
    ${vocab.show ? "" : `<div class="bottomnav"><button class="primary" id="nextBottom">Prossima →</button></div>`}`;

  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on("check", () => checkWord(v));
  on("showSolution", () => revealWord());
  on("nextBottom", nextWord);
  on("nextFromSolution", nextWord);
  on("bookmark", () => { setInList("saved", v.id, !profileData().saved.includes(v.id)); vocab.keepFocus = true; renderVocab(); });
  on("switchDirection", () => {
    state.direction = itEs ? "es-it" : "it-es"; saveUi();
    vocab.show = false; vocab.lastResult = null; vocab.lastInput = ""; vocab.keepFocus = true; renderVocab();
  });
  $("#answer").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); vocab.show ? nextWord() : checkWord(v); } };
  if (hadInputFocus || vocab.keepFocus) {
    $("#answer").focus({ preventScroll: true });
    vocab.keepFocus = false;
  }
  window.scrollTo(0, savedScroll);
}

function checkWord(v) {
  if (vocab.show) return;
  const input = $("#answer").value.trim(), ok = matches(input, acceptedFor(v, state.direction));
  const p = profileData();
  vocab.lastInput = input;
  p.done[v.id] = true;
  if (ok) {
    if (vocab.mode !== "all") {  // the word leaves the review list: remember where to continue
      const before = vocabList(), idx = before.findIndex(x => x.id === v.id);
      const following = before[(idx + 1) % before.length];
      vocab.nextId = following && following.id !== v.id ? following.id : null;
      vocab.holdId = v.id;
    }
    p.wrong = p.wrong.filter(x => x !== v.id);
    p.skipped = p.skipped.filter(x => x !== v.id);
  } else if (!p.wrong.includes(v.id)) {
    p.wrong.push(v.id);
  }
  save();
  vocab.show = true; vocab.lastResult = ok; vocab.keepFocus = true;
  renderVocab();
}

function revealWord() {
  if (vocab.show) return;
  vocab.lastInput = $("#answer").value.trim();
  vocab.show = true; vocab.lastResult = null; vocab.keepFocus = true;
  renderVocab();
}

/** Go to the next word. Leaving a word without answering or revealing it marks it as skipped. */
function nextWord() {
  if (!vocab.show && vocab.currentId) setInList("skipped", vocab.currentId, true);
  vocab.holdId = null;
  const a = vocabList();
  if (a.length) {
    const next = vocab.nextId && a.find(v => v.id === vocab.nextId);
    if (next) {
      vocab.currentId = next.id;
    } else {
      const current = a.findIndex(v => v.id === vocab.currentId);
      vocab.currentId = a[(current + 1) % a.length].id;
    }
    vocab.index = a.findIndex(v => v.id === vocab.currentId);
  }
  vocab.nextId = null;
  vocab.show = false; vocab.lastResult = null; vocab.lastInput = ""; vocab.keepFocus = true;
  renderVocab();
}

/** Called by the "Salvati" page: train only the bookmarked words, shuffled. */
function startSavedTraining() {
  Object.assign(vocab, { savedTraining: true, savedOrder: shuffle(profileData().saved), mode: "all", group: "all", theme: "all", query: "" });
  resetCard();
  showPage("learn", { keepSavedTraining: true });
}

registerPage({
  id: "learn",
  label: "Vocaboli",
  mount: mountVocab,
  render: (section, opts) => {
    // Opening the page from the menu ends a saved-words session; a level/profile refresh does not.
    if (opts.navigated && !opts.keepSavedTraining) vocab.savedTraining = false;
    if (opts.profileChanged || opts.orderChanged) resetCard();
    renderVocab();
  },
  next: nextWord,
});
