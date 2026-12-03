import csv
import json
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCES = ROOT / "sources"
OUTPUT = ROOT / "src/data/radicals.json"


def read_csv(filename):
    with open(SOURCES / filename, encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


# Map specialized radical glyphs to usable component characters.
CHARACTER_MAP = {
    "⺅": "亻",
    "⺉": "刂",
    "⺖": "忄",
    "⺘": "扌",
    "⺡": "氵",
    "⺨": "犭",
    "⺣": "灬",
    "⺙": "攵",
    "⺭": "礻",
    "⻂": "衤",
    "⺾": "艹",
    "⻌": "辶",
    "⻏": "阝",
    "⻖": "阝",
    "⺤": "爫",
    "⺫": "罒",
    "⺓": "幺",
    "⺝": "月",
    "⻃": "覀",
    "⻑": "長",
    "⻘": "青",
    "⻨": "麦",
    "⻩": "黄",
    "⻫": "斉",
    "⻭": "歯",
    "⻲": "亀",
}

# Private-use characters whose display form differs
# from their parent radical.
PRIVATE_MAP = {
    112: "月",
    137: "牙",
    139: "牜",
    141: "王",
    147: "瓜",
    164: "罒",
    276: "韋",
}


metadata = read_csv("japanese-radicals.csv")
identities = read_csv("japanese-radicals-ids.csv")

assert len(metadata) == len(identities)

by_id = {
    int(row["ID"]): row
    for row in identities
}


def resolve_character(entry_id):
    row = by_id[entry_id]
    char = row["Radical"]

    if entry_id in PRIVATE_MAP:
        return PRIVATE_MAP[entry_id]

    if char in CHARACTER_MAP:
        return CHARACTER_MAP[char]

    if unicodedata.category(char) == "Co":
        parent = row["Variant-of-ID"]

        if parent:
            return resolve_character(int(parent))

        raise ValueError(f"Unmapped radical: {entry_id}")

    return unicodedata.normalize("NFKC", char)


def resolve_family(entry_id):
    row = by_id[entry_id]
    parent = row["Variant-of-ID"]

    if parent:
        return resolve_family(int(parent))

    return entry_id


radicals = []

for meta, identity in zip(metadata, identities):
    assert meta["Radical"] == identity["Radical"]
    assert meta["Reading-R"] == identity["Reading-R"]

    entry_id = int(identity["ID"])
    parent = identity["Variant-of-ID"]
    kangxi = identity["Kangxi#"]

    radicals.append({
        "id": entry_id,
        "character": resolve_character(entry_id),
        "original_character": identity["Radical"],
        "kangxi_number": int(kangxi) if kangxi else None,
        "family_id": resolve_family(entry_id),
        "parent_id": int(parent) if parent else None,
        "strokes": int(meta["Stroke#"]),
        "meaning": meta["Meaning"],
        "name": meta["Reading"],
        "romaji": meta["Reading-R"],
        "position": meta["Position-J"],
        "importance": meta["Importance"],
    })


OUTPUT.write_text(
    json.dumps(radicals, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

print("Generated:", OUTPUT.name)
print("Total entries:", len(radicals))
print("Unique characters:", len({
    r["character"] for r in radicals
}))
print("Kangxi radicals:", len({
    r["kangxi_number"]
    for r in radicals
    if r["kangxi_number"] is not None
}))