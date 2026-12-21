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
  verbs.csv             verbs whose tables are generated from rules (300+)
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

**Verbs** (`verbs.csv`: `verb,pattern,participle,compound_of,checked`). Every tense is generated from
rules, so one row is enough:

| pattern | for | example |
|---|---|---|
| *(empty)* | regular verbs; spelling changes are automatic | busqué, llegue, organice, cojo, sigo, venzo |
| `e-ie` | stem change e→ie (-ir verbs also e→i) | pienso; siento, sintió, sintamos |
| `o-ue` | o→ue (-ir verbs also o→u) | vuelvo; duermo, durmió |
| `u-ue` | jugar | juego, jugué |
| `e-i` | -ir verbs e→i | pido, pidió, pidamos |
| `i-í`, `u-ú` | stressed -iar/-uar | envío, continúo |
| `zco` | vowel + -cer/-cir | conozco, conozca |
| `ducir` | -ducir | traduzco, traduje |
| `uir` | -uir | construyo, construyó |
| `eer` | -eer | leyó, leído |

- `participle`: an irregular participle (escrito, abierto, vuelto, muerto, roto). It's required for
  verbs ending in -abrir, -cubrir, -escribir, -volver, -solver, -morir and -romper.
- `compound_of`: `tener`, `poner`, `venir`, `hacer` or `traer`. The prefix is added to every form of the
  base verb (obtener → obtengo, obtuve, obtén, he obtenido).
- `checked`: `yes` confirms a verb that only *looks* irregular: presentar, entregar (stem-change lookalikes)
  and cambiar, estudiar (-iar without a stressed i).

The build refuses verbs it can't conjugate safely: truly irregular ones, a missing pattern on a known
stem-changer, a missing participle, and so on. It tells you what to do instead. Truly irregular verbs
(ser, ir, tener, traer, …) need a full table in `conjugations.csv`: one row per tense, 6 forms
(5 for imperatives, 1 for `participio`). `tests/test_build.py` checks every pattern against reference forms.

**Grammar** (`grammar.md`): `## Title [B1]` starts a box. The syntax is listed at the top of the file.

## How the JavaScript fits together (for a Python reader)

- The scripts are plain `<script>` files, not ES modules, so the app also works from `file://`.
  They share one global scope, like modules joined with `from x import *`. Load order is set in `index.html`.
- `DATA` (from `data/content.js`) holds all content. `ordered(list)` in core.js gives the random or
  fixed order chosen in the top bar. Each item gets a random rank per session, so "next" stays predictable.
- `state` (core.js) holds the profile, level and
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
