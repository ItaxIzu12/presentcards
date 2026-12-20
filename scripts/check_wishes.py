#!/usr/bin/env python3
"""Check the card text library in web/wishes.ts for measurable rules.

Runs in CI. Fails on texts that are too long, exclamation marks, stock
phrases flagged by the humanizer review, duplicates, and too many messages
that open with "Ich wünsche".
"""
import re
import sys
from collections import Counter
from pathlib import Path

SOURCE = Path(__file__).resolve().parent.parent / "web" / "wishes.ts"
STRING = r'"((?:[^"\\]|\\.)*)"'
PAIR = re.compile(r"\[\s*" + STRING + r"\s*,\s*" + STRING + r"\s*,?\s*\]")
GROUP = re.compile(r"group\(\s*" + STRING)

# Openings like this are fine now and then; in bulk they read as a template.
MAX_ICH_WUENSCHE_SHARE = 0.10
STOCK_PHRASES = [
    "gewöhnlichen Dienstag",
    "ganz normaler Mittwoch",
    "an einem ganz normalen",
    "Ich habe heute Morgen an dich gedacht",
    "Ich war dabei, als",
    "In einer Welt",
    "unvergesslich",
]


def main() -> int:
    text = SOURCE.read_text(encoding="utf-8")
    pairs = [(h, m.replace("\\n", "\n")) for h, m in PAIR.findall(text)]
    groups = GROUP.findall(text)
    errors = []

    if len(pairs) != 3 * len(groups):
        errors.append(f"{len(groups)} Gruppen brauchen {3 * len(groups)} Texte, gefunden: {len(pairs)}")

    for headline, message in pairs:
        where = f"„{headline}“"
        if len(headline) > 90:
            errors.append(f"{where}: Überschrift länger als 90 Zeichen")
        if len(message) > 1200:
            errors.append(f"{where}: Text länger als 1200 Zeichen")
        if "!" in headline or "!" in message:
            errors.append(f"{where}: Ausrufezeichen")
        if headline.endswith("."):
            errors.append(f"{where}: Überschrift endet mit Punkt")
        for phrase in STOCK_PHRASES:
            if phrase.lower() in message.lower():
                errors.append(f"{where}: Floskel „{phrase}“")

    for message, count in Counter(m for _, m in pairs).items():
        if count > 1:
            errors.append(f"Text kommt {count}-mal vor: {message[:60]}…")

    openings = sum(1 for _, m in pairs if m.startswith("Ich wünsche"))
    limit = int(len(pairs) * MAX_ICH_WUENSCHE_SHARE)
    if openings > limit:
        errors.append(f"{openings} Texte beginnen mit „Ich wünsche“, erlaubt sind {limit}")

    if errors:
        print("Kartentexte: " + str(len(errors)) + " Problem(e)")
        for error in errors:
            print("  - " + error)
        return 1
    print(f"Kartentexte in Ordnung: {len(pairs)} Texte in {len(groups)} Gruppen, "
          f"{openings} beginnen mit „Ich wünsche“")
    return 0


if __name__ == "__main__":
    sys.exit(main())
