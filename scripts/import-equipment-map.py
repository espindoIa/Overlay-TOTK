"""Convert the Zelda Central map marker export to local factual location rows."""
import json
import re
import sys
from collections import Counter
from pathlib import Path

CATEGORIES = {
    "Weapons": "weapon", "Shields": "shield", "Bows & Arrows": "bow",
    "Ghost with Weapon": "spectral",
    "Treasure Chest (Armor)": "armor-chest", "Treasure Chest (Weapon)": "weapon-chest",
    "Treasure Chest (Non-Equip.)": "chest", "Treasure Chest (AutoBuild)": "blueprint-chest",
    "Treasure Chest (Sage's Will)": "sage-chest", "Treasure Chest (Treasure Map)": "map-chest",
}
LAYERS = {"surface", "sky", "depths"}

rows = {}
for marker in json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))["markers"]:
    category = CATEGORIES.get(marker["c"])
    if not category or marker["s"] not in LAYERS:
        continue
    layer = marker["s"]
    x, y = round(marker["x"]), round(marker["y"])
    fields = dict(marker.get("f", []))
    xyz = re.findall(r"-?\d+", fields.get("Coordinates", ""))
    z = int(xyz[2]) if len(xyz) == 3 else None
    item = marker["n"]
    if category.endswith("chest"):
        match = re.match(r"Contains:\s*(.*?)(?:\.(?:\s|$)|$)", marker.get("d", ""))
        item = match[1].strip() if match else ""
    elif category == "spectral":
        item = marker.get("d", "").split(".")[0].strip() or "Pristine Weapon"
    if len(item) > 100:
        item = ""
    place = fields.get("Where") or fields.get("Nearby") or ""
    key = (category, layer, x, y, z if z is not None else "")
    row = [category, layer, x, y, z, item, place]
    if key not in rows or (not rows[key][5] and item):
        rows[key] = row

output = Path(__file__).resolve().parents[1] / "src/data/equipmentLocations.json"
data = sorted(rows.values(), key=lambda r: (r[0], r[1], r[2], r[3], r[4] or 0))
assert len(data) > 3000
output.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print(Counter(row[0] for row in data))
