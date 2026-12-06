import json
import xml.etree.ElementTree as ET
from pathlib import Path
from collections import Counter
from component_parser import extract_components

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "src/data"
SVG_DIR = DATA / "kanji"

SVG_NS = "{http://www.w3.org/2000/svg}"
KVG_NS = "{http://kanjivg.tagaini.net}"

joyo = json.loads(
    (DATA / "joyo.json").read_text(encoding="utf-8")
)

components = {}
missing = []

for kanji in joyo:
    code = f"{ord(kanji):05x}"
    path = SVG_DIR / f"{code}.svg"

    if not path.exists():
        missing.append(kanji)
        continue

    root = ET.parse(path).getroot()

    for component in extract_components(root):
        character = component["character"]

        if character == kanji:
            continue

        character = component["key"]

        strokes = len(component["paths"])
        if strokes == 0:
            continue

        if character not in components:
            components[character] = {
                "stroke_counts": Counter(),
                "kanji": set(),
            }

        components[character]["stroke_counts"][strokes] += 1
        components[character]["kanji"].add(kanji)


output = {}

for character, data in components.items():
    output[character] = {
        "strokes": data["stroke_counts"].most_common(1)[0][0],
        "stroke_counts": sorted(data["stroke_counts"]),
        "kanji": sorted(data["kanji"]),
    }

output = dict(sorted(
    output.items(),
    key=lambda item: (
        item[1]["strokes"],
        item[0]
    )
))

(DATA / "components.json").write_text(
    json.dumps(output, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

print("Joyo kanji:", len(joyo))
print("Missing SVGs:", len(missing))
print("Unique components:", len(output))

print("\nTop 20 most common components:")

ranked = sorted(
    output.items(),
    key=lambda item: len(item[1]["kanji"]),
    reverse=True
)

for character, data in ranked[:20]:
    print(
        character,
        "| Strokes:", data["strokes"],
        "| Kanji:", len(data["kanji"])
    )

print("\nSample components:")

for character in ["氵", "青", "阝", "木", "言"]:
    data = output.get(character)

    if data:
        print(
            character,
            "| Strokes:", data["stroke_counts"],
            "| Examples:", "".join(data["kanji"][:15])
        )