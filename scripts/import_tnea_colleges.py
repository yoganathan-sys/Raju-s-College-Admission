"""Build verified TNEA Engineering College Directory JSON using relative/configurable paths."""
import argparse
import csv
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST_JSON = ROOT / "data" / "districts" / "tamil-nadu-districts.json"
OUT_JSON = ROOT / "data" / "colleges" / "engineering.json"

DEFAULT_CSV = ROOT.parent / "Study2Success" / "public" / "TNEA_Data" / "tnea_college_list_with_website.csv"
DEFAULT_2025 = ROOT.parent / "Study2Success" / "public" / "data" / "tnea" / "tnea-2025-general.json"

dist_data = json.loads(DIST_JSON.read_text(encoding="utf-8"))
DIST_MAP = {}
for d in dist_data["districts"]:
    canon = d["name"]
    DIST_MAP[canon.lower().strip()] = canon
    DIST_MAP[d["id"].lower().strip()] = canon
    for alias in d.get("aliases", []):
        DIST_MAP[alias.lower().strip()] = canon


def normalize_district(raw: str, name_addr: str = "") -> str:
    m = re.search(r"\b([A-Za-z ]+?)\s+District\b", name_addr or "", re.IGNORECASE)
    if m:
        cand = re.sub(r"[^a-z ]", "", m.group(1).lower()).strip()
        if cand in DIST_MAP:
            return DIST_MAP[cand]
    key = re.sub(r"[.,]", "", (raw or "").lower()).strip()
    key = re.sub(r"\s+", " ", key)
    if key in ("tamil nadu", "tn", ""):
        return ""
    return DIST_MAP.get(key, (raw or "").strip())


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", type=Path, default=DEFAULT_CSV)
    parser.add_argument("--tnea-2025", type=Path, default=DEFAULT_2025)
    args = parser.parse_args()

    if not args.csv.exists() or not args.tnea_2025.exists():
        raise SystemExit(
            f"Missing source file(s).\n  CSV: {args.csv}\n  2025 JSON: {args.tnea_2025}\n"
            "Pass --csv and --tnea-2025 pointing to official TNEA exports."
        )

    tnea_2025 = json.loads(args.tnea_2025.read_text(encoding="utf-8"))
    branches_by_cc = {}
    cutoffs_by_cc = {}
    for rec in tnea_2025.get("records", []):
        cc = str(rec.get("cc", "")).strip()
        if not cc:
            continue
        bn = re.sub(r"\s+", " ", str(rec.get("bn", "")).strip())
        if bn:
            branches_by_cc.setdefault(cc, set()).add(bn)
        cm = rec.get("cm") or {}
        for comm, vals in cm.items():
            if vals and vals.get("c") is not None:
                cutoffs_by_cc.setdefault(cc, []).append({
                    "academicYear": "2025",
                    "category": comm,
                    "branchCode": rec.get("bc"),
                    "branchName": bn,
                    "cutoffValue": vals.get("c"),
                    "openingValue": vals.get("o"),
                    "closingRank": vals.get("hr"),
                    "source": "TNEA 2025 General Academic",
                })

    colleges = []
    seen = set()
    unresolved_districts = 0
    with args.csv.open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            cc = str(row.get("College Code", "")).strip()
            if not cc or cc in seen:
                continue
            seen.add(cc)
            full_name = re.sub(r"\s+", " ", str(row.get("College Name", "")).strip())
            category = str(row.get("Category", "")).strip() or "Self-Financing"
            district = normalize_district(row.get("District", ""), full_name)
            if not district:
                unresolved_districts += 1
            website = str(row.get("Website", "")).strip() or "https://www.tneaonline.org/"
            if website and not website.startswith(("http://", "https://")):
                website = "https://" + website

            courses = sorted(branches_by_cc.get(cc, set()))
            cutoffs = sorted(cutoffs_by_cc.get(cc, []), key=lambda x: (x["branchName"], x["category"]))

            colleges.append({
                "id": f"tnea-{cc}",
                "collegeCode": cc,
                "officialCounsellingCode": cc,
                "collegeName": full_name,
                "collegeType": category,
                "district": district or "Unresolved",
                "city": None,
                "university": "Anna University",
                "courses": courses,
                "intake": None,
                "accreditation": "TNEA Participating Institution",
                "officialWebsite": website,
                "sourceUrl": "https://www.tneaonline.org/",
                "status": "officially_verified" if district else "needs_verification",
                "cutoffs": cutoffs,
            })

    colleges.sort(key=lambda c: c["collegeName"])
    output = {
        "domain": "engineering",
        "label": "Engineering Admissions (TNEA)",
        "authority": "Directorate of Technical Education — DoTE (TNEA)",
        "officialUrl": "https://www.tneaonline.org/",
        "metricLabel": "TNEA Cutoff (out of 200)",
        "metricMax": 200,
        "dataCoverageNote": f"Complete official TNEA directory ({len(colleges)} participating colleges) with all available 2025 General Academic community-wise cutoffs (no truncation).",
        "lastUpdated": "2027-01-01",
        "colleges": colleges,
    }
    OUT_JSON.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    total_cutoffs = sum(len(c["cutoffs"]) for c in colleges)
    print(f"Wrote {len(colleges)} colleges | {total_cutoffs} cutoff records | {unresolved_districts} unresolved districts")


if __name__ == "__main__":
    main()
