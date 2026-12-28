#!/usr/bin/env python3
"""Check the card texts in web/wishes.ts and web/occasion-texts*.ts for measurable rules.

Runs in CI. Fails on texts that are too long, exclamation marks, stock
phrases flagged by the humanizer review, duplicates, and too many messages
that open with "Ich wünsche". Birthday wording has no place in the texts
of other occasions, and texts for several recipients never say "du". The
other forms of address are checked by web/check-texts.mjs during the build.
"""
import re
import sys
from collections import Counter
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent / "web"
PLURAL = "occasion-texts-plural.ts"
SOURCES = ("wishes.ts", "birthday-texts.ts", "birthday-texts-world.ts", *sorted(path.name for path in WEB.glob("occasion-texts*.ts")))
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
    text = "\n".join((WEB / name).read_text(encoding="utf-8") for name in SOURCES)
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
        if re.search("[!！¡]", headline + message):
            errors.append(f"{where}: Ausrufezeichen")
        if headline.endswith((".", "。")):
            errors.append(f"{where}: Überschrift endet mit Punkt")
        for phrase in STOCK_PHRASES:
            if phrase.lower() in message.lower():
                errors.append(f"{where}: Floskel „{phrase}“")

    for message, count in Counter(m for _, m in pairs).items():
        if count > 1:
            errors.append(f"Text kommt {count}-mal vor: {message[:60]}…")

    birthdays = (WEB / "wishes.ts").read_text(encoding="utf-8").split("export const occasions")[0]
    others = text.replace(birthdays, "").replace((WEB / "birthday-texts.ts").read_text(encoding="utf-8"), "")
    others = others.replace((WEB / "birthday-texts-world.ts").read_text(encoding="utf-8"), "")
    for word in ("Geburtstag", "Lebensjahr", "birthday", "生日", "誕生日", "생일", "생신"):
        for headline, message in PAIR.findall(others):
            if word.lower() in (headline + message).lower():
                errors.append(f"„{headline}“: Geburtstagstext bei einem anderen Anlass")

    singular = re.compile(r"\b(du|dir|dich|dein(e[mnrs]?)?)\b", re.I)
    for headline, message in PAIR.findall((WEB / PLURAL).read_text(encoding="utf-8")):
        if singular.search(headline + " " + message):
            errors.append(f"„{headline}“: „du“ in einem Text für mehrere Empfänger")

    openings = sum(1 for _, m in pairs if m.startswith(("Ich wünsche", "Wir wünschen", "I wish", "We wish")))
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
