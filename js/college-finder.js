/* Study2Success — Unified Reusable College Finder & Cutoff Explorer */
(function () {
  const DEFAULT_PAGE_SIZE = 20;
  const DISTRICTS_URL = '../data/districts/tamil-nadu-districts.json';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildDistrictNormalizer(districtsList) {
    const map = {};
    const aliasesByName = {};
    (districtsList || []).forEach((d) => {
      const canonical = d.name;
      map[canonical.toLowerCase().trim()] = canonical;
      map[d.id.toLowerCase().trim()] = canonical;
      aliasesByName[canonical] = [canonical, d.id, ...(d.aliases || [])].filter(Boolean);
      (d.aliases || []).forEach((alias) => {
        map[alias.toLowerCase().trim()] = canonical;
      });
    });
    const normalizeDistrict = function (raw) {
      if (!raw) return '';
      const key = String(raw).toLowerCase().replace(/[.,]/g, '').replace(/\s+/g, ' ').trim();
      return map[key] || String(raw).trim();
    };
    normalizeDistrict.aliasesFor = (district) => aliasesByName[district] || [district];
    return normalizeDistrict;
  }

  function normalizeSearchText(value) {
    return String(value || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function getCollegeCourses(college) {
    const listed = Array.isArray(college.courses) ? college.courses : [];
    const offerings = Array.isArray(college.courseOfferings) ? college.courseOfferings : [];
    return Array.from(new Set([
      ...listed,
      ...offerings.map((o) => o && (o.course || o.programme || o.program)).filter(Boolean),
    ]));
  }

  function matchesAllSearchTerms(query, fields) {
    const queryTerms = normalizeSearchText(query).split(' ').filter(Boolean);
    if (!queryTerms.length) return true;
    const haystack = normalizeSearchText(fields.join(' '));
    return queryTerms.every((term) => haystack.includes(term));
  }

  function initCollegeFinder(root) {
    const src = root.getAttribute('data-colleges-src');
    if (!src) return;

    Promise.all([
      fetch(src).then((r) => {
        if (!r.ok) throw new Error('Failed to load college dataset');
        return r.json();
      }),
      fetch(DISTRICTS_URL)
        .then((r) => (r.ok ? r.json() : { districts: [] }))
        .catch(() => ({ districts: [] })),
    ])
      .then(([data, distData]) => {
        const districts = Array.isArray(distData.districts) ? distData.districts : [];
        const normalizeDistrict = buildDistrictNormalizer(districts);
        const allDistricts = districts.length > 0
          ? districts.map((d) => d.name)
          : Array.from(new Set((data.colleges || []).map((c) => normalizeDistrict(c.district)).filter(Boolean))).sort();

        const colleges = (Array.isArray(data.colleges) ? data.colleges : []).map((c) => ({
          ...c,
          canonicalDistrict: normalizeDistrict(c.district),
          searchableCourses: getCollegeCourses(c),
        }));

        const allTypes = Array.from(new Set(colleges.map((c) => c.collegeType).filter(Boolean))).sort();
        const allCourses = Array.from(new Set(colleges.flatMap((c) => c.searchableCourses))).sort();
        const cutoffCount = colleges.filter((c) => Array.isArray(c.cutoffs) && c.cutoffs.length > 0).length;
        const verifiedCodeCount = colleges.filter((c) => Boolean(c.officialCounsellingCode)).length;

        const state = {
          query: '',
          district: 'all',
          type: 'all',
          course: 'all',
          score: '',
          sort: 'name',
          view: 'cards',
          page: 1,
          pageSize: DEFAULT_PAGE_SIZE,
          detailId: null,
        };

        function getFiltered() {
          const qRaw = state.query.trim();
          const qNormalizedDistrict = qRaw ? normalizeDistrict(qRaw).toLowerCase() : '';
          let list = colleges.filter((c) => {
            if (state.district !== 'all' && c.canonicalDistrict !== state.district) return false;
            if (state.type !== 'all' && c.collegeType !== state.type) return false;
            if (state.course !== 'all' && !c.searchableCourses.includes(state.course)) return false;
            if (qRaw) {
              const districtAliases = normalizeDistrict.aliasesFor(c.canonicalDistrict);
              const hay = [
                c.collegeName,
                c.officialCounsellingCode || '',
                c.collegeCode || '',
                c.canonicalDistrict,
                c.district,
                c.city,
                c.university,
                c.collegeType,
                c.admissionRoute || '',
                ...(Array.isArray(c.aliases) ? c.aliases : []),
                ...districtAliases,
                ...c.searchableCourses,
                ...(Array.isArray(c.courseOfferings) ? c.courseOfferings.map((o) => o.courseCode || '') : []),
              ].join(' ');
              if (!matchesAllSearchTerms(qRaw, [hay])) return false;
            }
            return true;
          });

          list = list.slice().sort((a, b) => {
            if (state.sort === 'district') return (a.canonicalDistrict || '').localeCompare(b.canonicalDistrict || '');
            if (state.sort === 'type') return (a.collegeType || '').localeCompare(b.collegeType || '');
            return (a.collegeName || '').localeCompare(b.collegeName || '');
          });
          return list;
        }

        function formatCode(college) {
          if (college.officialCounsellingCode) {
            return `Code: ${escapeHtml(college.officialCounsellingCode)}`;
          }
          return 'Not published by authority';
        }

        function getStatusBadge(status) {
          if (status === 'officially_verified') return '<span class="cf-badge cf-badge-verified">Officially listed</span>';
          if (status === 'historical') return '<span class="cf-badge cf-badge-hist">Historical</span>';
          if (status === 'official_directory_verified_courses_pending') return '<span class="cf-badge cf-badge-warn">College listed · Courses pending</span>';
          if (status === 'affiliated_list_verified_programme_details_pending') return '<span class="cf-badge cf-badge-warn">Affiliation listed · Details pending</span>';
          if (status === 'official_source_imported_needs_review') return '<span class="cf-badge cf-badge-warn">Imported · Review pending</span>';
          return '<span class="cf-badge cf-badge-warn">Needs verification</span>';
        }

        function getCutoffStatusHtml(college) {
          const records = Array.isArray(college.cutoffs) ? college.cutoffs : [];
          if (!records.length) {
            return '<span class="cf-cutoff-na">No verified historical cutoff record available</span>';
          }
          if (state.course === 'all') {
            return `<span class="cf-cutoff-na">${records.length} historical branch/category cutoff records available; select a branch to inspect relevant records.</span>`;
          }
          const selected = normalizeSearchText(state.course);
          const relevant = records.filter((record) => {
            const branch = normalizeSearchText(record.branchName || '');
            return branch && (branch === selected || branch.includes(selected) || selected.includes(branch));
          });
          if (!relevant.length) {
            return '<span class="cf-cutoff-na">No verified cutoff record for this selected branch.</span>';
          }
          const years = relevant.map((r) => String(r.academicYear || '')).sort().reverse();
          const latestYear = years[0];
          const latestRecords = relevant.filter((r) => String(r.academicYear || '') === latestYear).slice(0, 4);
          return latestRecords.map((r) => {
            const score = state.score !== '' ? Number(state.score) : null;
            let benchmark = '';
            if (score !== null && Number.isFinite(score) && r.cutoffValue != null) {
              const difference = score - Number(r.cutoffValue);
              benchmark = difference >= 2
                ? '<span class="cf-bench cf-bench-above">Above this historical category benchmark</span>'
                : difference >= -2
                  ? '<span class="cf-bench cf-bench-near">Near this historical category benchmark</span>'
                  : '<span class="cf-bench cf-bench-below">Below this historical category benchmark</span>';
            }
            return `<div><strong>${escapeHtml(r.cutoffValue)}</strong> · ${escapeHtml(r.academicYear)} · ${escapeHtml(r.category || 'Category not stated')} ${benchmark}</div>`;
          }).join('');
        }

        function render() {
          const filtered = getFiltered();
          const effectiveSize = state.pageSize === 'all' ? Math.max(1, filtered.length) : Number(state.pageSize);
          const totalPages = Math.max(1, Math.ceil(filtered.length / effectiveSize));
          if (state.page > totalPages) state.page = totalPages;
          const start = (state.page - 1) * effectiveSize;
          const pageItems = filtered.slice(start, start + effectiveSize);
          const detailCollege = state.detailId ? colleges.find((c) => c.id === state.detailId) : null;

          const emptyMessage = state.district !== 'all'
            ? 'No verified participating colleges are currently listed for this district and course.'
            : 'No matching colleges found. Try clearing a filter or broadening your search term.';

          const resultsHtml = pageItems.length === 0
            ? `<div class="cf-empty">${emptyMessage}</div>`
            : state.view === 'table'
              ? `<div class="table-wrap"><table>
                  <thead><tr><th>Official Code</th><th>College Name</th><th>District</th><th>Type</th><th>Courses</th><th>Cutoff Status</th><th>Action</th></tr></thead>
                  <tbody>${pageItems.map((c) => `<tr>
                    <td><strong>${formatCode(c)}</strong></td>
                    <td>${escapeHtml(c.collegeName)}</td>
                    <td>${escapeHtml(c.canonicalDistrict)}</td>
                    <td>${escapeHtml(c.collegeType)}</td>
                    <td>${escapeHtml((c.searchableCourses || []).slice(0, 3).join(', '))}${(c.searchableCourses || []).length > 3 ? ` +${c.searchableCourses.length - 3}` : ''}</td>
                    <td>${getCutoffStatusHtml(c)}</td>
                    <td><button type="button" class="btn btn-secondary cf-detail-btn" data-detail="${escapeHtml(c.id)}" style="padding:6px 10px; font-size:0.8rem;">View Details</button></td>
                  </tr>`).join('')}</tbody>
                </table></div>`
              : `<div class="cf-grid">${pageItems.map((c) => `
                <article class="cf-card">
                  <div class="cf-card-top">
                    <span class="cf-code">${formatCode(c)}</span>
                    ${getStatusBadge(c.status)}
                  </div>
                  <h3 class="cf-card-title">${escapeHtml(c.collegeName)}</h3>
                  <div class="cf-card-meta">${escapeHtml(c.canonicalDistrict)} · ${escapeHtml(c.collegeType)}</div>
                  <div class="cf-courses">${(c.searchableCourses || []).slice(0, 4).map((crs) => `<span class="cf-chip">${escapeHtml(crs)}</span>`).join('')}${(c.searchableCourses || []).length > 4 ? `<span class="cf-chip cf-chip-more">+${c.searchableCourses.length - 4} more</span>` : ''}</div>
                  <div class="cf-cutoff-row">${getCutoffStatusHtml(c)}</div>
                  <div class="cf-card-actions">
                    <button type="button" class="btn btn-primary cf-detail-btn" data-detail="${escapeHtml(c.id)}" style="padding:8px 12px; font-size:0.84rem;">View Details</button>
                    <a class="btn btn-secondary" href="${escapeHtml(c.officialWebsite)}" target="_blank" rel="noopener noreferrer" style="padding:8px 12px; font-size:0.84rem;">Website ↗</a>
                  </div>
                </article>`).join('')}</div>`;

          const paginationHtml = totalPages > 1
            ? `<div class="cf-pagination">
                <button type="button" class="cal-nav-btn" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>‹</button>
                <span>Page ${state.page} of ${totalPages}</span>
                <button type="button" class="cal-nav-btn" data-page="${state.page + 1}" ${state.page >= totalPages ? 'disabled' : ''}>›</button>
              </div>`
            : '';

          const modalHtml = detailCollege ? `
            <div class="cf-modal-backdrop" data-close-modal="1">
              <div class="cf-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(detailCollege.collegeName)}">
                <div class="cf-modal-head">
                  <div>
                    <span class="cf-code">${formatCode(detailCollege)}</span>
                    <h3 style="margin:6px 0 2px; color:var(--brand-deep);">${escapeHtml(detailCollege.collegeName)}</h3>
                    <div class="cf-card-meta">${escapeHtml(detailCollege.city)}, ${escapeHtml(detailCollege.canonicalDistrict)} · ${escapeHtml(detailCollege.collegeType)}</div>
                  </div>
                  <button type="button" class="cf-close-btn" data-close-modal="1" aria-label="Close details">✕</button>
                </div>
                <div class="cf-modal-body">
                  <p><strong>Official Counselling Code:</strong> ${detailCollege.officialCounsellingCode ? escapeHtml(detailCollege.officialCounsellingCode) : 'Not published by authority'}</p>
                  <p><strong>University / Affiliation:</strong> ${escapeHtml(detailCollege.university || 'Verify on official portal')}</p>
                  <p><strong>Accreditation / Recognition:</strong> ${escapeHtml(detailCollege.accreditation || 'Verify on official portal')}</p>
                  <p><strong>Admission Authority:</strong> ${escapeHtml(data.authority)}</p>
                  <p><strong>Approved Intake:</strong> ${detailCollege.intake != null ? escapeHtml(detailCollege.intake) : 'Refer to latest official seat matrix'}</p>
                  <div style="margin:12px 0;">
                    <strong>Courses Offered:</strong>
                    <div class="cf-courses" style="margin-top:6px;">${(detailCollege.searchableCourses || getCollegeCourses(detailCollege)).map((crs) => `<span class="cf-chip">${escapeHtml(crs)}</span>`).join('')}</div>
                  </div>
                  <div style="margin:12px 0;">
                    <strong>Historical Cutoff Benchmark:</strong>
                    <div style="margin-top:4px;">${getCutoffStatusHtml(detailCollege)}</div>
                  </div>
                  <div class="cf-modal-links">
                    <a class="btn btn-primary" href="${escapeHtml(detailCollege.officialWebsite)}" target="_blank" rel="noopener noreferrer">Official College Website ↗</a>
                    <a class="btn btn-secondary" href="${escapeHtml(detailCollege.sourceUrl)}" target="_blank" rel="noopener noreferrer">Admission Authority Portal ↗</a>
                  </div>
                </div>
              </div>
            </div>` : '';

          root.innerHTML = `
            <div class="cf-wrap">
              <div class="cf-stats-bar">
                <div class="cf-stat"><strong>${colleges.length}</strong><span>Colleges Loaded</span></div>
                <div class="cf-stat"><strong>${allDistricts.length}</strong><span>TN Districts Supported</span></div>
                <div class="cf-stat"><strong>${verifiedCodeCount}</strong><span>Verified Authority Codes</span></div>
                <div class="cf-stat"><strong>${cutoffCount}</strong><span>With Verified Cutoffs</span></div>
              </div>
              <div class="callout" style="margin:12px 0 16px;">
                <strong>Data Coverage Note:</strong> ${escapeHtml(data.dataCoverageNote)} Last updated: ${escapeHtml(data.lastUpdated)}.
              </div>
              <div class="cf-controls">
                <input type="search" class="cf-input cf-search" data-role="query" value="${escapeHtml(state.query)}" placeholder="Search college name, code, district (e.g. Trichy, Salem), or course..." aria-label="Search colleges" />
                <select class="cf-input" data-role="course" aria-label="Filter by course">
                  <option value="all">All Courses (${allCourses.length})</option>
                  ${allCourses.map((crs) => `<option value="${escapeHtml(crs)}" ${state.course === crs ? 'selected' : ''}>${escapeHtml(crs)}</option>`).join('')}
                </select>
                <select class="cf-input" data-role="district" aria-label="Filter by district">
                  <option value="all">All Districts (${allDistricts.length})</option>
                  ${allDistricts.map((d) => `<option value="${escapeHtml(d)}" ${state.district === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
                </select>
                <select class="cf-input" data-role="type" aria-label="Filter by college type">
                  <option value="all">All College Types</option>
                  ${allTypes.map((t) => `<option value="${escapeHtml(t)}" ${state.type === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                </select>
                <input type="number" class="cf-input" data-role="score" value="${escapeHtml(state.score)}" min="0" max="${escapeHtml(data.metricMax || 200)}" step="0.5" placeholder="${escapeHtml(data.metricLabel || 'Your Score')}" aria-label="${escapeHtml(data.metricLabel || 'Your Score')}" />
              </div>
              <div class="cf-toolbar">
                <div class="cf-count">Showing <strong>${filtered.length}</strong> matching institution${filtered.length === 1 ? '' : 's'}</div>
                <div class="cf-toolbar-right">
                  <select class="cf-input cf-input-sm" data-role="sort" aria-label="Sort results">
                    <option value="name" ${state.sort === 'name' ? 'selected' : ''}>Sort: Name A–Z</option>
                    <option value="district" ${state.sort === 'district' ? 'selected' : ''}>Sort: District</option>
                    <option value="type" ${state.sort === 'type' ? 'selected' : ''}>Sort: College Type</option>
                  </select>
                  <select class="cf-input cf-input-sm" data-role="pageSize" aria-label="Results per page">
                    <option value="12" ${String(state.pageSize) === '12' ? 'selected' : ''}>12 / page</option>
                    <option value="20" ${String(state.pageSize) === '20' ? 'selected' : ''}>20 / page</option>
                    <option value="50" ${String(state.pageSize) === '50' ? 'selected' : ''}>50 / page</option>
                    <option value="all" ${String(state.pageSize) === 'all' ? 'selected' : ''}>Show All</option>
                  </select>
                  <button type="button" class="cf-view-btn ${state.view === 'cards' ? 'active' : ''}" data-view="cards">Cards</button>
                  <button type="button" class="cf-view-btn ${state.view === 'table' ? 'active' : ''}" data-view="table">Table</button>
                  <button type="button" class="cf-view-btn" data-role="reset">Reset</button>
                </div>
              </div>
              <div class="cf-warning">Previous-year cutoff information is only a reference. Actual admission depends on current-year eligibility, merit, reservation, seats, applicant choices, and official counselling.</div>
              ${resultsHtml}
              ${paginationHtml}
            </div>
            ${modalHtml}
          `;

          root.querySelector('[data-role="query"]')?.addEventListener('input', (e) => {
            const input = e.target;
            const selectionStart = input.selectionStart;
            const selectionEnd = input.selectionEnd;
            state.query = input.value;
            state.page = 1;
            render();
            const nextInput = root.querySelector('[data-role="query"]');
            if (nextInput) {
              nextInput.focus();
              const start = Math.min(selectionStart ?? state.query.length, state.query.length);
              const end = Math.min(selectionEnd ?? state.query.length, state.query.length);
              nextInput.setSelectionRange(start, end);
            }
          });
          ['course', 'district', 'type', 'sort', 'pageSize'].forEach((role) => {
            root.querySelector(`[data-role="${role}"]`)?.addEventListener('change', (e) => {
              state[role] = e.target.value; state.page = 1; render();
            });
          });
          root.querySelector('[data-role="score"]')?.addEventListener('change', (e) => {
            state.score = e.target.value; render();
          });
          root.querySelectorAll('[data-view]').forEach((btn) => {
            btn.addEventListener('click', () => { state.view = btn.getAttribute('data-view'); render(); });
          });
          root.querySelector('[data-role="reset"]')?.addEventListener('click', () => {
            state.query = ''; state.district = 'all'; state.type = 'all'; state.course = 'all'; state.score = ''; state.sort = 'name'; state.page = 1; state.pageSize = DEFAULT_PAGE_SIZE; render();
          });
          root.querySelectorAll('[data-page]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const p = Number(btn.getAttribute('data-page'));
              if (p >= 1 && p <= totalPages) { state.page = p; render(); }
            });
          });
          root.querySelectorAll('[data-detail]').forEach((btn) => {
            btn.addEventListener('click', () => { state.detailId = btn.getAttribute('data-detail'); render(); });
          });
          root.querySelectorAll('[data-close-modal]').forEach((el) => {
            el.addEventListener('click', (e) => {
              if (e.target === el) { state.detailId = null; render(); }
            });
          });
        }

        render();
      })
      .catch(() => {
        root.innerHTML = '<div class="callout callout-warn">Unable to load the College Finder dataset. Please refresh the page.</div>';
      });
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-colleges-src]').forEach(initCollegeFinder);
  });
})();
