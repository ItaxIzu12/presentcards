#!/usr/bin/env python3
"""Check that backend and frontend know the same card designs and cycles.

Runs in CI. The backend picks the yearly design (api/cards/calendar.py), the
editor previews it (web/app/designs.ts). Both must agree, released cycles must
never change, and every design needs its colours and its drawing. The same
holds for the occasions and the designs that belong to them.
"""
import ast
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKEND = "api/cards/calendar.py"
DESIGNS = "web/app/designs.ts"
TYPES = "web/app/types.ts"
EDITOR = "web/app/editor.html"
STYLES = "web/styles"
OCCASIONS = "api/cards/celebrations.py"
OCCASION_CARDS = "web/app/occasion-cards.ts"
RELATIONS = "api/cards/relations.py"
LANGUAGES = "web/app/languages.ts"
ZONES = "api/cards/zones.py"
DATES = "web/app/dates.ts"
# The drawings, one entry per design.
ARTWORK = ["web/app/artwork/birthdays.ts", "web/app/artwork/festive.ts", "web/app/artwork/life.ts", "web/app/artwork/world.ts",
           "web/app/artwork/grand.ts"]

# Stored people refer to positions in these cycles: changing one changes cards
# that already exist. A new edition is a new cycle, added here on release.
RELEASED = {
    "luxury": "onyx pearl jade deco",
    "all": "onyx rose alpine pearl night sage deco sea jade",
    "luxury2": "onyx bordeaux pearl champagne jade marble deco",
    "all2": "onyx rose alpine pearl night sage deco sea jade bordeaux champagne marble",
    "all3": "onyx rose alpine emerald pearl night sage koi deco sea jade orrery bordeaux champagne marble",
}


def constants(source):
    """Simple module constants, read without importing Django."""
    names = {}

    def value(node):
        if isinstance(node, ast.Name):
            return names[node.id]
        if isinstance(node, ast.BinOp) and isinstance(node.op, ast.Add):
            return value(node.left) + value(node.right)
        if isinstance(node, ast.Dict):
            return {value(k): value(v) for k, v in zip(node.keys, node.values)}
        if isinstance(node, ast.Tuple):
            return tuple(value(n) for n in node.elts)
        if isinstance(node, ast.Call) and getattr(node.func, "id", "") == "tuple":
            return tuple(value(node.args[0]))
        if isinstance(node, ast.Call) and getattr(node.func, "id", "") == "reversed":
            return tuple(reversed(value(node.args[0])))
        return ast.literal_eval(node)

    for node in ast.parse(source).body:
        if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name):
            try:
                names[node.targets[0].id] = value(node.value)
            except (ValueError, KeyError):
                pass  # not a simple constant, and not needed here
    return names


def backend_cycles(source):
    return {name: list(cycle) for name, cycle in constants(source)["CYCLES"].items()}


def check_occasions(read, birthday_designs):
    """Kinds with their dates and designs, the same on both sides."""
    source, errors = read(OCCASION_CARDS), []
    backend = {kind: (entry["category"], entry["dates"], list(entry["designs"]), list(entry.get("languages", ("de", "en"))))
               for kind, entry in constants(read(OCCASIONS))["CELEBRATIONS"].items()}
    frontend = {}
    for kind, rest in re.findall(r'\n    id: "(\w+)",(.*?)(?=\n    id: "|\Z)', source, re.S):
        found = re.search(r'\n    category: "(\w+)",\n.*?    dates: "(\w+)",\n    designs: \[(.*?)\],\n(?:    languages: \[(.*?)\],\n)?', rest, re.S)
        if found:
            category, dates, designs, languages = found.groups()
            frontend[kind] = (category, dates, re.findall(r'"(\w+)"', designs),
                              re.findall(r'"([\w-]+)"', languages) if languages else ["de", "en"])
    for kind in sorted({*backend, *frontend}):
        if backend.get(kind) != frontend.get(kind):
            errors.append(f"Anlass „{kind}“ ist verschieden: Backend {backend.get(kind)}, Frontend {frontend.get(kind)}")
    used = {design for _, _, designs, _ in backend.values() for design in designs}
    listed = re.findall(r'\{ id: "(\w+)", title: "[^"]+", trim:', source)
    if len(listed) != len(set(listed)) or set(listed) != used:
        errors.append(f"Motivliste in {OCCASION_CARDS} passt nicht zu den Anlässen: {sorted(set(listed) ^ used) or 'doppelter Eintrag'}")
    if shared := used & set(birthday_designs):
        errors.append(f"Motive für Geburtstage und Anlässe müssen getrennt sein: {sorted(shared)}")
    for theme in sorted(used):
        if not re.search(rf"^\.{theme} \{{[^}}]*--card:", read(STYLES), re.M):
            errors.append(f"Anlassmotiv „{theme}“ hat keine Farben in {STYLES}")
    return errors


def check_languages(read):
    """Languages of birthday cards, the same on both sides and short enough for their column."""
    backend = set(constants(read(RELATIONS))["LANGUAGES"])
    block = re.search(r"export const languages[^=]*= \{(.*?)\n\};", read(LANGUAGES), re.S)
    frontend = set(re.findall(r'^  "?([\w-]+)"?: \{ tag:', block[1], re.M)) if block else set()
    return [f"Kartensprachen sind verschieden: Backend {sorted(backend)}, Frontend {sorted(frontend)}"] if backend != frontend else []


def check_zones(read):
    """Older names of time zones, translated the same way on both sides."""
    block = re.search(r"export const renamedZones[^=]*= \{(.*?)\n\};", read(DATES), re.S)
    frontend = dict(re.findall(r'"([\w/]+)": "([\w/]+)"', block[1])) if block else {}
    return [] if constants(read(ZONES))["RENAMED"] == frontend else [f"Umbenannte Zeitzonen sind verschieden: {ZONES} und {DATES}"]


def check_scenes(read, themes):
    """Every card has its composition and its large drawing."""
    layouts = re.search(r"const layouts[^=]*= \{(.*?)\n\};", read(DESIGNS), re.S)
    composed = set(re.findall(r"(\w+): \"", layouts[1])) if layouts else set()
    errors = [f"Motiv „{theme}“ hat keine Anordnung in {DESIGNS}" for theme in sorted(themes - composed)]
    drawn = [theme for file in ARTWORK for theme in re.findall(r"^  (\w+): \{$", read(file), re.M)]
    errors += [f"Motiv „{theme}“ hat kein Bild in web/app/artwork" for theme in sorted(themes - set(drawn))]
    return errors + [f"Bild „{theme}“ gibt es doppelt oder ohne Motiv" for theme in sorted({t for t in drawn if drawn.count(t) > 1 or t not in themes})]


def frontend_cycles(source):
    block = re.search(r"export const cycles[^=]*= \{(.*?)\n\};", source, re.S)[1]
    found = {name: re.findall(r'"(\w+)"', ids) for name, ids in re.findall(r"(\w+): \[(.*?)\]", block, re.S)}
    # Anything this simple pattern cannot read must not pass unnoticed.
    rest = re.sub(r"\w+: \[[\s\w\",]*\]|[\s,]", "", block)
    if rest:
        raise ValueError(f"cycles in {DESIGNS} nicht lesbar: {rest[:60]}")
    return found


def check(read):
    """All problems. read(path) returns the text of a file, or of all styles."""
    backend, frontend = backend_cycles(read(BACKEND)), frontend_cycles(read(DESIGNS))
    released = {name: ids.split() for name, ids in RELEASED.items()}
    errors = []
    for name in sorted({*backend, *frontend, *released}):
        if backend.get(name) != frontend.get(name):
            errors.append(f"Zyklus „{name}“ ist verschieden: Backend {backend.get(name)}, Frontend {frontend.get(name)}")
        if name not in released:
            errors.append(f"Zyklus „{name}“ ist neu: in RELEASED in scripts/check_designs.py eintragen")
        elif backend.get(name) != released[name]:
            errors.append(f"Zyklus „{name}“ ist ausgeliefert und darf sich nicht ändern. Neue Motive gehören in einen neuen Zyklus")

    listed = re.findall(r'\{ id: "(\w+)", title: "', read(DESIGNS))
    used = {theme for cycle in backend.values() for theme in cycle}
    if len(listed) != len(set(listed)) or set(listed) != used:
        errors.append(f"Motivliste in {DESIGNS} passt nicht zu den Zyklen: {sorted(set(listed) ^ used) or 'doppelter Eintrag'}")
    styles = read(STYLES)
    for theme in sorted(used):
        if not re.search(rf"^\.{theme} \{{[^}}]*--card:", styles, re.M):
            errors.append(f"Motiv „{theme}“ hat keine Farben in {STYLES}")

    rotation = re.search(r"export type Rotation = ([^;]*);", read(TYPES))[1]
    if set(re.findall(r'"(\w+)"', rotation)) != {"fixed", *backend}:
        errors.append(f"Rotation in {TYPES} passt nicht zu den Zyklen")
    counts = re.findall(r'<option value="(\w+)">[^<]*, (\d+) Motive', read(EDITOR))
    # A new wording must not switch this comparison off without a word.
    if not counts:
        errors.append(f"In {EDITOR} steht bei keiner Auswahl, wie viele Motive sie hat")
    for name, count in counts:
        if int(count) != len(backend.get(name, [])):
            errors.append(f"Der Editor nennt {count} Motive für „{name}“, es sind {len(backend.get(name, []))}")
    occasion = {theme for entry in constants(read(OCCASIONS))["CELEBRATIONS"].values() for theme in entry["designs"]}
    return errors + check_languages(read) + check_zones(read) + check_occasions(read, used) + check_scenes(read, used | occasion)


def read_file(path):
    target = ROOT / path
    if target.is_dir():
        return "\n".join(f.read_text(encoding="utf-8") for f in sorted(target.glob("*.css")))
    return target.read_text(encoding="utf-8")


def main():
    errors = check(read_file)
    if errors:
        print(f"Motive und Zyklen: {len(errors)} Problem(e)")
        for error in errors:
            print("  - " + error)
        return 1
    print(f"Motive und Zyklen in Ordnung: {len(RELEASED)} Zyklen, Backend und Frontend gleich")
    return 0


if __name__ == "__main__":
    sys.exit(main())
