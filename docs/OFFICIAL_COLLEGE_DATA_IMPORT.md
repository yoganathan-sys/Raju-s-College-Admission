# Official College Directory Import Workflow

This repository contains seven searchable department datasets under
`data/colleges/`. The JSON files are the browser-facing source of truth.
Guide-page prose and static HTML tables are not substitutes for these datasets.

## Primary source register

See `data/sources/official-college-directories.json` for the official source
URL, academic-year scope, authority and import status for each department.

The source register is a research checklist, not a completeness certificate.

## Safe import process

1. Download the current official prospectus, district-wise directory, seat
   matrix or affiliated-college list from the relevant authority.
2. Extract the institution/course rows into a UTF-8 CSV.
3. Review each row against the original document, including district, course,
   campus and admission route.
4. Keep official college codes exactly as printed. Leave the code blank if
   the authority does not publish one.
5. Do not use a statewide placeholder such as "Tamil Nadu" as a college's
   district. Resolve the actual district or keep the row out of the verified
   district-filtered dataset pending review.
6. Run a dry run:

   ```bash
   python scripts/import_official_college_directory.py \
     --department agriculture \
     --csv data/source-documents/agriculture-2026-27-reviewed.csv \
     --source-url "OFFICIAL_SOURCE_URL" \
     --academic-year 2026-2027 \
     --dry-run
   ```

7. Review the accepted count and errors. Then repeat without `--dry-run`.
8. Run `python scripts/validate_college_datasets.py`.
9. Compare the imported institution count to the official source count and
   retain the source document and review notes.

## Important data rules

- One institution may have multiple course offerings. Store all verified
  courses on that institution; do not create fake duplicate colleges for
  each course.
- A campus that is separately listed as an institution in the admission
  prospectus may be a separate record.
- Admission route and quota are not interchangeable with institution type.
- TNEA, TNGASA, TNAU, TNDALU, DMER, NMC/MCC and TANUVAS codes belong to
  different authorities. Never merge their code namespaces.
- Do not infer course availability from a college's name or general profile.
- Do not invent intake, recognition, accreditation, official websites or
  cutoff values.
- Imported rows receive `official_source_imported_needs_review` status.
  Change them to a verified status only after a human has checked the source
  row and the validator's source-count reconciliation.

## Current scope limitations

The official-source register identifies the primary directories for the
2026-2027 academic year. Some sources publish separate PDFs or separate
admission-route seat matrices. A directory may be comprehensive for its
own route without covering every institution in the state. The UI must show
that scope clearly and must not describe a partial list as "all colleges".
