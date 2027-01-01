"""Comprehensive validator for all seven Study2Success college JSON datasets."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST_FILE = ROOT / "data" / "districts" / "tamil-nadu-districts.json"
COL_DIR = ROOT / "data" / "colleges"

dist_data = json.loads(DIST_FILE.read_text(encoding="utf-8"))
valid_districts = {d["name"] for d in dist_data["districts"]}
print(f"Canonical TN districts: {len(valid_districts)}")
print("-" * 92)
print(f"{'Department':<14} {'Total':>6} {'Unique':>7} {'Codes':>6} {'Dist':>5} {'BadDist':>8} {'NoCourse':>9} {'Cutoffs':>8}")
print("-" * 92)

for f in sorted(COL_DIR.glob("*.json")):
    d = json.loads(f.read_text(encoding="utf-8"))
    cols = d.get("colleges", [])
    ids = [c.get("id") for c in cols]
    unique_ids = len(set(ids))
    codes = [c.get("officialCounsellingCode") for c in cols if c.get("officialCounsellingCode")]
    valid_dists = {c.get("district") for c in cols if c.get("district") in valid_districts}
    bad_dist = sum(1 for c in cols if c.get("district") not in valid_districts)
    no_course = sum(1 for c in cols if not c.get("courses"))
    cutoffs = sum(len(c.get("cutoffs") or []) for c in cols)
    print(f"{f.stem:<14} {len(cols):>6} {unique_ids:>7} {len(codes):>6} {len(valid_dists):>5} {bad_dist:>8} {no_course:>9} {cutoffs:>8}")
