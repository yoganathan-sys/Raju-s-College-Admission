/* Study2Success — Global Cross-Department College Search */
(function () {
  const SOURCES = [
    { key: 'engineering', label: 'Engineering (TNEA)', url: 'engineering-admissions-2026/index.html', src: 'data/colleges/engineering.json' },
    { key: 'medical', label: 'Medical (NEET UG)', url: 'medical-admissions-doctor-2026/index.html', src: 'data/colleges/medical.json' },
    { key: 'paramedical', label: 'Paramedical', url: 'paramedical-admission-2026/index.html', src: 'data/colleges/paramedical.json' },
    { key: 'agriculture', label: 'Agriculture (TNAU)', url: 'agriculture-admissions-2026/index.html', src: 'data/colleges/agriculture.json' },
    { key: 'veterinary', label: 'Veterinary (TANUVAS)', url: 'veterinary-admission-2026/index.html', src: 'data/colleges/veterinary.json' },
    { key: 'law', label: 'Law (TNDALU)', url: 'law-admissions-2026/index.html', src: 'data/colleges/law.json' },
    { key: 'arts-science', label: 'Arts & Science (TNGASA)', url: 'arts-science-admissions-2026/index.html', src: 'data/colleges/arts-science.json' },
  ];

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('global-college-search-root');
    if (!root) return;

    Promise.all([
      fetch('data/districts/tamil-nadu-districts.json').then((r) => (r.ok ? r.json() : { districts: [] })).catch(() => ({ districts: [] })),
      ...SOURCES.map((s) =>
        fetch(s.src)
          .then((r) => (r.ok ? r.json() : { colleges: [] }))
          .then((d) => ({ meta: s, colleges: d.colleges || [] }))
          .catch(() => ({ meta: s, colleges: [] }))
      ),
    ]).then(([distData, ...datasets]) => {
      const districts = (distData.districts || []).map((d) => d.name);
      const allColleges = datasets.flatMap((ds) =>
        ds.colleges.map((c) => ({
          ...c,
          deptKey: ds.meta.key,
          deptLabel: ds.meta.label,
          deptUrl: ds.meta.url,
        }))
      );

      const state = { query: '', dept: 'all', district: 'all', page: 1 };
      const PAGE_SIZE = 10;

      function render() {
        const q = state.query.trim().toLowerCase();
        const filtered = allColleges.filter((c) => {
          if (state.dept !== 'all' && c.deptKey !== state.dept) return false;
          if (state.district !== 'all' && c.district !== state.district) return false;
          if (q) {
            const hay = [c.collegeName, c.officialCounsellingCode || '', c.district, c.collegeType, c.deptLabel, (c.courses || []).join(' ')].join(' ').toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
        if (state.page > totalPages) state.page = totalPages;
        const items = filtered.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);

        const rows = items.length
          ? items.map((c) => `<tr>
              <td><span class="cf-code">${c.officialCounsellingCode ? esc(c.officialCounsellingCode) : '—'}</span></td>
              <td><strong>${esc(c.collegeName)}</strong></td>
              <td>${esc(c.deptLabel)}</td>
              <td>${esc(c.district)}</td>
              <td>${esc(c.collegeType)}</td>
              <td><a href="${esc(c.deptUrl)}" class="cal-detail-link">Open Guide →</a></td>
            </tr>`).join('')
          : '<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:20px;">No verified colleges found matching your filters.</td></tr>';

        root.innerHTML = `
          <div class="cf-wrap">
            <div class="cf-stats-bar">
              <div class="cf-stat"><strong>${allColleges.length}</strong><span>Total Verified Colleges</span></div>
              <div class="cf-stat"><strong>7</strong><span>Admission Departments</span></div>
              <div class="cf-stat"><strong>${districts.length}</strong><span>TN Districts</span></div>
              <div class="cf-stat"><strong>${filtered.length}</strong><span>Matching Results</span></div>
            </div>
            <div class="cf-controls">
              <input type="search" class="cf-input" data-role="query" value="${esc(state.query)}" placeholder="Search any college, code, district, or course across all 7 departments..." />
              <select class="cf-input" data-role="dept">
                <option value="all">All Departments (7)</option>
                ${SOURCES.map((s) => `<option value="${s.key}" ${state.dept === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
              </select>
              <select class="cf-input" data-role="district">
                <option value="all">All Districts (${districts.length})</option>
                ${districts.map((d) => `<option value="${esc(d)}" ${state.district === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
              </select>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Code</th><th>College Name</th><th>Department</th><th>District</th><th>Type</th><th>Guide</th></tr></thead>
                <tbody>${rows}</tbody>
              </table>
            </div>
            ${totalPages > 1 ? `<div class="cf-pagination">
              <button type="button" class="cal-nav-btn" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>‹</button>
              <span>Page ${state.page} of ${totalPages}</span>
              <button type="button" class="cal-nav-btn" data-page="${state.page + 1}" ${state.page >= totalPages ? 'disabled' : ''}>›</button>
            </div>` : ''}
          </div>`;

        root.querySelector('[data-role="query"]')?.addEventListener('input', (e) => {
          state.query = e.target.value; state.page = 1; render();
          const inp = root.querySelector('[data-role="query"]');
          if (inp) { inp.focus(); inp.setSelectionRange(state.query.length, state.query.length); }
        });
        root.querySelector('[data-role="dept"]')?.addEventListener('change', (e) => { state.dept = e.target.value; state.page = 1; render(); });
        root.querySelector('[data-role="district"]')?.addEventListener('change', (e) => { state.district = e.target.value; state.page = 1; render(); });
        root.querySelectorAll('[data-page]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const p = Number(btn.getAttribute('data-page'));
            if (p >= 1 && p <= totalPages) { state.page = p; render(); }
          });
        });
      }

      render();
    });
  });
})();
