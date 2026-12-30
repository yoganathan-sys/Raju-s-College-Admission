# Study2Success — Tamil Nadu College Admission Guides

Standalone, responsive HTML/CSS/JS implementations of the six remaining Tamil Nadu higher education admission guide pages and the Admissions Hub for [Study2Success](https://study2success.com/).

## Key Features

- **Six Complete Admission Guides** (Paramedical, Agriculture, Veterinary, Law, Arts & Science, Medical) matching the Study2Success design system (`#006B50`, `#008565`, `#DDF52D`, `#F4F8F5`).
- **Compact Admission Important Dates Calendar** inside the right side of every green hero section:
  - Cycle selector (`2027–28 Upcoming` / `2026–27 Archive`) and department-specific course-group filters.
  - 7-column Sunday–Saturday month grid with `‹`, `›`, and `Today` controls.
  - Next 2 important events shown by default with an expandable **View All Events** section.
  - `Asia/Kolkata` countdown (only computed from confirmed future official dates).
- **Unified College Finder & Cutoff Explorer** replacing the static institutions table in Section G:
  - Global search by college name, code, district, city, university, or course.
  - Domain-specific filters, score/cutoff benchmark input, Cards/Table toggle, sorting, pagination, and **View Details** modal.
  - Starter verified JSON datasets clearly labeled with data coverage notes (no fabricated fees, seat counts, or cutoffs).
- **20+ Bilingual FAQs (English & தமிழ்)** and verified **200-mark Cutoff Calculators** for Paramedical and TNAU Agriculture.

## Included Routes & Guides

| Pathway | Route | Conducting Authority | Calendar & College Data |
|---|---|---|---|
| **Admissions Hub** | `/index.html` | Study2Success | Links to all 7 pathways |
| **Engineering** | `https://study2success.com/engineering/` | TNEA (Existing Live Page) | Linked directly, not modified |
| **Paramedical** | `/paramedical-admission-2026/` | TN Medical Selection Committee | `paramedical.json` |
| **Agriculture** | `/agriculture-admissions-2026/` | TNAU — Coimbatore | `agriculture.json` |
| **Veterinary** | `/veterinary-admission-2026/` | TANUVAS — Chennai | `veterinary.json` |
| **Law** | `/law-admissions-2026/` | TNDALU — Chennai | `law.json` |
| **Arts & Science** | `/arts-science-admissions-2026/` | TNGASA / DCE | `arts-science.json` |
| **Medical** | `/medical-admissions-doctor-2026/` | NTA / MCC / TN Medical Selection | `medical.json` |

## Project Structure

```text
.
├── index.html                          # Admissions Hub
├── assets/
│   ├── css/styles.css                  # Shared Study2Success design system
│   └── js/guide.js                     # Mobile menu, FAQ accordion, calculators
├── js/
│   ├── admission-calendar.js           # Reusable hero Admission Dates Calendar
│   └── college-finder.js               # Reusable College Finder & Cutoff Explorer
├── data/
│   ├── admission-calendars/            # Domain-specific calendar JSON + README
│   └── colleges/                       # Domain-specific college JSON datasets
├── paramedical-admission-2026/
├── agriculture-admissions-2026/
├── veterinary-admission-2026/
├── law-admissions-2026/
├── arts-science-admissions-2026/
├── medical-admissions-doctor-2026/
└── scripts/
    ├── template.py                     # Shared HTML page generator
    ├── data_*.py                       # Category-specific content data
    └── build_all.py                    # Builds hub + all 6 guides
```

## Run Locally

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8080/` in your browser.

## Rebuild Pages

To regenerate all six guide pages after editing `scripts/template.py` or `scripts/data_*.py`:

```bash
python scripts/build_all.py
```

## Disclaimer

This is an independent educational guide prepared for Study2Success. Upcoming 2027–28 dates, fees, seat matrices, and cutoffs not yet officially published are marked as *Awaiting official notification*. Always confirm final details on the official portals (`tnmedicalselection.net`, `tnau.ac.in`, `tnau.ucanapply.com`, `adm.tanuvas.ac.in`, `tndalu.ac.in`, `www.tngasa.in`, `mcc.nic.in`, `www.nmc.org.in`).
