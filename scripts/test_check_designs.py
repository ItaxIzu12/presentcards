"""Does check_designs.py notice each kind of drift? Changes only copies in memory."""
import unittest

import check_designs as c


class DesignCheckTests(unittest.TestCase):
    def problems(self, *changes):
        def read(path):
            text = c.read_file(path)
            for where, old, new in changes:
                if where == path:
                    self.assertIn(old, text)
                    text = text.replace(old, new, 1)
            return text
        return "\n".join(c.check(read))

    def test_current_state_is_fine(self):
        self.assertEqual(self.problems(), "")

    def test_order_in_the_frontend(self):
        self.assertIn("„luxury“ ist verschieden",
                      self.problems((c.DESIGNS, '["onyx", "pearl", "jade", "deco"]', '["pearl", "onyx", "jade", "deco"]')))

    def test_design_missing_in_the_backend(self):
        self.assertIn("„all2“ ist verschieden",
                      self.problems((c.BACKEND, '("bordeaux", "champagne", "marble")', '("bordeaux", "champagne")')))

    def test_released_cycle_changed_on_both_sides(self):
        text = self.problems((c.BACKEND, '"onyx", "pearl", "jade", "deco"', '"onyx", "jade", "pearl", "deco"'),
                             (c.DESIGNS, '"onyx", "pearl", "jade", "deco"', '"onyx", "jade", "pearl", "deco"'))
        self.assertIn("darf sich nicht ändern", text)
        self.assertNotIn("verschieden", text)

    def test_new_cycle_must_be_recorded(self):
        self.assertIn("„mini“ ist neu", self.problems(
            (c.BACKEND, '{"luxury": LUXURY,', '{"mini": NEW_THEMES, "luxury": LUXURY,'),
            (c.DESIGNS, "  luxury: [", '  mini: ["bordeaux", "champagne", "marble"],\n  luxury: [')))

    def test_unreadable_frontend_is_not_ignored(self):
        with self.assertRaises(ValueError):
            self.problems((c.DESIGNS, "  luxury: [", "  ...older,\n  luxury: ["))

    def test_missing_parts_of_a_design(self):
        self.assertIn("Motivliste", self.problems((c.DESIGNS, '  { id: "marble", title: "Marmor" },\n', "")))
        self.assertIn("keine Farben", self.problems((c.STYLES, "\n.marble {\n", "\n.marmor {\n")))

    def test_editor_and_type(self):
        self.assertIn("Der Editor nennt 8", self.problems((c.EDITOR, ", 7 Motive", ", 8 Motive")))
        self.assertIn("bei keiner Auswahl", self.problems(
            (c.EDITOR, ", 7 Motive", ""), (c.EDITOR, ", 15 Motive", "")))
        self.assertIn("Rotation", self.problems((c.TYPES, ' | "all3"', "")))

    def test_every_card_has_its_scene(self):
        text = self.problems((c.ARTWORK[0], "  sage: {", "  salbei: {"))
        self.assertIn("„sage“ hat kein Bild", text)
        self.assertIn("„salbei“ gibt es doppelt oder ohne Motiv", text)
        self.assertIn("„sage“ hat keine Anordnung", self.problems((c.DESIGNS, '  sage: "side"', '  salbei: "side"')))

    def test_languages(self):
        self.assertIn("Kartensprachen sind verschieden", self.problems((c.RELATIONS, '"ja", "ko")', '"ja")')))
        self.assertIn("Kartensprachen sind verschieden", self.problems((c.LANGUAGES, '"zh-Hant": { tag:', '"zh-TW": { tag:')))

    def test_zones(self):
        self.assertIn("Umbenannte Zeitzonen", self.problems((c.DATES, '"Asia/Calcutta": "Asia/Kolkata"', '"Asia/Calcutta": "Asia/Calcutta"')))

    def test_occasions(self):
        self.assertIn("Anlass „christmas“ ist verschieden",
                      self.problems((c.OCCASION_CARDS, 'designs: ["fir", "starlight", "bauble"]', 'designs: ["fir", "onyx", "bauble"]')))
        self.assertIn("Anlass „marriage“ ist verschieden",
                      self.problems((c.OCCASIONS, '"dates": "once", "designs": VOWS', '"dates": "yearly", "designs": VOWS')))
        self.assertIn("Anlass „chunjie“ ist verschieden",
                      self.problems((c.OCCASION_CARDS, 'languages: ["de", "en", "zh", "zh-Hant"]', 'languages: ["de", "en", "zh"]')))
        self.assertIn("Anlass „valentine“ ist verschieden",
                      self.problems((c.OCCASIONS, '"valentine": {"category": "love"', '"valentine": {"category": "family"')))
        self.assertIn("müssen getrennt sein", self.problems((c.OCCASIONS, '"starlight"', '"onyx"')))
        self.assertIn("„fir“ hat keine Farben", self.problems((c.STYLES, "\n.fir {\n", "\n.tanne {\n")))


if __name__ == "__main__":
    unittest.main()
