"use strict";
/* Grammar page: topics come from source/grammar.md; {{widgets}} are filled in here. */

const GRAMMAR_WIDGETS = {
  "verb-tables": el => {
    el.innerHTML = Object.keys(DATA.conjugations).filter(v => DATA.conjugations[v].type === "irregular")
      .map(v => `<details class="tensebox"><summary>${esc(v)}</summary>${verbTable(v)}</details>`).join("");
  },
  "contraction-exercise": el => mountContractionExercise(el),
  "verb-preps-list": el => {
    el.innerHTML = DATA.verbPreps.filter(inLevel).map(x => `<p><b>${esc(x.es)}</b> → ${esc(x.it)}</p>`).join("");
  },
};

function renderGrammar(section) {
  const topics = DATA.grammar.filter(inLevel);
  section.innerHTML = `<div class="panel"><h2>Grammatica spagnola</h2>` +
    (topics.length ? "" : `<p class="muted">Nessun argomento per questo livello.</p>`) + `</div>` +
    topics.map(t => `<div class="grammarbox"><h3>${esc(t.title)} <span class="levelbadge">${esc(levelLabel(t.level))}</span></h3>${t.html}</div>`).join("");
  section.querySelectorAll("[data-widget]").forEach(el => GRAMMAR_WIDGETS[el.dataset.widget](el));
}

registerPage({ id: "grammar", label: "Grammatica", render: renderGrammar });
