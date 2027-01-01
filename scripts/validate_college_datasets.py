"""Validate all seven Study2Success college JSON datasets."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST_FILE = ROOT / "data" / "districts" / "tamil-nadu-districts.json"
COL_DIR = ROOT / "data" / "colleges"

dist_data = json.loads(DIST_FILE.read_text(encoding="utf-8"))
valid_districts = {d["name"] for d in dist_data["districts"]}
print(f"Canonical TN districts loaded: {len(valid_districts)}")
print("-" * 78)
print(f"{'Department':<16} {'Colleges':>8} {'Verified Codes':>15} {'Districts':>10} {'Dup IDs':>8} {'Missing Courses':>16}")
print("-" * 78)

for f in sorted(COL_DIR.glob("*.json")):
    d = json.loads(f.read_text(encoding="utf-8"))
    cols = d.get("colleges", [])
    ids = [c.get("id") for c in cols]
    dup_ids = len(ids) - len(set(ids))
    verified_codes = sum(1 for c in cols if c.get("officialCounsellingCode") and isinstance(c.get("officialCounsellingCode"), str))
    dists = {c.get("district") for c in cols if c.get("district") in valid_districts}
    missing_courses = sum(1 for c in cols if not c.get("courses"))
    print(f"{f.stem:<16} {len(cols):>8} {verified_codes:>15} {len(dists):>10} {dup_ids:>8} {missing_courses:>16}")
