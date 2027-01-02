#!/usr/bin/env python3
"""Audit all Study2Success college datasets without claiming source completeness.

Exit code 1 means structural/data-integrity errors. Coverage gaps and source
reconciliation are reported separately as warnings because they require review
against the source prospectus, not merely inspection of the JSON.
"""
from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DIST_FILE = ROOT / "data" / "districts" / "tamil-nadu-districts.json"
COL_DIR = ROOT / "data" / "colleges"
VALID_STATUS = {
    "officially_verified",
    "historical",
    "official_directory_verified_courses_pending",
    "affiliated_list_verified_programme_details_pending",
    "official_source_imported_needs_review",
    "needs_verification",
}
INVALID_DISTRICTS = {"tamil nadu", "across tamil nadu", "various", "unresolved", ""}


def read_json(path: Path) -> dict[str, Any]:
    try:
        with path.open(encoding="utf-8") as handle:
            value = json.load(handle)
    except Exception as exc:
        raise ValueError(f"{path.relative_to(ROOT)}: invalid JSON: {exc}") from exc
    if not isinstance(value, dict):
        raise ValueError(f"{path.relative_to(ROOT)}: root must be an object")
    return value


def courses_for(college: dict[str, Any]) -> list[str]:
    direct = college.get("courses") or []
    offerings = college.get("courseOfferings") or []
    derived = [
        item.get("course") or item.get("programme") or item.get("program")
        for item in offerings if isinstance(item, dict)
    ]
    return sorted({str(x).strip() for x in [*direct, *derived] if str(x or "").strip()})


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []
    districts_doc = read_json(DIST_FILE)
    district_rows = districts_doc.get("districts")
    if not isinstance(district_rows, list) or len(district_rows) != 38:
        errors.append("Canonical district file must contain exactly 38 district records.")
        district_rows = district_rows or []
    valid_districts = {str(d.get("name", "")).strip() for d in district_rows}
    district_aliases: dict[str, str] = {}
    for district in district_rows:
        canonical = str(district.get("name", "")).strip()
        for alias in [canonical, district.get("id"), *(district.get("aliases") or [])]:
            if alias:
                district_aliases[str(alias).strip().casefold()] = canonical

    files = sorted(COL_DIR.glob("*.json"))
    print(f"Canonical Tamil Nadu districts: {len(valid_districts)}")
    print("-" * 122)
    print(f"{'Department':<16} {'Records':>8} {'Unique':>8} {'Codes':>7} {'Districts':>10} {'No course':>10} {'Cutoffs':>9} {'Warnings':>10}")
    print("-" * 122)

    seen_domains: set[str] = set()
    for path in files:
        try:
            dataset = read_json(path)
        except ValueError as exc:
            errors.append(str(exc))
            continue

        domain = str(dataset.get("domain") or path.stem)
        if domain in seen_domains:
            errors.append(f"{path.name}: duplicate dataset domain '{domain}'")
        seen_domains.add(domain)
        colleges = dataset.get("colleges")
        if not isinstance(colleges, list):
            errors.append(f"{path.name}: missing colleges array")
            continue

        ids = [str(c.get("id") or "").strip() for c in colleges]
        duplicate_ids = [value for value, count in Counter(ids).items() if not value or count > 1]
        if duplicate_ids:
            errors.append(f"{path.name}: missing/duplicate internal IDs: {duplicate_ids[:8]}")

        code_pairs: Counter[tuple[str, str]] = Counter()
        valid_district_set: set[str] = set()
        no_course = 0
        cutoff_count = 0
        dataset_warnings = 0
        for index, college in enumerate(colleges, start=1):
            prefix = f"{path.name} record {index} ({college.get('collegeName') or 'unnamed'})"
            if not college.get("collegeName"):
                errors.append(f"{prefix}: collegeName is required")
            code = college.get("officialCounsellingCode") or college.get("collegeCode")
            if code is not None and not isinstance(code, str):
                errors.append(f"{prefix}: official code must be stored as a string")
            if code:
                namespace = str(college.get("codeAuthority") or dataset.get("authority") or domain)
                code_pairs[(namespace, str(code).strip())] += 1

            raw_district = str(college.get("district") or "").strip()
            canonical = district_aliases.get(raw_district.casefold())
            if canonical:
                valid_district_set.add(canonical)
            else:
                dataset_warnings += 1
                warnings.append(f"{prefix}: district unresolved or non-canonical ({raw_district or 'blank'})")
            course_names = courses_for(college)
            if not course_names:
                no_course += 1
                dataset_warnings += 1
                if college.get("status") not in {
                    "official_directory_verified_courses_pending",
                    "affiliated_list_verified_programme_details_pending",
                    "needs_verification",
                    "official_source_imported_needs_review",
                }:
                    warnings.append(f"{prefix}: no course mapping and status does not explain the gap")
            for cutoff in college.get("cutoffs") or []:
                cutoff_count += 1
                if not cutoff.get("academicYear") or not cutoff.get("source"):
                    warnings.append(f"{prefix}: cutoff missing academic year/source")
                    dataset_warnings += 1
            if college.get("status") not in VALID_STATUS:
                warnings.append(f"{prefix}: unknown verification status '{college.get('status')}'")
                dataset_warnings += 1

        duplicates = [key for key, count in code_pairs.items() if count > 1]
        if duplicates:
            errors.append(f"{path.name}: duplicate authority codes: {duplicates[:8]}")

        if not dataset.get("sourceReferences") and not dataset.get("officialUrl"):
            warnings.append(f"{path.name}: no dataset-level source references or officialUrl")
            dataset_warnings += 1

        print(
            f"{domain:<16} {len(colleges):>8} {len(set(ids)):>8} "
            f"{sum(bool(c.get('officialCounsellingCode') or c.get('collegeCode')) for c in colleges):>7} "
            f"{len(valid_district_set):>10} {no_course:>10} {cutoff_count:>9} {dataset_warnings:>10}"
        )

    print("-" * 122)
    print(f"Datasets: {len(files)}")
    print(f"Structural errors: {len(errors)}")
    print(f"Coverage / review warnings: {len(warnings)}")
    if warnings:
        print("\nWARNINGS (first 80):")
        for message in warnings[:80]:
            print(" - " + message)
    if errors:
        print("\nERRORS:")
        for message in errors:
            print(" - " + message)
        return 1
    print("\nPASS: JSON structure, IDs and authority-code uniqueness checks completed.")
    print("NOTE: PASS does not certify that the college list is complete against an official prospectus.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
