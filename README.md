# Study2Success — Tamil Nadu College Admissions Directory

Study2Success is an independent student-facing guide to Tamil Nadu admission routes. The project contains seven department-specific guides and a cross-department college search. Official college records are stored in `data/colleges/*.json`; guide prose and the generated HTML tables are not the source of truth for the searchable directory.

## Admission pathways

| Department | Admission authority / route | Directory dataset | Official source |
|---|---|---|---|
| Engineering | TNEA / DoTE | `data/colleges/engineering.json` | [TNEA](https://www.tneaonline.org/) · [Cutoff Portal](https://cutoff.tneaonline.org/) |
| Medical | TN Medical Selection Committee, MCC / NMC | `data/colleges/medical.json` | [TN Medical Selection](https://tnmedicalselection.net/) · [NMC](https://www.nmc.org.in/) · [MCC](https://mcc.nic.in/) |
| Paramedical | TN Medical Selection Committee / DMER course-wise counselling | `data/colleges/paramedical.json` | [TN Medical Selection](https://tnmedicalselection.net/) |
| Agriculture | TNAU UG admission | `data/colleges/agriculture.json` | [TNAU](https://tnau.ac.in/) · [TNAU Admissions](https://tnau.ucanapply.com/) |
| Veterinary and allied technology | TANUVAS UG admission | `data/colleges/veterinary.json` | [TANUVAS UG](https://www.tanuvas.ac.in/ce_ug.php) · [TANUVAS Admissions](https://adm.tanuvas.ac.in/) |
| Law | TNDALU affiliated-college route, SOEL university route, TNNLU CLAT route | `data/colleges/law.json` | [TNDALU](https://www.tndalu.ac.in/) · [TNNLU](https://www.tnnlu.ac.in/) |
| Arts & Science | TNGASA government-college admission | `data/colleges/arts-science.json` | [TNGASA](https://www.tngasa.in/) · [DCE](https://tndce.tn.gov.in/) |

## Current dataset coverage — 2026–27 source baseline

The following figures describe records currently present on this development branch. They are not a claim that every course, quota, or counselling route in Tamil Nadu has been fully imported.

| Department | Directory records | Verified course mapping | Current scope / limitation |
|---|---:|---|---|
| Engineering | 420 | Yes for imported TNEA 2025 branch rows | 18 records remain flagged for district/name review, including five source rows labelled “Unknown College”. Cutoff records are historical 2025 General Academic records, not 2027 cutoffs. |
| Agriculture | 46 | Yes | 18 TNAU constituent + 28 affiliated institutions from the 2026–27 TNAU UG brochure; course-level intake and quota fields are preserved by campus. |
| Arts & Science | 181 | Pending | TNGASA 2026 official government-college directory with college codes and all 38 district labels. Individual programme mappings are pending transcription from college profiles; course filters should not imply course availability until mapped. |
| Law | 31 | Partly pending | 15 government + 14 private in the current TNDALU affiliated-college directory, plus SOEL and TNNLU on separate admission routes. Three newly listed private affiliates have programme/intake details pending current prospectus reconciliation. |
| Medical | 79 | MBBS verified; BDS pending | 78 MBBS institutions from the NMC AY 2026–27 seat matrix (37 government + 41 private; 14,299 MBBS seats) plus one BDS directory record awaiting separate DCI/DMER seat verification. APS Medical College is a New Establishment entry whose district/code needs verification. |
| Paramedical | 6 | Pending | Six individually named government-institution starter records only. Complete 2026–27 course-wise DMER participating-college and seat-matrix import remains outstanding; placeholder DMER codes were removed. |
| Veterinary | 10 | Yes | Seven TANUVAS Veterinary and Animal Sciences colleges, two constituent technology colleges, and one affiliated technology institute, based on current TANUVAS UG sources. |

The Arts & Science dataset intentionally carries official college codes and districts while marking course mappings as pending. This is preferable to inventing courses based on a college's name. Similarly, institutions with unresolved district or programme status remain flagged; they must not be represented as verified admissions options without checking the current official prospectus/seat matrix.

## Data architecture

- `data/colleges/<department>.json`: browser-facing searchable datasets.
- `data/districts/tamil-nadu-districts.json`: canonical 38-district list and search aliases.
- `data/sources/official-college-directories.json`: official source registry, academic-year scope, and import status.
- `scripts/import_official_college_directory.py`: reviewed-CSV importer for official source tables.
- `scripts/import_tnea_colleges.py`: reproducible TNEA importer; uses command-line source paths rather than hard-coded local Windows paths.
- `scripts/validate_college_datasets.py`: JSON, identifier, code and district integrity audit.
- `js/college-finder.js`: department-specific search, filters, pagination and details.
- `js/global-college-search.js`: cross-department search on the Admissions Hub.

### Safe official data import

1. Download the current official prospectus, institution directory or course-wise seat matrix from the relevant authority.
2. Extract its institution and course rows into a reviewed UTF-8 CSV.
3. Keep source college codes as strings and leave fields blank if the authority does not publish them.
4. Run the importer in dry-run mode first:

```bash
python scripts/import_official_college_directory.py \
  --department agriculture \
  --csv data/source-documents/agriculture-2026-27-reviewed.csv \
  --source-url "OFFICIAL_DOCUMENT_URL" \
  --academic-year 2026-2027 \
  --dry-run
```

5. Review the import errors/counts, then rerun without `--dry-run`.
6. Run the validator:

```bash
python scripts/validate_college_datasets.py
```

The importer allows a college-directory record to be loaded before its course table is fully transcribed. Such records carry `official_directory_verified_courses_pending` and must not be silently treated as course-verified.

## Build and local preview

Requirements: Python 3.11+ and a modern browser.

```bash
python scripts/build_all.py
python scripts/validate_college_datasets.py
python -m http.server 8080 --bind 127.0.0.1
```

Open `http://127.0.0.1:8080/`.

The shared asset versions are maintained in `scripts/template.py` and `scripts/build_all.py`. When shared JavaScript changes, bump the matching version in generated HTML and the generator to avoid stale browser caches.

## Accuracy and admissions disclaimer

Study2Success is an independent educational guide, not an admission authority. Admission route, current-year eligibility, college participation, courses, quotas, recognition and seat availability can change by academic year. Historical cutoff/merit data is not a prediction or guarantee. Always verify the current prospectus, seat matrix, affiliation and final allotment on the relevant official portal.

A record count or a successful JSON validation does **not** prove source completeness. Completeness is established only after the extracted record count and institution/course mappings are reconciled against the exact official document for that academic year.
