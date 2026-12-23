#!/usr/bin/env python3
"""Check that backend and frontend know the same card designs and cycles.

Runs in CI. The backend picks the yearly design (api/cards/calendar.py), the
editor previews it (web/app/designs.ts). Both must agree, released cycles must
never change, and every design needs its colours and its drawing.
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
MOTIF = "web/app/motif.html"
STYLES = "web/styles"

# Stored people refer to positions in these cycles: changing one changes cards
# that already exist. A new edition is a new cycle, added here on release.
RELEASED = {
    "luxury": "onyx pearl jade deco",
    "all": "onyx rose alpine pearl night sage deco sea jade",
    "luxury2": "onyx bordeaux pearl champagne jade marble deco",
    "all2": "onyx rose alpine pearl night sage deco sea jade bordeaux champagne marble",
}


def backend_cycles(source):
    """CYCLES from calendar.py, read without importing Django."""
    names = {}

    def value(node):
        if isinstance(node, ast.Name):
            return names[node.id]
        if isinstance(node, ast.BinOp) and isinstance(node.op, ast.Add):
            return value(node.left) + value(node.right)
        if isinstance(node, ast.Dict):
            return {value(k): value(v) for k, v in zip(node.keys, node.values)}
        return ast.literal_eval(node)

    for node in ast.parse(source).body:
        if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name):
            names[node.targets[0].id] = value(node.value)
    return {name: list(cycle) for name, cycle in names["CYCLES"].items()}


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
    styles, motif = read(STYLES), read(MOTIF)
    for theme in sorted(used):
        if not re.search(rf"^\.{theme} \{{[^}}]*--card:", styles, re.M):
            errors.append(f"Motiv „{theme}“ hat keine Farben in {STYLES}")
        if f'@case ("{theme}")' not in motif:
            errors.append(f"Motiv „{theme}“ hat keine Zeichnung in {MOTIF}")

    rotation = re.search(r"export type Rotation = ([^;]*);", read(TYPES))[1]
    if set(re.findall(r'"(\w+)"', rotation)) != {"fixed", *backend}:
        errors.append(f"Rotation in {TYPES} passt nicht zu den Zyklen")
    for name, count in re.findall(r'<option value="(\w+)">[^<]*· (\d+) Motive', read(EDITOR)):
        if int(count) != len(backend.get(name, [])):
            errors.append(f"Der Editor nennt {count} Motive für „{name}“, es sind {len(backend.get(name, []))}")
    return errors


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
