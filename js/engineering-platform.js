/* Study2Success — Engineering Department Directory & 4-Way Comparison Engine */
(function () {
  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initDepartments(root) {
    const src = root.getAttribute('data-depts-src');
    if (!src) return;

    const compareRoot = document.getElementById('dept-compare-root');

    fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load departments');
        return r.json();
      })
      .then((data) => {
        const categories = data.categories || [];
        const depts = data.departments || [];
        const state = {
          query: '',
          category: 'all',
          scope: 'all', // all | tnea | global
          selected: ['cse', 'it', 'ai-ds', 'ece'].filter((id) => depts.some((d) => d.id === id)),
        };

        function getFiltered() {
          const q = state.query.trim().toLowerCase();
          return depts.filter((d) => {
            if (state.category !== 'all' && d.category !== state.category) return false;
            if (state.scope === 'tnea' && !d.tneaOffered) return false;
            if (state.scope === 'global' && d.tneaOffered) return false;
            if (q) {
              const hay = [d.name, d.category, d.overview, (d.subjects || []).join(' '), (d.careers || []).join(' ')].join(' ').toLowerCase();
              if (!hay.includes(q)) return false;
            }
            return true;
          });
        }

        function renderCompare() {
          if (!compareRoot) return;
          const items = state.selected.map((id) => depts.find((d) => d.id === id)).filter(Boolean);
          if (items.length === 0) {
            compareRoot.innerHTML = '<div class="cf-empty">Select up to 4 departments above to compare them side by side.</div>';
            return;
          }
          const th = items.map((d) => `<th>${esc(d.name)}<br><span style="font-weight:500; font-size:0.75rem; opacity:0.85;">${esc(d.degree)} · ${d.tneaOffered ? 'TNEA' : 'Global'}</span></th>`).join('');
          const row = (label, fn) => `<tr><td><strong>${label}</strong></td>${items.map((d) => `<td>${fn(d)}</td>`).join('')}</tr>`;
          compareRoot.innerHTML = `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Attribute</th>${th}</tr></thead>
                <tbody>
                  ${row('Category', (d) => esc(d.category))}
                  ${row('Duration', (d) => esc(d.duration))}
                  ${row('Programming', (d) => esc(d.programming))}
                  ${row('Mathematics', (d) => esc(d.maths))}
                  ${row('Core Subjects', (d) => esc((d.subjects || []).join(', ')))}
                  ${row('Career Roles', (d) => esc((d.careers || []).join(', ')))}
                  ${row('Higher Studies', (d) => esc((d.higher || []).join(', ')))}
                </tbody>
              </table>
            </div>`;
        }

        function render() {
          const list = getFiltered();
          const tneaCount = depts.filter((d) => d.tneaOffered).length;
          const globalCount = depts.length - tneaCount;

          root.innerHTML = `
            <div class="cf-wrap">
              <div class="cf-stats-bar">
                <div class="cf-stat"><strong>${depts.length}</strong><span>Disciplines Loaded</span></div>
                <div class="cf-stat"><strong>${tneaCount}</strong><span>TNEA-Verified Flagged</span></div>
                <div class="cf-stat"><strong>${globalCount}</strong><span>Global / Specialised</span></div>
                <div class="cf-stat"><strong>${state.selected.length} / 4</strong><span>Selected to Compare</span></div>
              </div>
              <div class="cf-controls">
                <input type="search" class="cf-input" data-role="query" value="${esc(state.query)}" placeholder="Search department, subject, or career role..." aria-label="Search engineering departments" />
                <select class="cf-input" data-role="category" aria-label="Filter by category">
                  <option value="all">All Categories (${categories.length})</option>
                  ${categories.map((c) => `<option value="${esc(c)}" ${state.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                </select>
                <select class="cf-input" data-role="scope" aria-label="Filter by availability">
                  <option value="all" ${state.scope === 'all' ? 'selected' : ''}>All Disciplines</option>
                  <option value="tnea" ${state.scope === 'tnea' ? 'selected' : ''}>TNEA Offered Only</option>
                  <option value="global" ${state.scope === 'global' ? 'selected' : ''}>Global / Specialised Only</option>
                </select>
              </div>
              <div class="grid-3">
                ${list.map((d) => {
                  const checked = state.selected.includes(d.id);
                  return `<article class="course-card">
                    <div class="course-card-top">
                      <h3>${esc(d.name)}</h3>
                      <span class="badge ${d.tneaOffered ? 'badge-green' : 'badge-amber'}">${d.tneaOffered ? 'TNEA' : 'Global'}</span>
                    </div>
                    <p style="margin:0; font-size:0.86rem; color:var(--text-muted);">${esc(d.overview)}</p>
                    <ul class="course-detail-list">
                      <li><strong>Degree:</strong> ${esc(d.degree)} (${esc(d.duration)})</li>
                      <li><strong>Core Subjects:</strong> ${esc((d.subjects || []).slice(0, 3).join(', '))}</li>
                      <li><strong>Careers:</strong> ${esc((d.careers || []).slice(0, 3).join(', '))}</li>
                    </ul>
                    <button type="button" class="btn ${checked ? 'btn-primary' : 'btn-secondary'}" data-toggle-cmp="${esc(d.id)}" style="margin-top:auto; padding:8px 12px; font-size:0.82rem;">
                      ${checked ? '✓ Added to Compare' : '+ Compare Department'}
                    </button>
                  </article>`;
                }).join('') || '<div class="cf-empty">No matching engineering departments found.</div>'}
              </div>
            </div>`;

          root.querySelector('[data-role="query"]')?.addEventListener('input', (e) => {
            state.query = e.target.value; render();
            const inp = root.querySelector('[data-role="query"]');
            if (inp) { inp.focus(); inp.setSelectionRange(state.query.length, state.query.length); }
          });
          root.querySelector('[data-role="category"]')?.addEventListener('change', (e) => { state.category = e.target.value; render(); });
          root.querySelector('[data-role="scope"]')?.addEventListener('change', (e) => { state.scope = e.target.value; render(); });
          root.querySelectorAll('[data-toggle-cmp]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const id = btn.getAttribute('data-toggle-cmp');
              if (state.selected.includes(id)) {
                state.selected = state.selected.filter((x) => x !== id);
              } else if (state.selected.length < 4) {
                state.selected.push(id);
              } else {
                state.selected.shift();
                state.selected.push(id);
              }
              render();
              renderCompare();
            });
          });
          renderCompare();
        }

        render();
      })
      .catch(() => {
        root.innerHTML = '<div class="callout callout-warn">Unable to load engineering department directory.</div>';
      });
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-depts-src]').forEach(initDepartments);

    const tneaForm = document.getElementById('tnea-calc-form');
    if (tneaForm) {
      const outScore = document.getElementById('tnea-cutoff-score');
      const outNote = document.getElementById('tnea-cutoff-note');
      const calculate = (e) => {
        if (e) e.preventDefault();
        const maths = Math.min(100, Math.max(0, Number(document.getElementById('tnea-maths').value) || 0));
        const phy = Math.min(100, Math.max(0, Number(document.getElementById('tnea-phy').value) || 0));
        const che = Math.min(100, Math.max(0, Number(document.getElementById('tnea-che').value) || 0));
        const cutoff = maths + phy / 2 + che / 2;
        outScore.textContent = cutoff.toFixed(2) + ' / 200';
        outNote.textContent = `Formula: Maths (${maths}) + Physics/2 (${(phy / 2).toFixed(2)}) + Chemistry/2 (${(che / 2).toFixed(2)}) out of 200`;
      };
      tneaForm.addEventListener('submit', calculate);
      tneaForm.addEventListener('input', calculate);
      tneaForm.addEventListener('reset', () => {
        setTimeout(() => {
          outScore.textContent = '0.00 / 200';
          outNote.textContent = 'Enter Maths, Physics, and Chemistry marks (out of 100).';
        }, 0);
      });
    }
  });
})();
