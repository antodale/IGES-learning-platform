"use strict";
/* Bookmarked words of the current profile. */

function renderSaved(section) {
  const ids = profileData().saved, items = DATA.vocab.filter(v => ids.includes(v.id));
  section.innerHTML = `<div class="panel"><div class="savedhead"><div><h2>Parole salvate</h2>
    <p class="muted">${items.length} parole nei segnalibri</p></div>
    <button class="primary" id="trainSaved" ${items.length ? "" : "disabled"}>Mescola e allena</button></div>
    ${items.length ? items.map(v => `<div class="savedrow"><div><b>${esc(v.it)}</b><span>${esc(v.es)}</span><small>${esc(v.de)}</small></div>` +
      `<button class="secondary unsave" data-unsave="${esc(v.id)}">Rimuovi</button></div>`).join("")
      : `<p>Non hai ancora salvato parole. Usa «Segna» sulle schede per aggiungerle qui.</p>`}</div>`;
  $("#trainSaved").onclick = startSavedTraining;
  section.querySelectorAll("[data-unsave]").forEach(b => {
    b.onclick = () => { setInList("saved", b.dataset.unsave, false); renderSaved(section); };
  });
}

registerPage({ id: "saved", label: "Salvati", render: renderSaved });
