/* Study2Success — Unified Reusable College Finder & Cutoff Explorer */
(function () {
  const PAGE_SIZE = 6;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initCollegeFinder(root) {
    const src = root.getAttribute('data-colleges-src');
    if (!src) return;

    fetch(src)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load college dataset');
        return res.json();
      })
      .then((data) => {
        const colleges = Array.isArray(data.colleges) ? data.colleges : [];
        const allDistricts = Array.from(new Set(colleges.map((c) => c.district).filter(Boolean))).sort();
        const allTypes = Array.from(new Set(colleges.map((c) => c.collegeType).filter(Boolean))).sort();
        const allCourses = Array.from(new Set(colleges.flatMap((c) => c.courses || []))).sort();
        const cutoffCount = colleges.filter((c) => Array.isArray(c.cutoffs) && c.cutoffs.length > 0).length;

        const state = {
          query: '',
          district: 'all',
          type: 'all',
          course: 'all',
          score: '',
          sort: 'name',
          view: 'cards',
          page: 1,
          detailId: null,
        };

        function getFiltered() {
          const q = state.query.trim().toLowerCase();
          let list = colleges.filter((c) => {
            if (state.district !== 'all' && c.district !== state.district) return false;
            if (state.type !== 'all' && c.collegeType !== state.type) return false;
            if (state.course !== 'all' && !(c.courses || []).includes(state.course)) return false;
            if (q) {
              const hay = [
                c.collegeName,
                c.collegeCode,
                c.district,
                c.city,
                c.university,
                c.collegeType,
                (c.courses || []).join(' '),
              ].join(' ').toLowerCase();
              if (!hay.includes(q)) return false;
            }
            return true;
          });

          list = list.slice().sort((a, b) => {
            if (state.sort === 'district') return (a.district || '').localeCompare(b.district || '');
            if (state.sort === 'type') return (a.collegeType || '').localeCompare(b.collegeType || '');
            return (a.collegeName || '').localeCompare(b.collegeName || '');
          });
          return list;
        }

        function getStatusBadge(status) {
          if (status === 'officially_verified') return '<span class="cf-badge cf-badge-verified">Verified</span>';
          if (status === 'historical') return '<span class="cf-badge cf-badge-hist">Historical</span>';
          return '<span class="cf-badge cf-badge-warn">Needs Verification</span>';
        }

        function getCutoffStatusHtml(college) {
          if (!college.cutoffs || college.cutoffs.length === 0) {
            return '<span class="cf-cutoff-na">Official historical cutoff data not available</span>';
          }
          const latest = college.cutoffs[0];
          const studentScore = state.score !== '' ? Number(state.score) : null;
          let label = '';
          if (studentScore !== null && !Number.isNaN(studentScore) && latest.cutoffValue != null) {
            const diff = studentScore - Number(latest.cutoffValue);
            if (diff >= 2) label = '<span class="cf-bench cf-bench-above">Above previous closing benchmark</span>';
            else if (diff >= -2) label = '<span class="cf-bench cf-bench-near">Near previous closing benchmark</span>';
            else label = '<span class="cf-bench cf-bench-below">Below previous closing benchmark</span>';
          }
          return `<div><strong>${escapeHtml(latest.cutoffValue)}</strong> (${escapeHtml(latest.academicYear)} · ${escapeHtml(latest.category || 'OC')}) ${label}</div>`;
        }

        function render() {
          const filtered = getFiltered();
          const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
          if (state.page > totalPages) state.page = totalPages;
          const start = (state.page - 1) * PAGE_SIZE;
          const pageItems = filtered.slice(start, start + PAGE_SIZE);
          const detailCollege = state.detailId ? colleges.find((c) => c.id === state.detailId) : null;

          const resultsHtml = pageItems.length === 0
            ? '<div class="cf-empty">No matching colleges found. Try clearing a filter or broadening your search term.</div>'
            : state.view === 'table'
              ? `<div class="table-wrap"><table>
                  <thead><tr><th>Code</th><th>College Name</th><th>District</th><th>Type</th><th>Courses</th><th>Cutoff Status</th><th>Action</th></tr></thead>
                  <tbody>${pageItems.map((c) => `<tr>
                    <td><strong>${escapeHtml(c.collegeCode)}</strong></td>
                    <td>${escapeHtml(c.collegeName)}</td>
                    <td>${escapeHtml(c.district)}</td>
                    <td>${escapeHtml(c.collegeType)}</td>
                    <td>${escapeHtml((c.courses || []).slice(0, 3).join(', '))}${(c.courses || []).length > 3 ? ` +${c.courses.length - 3}` : ''}</td>
                    <td>${getCutoffStatusHtml(c)}</td>
                    <td><button type="button" class="btn btn-secondary cf-detail-btn" data-detail="${escapeHtml(c.id)}" style="padding:6px 10px; font-size:0.8rem;">View Details</button></td>
                  </tr>`).join('')}</tbody>
                </table></div>`
              : `<div class="cf-grid">${pageItems.map((c) => `
                <article class="cf-card">
                  <div class="cf-card-top">
                    <span class="cf-code">${escapeHtml(c.collegeCode)}</span>
                    ${getStatusBadge(c.status)}
                  </div>
                  <h3 class="cf-card-title">${escapeHtml(c.collegeName)}</h3>
                  <div class="cf-card-meta">${escapeHtml(c.district)} · ${escapeHtml(c.collegeType)}</div>
                  <div class="cf-courses">${(c.courses || []).slice(0, 4).map((crs) => `<span class="cf-chip">${escapeHtml(crs)}</span>`).join('')}${(c.courses || []).length > 4 ? `<span class="cf-chip cf-chip-more">+${c.courses.length - 4} more</span>` : ''}</div>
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
                    <span class="cf-code">${escapeHtml(detailCollege.collegeCode)}</span>
                    <h3 style="margin:6px 0 2px; color:var(--brand-deep);">${escapeHtml(detailCollege.collegeName)}</h3>
                    <div class="cf-card-meta">${escapeHtml(detailCollege.city)}, ${escapeHtml(detailCollege.district)} · ${escapeHtml(detailCollege.collegeType)}</div>
                  </div>
                  <button type="button" class="cf-close-btn" data-close-modal="1" aria-label="Close details">✕</button>
                </div>
                <div class="cf-modal-body">
                  <p><strong>University / Affiliation:</strong> ${escapeHtml(detailCollege.university || 'Verify on official portal')}</p>
                  <p><strong>Accreditation / Recognition:</strong> ${escapeHtml(detailCollege.accreditation || 'Verify on official portal')}</p>
                  <p><strong>Admission Authority:</strong> ${escapeHtml(data.authority)}</p>
                  <p><strong>Approved Intake:</strong> ${detailCollege.intake != null ? escapeHtml(detailCollege.intake) : 'Refer to latest official seat matrix'}</p>
                  <div style="margin:12px 0;">
                    <strong>Courses Offered:</strong>
                    <div class="cf-courses" style="margin-top:6px;">${(detailCollege.courses || []).map((crs) => `<span class="cf-chip">${escapeHtml(crs)}</span>`).join('')}</div>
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
                <div class="cf-stat"><strong>${allCourses.length}</strong><span>Unique Courses</span></div>
                <div class="cf-stat"><strong>${cutoffCount}</strong><span>With Verified Cutoffs</span></div>
                <div class="cf-stat"><strong>${escapeHtml(data.lastUpdated)}</strong><span>Last Updated</span></div>
              </div>
              <div class="callout" style="margin:12px 0 16px;">
                <strong>Data Coverage Note:</strong> ${escapeHtml(data.dataCoverageNote)}
              </div>
              <div class="cf-controls">
                <input type="search" class="cf-input cf-search" data-role="query" value="${escapeHtml(state.query)}" placeholder="Search college name, code, district (e.g. Salem), or course..." aria-label="Search colleges" />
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
            state.query = e.target.value; state.page = 1; render();
            const inp = root.querySelector('[data-role="query"]');
            if (inp) { inp.focus(); inp.setSelectionRange(state.query.length, state.query.length); }
          });
          ['course', 'district', 'type', 'sort'].forEach((role) => {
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
            state.query = ''; state.district = 'all'; state.type = 'all'; state.course = 'all'; state.score = ''; state.sort = 'name'; state.page = 1; render();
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
