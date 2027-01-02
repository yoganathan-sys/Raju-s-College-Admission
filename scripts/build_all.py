"""Generate all six Study2Success admission guide pages and the hub index."""
from pathlib import Path
from template import OUT_ROOT, write_guide
from data_paramedical import PARAMEDICAL_DATA
from data_agriculture import AGRICULTURE_DATA
from data_veterinary import VETERINARY_DATA
from data_law import LAW_DATA
from data_arts_science import ARTS_SCIENCE_DATA
from data_medical import MEDICAL_DATA

GUIDES = [
    PARAMEDICAL_DATA,
    AGRICULTURE_DATA,
    VETERINARY_DATA,
    LAW_DATA,
    ARTS_SCIENCE_DATA,
    MEDICAL_DATA,
]

HUB_CARDS = [
    ("⚙️", "Engineering Admissions", "TNEA counselling, B.E./B.Tech. branches, cutoff calculator, and top engineering colleges in Tamil Nadu.", "Existing Live Page (Unchanged)", "https://study2success.com/engineering/"),
    ("🏥", "Paramedical Admissions", "B.Sc. Nursing, B.Pharm., BPT, B.ASLP, B.Optom., B.O.T. & Allied Health Science degree guide.", "TN Medical Selection Committee", "paramedical-admission-2026/index.html"),
    ("🌾", "Agriculture Admissions", "B.Sc. (Hons.) Agriculture, Horticulture, Forestry, B.Tech. Agri Engineering & TNAU cutoff calculator.", "TNAU — Coimbatore", "agriculture-admissions-2026/index.html"),
    ("🐄", "Veterinary Admissions", "B.V.Sc. & A.H. (5.5 yrs) vs B.Tech. Food, Poultry & Dairy Technology (4 yrs) guide.", "TANUVAS — Chennai", "veterinary-admission-2026/index.html"),
    ("⚖️", "Law Admissions", "5-year integrated law (B.A., B.B.A., B.Com., B.C.A. LL.B.) & 3-year LL.B. guide.", "TNDALU — Chennai", "law-admissions-2026/index.html"),
    ("📚", "Arts & Science Admissions", "TNGASA government college admissions for B.A., B.Sc., B.Com., BBA & BCA with comparison table.", "TNGASA / DCE", "arts-science-admissions-2026/index.html"),
    ("🩺", "Medical Admissions", "MBBS, BDS & AYUSH (BSMS, BAMS, BHMS, BUMS) via NEET UG, State Quota & MCC AIQ.", "TN Medical Selection / NEET UG", "medical-admissions-doctor-2026/index.html"),
]


def build_hub() -> Path:
    cards_html = "".join(
        f"""
        <article class="hub-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <span style="font-size:1.8rem;">{icon}</span>
            <span class="badge badge-green">{badge}</span>
          </div>
          <h2>{title}</h2>
          <p>{desc}</p>
          <a class="btn btn-primary" href="{href}">View Admission Guide →</a>
        </article>"""
        for icon, title, desc, badge, href in HUB_CARDS
    )

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>College Admissions 2026 Hub | Study2Success</title>
  <meta name="description" content="Explore all seven Tamil Nadu College Admission guides on Study2Success." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="assets/css/styles.css" />
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand-logo" href="https://study2success.com/">
        <span class="brand-mark">S2</span>
        <span class="brand-text">Study<span>2Success</span></span>
      </a>
      <button class="menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded="false">☰ Menu</button>
      <nav class="main-nav" aria-label="Primary">
        <a href="https://study2success.com/">Home</a>
        <a href="index.html" class="active">Admissions Hub</a>
        <a href="https://study2success.com/engineering/">Engineering</a>
        <a href="medical-admissions-doctor-2026/index.html">Medical</a>
        <a href="paramedical-admission-2026/index.html">Paramedical</a>
        <a href="agriculture-admissions-2026/index.html">Agriculture</a>
        <a href="veterinary-admission-2026/index.html">Veterinary</a>
        <a href="law-admissions-2026/index.html">Law</a>
        <a href="arts-science-admissions-2026/index.html">Arts &amp; Science</a>
      </nav>
    </div>
  </header>

  <section class="guide-hero">
    <div class="container">
      <div class="hero-badges">
        <span class="badge badge-lime">Tamil Nadu Higher Education</span>
        <span class="badge badge-light">7 Admission Pathways</span>
      </div>
      <h1 class="hero-title">College Admissions 2026 — Complete Guides</h1>
      <p class="hero-subtitle">Choose your admission pathway below. Every guide opens its dedicated, category-specific page with courses, eligibility tables, counselling steps, official portals, and 20+ English &amp; Tamil FAQs.</p>
    </div>
  </section>

  <main class="guide-section">
    <div class="container">
      <div class="hub-grid">
        {cards_html}
      </div>
    </div>
  </main>

  <section class="guide-section" style="background:#FFFFFF; border-top:1px solid var(--border);">
    <div class="container">
      <div class="section-header">
        <span class="section-kicker">All-Department Search</span>
        <h2 class="section-title">Search Colleges Across All 7 Departments</h2>
        <p class="section-desc">Filter verified Tamil Nadu institutions by department, district (all 38), college code, name, or course.</p>
      </div>
      <div id="global-college-search-root"></div>
    </div>
  </section>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-bottom" style="border-top:none; padding-top:0;">
        <span>© 2026 Study2Success · All Rights Reserved.</span>
        <span>Independent educational guide — verify final dates on official portals.</span>
      </div>
    </div>
  </footer>
  <script src="assets/js/guide.js?v=8"></script>
  <script src="js/global-college-search.js?v=3"></script>
</body>
</html>
"""
    out = OUT_ROOT / "index.html"
    out.write_text(html, encoding="utf-8")
    return out


if __name__ == "__main__":
    hub_path = build_hub()
    print(f"Generated Hub: {hub_path}")
    for g in GUIDES:
        p = write_guide(g)
        print(f"Generated Guide: {p} ({len(g['faqs'])} FAQs, {len(g['courses'])} courses)")
