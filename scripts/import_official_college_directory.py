#!/usr/bin/env python3
"""Import a reviewed official college-directory CSV into a department JSON file.

This importer deliberately does not scrape or guess data. First extract rows from
an official prospectus/directory, review them, and save them as UTF-8 CSV. Only
explicitly supplied values are imported. Missing official codes remain null.

Required CSV columns:
  id,collegeName,district,city,collegeType,university,courses,officialWebsite
Optional columns:
  collegeCode,codeAuthority,city,university,courses,officialWebsite,intake,
  admissionRoute,sourceUrl,sourcePage,notes

The courses column uses | as a separator. Course-less directory records can
be imported with an empty courses cell and remain explicitly marked
official_directory_verified_courses_pending. Run with --dry-run before writing.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from datetime import date
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data" / "colleges"
ALLOWED = {
    "engineering", "agriculture", "arts-science", "law",
    "medical", "paramedical", "veterinary",
}
REQUIRED = {"id", "collegeName", "district", "collegeType"}


def clean(value: Any) -> str | None:
    value = str(value or "").strip()
    return value or None


def normalize(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", value.casefold()).strip()


def load_dataset(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as handle:
        data = json.load(handle)
    if not isinstance(data.get("colleges"), list):
        raise ValueError(f"{path} does not contain a colleges array")
    return data


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--department", required=True, choices=sorted(ALLOWED))
    parser.add_argument("--csv", required=True, type=Path, help="Reviewed UTF-8 CSV extracted from an official source")
    parser.add_argument("--source-url", required=True, help="Exact official source URL used for this import")
    parser.add_argument("--academic-year", required=True, help="Academic year, e.g. 2026-2027")
    parser.add_argument("--replace", action="store_true", help="Replace the department list instead of merging")
    parser.add_argument("--dry-run", action="store_true", help="Validate and report without writing JSON")
    args = parser.parse_args()

    if not args.csv.is_file():
        parser.error(f"CSV file not found: {args.csv}")

    with args.csv.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        headers = set(reader.fieldnames or [])
        missing = REQUIRED - headers
        if missing:
            parser.error("CSV is missing required columns: " + ", ".join(sorted(missing)))
        rows = list(reader)

    target = DATA_DIR / f"{args.department}.json"
    data = load_dataset(target)
    existing = [] if args.replace else list(data["colleges"])
    by_pair = {
        (normalize(str(c.get("collegeName", ""))), normalize(str(c.get("district", "")))): c
        for c in existing
    }

    imported: list[dict[str, Any]] = []
    errors: list[str] = []
    seen_ids: set[str] = set()
    seen_pairs: set[tuple[str, str]] = set()

    for line, row in enumerate(rows, start=2):
        item_id = clean(row.get("id"))
        name = clean(row.get("collegeName"))
        district = clean(row.get("district"))
        courses = [x.strip() for x in str(row.get("courses") or "").split("|") if x.strip()]
        if not item_id or not name or not district:
            errors.append(f"CSV line {line}: id, collegeName and district are required")
            continue
        if district.casefold() in {"tamil nadu", "across tamil nadu", "various"}:
            errors.append(f"CSV line {line}: '{district}' is not a valid college district; resolve it from the source")
            continue
        pair = (normalize(name), normalize(district))
        if item_id in seen_ids or pair in seen_pairs:
            errors.append(f"CSV line {line}: duplicate ID or college-name/district pair")
            continue
        seen_ids.add(item_id)
        seen_pairs.add(pair)

        item = {
            "id": item_id,
            "collegeCode": clean(row.get("collegeCode")),
            "codeAuthority": clean(row.get("codeAuthority")),
            "collegeName": name,
            "collegeType": clean(row.get("collegeType")) or "Not specified",
            "district": district,
            "city": clean(row.get("city")),
            "university": clean(row.get("university")),
            "courses": courses,
            "intake": clean(row.get("intake")),
            "officialWebsite": clean(row.get("officialWebsite")),
            "sourceUrl": clean(row.get("sourceUrl")) or args.source_url,
            "sourcePage": clean(row.get("sourcePage")),
            "admissionRoute": clean(row.get("admissionRoute")),
            "notes": clean(row.get("notes")),
            "academicYear": args.academic_year,
            "status": "official_source_imported_needs_review" if courses else "official_directory_verified_courses_pending",
            "cutoffs": [],
        }
        imported.append(item)

    if errors:
        print("Import validation errors:", file=sys.stderr)
        for error in errors:
            print(" - " + error, file=sys.stderr)
        return 2

    # Merge by stable ID first, then by normalized name + district. This
    # prevents a newly imported official row from duplicating an existing
    # starter record that used a different internal ID.
    merged = {str(c.get("id")): c for c in existing if c.get("id")}
    for item in imported:
        pair = (normalize(item["collegeName"]), normalize(item["district"]))
        match = by_pair.get(pair)
        if match and match.get("id") and str(match["id"]) != item["id"]:
            old_id = str(match["id"])
            merged.pop(old_id, None)
            item["id"] = old_id
        merged[item["id"]] = item

    result = list(merged.values())
    result.sort(key=lambda c: (normalize(str(c.get("district", ""))), normalize(str(c.get("collegeName", "")))))

    print(f"Department: {args.department}")
    print(f"CSV rows accepted: {len(imported)}")
    print(f"Existing records considered: {len(existing)}")
    print(f"Resulting unique IDs: {len(result)}")
    print(f"Source: {args.source_url}")
    print(f"Academic year: {args.academic_year}")
    if args.dry_run:
        print("DRY RUN: no files written")
        return 0

    data["colleges"] = result
    data["lastUpdated"] = date.today().isoformat()
    data["dataCoverageNote"] = (
        f"Contains {len(result)} records after a reviewed official-source CSV import "
        f"for {args.academic_year}. Record-level status indicates imported rows still "
        "require final source reconciliation; do not claim complete coverage until "
        "the imported count is matched to the official source."
    )
    data.setdefault("sourceReferences", [])
    ref = {
        "academicYear": args.academic_year,
        "sourceUrl": args.source_url,
        "importedRows": len(imported),
        "importedAt": date.today().isoformat(),
    }
    if ref not in data["sourceReferences"]:
        data["sourceReferences"].append(ref)

    with target.open("w", encoding="utf-8") as handle:
        json.dump(data, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    print(f"Wrote {target.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
