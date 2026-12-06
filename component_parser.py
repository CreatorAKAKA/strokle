import xml.etree.ElementTree as ET
import json
from pathlib import Path

SVG_NS = "{http://www.w3.org/2000/svg}"
KVG_NS = "{http://kanjivg.tagaini.net}"

OVERRIDES = json.loads(
    (
        Path(__file__).resolve().parent
        / "src/data/component-overrides.json"
    ).read_text(encoding="utf-8")
)

SPLIT_INSTANCE_OVERRIDES = OVERRIDES["splitInstances"]
STROKE_OVERRIDES = OVERRIDES["additionalStrokes"]
STROKE_VARIANTS = OVERRIDES["strokeVariants"]


def get_component_key(character, strokes):
    if strokes in STROKE_VARIANTS.get(character, []):
        return f"{character}:{strokes}"

    return character


def extract_components(root):
    merged = {}

    all_paths = {
        path.get("id"): path
        for path in root.iter(SVG_NS + "path")
        if path.get("id")
    }

    for group in root.iter(SVG_NS + "g"):
        character = group.get(KVG_NS + "element")
        group_id = group.get("id")
        part = group.get(KVG_NS + "part")
        number = group.get(KVG_NS + "number", "")

        if not character or not group_id:
            continue

        instance = SPLIT_INSTANCE_OVERRIDES.get(
            group_id, number
        )

        key = (
            f"split:{character}:{instance}"
            if part else group_id
        )

        if key not in merged:
            merged[key] = {
                "id": group_id,
                "character": character,
                "paths": {},
            }

        for path in group.iter(SVG_NS + "path"):
            stroke_id = path.get("id")

            if stroke_id and path.get("d"):
                merged[key]["paths"][stroke_id] = path.get("d")

    for component in merged.values():
        for stroke_id in STROKE_OVERRIDES.get(
            component["id"], []
        ):
            path = all_paths.get(stroke_id)

            if path is not None and path.get("d"):
                component["paths"][stroke_id] = path.get("d")

    for component in merged.values():
        component["key"] = get_component_key(
            component["character"],
            len(component["paths"])
        )

    return list(merged.values())