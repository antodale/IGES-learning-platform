"""Tests for build.py.   Run:  python3 -m unittest discover tests"""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build  # noqa: E402


class GeneratorTest(unittest.TestCase):
    def test_reproduces_hand_written_model_verbs(self):
        # hablar/comer/vivir are typed by hand in conjugations.csv: the generator must match them exactly.
        tables = build.load_conjugations(build.Problems())
        for verb in ("hablar", "comer", "vivir"):
            with self.subTest(verb=verb):
                self.assertEqual(build.conjugate_regular(verb), tables[verb])

    def test_spelling_changes(self):
        cases = {
            "buscar": ("busqué", ["busque", "busques", "busque", "busquemos", "busquéis", "busquen"]),
            "llegar": ("llegué", ["llegue", "llegues", "llegue", "lleguemos", "lleguéis", "lleguen"]),
            "organizar": ("organicé", ["organice", "organices", "organice", "organicemos", "organicéis", "organicen"]),
        }
        for verb, (yo_indefinido, subjuntivo) in cases.items():
            with self.subTest(verb=verb):
                forms = build.conjugate_regular(verb)
                self.assertEqual(forms["indefinido"][0], yo_indefinido)
                self.assertEqual(forms["subjuntivo"], subjuntivo)
                self.assertEqual(forms["presente"][0], verb[:-2] + "o")  # no change before o

    def test_refuses_irregular_verbs(self):
        # Without a pattern, none of these may be conjugated as regular verbs.
        for verb in ["pensar", "volver", "pedir", "jugar", "tener", "obtener", "hacer", "escribir", "abrir",
                     "conocer", "conducir", "leer", "construir", "seguir", "dar", "estar", "ir", "ser",
                     "levantarse", "enviar", "continuar", "caer", "traer", "averiguar"]:
            with self.subTest(verb=verb):
                self.assertIsNotNone(build.generated_verb_problem(verb))

    def test_accepts_regular_verbs(self):
        for verb in ["trabajar", "mandar", "contestar", "beber", "vender", "abrazar", "subir", "recibir"]:
            with self.subTest(verb=verb):
                self.assertIsNone(build.generated_verb_problem(verb))
        self.assertIsNone(build.generated_verb_problem("cambiar", checked="yes"))
        self.assertIsNone(build.generated_verb_problem("presentar", checked="yes"))
        # checked=yes never unlocks real irregularities
        self.assertIsNotNone(build.generated_verb_problem("conocer", checked="yes"))


# Reference forms checked against standard grammars (RAE conjugation tables).
EXPECTED = {
    ("pensar", "e-ie"): {"presente": "pienso piensas piensa pensamos pensáis piensan",
                         "subjuntivo": "piense pienses piense pensemos penséis piensen",
                         "imperativoAfirmativo": "piensa piense pensemos pensad piensen"},
    ("empezar", "e-ie"): {"presente": "empiezo empiezas empieza empezamos empezáis empiezan",
                          "indefinido": "empecé empezaste empezó empezamos empezasteis empezaron",
                          "subjuntivo": "empiece empieces empiece empecemos empecéis empiecen"},
    ("sentir", "e-ie"): {"indefinido": "sentí sentiste sintió sentimos sentisteis sintieron",
                         "subjuntivo": "sienta sientas sienta sintamos sintáis sientan",
                         "subjuntivoImperfecto": "sintiera sintieras sintiera sintiéramos sintierais sintieran"},
    ("dormir", "o-ue"): {"presente": "duermo duermes duerme dormimos dormís duermen",
                         "indefinido": "dormí dormiste durmió dormimos dormisteis durmieron",
                         "subjuntivo": "duerma duermas duerma durmamos durmáis duerman",
                         "imperativoNegativo": "no duermas|no duerma|no durmamos|no durmáis|no duerman"},
    ("almorzar", "o-ue"): {"presente": "almuerzo almuerzas almuerza almorzamos almorzáis almuerzan",
                           "subjuntivo": "almuerce almuerces almuerce almorcemos almorcéis almuercen"},
    ("jugar", "u-ue"): {"presente": "juego juegas juega jugamos jugáis juegan",
                        "indefinido": "jugué jugaste jugó jugamos jugasteis jugaron",
                        "subjuntivo": "juegue juegues juegue juguemos juguéis jueguen"},
    ("pedir", "e-i"): {"presente": "pido pides pide pedimos pedís piden",
                       "indefinido": "pedí pediste pidió pedimos pedisteis pidieron",
                       "subjuntivo": "pida pidas pida pidamos pidáis pidan",
                       "imperativoAfirmativo": "pide pida pidamos pedid pidan"},
    ("seguir", "e-i"): {"presente": "sigo sigues sigue seguimos seguís siguen",
                        "subjuntivo": "siga sigas siga sigamos sigáis sigan", "indefinido": "seguí seguiste siguió seguimos seguisteis siguieron"},
    ("elegir", "e-i"): {"presente": "elijo eliges elige elegimos elegís eligen",
                        "subjuntivo": "elija elijas elija elijamos elijáis elijan"},
    ("enviar", "i-í"): {"presente": "envío envías envía enviamos enviáis envían",
                        "subjuntivo": "envíe envíes envíe enviemos enviéis envíen",
                        "indefinido": "envié enviaste envió enviamos enviasteis enviaron"},
    ("continuar", "u-ú"): {"presente": "continúo continúas continúa continuamos continuáis continúan",
                           "imperativoAfirmativo": "continúa continúe continuemos continuad continúen"},
    ("conocer", "zco"): {"presente": "conozco conoces conoce conocemos conocéis conocen",
                         "subjuntivo": "conozca conozcas conozca conozcamos conozcáis conozcan",
                         "indefinido": "conocí conociste conoció conocimos conocisteis conocieron"},
    ("traducir", "ducir"): {"presente": "traduzco traduces traduce traducimos traducís traducen",
                            "indefinido": "traduje tradujiste tradujo tradujimos tradujisteis tradujeron",
                            "subjuntivoImperfecto": "tradujera tradujeras tradujera tradujéramos tradujerais tradujeran"},
    ("construir", "uir"): {"presente": "construyo construyes construye construimos construís construyen",
                           "indefinido": "construí construiste construyó construimos construisteis construyeron",
                           "subjuntivoImperfecto": "construyera construyeras construyera construyéramos construyerais construyeran",
                           "participio": "construido", "imperativoAfirmativo": "construye construya construyamos construid construyan"},
    ("leer", "eer"): {"presente": "leo lees lee leemos leéis leen",
                      "indefinido": "leí leíste leyó leímos leísteis leyeron",
                      "subjuntivoImperfecto": "leyera leyeras leyera leyéramos leyerais leyeran", "participio": "leído"},
    ("coger", ""): {"presente": "cojo coges coge cogemos cogéis cogen", "subjuntivo": "coja cojas coja cojamos cojáis cojan"},
    ("vencer", ""): {"presente": "venzo vences vence vencemos vencéis vencen", "subjuntivo": "venza venzas venza venzamos venzáis venzan"},
    ("distinguir", ""): {"presente": "distingo distingues distingue distinguimos distinguís distinguen",
                         "subjuntivo": "distinga distingas distinga distingamos distingáis distingan"},
}


class PatternTest(unittest.TestCase):
    def test_reference_forms(self):
        for (verb, pattern), tenses in EXPECTED.items():
            forms = build.conjugate(verb, pattern)
            for tense, expected in tenses.items():
                with self.subTest(verb=verb, tense=tense):
                    want = expected.split("|") if "|" in expected else expected.split(" ")
                    self.assertEqual(forms[tense], want)

    def test_irregular_participles(self):
        forms = build.conjugate("volver", "o-ue", "vuelto")
        self.assertEqual(forms["presente"][0], "vuelvo")
        self.assertEqual(forms["perfecto"][0], "he vuelto")
        self.assertEqual(build.conjugate("morir", "o-ue", "muerto")["indefinido"][2], "murió")

    def test_compounds(self):
        tables = build.load_conjugations(build.Problems())
        obtener = build.conjugate_compound("obtener", "tener", tables["tener"])
        self.assertEqual(obtener["presente"][:2], ["obtengo", "obtienes"])
        self.assertEqual(obtener["indefinido"][0], "obtuve")
        self.assertEqual(obtener["futuro"][0], "obtendré")
        self.assertEqual(obtener["imperativoAfirmativo"][0], "obtén")
        self.assertEqual(obtener["imperativoNegativo"][0], "no obtengas")
        self.assertEqual(obtener["perfecto"][0], "he obtenido")
        self.assertEqual(obtener["futuroProximo"][0], "voy a obtener")
        proponer = build.conjugate_compound("proponer", "poner", tables["poner"])
        self.assertEqual(proponer["imperativoAfirmativo"][0], "propón")
        self.assertEqual(proponer["participio"], ["propuesto"])
        deshacer = build.conjugate_compound("deshacer", "hacer", tables["hacer"])
        self.assertEqual(deshacer["imperativoAfirmativo"][0], "deshaz")
        self.assertEqual(deshacer["participio"], ["deshecho"])

    def test_pattern_guards(self):
        self.assertIsNotNone(build.generated_verb_problem("pensar"))            # stem change, no pattern
        self.assertIsNotNone(build.generated_verb_problem("conocer"))           # needs zco
        self.assertIsNotNone(build.generated_verb_problem("construir"))         # needs uir
        self.assertIsNotNone(build.generated_verb_problem("escribir"))          # needs participle
        self.assertIsNotNone(build.generated_verb_problem("pedir", "o-ue"))      # no 'o' in the stem
        self.assertIsNotNone(build.generated_verb_problem("comer", "e-i"))      # e-i only for -ir
        self.assertIsNotNone(build.generated_verb_problem("oír"))
        self.assertIsNotNone(build.generated_verb_problem("tener"))
        self.assertIsNone(build.generated_verb_problem("escribir", participle="escrito"))
        self.assertIsNone(build.generated_verb_problem("obtener", compound_of="tener"))


class SourcesTest(unittest.TestCase):
    def test_sources_are_valid(self):
        self.assertEqual(build.build(check_only=True), 0)

    def test_generated_file_is_current(self):
        """data/content.js must be rebuilt after editing source/ (catches a forgotten `python3 build.py`)."""
        problems = build.Problems()
        tables = build.load_conjugations(problems)
        generated = build.load_generated_verbs(tables, problems)
        text = (ROOT / "data" / "content.js").read_text(encoding="utf-8")
        data = json.loads(text[text.index("{"): text.rindex("}") + 1])
        self.assertEqual(len(data["vocab"]), len(build.load_vocab(problems)))
        self.assertEqual(len(data["sentences"]), len(build.load_sentences(problems)))
        self.assertEqual(set(data["conjugations"]), set(tables) | set(generated))
        self.assertEqual(problems.errors, [])

    def test_conjunctions_have_a_kind(self):
        vocab = build.load_vocab(build.Problems())
        conj = [v for v in vocab if v["group"] == "Konjunktionen"]
        self.assertTrue(conj)
        self.assertTrue(all(v["kind"] in build.CONJ_KINDS for v in conj))

    def test_grammar_markdown(self):
        topics = build.load_grammar(build.Problems())
        self.assertTrue(any(t["level"] == "B1" for t in topics))
        html = "".join(t["html"] for t in topics)
        for widget in build.WIDGETS:
            self.assertIn(f'data-widget="{widget}"', html)
        self.assertNotIn("**", html)


if __name__ == "__main__":
    unittest.main()
