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
        for verb in ["pensar", "volver", "pedir", "jugar", "tener", "obtener", "hacer", "escribir", "abrir",
                     "conocer", "conducir", "leer", "construir", "seguir", "dar", "estar", "ir", "ser",
                     "levantarse", "enviar", "continuar"]:
            with self.subTest(verb=verb):
                self.assertIsNotNone(build.regular_verb_problem(verb, ""))

    def test_accepts_regular_verbs(self):
        for verb in ["trabajar", "mandar", "contestar", "beber", "vender", "abrazar", "subir", "recibir"]:
            with self.subTest(verb=verb):
                self.assertIsNone(build.regular_verb_problem(verb, ""))
        self.assertIsNone(build.regular_verb_problem("cambiar", "yes"))
        self.assertIsNone(build.regular_verb_problem("presentar", "yes"))
        # checked=yes never unlocks real spelling problems
        self.assertIsNotNone(build.regular_verb_problem("seguir", "yes"))


class SourcesTest(unittest.TestCase):
    def test_sources_are_valid(self):
        self.assertEqual(build.build(check_only=True), 0)

    def test_generated_file_is_current(self):
        """data/content.js must be rebuilt after editing source/ (catches a forgotten `python3 build.py`)."""
        problems = build.Problems()
        tables = build.load_conjugations(problems)
        regular = build.load_regular_verbs(tables, problems)
        text = (ROOT / "data" / "content.js").read_text(encoding="utf-8")
        data = json.loads(text[text.index("{"): text.rindex("}") + 1])
        self.assertEqual(len(data["vocab"]), len(build.load_vocab(problems)))
        self.assertEqual(len(data["sentences"]), len(build.load_sentences(problems)))
        self.assertEqual(set(data["conjugations"]), set(tables) | set(regular))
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
