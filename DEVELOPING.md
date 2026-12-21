# Developer guide

A static web app: no server and no JS build tooling. Content lives in CSV/Markdown files, and a
Python script (standard library only) turns them into one JavaScript data file.

```
source/                 ← EDIT THESE
  vocab/*.csv           vocabulary, one file per level (all files are merged)
  sentences.csv         translation sentences
  verb_preps.csv        verb + preposition constructions
  contractions.csv      al/del exercise
  conjugations.csv      full conjugation tables (irregular verbs + hablar/comer/vivir)
  regular_verbs.csv     regular verbs: tables are generated
  grammar.md            grammar page
build.py                source/ → data/content.js (+ refreshes service-worker.js)
data/content.js         GENERATED, do not edit
index.html              page shell; loads the scripts below in order
js/core.js              shared helpers, storage, page registry, shared widgets
js/pages/*.js           one file per tab (vocab, sentences, verbs, grammar, preps, saved)
js/main.js              builds the menu from the registered pages, wires the top bar
tests/                  unit tests (build) + end-to-end browser tests
```

## Workflow

```bash
python3 build.py --check                 # validate the sources only
python3 build.py                         # validate and write data/content.js
python3 -m unittest discover tests       # build/generator tests
python3 tests/run_browser_tests.py       # drives the real app in headless Firefox (~10 s)
python3 -m http.server                   # then open http://localhost:8000
```

`build.py` stops with `file:line` messages if anything is wrong, and then writes nothing.
Always rebuild after editing `source/`. A unit test fails if `data/content.js` is out of date.

## Editing content

CSV files are UTF-8 with comma separators. In LibreOffice, choose "UTF-8" and "comma" when
opening and saving. Excel with Italian locale uses `;` by default, so use "CSV UTF-8" there.

**Vocabulary** (`source/vocab/*.csv`): `id,level,group,es,it,de,themes,kind`
- `id`: `v` + number, unique and **never reused or renumbered**. Progress is stored by id.
  The build error message suggests the next free id.
- `level`: `A1`, `A2`, `A1-A2`, `B1`, `B2`, `C1`, `C2`. The level selector shows only the levels in use.
- `group`: `Substantive`, `Adjektive`, `Verben`, `Adverbien`, `Präpositionen`, `Pronomen`,
  `Konjunktionen`, `Sonstige Ausdrücke`.
- `es`/`it`: the first comma-separated form is the answer. For nouns, the rest is shown as the plural
  (`el hombre, los hombres`). Alternatives go with ` / ` (`voi / loro`). Don't use commas for synonyms.
- `themes`: several themes are separated by `|`. Leave the field empty if none applies.
- `kind`: only for `Konjunktionen`: `coordinanti`, `avversative`, `causali`, `temporali`,
  `condizionali`, `concessive`, `finali`, `consecutive`, `comparative`, `connettivi`.

To add a new level, create `source/vocab/b2.csv` with the same header. Nothing else is needed.

**Sentences**: `id,level,tenses,es,it`. `tenses` holds one or more tense keys separated by `|`
(`presente`, `perfecto`, `indefinido`, `imperfecto`, `pluscuamperfecto`, `futuroProximo`, `futuro`,
`condicional`, `condicionalCompuesto`, `subjuntivo`, `subjuntivoPerfecto`, `subjuntivoImperfecto`,
`subjuntivoPluscuamperfecto`, `imperativoAfirmativo`, `imperativoNegativo`). Alternative accepted
translations are separated by ` | `, and the first one is shown as the solution.

**Verbs**: add a regular verb to `regular_verbs.csv` and its 15 tenses are generated, including the
-car/-gar/-zar spelling changes (busqué, llegue, organice). The generator refuses verbs it can't
conjugate safely: irregular, stem-changing, -cer/-cir/-ger/-gir/-uir, vowel stems, reflexive. Some
regular verbs look like stem-changers (presentar, entregar), and -iar/-uar verbs can be either
(cambio vs envío). For those, set `checked` to `yes` once you've verified the verb. Any other verb
needs a full table in `conjugations.csv`: one row per tense, 6 forms (5 for imperatives,
1 for `participio`).

**Grammar** (`grammar.md`): `## Title [B1]` starts a box. The syntax is listed at the top of the file.

## How the JavaScript fits together (for a Python reader)

- The scripts are plain `<script>` files, not ES modules, so the app also works from `file://`.
  They share one global scope, like modules joined with `from x import *`. Load order is set in `index.html`.
- `DATA` (from `data/content.js`) holds all content. `state` (core.js) holds the profile, level and
  direction. Each page keeps its own small state object (`vocab`, `sent`, `verbsPage`, `preps`).
- Rendering builds an HTML string and assigns it to `element.innerHTML`, then attaches click
  handlers (callbacks). Always pass data through `esc()` when putting it into HTML.
- Progress is stored in `localStorage["spanish-trainer-v3"]` as `{profileName: {...}}`. Older
  formats are converted by `migrateProfile()` in core.js.

**Adding a tab**: create `js/pages/mytab.js` with

```js
registerPage({ id: "mytab", label: "Nome", render: (section, opts) => { section.innerHTML = "…"; } });
```

and add its `<script>` tag before `js/main.js` in `index.html`. The build checks that you didn't forget the tag.

## Offline / updates

`build.py` writes the asset list and a content hash into `service-worker.js`. The worker is
network-first, so online users always get the latest files and the cache is only used offline.
If you add a new file type outside `js/`, add it to `update_service_worker()` in `build.py`.
