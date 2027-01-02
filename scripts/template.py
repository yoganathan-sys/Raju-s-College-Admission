"""Shared HTML template builder for Study2Success College Admission Guide pages."""
import html
from pathlib import Path

OUT_ROOT = Path(__file__).resolve().parent.parent

NAV_ITEMS = [
    ("Home", "https://study2success.com/"),
    ("Admissions Hub", "../index.html"),
    ("Engineering", "../engineering-admissions-2026/index.html"),
    ("Medical", "../medical-admissions-doctor-2026/index.html"),
    ("Paramedical", "../paramedical-admission-2026/index.html"),
    ("Agriculture", "../agriculture-admissions-2026/index.html"),
    ("Veterinary", "../veterinary-admission-2026/index.html"),
    ("Law", "../law-admissions-2026/index.html"),
    ("Arts & Science", "../arts-science-admissions-2026/index.html"),
]


def esc(text: str) -> str:
    return html.escape(str(text), quote=True)


def render_page(data: dict) -> str:
    slug = data["slug"]
    title = data["title"]
    cal_map = {
        "paramedical-admission-2026": "paramedical",
        "agriculture-admissions-2026": "agriculture",
        "veterinary-admission-2026": "veterinary",
        "law-admissions-2026": "law",
        "arts-science-admissions-2026": "arts-science",
        "medical-admissions-doctor-2026": "medical",
    }
    cal_domain = cal_map.get(slug, "")
    nav_links = []
    for label, href in NAV_ITEMS:
        is_active = slug in href
        cls = "active" if is_active else ""
        nav_links.append(f'<a href="{esc(href)}" class="{cls}">{esc(label)}</a>')
    nav_html = "\n          ".join(nav_links)

    meta_cards = "".join(
        f"""
          <div class="hero-meta-card">
            <div class="hero-meta-label">{esc(k)}</div>
            <div class="hero-meta-value">{esc(v)}</div>
          </div>"""
        for k, v in data["hero_meta"]
    )

    courses_html = "".join(
        f"""
          <article class="course-card">
            <div class="course-card-top">
              <h3>{esc(c["name"])}</h3>
              <span class="badge badge-green">{esc(c["duration"])}</span>
            </div>
            <ul class="course-detail-list">
              <li><strong>Degree Type:</strong> {esc(c["degree"])}</li>
              <li><strong>Eligibility:</strong> {esc(c["eligibility"])}</li>
              <li><strong>Main Subjects:</strong> {esc(c["subjects"])}</li>
              <li><strong>Careers:</strong> {esc(c["careers"])}</li>
              <li><strong>Higher Studies:</strong> {esc(c["higher"])}</li>
            </ul>
          </article>"""
        for c in data["courses"]
    )

    elig_headers = "".join(f"<th>{esc(h)}</th>" for h in data["eligibility_table"]["headers"])
    elig_rows = "".join(
        "<tr>" + "".join(f"<td>{esc(cell)}</td>" for cell in row) + "</tr>"
        for row in data["eligibility_table"]["rows"]
    )

    extra_tables_html = ""
    for tbl in data.get("extra_tables", []):
        th = "".join(f"<th>{esc(h)}</th>" for h in tbl["headers"])
        tr = "".join(
            "<tr>" + "".join(f"<td>{esc(cell)}</td>" for cell in row) + "</tr>"
            for row in tbl["rows"]
        )
        extra_tables_html += f"""
        <div style="margin-top: 22px;">
          <h3 style="margin: 0 0 10px; color: var(--brand-deep);">{esc(tbl["title"])}</h3>
          <div class="table-wrap">
            <table>
              <thead><tr>{th}</tr></thead>
              <tbody>{tr}</tbody>
            </table>
          </div>
        </div>"""

    steps_html = "".join(
        f"""
          <div class="step-card">
            <div class="step-num">{idx}</div>
            <h3>{esc(s["title"])}</h3>
            <p>{esc(s["desc"])}</p>
          </div>"""
        for idx, s in enumerate(data["steps"], 1)
    )

    col_headers = "".join(f"<th>{esc(h)}</th>" for h in data["colleges_table"]["headers"])
    col_rows = "".join(
        "<tr>"
        + "".join(
            f'<td><a href="{esc(cell[1])}" target="_blank" rel="noopener noreferrer">{esc(cell[0])}</a></td>'
            if isinstance(cell, tuple)
            else f"<td>{esc(cell)}</td>"
            for cell in row
        )
        + "</tr>"
        for row in data["colleges_table"]["rows"]
    )

    counselling_cards = "".join(
        f"""
          <div class="card">
            <h3 style="margin: 0 0 6px; color: var(--brand-deep); font-size: 1.02rem;">{esc(item["title"])}</h3>
            <p style="margin: 0; font-size: 0.92rem; color: var(--text-muted);">{esc(item["desc"])}</p>
          </div>"""
        for item in data["counselling"]
    )

    docs_html = "".join(
        f"""
          <div class="doc-item">
            <div>
              <div class="doc-item-title">{esc(d["name"])}</div>
              <div class="doc-item-note">{esc(d["note"])}</div>
            </div>
            <span class="badge {'badge-green' if d['type'] == 'Mandatory' else 'badge-amber'}">{esc(d["type"])}</span>
          </div>"""
        for d in data["documents"]
    )

    fees_cards = "".join(
        f"""
          <div class="card">
            <h3 style="margin: 0 0 6px; color: var(--brand-deep); font-size: 1.02rem;">{esc(f["title"])}</h3>
            <p style="margin: 0; font-size: 0.92rem; color: var(--text-muted);">{esc(f["desc"])}</p>
          </div>"""
        for f in data["fees"]
    )

    faq_html = "".join(
        f"""
          <div class="faq-item">
            <button class="faq-question" type="button" aria-expanded="false">
              <span>{idx}. {esc(q["q"])}</span>
              <span class="faq-icon" aria-hidden="true">+</span>
            </button>
            <div class="faq-answer">
              <div>{esc(q["a"])}</div>
              <span class="ta-note">{esc(q["ta"])}</span>
            </div>
          </div>"""
        for idx, q in enumerate(data["faqs"], 1)
    )

    resources_html = "".join(
        f"""
          <div class="resource-card">
            <div>
              <h3>{esc(r["title"])}</h3>
              <p>{esc(r["desc"])}</p>
            </div>
            <a class="btn btn-secondary" href="{esc(r["url"])}" target="_blank" rel="noopener noreferrer">Visit Official Site →</a>
          </div>"""
        for r in data["resources"]
    )

    overview_bullets = "".join(f"<li>{esc(b)}</li>" for b in data["overview"]["points"])
    calc_html = data.get("cutoff_widget", "")

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{esc(title)} | Study2Success</title>
  <meta name="description" content="{esc(data['subtitle'])}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../assets/css/styles.css?v=7" />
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
          {nav_html}
      </nav>
    </div>
  </header>

  <div class="breadcrumb-bar">
    <div class="container">
      <ol class="breadcrumb-list">
        <li><a href="https://study2success.com/">Home</a></li>
        <li><a href="../index.html">College Admissions</a></li>
        <li>{esc(data["short_name"])}</li>
      </ol>
    </div>
  </div>

  <section class="guide-hero">
    <div class="container">
      <div class="hero-split">
        <div class="hero-main-col">
          <div class="hero-badges">
            <span class="badge badge-lime">2026–27 Archive · 2027–28 Upcoming</span>
            <span class="badge badge-light">{esc(data["authority_short"])}</span>
          </div>
          <h1 class="hero-title">{esc(data["hero_icon"])} {esc(title)}</h1>
          <p class="hero-subtitle">{esc(data["subtitle"])}</p>
          <div class="hero-actions">
            <a class="btn btn-lime" href="{esc(data['portal_url'])}" target="_blank" rel="noopener noreferrer">Official Application Portal →</a>
            <a class="btn btn-outline-white" href="#courses">Explore Courses</a>
            <a class="btn btn-outline-white" href="#faq">20+ FAQs (EN / தமிழ்)</a>
          </div>
        </div>
        <div class="hero-cal-col">
          <div id="admission-calendar-root" data-calendar-src="../data/admission-calendars/{esc(cal_domain)}.json"></div>
        </div>
      </div>
      <div class="hero-meta-grid">
        {meta_cards}
      </div>
    </div>
  </section>

  <div class="quick-nav-wrap">
    <div class="container">
      <nav class="quick-nav" aria-label="Guide sections">
        <a href="#overview">Overview</a>
        <a href="#courses">Courses</a>
        <a href="#eligibility">Eligibility</a>
        <a href="#process">Process</a>
        <a href="#cutoff">Cutoff & Rank</a>
        <a href="#colleges">Colleges</a>
        <a href="#counselling">Counselling</a>
        <a href="#documents">Documents</a>
        <a href="#fees">Fees & Scholarships</a>
        <a href="#faq">FAQs</a>
        <a href="#resources">Official Links</a>
      </nav>
    </div>
  </div>

  <main>
    <section id="overview" class="guide-section">
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">Section B · Admission Overview</span>
          <h2 class="section-title">{esc(data["overview"]["title"])}</h2>
          <p class="section-desc">{esc(data["overview"]["lead"])}</p>
        </div>
        <div class="card">
          <ul style="margin: 0; padding-left: 20px; display: grid; gap: 8px;">
            {overview_bullets}
          </ul>
          <div class="callout callout-warn" style="margin-bottom: 0; margin-top: 16px;">
            <strong>Verification Note:</strong> {esc(data["overview"]["note"])}
          </div>
        </div>
      </div>
    </section>

    <section id="courses" class="guide-section" style="background: #FFFFFF; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);">
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">Section C · Available Courses</span>
          <h2 class="section-title">Popular Degree Programmes</h2>
          <p class="section-desc">{esc(data["courses_intro"])}</p>
        </div>
        <div class="grid-3">
          {courses_html}
        </div>
      </div>
    </section>

    <section id="eligibility" class="guide-section">
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">Section D · Eligibility Criteria</span>
          <h2 class="section-title">Course-Specific Eligibility & Subject Groups</h2>
          <p class="section-desc">{esc(data["eligibility_intro"])}</p>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr>{elig_headers}</tr></thead>
            <tbody>{elig_rows}</tbody>
          </table>
        </div>
        {extra_tables_html}
      </div>
    </section>

    <section id="process" class="guide-section" style="background: #FFFFFF; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);">
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">Section E · Step-by-Step Process</span>
          <h2 class="section-title">How Admission Works</h2>
          <p class="section-desc">Follow these official steps once the notification is released.</p>
        </div>
        <div class="steps-grid">
          {steps_html}
        </div>
      </div>
    </section>

    <section id="cutoff" class="guide-section">
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">Section F · Cutoff & Ranking</span>
          <h2 class="section-title">{esc(data["cutoff"]["title"])}</h2>
          <p class="section-desc">{esc(data["cutoff"]["desc"])}</p>
        </div>
        <div class="card">
          <p style="margin-top: 0;"><strong>Selection / Merit Basis:</strong> {esc(data["cutoff"]["formula"])}</p>
          <p style="margin-bottom: 0; color: var(--text-muted);"><strong>Example:</strong> {esc(data["cutoff"]["example"])}</p>
        </div>
        {calc_html}
      </div>
    </section>

    <section id="colleges" class="guide-section" style="background: #FFFFFF; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);">
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">Section G · College Finder &amp; Cutoff Explorer</span>
          <h2 class="section-title">Search Participating Institutions</h2>
          <p class="section-desc">{esc(data["colleges_intro"])}</p>
        </div>
        <div id="college-finder-root" data-colleges-src="../data/colleges/{esc(cal_domain)}.json"></div>
      </div>
    </section>

    <section id="counselling" class="guide-section">
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">Section H · Counselling & Allotment</span>
          <h2 class="section-title">Rank List, Choice Filling & Reporting</h2>
          <p class="section-desc">Key stages during seat allocation and final admission.</p>
        </div>
        <div class="grid-2">
          {counselling_cards}
        </div>
      </div>
    </section>

    <section id="documents" class="guide-section" style="background: #FFFFFF; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);">
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">Section I · Documents Checklist</span>
          <h2 class="section-title">Mandatory vs Conditional Certificates</h2>
          <p class="section-desc">Keep scanned copies and originals ready before online registration and certificate verification.</p>
        </div>
        <div class="doc-list">
          {docs_html}
        </div>
      </div>
    </section>

    <section id="fees" class="guide-section">
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">Section J · Fees & Scholarships</span>
          <h2 class="section-title">Application Fees, Tuition & Concessions</h2>
          <p class="section-desc">Official fee amounts must be confirmed from the latest academic-year prospectus.</p>
        </div>
        <div class="grid-2">
          {fees_cards}
        </div>
      </div>
    </section>

    <section id="faq" class="guide-section" style="background: #FFFFFF; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);">
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">Section K · Frequently Asked Questions</span>
          <h2 class="section-title">{len(data["faqs"])} Student-Friendly FAQs (English & தமிழ்)</h2>
          <p class="section-desc">Common doubts explained clearly for Tamil Nadu Class 12 students and parents.</p>
        </div>
        <div class="faq-list">
          {faq_html}
        </div>
      </div>
    </section>

    <section id="resources" class="guide-section">
      <div class="container">
        <div class="section-header">
          <span class="section-kicker">Section L · Official Resources</span>
          <h2 class="section-title">Verified Authority Links</h2>
          <p class="section-desc">Always cross-check final dates, seat matrices, and prospectus rules on the official portals below.</p>
        </div>
        <div class="grid-3">
          {resources_html}
        </div>
        <div class="attribution-box" style="margin-top: 22px;">
          <strong>Source Attribution & Verification:</strong> {esc(data["attribution"])}
          <br /><strong>Last Reviewed:</strong> December 2026 · Upcoming cycle dates/fees not yet notified are marked as <em>Awaiting official notification</em>.
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <h4>Study2Success</h4>
          <p style="margin: 0; font-size: 0.9rem;">Trusted higher education and Tamil Nadu college admission guidance for students and parents.</p>
        </div>
        <div>
          <h4>Admission Guides</h4>
          <ul>
            <li><a href="../engineering-admissions-2026/index.html">Engineering Admissions</a></li>
            <li><a href="../paramedical-admission-2026/index.html">Paramedical Admissions</a></li>
            <li><a href="../agriculture-admissions-2026/index.html">Agriculture (TNAU)</a></li>
            <li><a href="../veterinary-admission-2026/index.html">Veterinary (TANUVAS)</a></li>
          </ul>
        </div>
        <div>
          <h4>More Pathways</h4>
          <ul>
            <li><a href="../law-admissions-2026/index.html">Law Admissions (TNDALU)</a></li>
            <li><a href="../arts-science-admissions-2026/index.html">Arts & Science (TNGASA)</a></li>
            <li><a href="../medical-admissions-doctor-2026/index.html">Medical & NEET UG</a></li>
            <li><a href="../index.html">College Admissions Hub</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 Study2Success · All Rights Reserved.</span>
        <span>Independent educational guide — not an official government portal.</span>
      </div>
    </div>
  </footer>
  <script src="../assets/js/guide.js?v=8"></script>
  <script src="../js/admission-calendar.js?v=8"></script>
  <script src="../js/college-finder.js?v=8"></script>
</body>
</html>
"""


def write_guide(data: dict) -> Path:
    dest_dir = OUT_ROOT / data["slug"]
    dest_dir.mkdir(parents=True, exist_ok=True)
    out_file = dest_dir / "index.html"
    out_file.write_text(render_page(data), encoding="utf-8")
    return out_file
