#!/usr/bin/env python3
"""Build the app's data from the editable sources.

    python3 build.py           validate source/ and write data/content.js + service-worker.js
    python3 build.py --check   validate only, write nothing (exit code 1 on errors)

Sources (all UTF-8):
    source/vocab/*.csv          vocabulary, one file per level or topic (all files are merged)
    source/sentences.csv        translation sentences with tense tags
    source/verb_preps.csv       verb + preposition constructions
    source/contractions.csv     a+el=al style exercises
    source/conjugations.csv     full conjugation tables (irregular verbs and the three model verbs)
    source/verbs.csv            verbs whose tables are generated (regular, stem-changing, -zco, …)
    source/grammar.md           grammar page

Only the Python standard library is used (Python 3.8+).
"""
import csv
import hashlib
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "source"
OUT = ROOT / "data" / "content.js"
SW = ROOT / "service-worker.js"

# Order matters: it is the order used in the level selector.
LEVELS = ["A1", "A2", "A1-A2", "B1", "B2", "C1", "C2"]
GROUPS = ["Substantive", "Adjektive", "Verben", "Adverbien", "Präpositionen", "Pronomen",
          "Konjunktionen", "Sonstige Ausdrücke"]
CONJ_KINDS = ["coordinanti", "avversative", "causali", "temporali", "condizionali", "concessive",
              "finali", "consecutive", "comparative", "connettivi"]
PERSONAL_TENSES = ["presente", "perfecto", "indefinido", "imperfecto", "pluscuamperfecto", "futuroProximo",
                   "futuro", "condicional", "condicionalCompuesto", "subjuntivo", "subjuntivoPerfecto",
                   "subjuntivoImperfecto", "subjuntivoPluscuamperfecto"]
IMPERATIVES = ["imperativoAfirmativo", "imperativoNegativo"]
TENSES = PERSONAL_TENSES + IMPERATIVES + ["participio"]
WIDGETS = ["verb-tables", "contraction-exercise", "verb-preps-list"]


class Problems:
    """Collects errors (fatal) and warnings, each prefixed with file:line."""

    def __init__(self):
        self.errors, self.warnings = [], []

    def error(self, where, msg):
        self.errors.append(f"{where}: {msg}")

    def warn(self, where, msg):
        self.warnings.append(f"{where}: {msg}")


def read_csv(path, required, problems):
    """Yield (location, row) for each data row; check the header has the required columns."""
    rel = path.relative_to(ROOT)
    with open(path, newline="", encoding="utf-8-sig") as f:  # -sig: tolerate Excel's BOM
        reader = csv.DictReader(f)
        missing = [c for c in required if c not in (reader.fieldnames or [])]
        if missing:
            problems.error(rel, f"missing columns {missing}")
            return
        for n, row in enumerate(reader, start=2):
            row = {k: (v or "").strip() for k, v in row.items() if k}
            if not any(row.values()):
                continue  # blank line
            yield f"{rel}:{n}", row


def check_level(where, level, problems):
    if level not in LEVELS:
        problems.error(where, f"unknown level {level!r} (allowed: {', '.join(LEVELS)})")


def split_list(value, sep="|"):
    return [x.strip() for x in value.split(sep) if x.strip()]


# ---------------------------------------------------------------- vocabulary
def load_vocab(problems):
    files = sorted((SRC / "vocab").glob("*.csv"))
    if not files:
        problems.error("source/vocab", "no CSV files found")
    vocab, seen = [], {}
    for path in files:
        for where, r in read_csv(path, ["id", "level", "group", "es", "it", "de"], problems):
            if not re.fullmatch(r"v\d{4,}", r["id"]):
                problems.error(where, f"id {r['id']!r} must look like v1234")
            elif r["id"] in seen:
                problems.error(where, f"duplicate id {r['id']} (first used at {seen[r['id']]})")
            seen.setdefault(r["id"], where)
            check_level(where, r["level"], problems)
            if r["group"] not in GROUPS:
                problems.error(where, f"unknown group {r['group']!r} (allowed: {', '.join(GROUPS)})")
            for lang in ("es", "it", "de"):
                if not r[lang]:
                    problems.error(where, f"empty column {lang}")
            kind = r.get("kind", "")
            if r["group"] == "Konjunktionen" and kind not in CONJ_KINDS:
                problems.error(where, f"conjunction needs kind in {CONJ_KINDS}, got {kind!r}")
            if r["group"] != "Konjunktionen" and kind:
                problems.warn(where, "kind is only used for Konjunktionen; ignored")
            entry = {"id": r["id"], "level": r["level"], "group": r["group"], "es": r["es"], "it": r["it"],
                     "de": r["de"], "themes": split_list(r.get("themes", ""))}
            if r["group"] == "Konjunktionen":
                entry["kind"] = kind
            vocab.append(entry)
    if problems.errors:
        used = sorted(int(i[1:]) for i in seen if re.fullmatch(r"v\d+", i))
        if used:
            problems.warnings.append(f"hint: the next free vocabulary id is v{used[-1] + 1:04d}")
    return vocab


# ----------------------------------------------------------------- sentences
def load_sentences(problems):
    out, seen = [], set()
    for where, r in read_csv(SRC / "sentences.csv", ["id", "level", "tenses", "es", "it"], problems):
        if r["id"] in seen or not re.fullmatch(r"s\d{3,}", r["id"]):
            problems.error(where, f"id {r['id']!r} must be unique and look like s001")
        seen.add(r["id"])
        check_level(where, r["level"], problems)
        tenses = split_list(r["tenses"])
        bad = [t for t in tenses if t not in PERSONAL_TENSES + IMPERATIVES]
        if not tenses or bad:
            problems.error(where, f"tenses must be one or more of {PERSONAL_TENSES + IMPERATIVES}, got {r['tenses']!r}")
        es, it = split_list(r["es"]), split_list(r["it"])
        if not es or not it:
            problems.error(where, "es and it must not be empty")
        out.append({"id": r["id"], "level": r["level"], "tenses": tenses, "es": es, "it": it})
    return out


def load_verb_preps(problems):
    out, seen = [], set()
    cols = ["id", "level", "es", "it", "example_es", "example_it"]
    for where, r in read_csv(SRC / "verb_preps.csv", cols, problems):
        if r["id"] in seen or not re.fullmatch(r"vp\d{2,}", r["id"]):
            problems.error(where, f"id {r['id']!r} must be unique and look like vp01")
        seen.add(r["id"])
        check_level(where, r["level"], problems)
        if not all(r[c] for c in cols):
            problems.error(where, "all columns are required")
        out.append({"id": r["id"], "level": r["level"], "es": r["es"], "it": r["it"],
                    "exampleEs": split_list(r["example_es"]), "exampleIt": split_list(r["example_it"])})
    return out


def load_contractions(problems):
    out, seen = [], set()
    cols = ["id", "parts", "answer", "gap_sentence", "full_sentence"]
    for where, r in read_csv(SRC / "contractions.csv", cols, problems):
        if r["id"] in seen:
            problems.error(where, f"duplicate id {r['id']}")
        seen.add(r["id"])
        if r["gap_sentence"].count("___") != 1:
            problems.error(where, "gap_sentence must contain exactly one ___")
        elif r["gap_sentence"].replace("___", r["answer"]) != r["full_sentence"]:
            problems.error(where, "gap_sentence with the answer filled in must equal full_sentence")
        out.append({"id": r["id"], "parts": r["parts"], "answer": r["answer"],
                    "gap": r["gap_sentence"], "full": r["full_sentence"]})
    return out


# -------------------------------------------------------------- conjugations
def load_conjugations(problems):
    tables = {}
    for where, r in read_csv(SRC / "conjugations.csv", ["verb", "tense", "f1"], problems):
        verb, tense = r["verb"], r["tense"]
        forms = [r.get(f"f{i}", "") for i in range(1, 7)]
        while forms and not forms[-1]:
            forms.pop()
        expected = 1 if tense == "participio" else 5 if tense in IMPERATIVES else 6
        if tense not in TENSES:
            problems.error(where, f"unknown tense {tense!r}")
        elif len(forms) != expected or not all(forms):
            problems.error(where, f"{tense} needs exactly {expected} forms, got {len(forms)}")
        forms_of = tables.setdefault(verb, {})
        if tense in forms_of:
            problems.error(where, f"{verb}/{tense} defined twice")
        forms_of[tense] = forms
    for verb, forms in tables.items():
        if "presente" not in forms:
            problems.error("source/conjugations.csv", f"{verb} has no presente")
    return tables


HABER = {
    "perfecto": ["he", "has", "ha", "hemos", "habéis", "han"],
    "pluscuamperfecto": ["había", "habías", "había", "habíamos", "habíais", "habían"],
    "subjuntivoPerfecto": ["haya", "hayas", "haya", "hayamos", "hayáis", "hayan"],
    "condicionalCompuesto": ["habría", "habrías", "habría", "habríamos", "habríais", "habrían"],
    "subjuntivoPluscuamperfecto": ["hubiera", "hubieras", "hubiera", "hubiéramos", "hubierais", "hubieran"],
}
IR = ["voy", "vas", "va", "vamos", "vais", "van"]
ENDINGS = {
    "ar": {"presente": ["o", "as", "a", "amos", "áis", "an"],
           "indefinido": ["é", "aste", "ó", "amos", "asteis", "aron"],
           "imperfecto": ["aba", "abas", "aba", "ábamos", "abais", "aban"],
           "subjuntivo": ["e", "es", "e", "emos", "éis", "en"],
           "subjuntivoImperfecto": ["ara", "aras", "ara", "áramos", "arais", "aran"],
           "participio": "ado"},
    "er": {"presente": ["o", "es", "e", "emos", "éis", "en"],
           "indefinido": ["í", "iste", "ió", "imos", "isteis", "ieron"],
           "imperfecto": ["ía", "ías", "ía", "íamos", "íais", "ían"],
           "subjuntivo": ["a", "as", "a", "amos", "áis", "an"],
           "subjuntivoImperfecto": ["iera", "ieras", "iera", "iéramos", "ierais", "ieran"],
           "participio": "ido"},
}
ENDINGS["ir"] = dict(ENDINGS["er"], presente=["o", "es", "e", "imos", "ís", "en"])
FUTURE = ["é", "ás", "á", "emos", "éis", "án"]
CONDITIONAL = ["ía", "ías", "ía", "íamos", "íais", "ían"]

# ------------------------------------------------------ verb generator
# source/verbs.csv lists verbs whose tables are generated: columns verb, pattern, participle,
# compound_of, checked. The rules below cover regular verbs and the systematic irregularities;
# anything else needs a full table in conjugations.csv.
PATTERNS = {
    "": "regular (spelling changes like busqué, cojo, sigo, venzo are automatic)",
    "e-ie": "pensar → pienso; -ir verbs also sintió, sintamos",
    "o-ue": "volver → vuelvo; -ir verbs also durmió, durmamos",
    "u-ue": "jugar → juego",
    "e-i": "-ir verbs: pedir → pido, pidió, pidamos",
    "i-í": "-iar with stressed i: enviar → envío",
    "u-ú": "-uar with stressed u: continuar → continúo",
    "zco": "vowel + -cer/-cir: conocer → conozco",
    "ducir": "-ducir: traducir → traduzco, traduje",
    "uir": "-uir: construir → construyo, construyó",
    "eer": "-eer: leer → leyó, leído",
}
VOWEL_CHANGE = {"e-ie": ("e", "ie"), "o-ue": ("o", "ue"), "u-ue": ("u", "ue"), "e-i": ("e", "i"),
                "i-í": ("i", "í"), "u-ú": ("u", "ú")}
TYPE_BY_PATTERN = {"e-ie": "stem", "o-ue": "stem", "u-ue": "stem", "e-i": "stem"}

# Truly irregular verbs: they need a full table, or compound_of for prefixed forms (obtener = ob + tener).
IRREGULAR_EXACT = {"ser", "estar", "ir", "dar", "ver", "haber", "saber", "caber", "andar", "oler", "errar",
                   "erguir", "reír", "freír", "sonreír", "oír", "caer", "traer"}
IRREGULAR_SUFFIXES = ("tener", "venir", "poner", "hacer", "decir", "traer", "salir", "valer", "querer",
                      "poder", "prever", "caer")
COMPOUND_BASES = ("tener", "poner", "venir", "hacer", "traer")
# Regular apart from the participle: the participle column must be filled in.
NEEDS_PARTICIPLE = ("abrir", "cubrir", "escribir", "romper", "volver", "solver", "morir", "imprimir")
# Common stem-changing verbs, matched as suffixes. Without a pattern they are refused. A few regular verbs
# are caught too (presentar, entregar, razonar, pretender): for those set checked=yes.
STEM_CHANGING_SUFFIXES = (
    "pensar", "empezar", "comenzar", "cerrar", "despertar", "sentar", "calentar", "negar", "nevar", "regar",
    "fregar", "recomendar", "gobernar", "atravesar", "confesar", "tropezar", "merendar", "apretar", "temblar",
    "entender", "tender", "perder", "encender", "defender", "sentir", "preferir", "mentir", "divertir",
    "convertir", "invertir", "herir", "hervir", "advertir", "sugerir", "referir",
    "contar", "encontrar", "recordar", "mostrar", "costar", "probar", "soñar", "volar", "acostar", "almorzar",
    "colgar", "rogar", "sonar", "tronar", "forzar", "renovar", "apostar", "acordar", "consolar", "soltar",
    "tostar", "mover", "doler", "llover", "morder", "soler", "dormir", "volver", "solver", "morir", "jugar",
    "pedir", "servir", "repetir", "seguir", "medir", "vestir", "elegir", "competir", "despedir", "impedir",
    "corregir", "gemir", "teñir", "reñir", "concebir",
)
UNSUPPORTED_ENDINGS = ("guar", "ñer", "ñir", "llir", "eír", "quir")
VOWELS = "aeiouáéíóú"


def generated_verb_problem(verb, pattern="", participle="", compound_of="", checked="", tables=None):
    """Return why the generator must not conjugate this verb (as described), or None if it is safe."""
    if not re.fullmatch(r"[a-zñáéíóúü]+(ar|er|ir|ír)", verb):
        return "must be a single infinitive ending in -ar/-er/-ir (no reflexive -se)"
    if compound_of:
        if compound_of not in COMPOUND_BASES:
            return f"compound_of supports only {', '.join(COMPOUND_BASES)}"
        if tables is not None and compound_of not in tables:
            return f"{compound_of} needs a full table in conjugations.csv"
        if verb == compound_of or not verb.endswith(compound_of):
            return f"a compound must be prefix + {compound_of}"
        if pattern or participle:
            return "compound_of cannot be combined with pattern or participle"
        return None
    if verb in IRREGULAR_EXACT or verb.endswith(IRREGULAR_SUFFIXES) or verb.endswith("ír"):
        return "irregular verb: add a full table to conjugations.csv (or use compound_of for obtener, proponer, …)"
    if pattern not in PATTERNS:
        return f"unknown pattern {pattern!r} (known: {', '.join(p for p in PATTERNS if p)})"
    if verb.endswith(UNSUPPORTED_ENDINGS):
        return "ending not supported by the generator (-guar, -ñer, -eír, …): add a full table"
    if verb.endswith(NEEDS_PARTICIPLE) and not participle:
        return "this verb has an irregular participle (escrito, abierto, vuelto, …): fill in the participle column"
    stem, kind = verb[:-2], verb[-2:]
    vowel_stem = stem[-1] in VOWELS and not stem.endswith(("gu", "qu"))
    if pattern in VOWEL_CHANGE and VOWEL_CHANGE[pattern][0] not in stem:
        return f"pattern {pattern} needs a {VOWEL_CHANGE[pattern][0]!r} in the stem"
    if pattern == "e-i" and kind != "ir":
        return "pattern e-i exists only for -ir verbs"
    if pattern == "i-í" and not verb.endswith("iar") or pattern == "u-ú" and not verb.endswith("uar"):
        return f"pattern {pattern} is for -{'iar' if pattern == 'i-í' else 'uar'} verbs"
    if pattern == "zco" and not re.search(r"[aeiou]c[ei]r$", verb):
        return "pattern zco is for a vowel + -cer/-cir (conocer, parecer)"
    if pattern == "ducir" and not verb.endswith("ducir"):
        return "pattern ducir is for -ducir verbs"
    if pattern == "uir" and (not verb.endswith("uir") or verb.endswith("guir")):
        return "pattern uir is for -uir verbs (not -guir)"
    if pattern == "eer" and not verb.endswith("eer"):
        return "pattern eer is for -eer verbs (leer, creer)"
    if pattern in ("", "e-ie", "o-ue", "e-i") and kind != "ar" and vowel_stem:
        return "stem ends in a vowel: use pattern uir or eer, or add a full table"
    if not pattern:
        if verb.endswith(STEM_CHANGING_SUFFIXES) and checked != "yes":
            return ("looks like a stem-changing verb: set pattern (e-ie, o-ue, u-ue, e-i). If it is really "
                    "regular (presentar, entregar), set checked=yes")
        if re.search(r"[aeiou]c[ei]r$", verb):
            return "vowel + -cer/-cir: set pattern zco (conocer) or ducir (traducir)"
        if verb.endswith(("iar", "uar")) and checked != "yes":
            return ("-iar/-uar: set pattern i-í / u-ú if the stem is stressed (envío, continúo); "
                    "if it is unaccented like cambio, estudio, set checked=yes")
    return None


def _change_last(stem, old, new):
    i = stem.rfind(old)
    return stem[:i] + new + stem[i + len(old):]


def _join(base, ending, kind, pattern):
    """Stem + ending, applying Spanish spelling rules at the boundary."""
    if pattern in ("uir", "eer"):
        if pattern == "uir" and ending[0] in "aáoóeé":
            return base + "y" + ending            # construyo, construya, construye
        if ending.startswith(("ió", "ie", "ié")):
            return base + "y" + ending[1:]        # construyó, leyeron, leyera
        if pattern == "eer" and ending[0] == "i":
            return base + "í" + ending[1:]        # leíste, leímos
    hard = ending[0] in "aáoó"                    # before a/o
    if kind == "ar" and not hard:                 # before e: c→qu, g→gu, z→c
        for old, new in (("c", "qu"), ("g", "gu"), ("z", "c")):
            if base.endswith(old):
                return base[: -len(old)] + new + ending
    if kind != "ar" and hard:                     # before a/o
        if pattern in ("zco", "ducir") and base.endswith("c"):
            return base[:-1] + "zc" + ending      # conozco, traduzca
        if base.endswith("gu"):
            return base[:-2] + "g" + ending       # sigo, distinga
        if base.endswith("g"):
            return base[:-1] + "j" + ending       # cojo, elija
        if base.endswith("c"):
            return base[:-1] + "z" + ending       # venzo, convenza
    return base + ending


def conjugate(verb, pattern="", participle=""):
    """Full table for a verb accepted by generated_verb_problem()."""
    stem, kind = verb[:-2], verb[-2:]
    e = ENDINGS[kind]
    strong = weak = stem
    if pattern in VOWEL_CHANGE:
        strong = _change_last(stem, *VOWEL_CHANGE[pattern])
        if kind == "ir" and pattern in ("e-ie", "e-i"):
            weak = _change_last(stem, "e", "i")
        elif kind == "ir" and pattern == "o-ue":
            weak = _change_last(stem, "o", "u")
    j = lambda base, end: _join(base, end, kind, pattern)
    stressed = (0, 1, 2, 5)  # yo, tú, él, ellos: the forms stressed on the stem

    presente = [j(strong if i in stressed else stem, x) for i, x in enumerate(e["presente"])]
    subjuntivo = [j(strong if i in stressed else weak, x) for i, x in enumerate(e["subjuntivo"])]
    if pattern == "ducir":
        pret = stem[:-1] + "j"
        indefinido = [pret + x for x in ("e", "iste", "o", "imos", "isteis", "eron")]
        subj_imp = [pret + x for x in ("era", "eras", "era", "éramos", "erais", "eran")]
    else:
        indefinido = [j(weak if i in (2, 5) else stem, x) for i, x in enumerate(e["indefinido"])]
        subj_imp = [j(weak, x) for x in e["subjuntivoImperfecto"]]
    if not participle:
        participle = stem + ("ído" if pattern == "eer" else e["participio"])
    forms = {
        "presente": presente,
        "indefinido": indefinido,
        "imperfecto": [stem + x for x in e["imperfecto"]],
        "futuroProximo": [f"{a} a {verb}" for a in IR],
        "futuro": [verb + x for x in FUTURE],
        "condicional": [verb + x for x in CONDITIONAL],
        "subjuntivo": subjuntivo,
        "subjuntivoImperfecto": subj_imp,
        "participio": [participle],
        "imperativoAfirmativo": [presente[2], subjuntivo[2], subjuntivo[3], verb[:-1] + "d", subjuntivo[5]],
        "imperativoNegativo": ["no " + subjuntivo[i] for i in (1, 2, 3, 4, 5)],
    }
    for tense, aux in HABER.items():
        forms[tense] = [f"{a} {participle}" for a in aux]
    return forms


def conjugate_regular(verb):
    """Kept for the tests and for readers: a regular verb is just pattern ''."""
    return conjugate(verb)


ACCENTED_IMPERATIVE = {"ten": "tén", "pon": "pón", "ven": "vén"}  # obtén, propón, convén


def conjugate_compound(verb, base, base_forms):
    """obtener = 'ob' + every form of tener (the prefix goes on the last word: 'he obtenido')."""
    prefix = verb[: -len(base)]
    out = {}
    for tense, forms in base_forms.items():
        new = []
        for i, f in enumerate(forms):
            words = f.split(" ")
            last = words[-1]
            if tense == "imperativoAfirmativo" and i == 0 and last in ACCENTED_IMPERATIVE:
                last = ACCENTED_IMPERATIVE[last]
            words[-1] = prefix + last
            new.append(" ".join(words))
        out[tense] = new
    return out


def load_generated_verbs(tables, problems):
    """Return {verb: (forms, type)} for source/verbs.csv."""
    out = {}
    for where, r in read_csv(SRC / "verbs.csv", ["verb", "pattern", "participle", "compound_of", "checked"], problems):
        verb = r["verb"].lower()
        args = dict(pattern=r["pattern"], participle=r["participle"].lower(),
                    compound_of=r["compound_of"].lower(), checked=r["checked"].lower())
        why = generated_verb_problem(verb, tables=tables, **args)
        if why:
            problems.error(where, f"{verb}: {why}")
        elif verb in tables:
            problems.error(where, f"{verb} already has a full table in conjugations.csv")
        elif verb in out:
            problems.error(where, f"{verb} listed twice")
        elif args["compound_of"]:
            out[verb] = (conjugate_compound(verb, args["compound_of"], tables[args["compound_of"]]), "irregular")
        else:
            kind = TYPE_BY_PATTERN.get(args["pattern"], "special" if args["pattern"] or args["participle"] else "regular")
            out[verb] = (conjugate(verb, args["pattern"], args["participle"]), kind)
    return out


# ------------------------------------------------------------------- grammar
def inline(text):
    """Escape HTML, then turn **x** into bold."""
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", html.escape(text, quote=False))


def load_grammar(problems):
    path = SRC / "grammar.md"
    text = re.sub(r"<!--.*?-->", "", path.read_text(encoding="utf-8"), flags=re.S)
    topics, cur, para, items = [], None, [], []

    def flush():
        if cur is None:
            return
        if para:
            cur["html"] += "<p>" + "<br>".join(inline(x) for x in para) + "</p>"
            para.clear()
        if items:
            cur["html"] += "<ul>" + "".join(f"<li>{inline(x)}</li>" for x in items) + "</ul>"
            items.clear()

    for n, line in enumerate(text.splitlines(), 1):
        line, where = line.strip(), f"source/grammar.md:{n}"
        if line.startswith("## "):
            flush()
            m = re.fullmatch(r"## (.+?)(?:\s*\[([A-C][12](?:-[A-C][12])?)\])?", line)
            level = m.group(2) or "A1-A2"
            check_level(where, level, problems)
            cur = {"id": f"g{len(topics) + 1:02d}", "level": level, "title": m.group(1), "html": ""}
            topics.append(cur)
        elif cur is None:
            if line:
                problems.error(where, "text before the first '## Title' heading")
        elif line.startswith("### "):
            flush()
            cur["html"] += f"<h4>{inline(line[4:])}</h4>"
        elif re.fullmatch(r"\{\{[\w-]+\}\}", line):
            flush()
            name = line[2:-2]
            if name not in WIDGETS:
                problems.error(where, f"unknown widget {name!r} (known: {WIDGETS})")
            cur["html"] += f'<div data-widget="{name}"></div>'
        elif line.startswith("- "):
            if para:
                flush()
            items.append(line[2:])
        elif line:
            if items:
                flush()
            para.append(line)
        else:
            flush()
    flush()
    return topics


# --------------------------------------------------------------------- write
def collect_levels(content):
    used = {x["level"] for key in ("vocab", "sentences", "verbPreps", "grammar") for x in content[key]}
    content["levels"] = [lv for lv in LEVELS if lv in used]


def update_service_worker(js_text):
    """Rewrite the asset list and give the cache a name that changes whenever any asset changes."""
    assets = ["index.html", "styles.css", "manifest.webmanifest", "data/content.js"]
    assets += sorted(str(p.relative_to(ROOT)) for p in (ROOT / "js").rglob("*.js"))
    assets += ["icon-180.png", "icon-192.png", "icon-512.png", "apple-touch-icon.png"]
    digest = hashlib.sha256(js_text.encode())
    for a in assets:
        if a != "data/content.js":
            digest.update((ROOT / a).read_bytes())
    sw = SW.read_text(encoding="utf-8")
    sw = re.sub(r"const CACHE = '[^']*';", f"const CACHE = 'espanol-{digest.hexdigest()[:12]}';", sw)
    listed = ",\n  ".join(f"'./{a}'" for a in ["", *assets])
    sw = re.sub(r"const ASSETS = \[[^\]]*\];", f"const ASSETS = [\n  {listed}\n];", sw)
    SW.write_text(sw, encoding="utf-8")


def check_index_scripts(problems):
    """Every page module in js/pages must be loaded by index.html (and nothing missing on disk)."""
    index = (ROOT / "index.html").read_text(encoding="utf-8")
    loaded = re.findall(r'<script src="([^"]+)"', index)
    for p in sorted((ROOT / "js" / "pages").glob("*.js")):
        rel = str(p.relative_to(ROOT))
        if rel not in loaded:
            problems.error("index.html", f"{rel} exists but no <script> tag loads it")
    for src in loaded:
        if src != "data/content.js" and not (ROOT / src).exists():  # content.js is what we build
            problems.error("index.html", f"<script src=\"{src}\"> points to a missing file")


def build(check_only=False):
    problems = Problems()
    tables = load_conjugations(problems)
    generated = load_generated_verbs(tables, problems)
    content = {
        "vocab": load_vocab(problems),
        "sentences": load_sentences(problems),
        "verbPreps": load_verb_preps(problems),
        "contractions": load_contractions(problems),
        "conjugations": {**{v: {"forms": f, "type": "irregular"} for v, f in tables.items()},
                         **{v: {"forms": f, "type": t} for v, (f, t) in generated.items()}},
        "grammar": load_grammar(problems),
    }
    collect_levels(content)
    check_index_scripts(problems)

    for w in problems.warnings:
        print("warning:", w)
    for e in problems.errors:
        print("ERROR:", e)
    if problems.errors:
        print(f"\n{len(problems.errors)} error(s): nothing written.")
        return 1

    summary = (f"{len(content['vocab'])} words, {len(content['sentences'])} sentences, "
               f"{len(content['verbPreps'])} verb+preposition, {len(content['contractions'])} contractions, "
               f"{len(content['conjugations'])} verbs ({len(generated)} generated), "
               f"{len(content['grammar'])} grammar topics, levels {content['levels']}")
    if check_only:
        print("OK:", summary)
        return 0
    js = ("// GENERATED by build.py from the files in source/. Do not edit by hand:\n"
          "// your changes would be overwritten on the next build.\n"
          "const DATA = " + json.dumps(content, ensure_ascii=False, separators=(",", ":")) + ";\n")
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(js, encoding="utf-8")
    update_service_worker(js)
    print("Built:", summary)
    return 0


if __name__ == "__main__":
    sys.exit(build(check_only="--check" in sys.argv[1:]))
