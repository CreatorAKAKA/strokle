import json
import xml.etree.ElementTree as ET
from pathlib import Path
from component_parser import extract_components

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "src/data"

SVG_NS = "{http://www.w3.org/2000/svg}"
KVG_NS = "{http://kanjivg.tagaini.net}"

components = json.loads(
    (DATA / "components.json").read_text()
)

glyphs = {}
scores = {}

for character, info in components.items():

    # Prefer the standalone SVG when available.
    if len(character) == 1:
        standalone = (
            DATA / "kanji" / f"{ord(character):05x}.svg"
        )

        if standalone.exists():
            root = ET.parse(standalone).getroot()

            paths = [
                p.get("d")
                for p in root.iter(f"{SVG_NS}path")
                if p.get("d")
            ]

            if paths:
                glyphs[character] = {
                    "source": character,
                    "paths": paths,
                }

                continue

    # Otherwise, extract from a containing kanji.
    for kanji in info["kanji"]:
        path = DATA / "kanji" / f"{ord(kanji):05x}.svg"
        root = ET.parse(path).getroot()

        for component in extract_components(root):
            if component["character"] != character:
                continue

            paths = list(component["paths"].values())

            if not paths:
                continue

            score = (
                len(paths) == info["strokes"],
                len(paths),
            )

            if character not in scores or score > scores[character]:
                scores[character] = score

                glyphs[character] = {
                    "source": kanji,
                    "paths": paths,
                }

(DATA / "component-glyphs.json").write_text(
    json.dumps(glyphs, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

print("Components:", len(components))
print("Generated glyphs:", len(glyphs))
print("Missing:", set(components) - set(glyphs))