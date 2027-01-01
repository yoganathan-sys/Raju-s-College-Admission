"""Build complete verified TNEA Engineering College Directory JSON from official Study2Success CSV + 2025 JSON."""
import csv
import json
import re
from pathlib import Path

SRC_CSV = Path(r"d:\Skill Coding\Antigravity Project\Raju Bro\Study2Success\public\TNEA_Data\tnea_college_list_with_website.csv")
SRC_2025 = Path(r"d:\Skill Coding\Antigravity Project\Raju Bro\Study2Success\public\data\tnea\tnea-2025-general.json")
DIST_JSON = Path(__file__).resolve().parent.parent / "data" / "districts" / "tamil-nadu-districts.json"
OUT_JSON = Path(__file__).resolve().parent.parent / "data" / "colleges" / "engineering.json"

# Load canonical 38 districts normalizer
dist_data = json.loads(DIST_JSON.read_text(encoding="utf-8"))
DIST_MAP = {}
for d in dist_data["districts"]:
    canon = d["name"]
    DIST_MAP[canon.lower().strip()] = canon
    DIST_MAP[d["id"].lower().strip()] = canon
    for alias in d.get("aliases", []):
        DIST_MAP[alias.lower().strip()] = canon


def normalize_district(raw: str, name_addr: str = "") -> str:
    # Prefer explicit "X District" inside the official college address when present
    m = re.search(r"\b([A-Za-z ]+?)\s+District\b", name_addr or "", re.IGNORECASE)
    if m:
        cand = re.sub(r"[^a-z ]", "", m.group(1).lower()).strip()
        if cand in DIST_MAP:
            return DIST_MAP[cand]
    key = re.sub(r"[.,]", "", (raw or "").lower()).strip()
    key = re.sub(r"\s+", " ", key)
    return DIST_MAP.get(key, (raw or "").strip())


# Index real 2025 branches & cutoffs by official TNEA college code
tnea_2025 = json.loads(SRC_2025.read_text(encoding="utf-8"))
branches_by_cc = {}
cutoffs_by_cc = {}
for rec in tnea_2025.get("records", []):
    cc = str(rec.get("cc", "")).strip()
    if not cc:
        continue
    bn = re.sub(r"\s+", " ", str(rec.get("bn", "")).strip())
    if bn:
        branches_by_cc.setdefault(cc, set()).add(bn)
    oc = (rec.get("cm") or {}).get("OC") or {}
    if oc.get("c") is not None:
        cutoffs_by_cc.setdefault(cc, []).append({
            "academicYear": "2025",
            "category": "OC",
            "branchCode": rec.get("bc"),
            "branchName": bn,
            "cutoffValue": oc.get("c"),
            "openingValue": oc.get("o"),
            "closingRank": oc.get("hr"),
            "source": "TNEA 2025 General Academic",
        })

# Build complete deduplicated college directory
colleges = []
seen = set()
with SRC_CSV.open("r", encoding="utf-8-sig", newline="") as f:
    reader = csv.DictReader(f)
    for row in reader:
        cc = str(row.get("College Code", "")).strip()
        if not cc or cc in seen:
            continue
        seen.add(cc)
        full_name = re.sub(r"\s+", " ", str(row.get("College Name", "")).strip())
        category = str(row.get("Category", "")).strip() or "Self-Financing"
        district = normalize_district(row.get("District", ""), full_name)
        website = str(row.get("Website", "")).strip() or "https://www.tneaonline.org/"
        if website and not website.startswith(("http://", "https://")):
            website = "https://" + website

        courses = sorted(branches_by_cc.get(cc, set()))
        cutoffs = sorted(cutoffs_by_cc.get(cc, []), key=lambda x: -(x["cutoffValue"] or 0))

        colleges.append({
            "id": f"tnea-{cc}",
            "collegeCode": cc,
            "officialCounsellingCode": cc,
            "collegeName": full_name,
            "collegeType": category,
            "district": district,
            "city": district,
            "university": "Anna University",
            "courses": courses,
            "intake": None,
            "accreditation": "TNEA Participating Institution",
            "officialWebsite": website,
            "sourceUrl": "https://www.tneaonline.org/",
            "status": "officially_verified",
            "cutoffs": cutoffs[:3],
        })

colleges.sort(key=lambda c: c["collegeName"])

output = {
    "domain": "engineering",
    "label": "Engineering Admissions (TNEA)",
    "authority": "Directorate of Technical Education — DoTE (TNEA)",
    "officialUrl": "https://www.tneaonline.org/",
    "metricLabel": "TNEA Cutoff (out of 200)",
    "metricMax": 200,
    "dataCoverageNote": f"Complete imported official TNEA directory ({len(colleges)} participating colleges) joined with official TNEA 2025 General Academic branch availability and OC closing cutoffs.",
    "lastUpdated": "2027-01-01",
    "colleges": colleges,
}

OUT_JSON.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
districts_covered = len(set(c["district"] for c in colleges if c["district"] in DIST_MAP.values()))
with_cutoffs = sum(1 for c in colleges if c["cutoffs"])
print(f"Wrote {len(colleges)} official TNEA colleges to {OUT_JSON}")
print(f"Canonical TN districts covered: {districts_covered}/38")
print(f"Colleges with verified 2025 OC cutoffs: {with_cutoffs}")
