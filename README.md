# Study2Success — Tamil Nadu College Admission Guides (2026)

Standalone, responsive HTML/CSS/JS implementations of the six remaining Tamil Nadu higher education admission guide pages and the Admissions Hub for [Study2Success](https://study2success.com/).

## Included Routes & Guides

| Pathway | Route | Conducting Authority | Highlights |
|---|---|---|---|
| **Admissions Hub** | `/index.html` | Study2Success | Card links to all 7 pathways |
| **Engineering** | `https://study2success.com/engineering/` | TNEA (Existing Live Page) | Linked directly, not modified |
| **Paramedical** | `/paramedical-admission-2026/` | TN Medical Selection Committee | 12 courses, eligibility table, 200-mark cutoff calculator, 20 FAQs (EN/TA) |
| **Agriculture** | `/agriculture-admissions-2026/` | TNAU — Coimbatore | 10 courses, Group I/II/II(A) rules, 200-mark cutoff calculator, 20 FAQs (EN/TA) |
| **Veterinary** | `/veterinary-admission-2026/` | TANUVAS — Chennai | B.V.Sc. & A.H. vs B.Tech. programmes, eligibility, 20 FAQs (EN/TA) |
| **Law** | `/law-admissions-2026/` | TNDALU — Chennai | 5-year integrated law & 3-year LL.B., SOEL & GLCs, 20 FAQs (EN/TA) |
| **Arts & Science** | `/arts-science-admissions-2026/` | TNGASA / DCE | 10 courses, rank lists, degree comparison table, 20 FAQs (EN/TA) |
| **Medical** | `/medical-admissions-doctor-2026/` | TN Medical Selection / NEET UG | MBBS, BDS, AYUSH, State Quota vs AIQ vs Deemed, 20 FAQs (EN/TA) |

## Project Structure

```text
.
├── index.html                          # Admissions Hub
├── assets/
│   ├── css/styles.css                  # Shared Study2Success design system
│   └── js/guide.js                     # Mobile menu, FAQ accordion, calculators
├── paramedical-admission-2026/         # Paramedical guide
├── agriculture-admissions-2026/        # Agriculture (TNAU) guide
├── veterinary-admission-2026/          # Veterinary (TANUVAS) guide
├── law-admissions-2026/                # Law (TNDALU) guide
├── arts-science-admissions-2026/       # Arts & Science (TNGASA) guide
├── medical-admissions-doctor-2026/     # Medical (NEET UG) guide
└── scripts/
    ├── template.py                     # Shared HTML page generator
    ├── data_*.py                       # Category-specific content data
    └── build_all.py                    # Builds hub + all 6 guides
```

## Run Locally

Start a local static server from the project root:

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8080/` in your browser.

## Rebuild Pages

To regenerate all HTML pages after editing content in `scripts/data_*.py`:

```bash
python scripts/build_all.py
```

## Official Sources

- [TN Medical Selection Committee](https://tnmedicalselection.net/)
- [Tamil Nadu Agricultural University (TNAU)](https://tnau.ac.in/) / [Admission Portal](https://tnau.ucanapply.com/)
- [TANUVAS](https://www.tanuvas.ac.in/) / [Admission Portal](https://adm.tanuvas.ac.in/)
- [TNDALU](https://tndalu.ac.in/)
- [TNGASA](https://www.tngasa.in/)
- [MCC (All India Quota)](https://mcc.nic.in/) / [NMC](https://www.nmc.org.in/)

## Disclaimer

This is an independent educational guide prepared for Study2Success. Upcoming cycle dates, fees, and seat matrices not yet officially published are marked as *Awaiting official notification*. Always confirm final details on the official portals above.
