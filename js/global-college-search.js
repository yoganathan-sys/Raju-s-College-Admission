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
  const DEFAULT_PAGE_SIZE = 20;

  function esc(value) {
    return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function normalize(value) {
    return String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ')
      .trim().replace(/\s+/g, ' ');
  }

  function getCourses(college) {
    const direct = Array.isArray(college.courses) ? college.courses : [];
    const offerings = Array.isArray(college.courseOfferings) ? college.courseOfferings : [];
    return Array.from(new Set([
      ...direct,
      ...offerings.map((o) => o && (o.course || o.programme || o.program)).filter(Boolean),
    ]));
  }

  function districtMap(districts) {
    const map = {};
    (districts || []).forEach((d) => {
      [d.name, d.id, ...(d.aliases || [])].filter(Boolean).forEach((alias) => {
        map[normalize(alias)] = d.name;
      });
    });
    return map;
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const root = document.getElementById('global-college-search-root');
    if (!root) return;

    root.innerHTML = '<div class="callout">Loading official college directories…</div>';

    const districtPromise = fetch('data/districts/tamil-nadu-districts.json')
      .then((response) => {
        if (!response.ok) throw new Error('District directory unavailable');
        return response.json();
      })
      .catch((error) => ({ districts: [], loadError: error.message }));

    const datasetPromises = SOURCES.map(async (source) => {
      try {
        const response = await fetch(source.src);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        if (!Array.isArray(data.colleges)) throw new Error('Missing colleges array');
        return { source, data, colleges: data.colleges, error: null };
      } catch (error) {
        return { source, data: null, colleges: [], error: error.message || 'Load failed' };
      }
    });

    const [districtData, ...datasets] = await Promise.all([districtPromise, ...datasetPromises]);
    const districts = districtData.districts || [];
    const districtAliases = districtMap(districts);
    const loadedDepartments = datasets.filter((set) => !set.error);
    const failedDepartments = datasets.filter((set) => set.error);
    const allEntries = datasets.flatMap((set) => set.colleges.map((college) => ({
      ...college,
      searchableCourses: getCourses(college),
      deptKey: set.source.key,
      deptLabel: set.source.label,
      deptUrl: set.source.url,
      datasetYear: set.data?.lastUpdated || set.data?.academicYear || '',
      datasetNote: set.data?.dataCoverageNote || '',
    })));

    const courseOptions = Array.from(new Set(allEntries.flatMap((college) => college.searchableCourses)))
      .sort((a, b) => a.localeCompare(b));
    const state = { query: '', department: 'all', district: 'all', course: 'all', page: 1, pageSize: DEFAULT_PAGE_SIZE };

    function matches(entry) {
      if (state.department !== 'all' && entry.deptKey !== state.department) return false;
      if (state.district !== 'all' && entry.district !== state.district) return false;
      if (state.course !== 'all' && !entry.searchableCourses.includes(state.course)) return false;
      const terms = normalize(state.query).split(' ').filter(Boolean);
      if (!terms.length) return true;
      const districtCanonical = districtAliases[normalize(state.query)] || '';
      const fields = [
        entry.collegeName, entry.collegeCode, entry.officialCounsellingCode,
        entry.district, entry.city, entry.university, entry.collegeType,
        entry.deptLabel, entry.admissionRoute,
        ...(Array.isArray(entry.aliases) ? entry.aliases : []),
        ...entry.searchableCourses,
        ...(Array.isArray(entry.courseOfferings) ? entry.courseOfferings.map((offering) => offering.courseCode || '') : []),
      ];
      const haystack = normalize(fields.join(' '));
      const allWordsMatch = terms.every((term) => haystack.includes(term));
      const districtMatch = districtCanonical && entry.district === districtCanonical;
      return allWordsMatch || Boolean(districtMatch);
    }

    function render() {
      const filtered = allEntries.filter(matches).sort((a, b) =>
        (a.collegeName || '').localeCompare(b.collegeName || '') ||
        (a.deptLabel || '').localeCompare(b.deptLabel || '')
      );
      const effectiveSize = state.pageSize === 'all' ? Math.max(1, filtered.length) : Number(state.pageSize);
      const totalPages = Math.max(1, Math.ceil(filtered.length / effectiveSize));
      state.page = Math.min(Math.max(1, state.page), totalPages);
      const start = (state.page - 1) * effectiveSize;
      const items = filtered.slice(start, start + effectiveSize);

      const rows = items.length ? items.map((college, idx) => `
        <tr>
          <td><strong>${start + idx + 1}</strong></td>
          <td><span class="cf-code">${esc(college.officialCounsellingCode || college.collegeCode || 'Not published')}</span></td>
          <td><strong>${esc(college.collegeName)}</strong><div class="cf-card-meta">${esc(college.city || '')}</div></td>
          <td>${esc(college.deptLabel)}</td>
          <td>${esc(college.district || 'District pending verification')}</td>
          <td>${esc(college.collegeType || 'Not specified')}</td>
          <td>${esc(college.searchableCourses.slice(0, 3).join(', ') || 'Course mapping pending')}</td>
          <td><a href="${esc(college.deptUrl)}" class="cal-detail-link">Open Guide →</a></td>
        </tr>`).join('') : '<tr><td colspan="8" style="text-align:center;padding:22px;">No matching college entries. Clear a filter or try another spelling.</td></tr>';

      const failedHtml = failedDepartments.length
        ? `<div class="callout callout-warn"><strong>Some directories could not be loaded:</strong> ${failedDepartments.map((d) => esc(d.source.label + ' (' + d.error + ')')).join('; ')}. Totals below exclude failed sources.</div>`
        : '';
      const loadedNote = datasets.map((set) => `${esc(set.source.label)}: ${set.error ? 'failed' : set.colleges.length + ' entries'}`).join(' · ');

      root.innerHTML = `
        <div class="cf-wrap">
          <div class="cf-stats-bar">
            <div class="cf-stat"><strong>${allEntries.length}</strong><span>Directory Entries Loaded</span></div>
            <div class="cf-stat"><strong>${loadedDepartments.length}/7</strong><span>Departments Loaded</span></div>
            <div class="cf-stat"><strong>${districts.length}</strong><span>TN Districts</span></div>
            <div class="cf-stat"><strong>${filtered.length}</strong><span>Matching Entries</span></div>
          </div>
          ${failedHtml}
          <p class="cf-card-meta">Source load status: ${loadedNote}</p>
          <div class="cf-controls">
            <input type="search" class="cf-input" data-role="query" value="${esc(state.query)}" placeholder="Search college, code, district, department, university or course…" aria-label="Search all colleges" />
            <select class="cf-input" data-role="department" aria-label="Department">
              <option value="all">All Departments</option>
              ${SOURCES.map((source) => `<option value="${source.key}" ${state.department === source.key ? 'selected' : ''}>${esc(source.label)}</option>`).join('')}
            </select>
            <select class="cf-input" data-role="district" aria-label="District">
              <option value="all">All 38 Districts</option>
              ${districts.map((district) => `<option value="${esc(district.name)}" ${state.district === district.name ? 'selected' : ''}>${esc(district.name)}</option>`).join('')}
            </select>
            <select class="cf-input" data-role="course" aria-label="Course">
              <option value="all">All Courses</option>
              ${courseOptions.map((course) => `<option value="${esc(course)}" ${state.course === course ? 'selected' : ''}>${esc(course)}</option>`).join('')}
            </select>
          </div>
          <div class="cf-toolbar">
            <div class="cf-count">Showing <strong>${items.length}</strong> of <strong>${filtered.length}</strong> matching directory entries</div>
            <div class="cf-toolbar-right">
              <select class="cf-input cf-input-sm" data-role="pageSize" aria-label="Entries per page">
                <option value="10" ${String(state.pageSize) === '10' ? 'selected' : ''}>10 / page</option>
                <option value="20" ${String(state.pageSize) === '20' ? 'selected' : ''}>20 / page</option>
                <option value="50" ${String(state.pageSize) === '50' ? 'selected' : ''}>50 / page</option>
                <option value="all" ${String(state.pageSize) === 'all' ? 'selected' : ''}>Show All</option>
              </select>
              <button type="button" class="cf-view-btn" data-role="reset">Clear filters</button>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>S.No</th><th>Code</th><th>College</th><th>Department</th><th>District</th><th>Type</th><th>Courses</th><th>Guide</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
          ${totalPages > 1 ? `<div class="cf-pagination">
            <button type="button" class="cal-nav-btn" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>‹</button>
            <span>Page ${state.page} of ${totalPages}</span>
            <button type="button" class="cal-nav-btn" data-page="${state.page + 1}" ${state.page >= totalPages ? 'disabled' : ''}>›</button>
          </div>` : ''}
        </div>`;

      root.querySelector('[data-role="query"]')?.addEventListener('input', (event) => {
        const input = event.target;
        const start = input.selectionStart;
        const end = input.selectionEnd;
        state.query = input.value;
        state.page = 1;
        render();
        const next = root.querySelector('[data-role="query"]');
        if (next) {
          next.focus();
          next.setSelectionRange(Math.min(start ?? state.query.length, state.query.length), Math.min(end ?? state.query.length, state.query.length));
        }
      });

      ['department', 'district', 'course', 'pageSize'].forEach((role) => {
        root.querySelector(`[data-role="${role}"]`)?.addEventListener('change', (event) => {
          state[role] = event.target.value;
          state.page = 1;
          render();
        });
      });

      root.querySelector('[data-role="reset"]')?.addEventListener('click', () => {
        state.query = '';
        state.department = 'all';
        state.district = 'all';
        state.course = 'all';
        state.page = 1;
        state.pageSize = DEFAULT_PAGE_SIZE;
        render();
      });

      root.querySelectorAll('[data-page]').forEach((button) => {
        button.addEventListener('click', () => {
          const page = Number(button.getAttribute('data-page'));
          if (page >= 1 && page <= totalPages) {
            state.page = page;
            render();
          }
        });
      });
    }

    if (districtData.loadError) {
      root.innerHTML = '<div class="callout callout-warn">The district directory could not be loaded. College names remain searchable, but district filters may be incomplete.</div>';
      return;
    }
    render();
  });
})();
