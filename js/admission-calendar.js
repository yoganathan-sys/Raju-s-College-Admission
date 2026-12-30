/* Study2Success — Reusable Domain-Specific Admission Important Dates Calendar */
(function () {
  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const CATEGORY_META = {
    application_opening: { label: 'Application Open', cls: 'ev-open' },
    application_deadline: { label: 'Deadline', cls: 'ev-deadline' },
    prospectus_release: { label: 'Prospectus', cls: 'ev-info' },
    exam: { label: 'Exam', cls: 'ev-exam' },
    rank_list: { label: 'Rank List', cls: 'ev-rank' },
    counselling: { label: 'Counselling', cls: 'ev-counselling' },
    seat_allotment: { label: 'Allotment', cls: 'ev-allotment' },
    verification: { label: 'Verification', cls: 'ev-info' },
    reporting: { label: 'Reporting', cls: 'ev-deadline' },
  };

  function getKolkataToday() {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const map = {};
    parts.forEach((p) => { map[p.type] = p.value; });
    return {
      year: Number(map.year),
      month: Number(map.month) - 1,
      day: Number(map.day),
      iso: `${map.year}-${map.month}-${map.day}`,
    };
  }

  function parseIsoDate(iso) {
    if (!iso || typeof iso !== 'string') return null;
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function daysBetweenIso(fromIso, toIso) {
    const a = parseIsoDate(fromIso);
    const b = parseIsoDate(toIso);
    if (a === null || b === null) return null;
    return Math.round((b - a) / 86400000);
  }

  function formatDisplayDate(iso) {
    const m = iso && iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return 'Official Date Awaited';
    return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1].slice(0, 3)} ${m[1]}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initCalendar(root) {
    const src = root.getAttribute('data-calendar-src');
    if (!src) return;

    fetch(src)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load calendar data');
        return res.json();
      })
      .then((data) => {
        const today = getKolkataToday();
        const state = {
          year: today.year,
          month: today.month,
          cycle: data.activeCycle,
          group: 'all',
          selectedDate: today.iso,
          selectedEventId: null,
        };

        function getFilteredEvents() {
          return (data.events || []).filter((ev) => {
            if (ev.academicYear !== state.cycle) return false;
            if (state.group !== 'all' && ev.group && ev.group !== state.group) return false;
            return true;
          });
        }

        function getConfirmedDatedEvents(events) {
          return events
            .filter((ev) => ev.status !== 'awaiting_official_notification' && ev.status !== 'cancelled' && parseIsoDate(ev.startDate) !== null)
            .sort((a, b) => parseIsoDate(a.startDate) - parseIsoDate(b.startDate));
        }

        function computeCountdown(events) {
          const cycleMeta = (data.cycles || []).find((c) => c.id === state.cycle);
          if (cycleMeta && cycleMeta.status === 'completed') {
            return {
              label: 'Cycle Status',
              value: 'Admission Cycle Completed',
              sub: `${cycleMeta.label} archive reference`,
              confirmed: false,
            };
          }

          const dated = getConfirmedDatedEvents(events);
          const future = dated.filter((ev) => daysBetweenIso(today.iso, ev.startDate) >= 0);

          if (future.length === 0) {
            return {
              label: '2027–28 Schedule Status',
              value: 'Official Admission Dates Not Announced Yet',
              sub: `Check ${data.authority} for updates`,
              confirmed: false,
            };
          }

          const next = future[0];
          const diff = daysBetweenIso(today.iso, next.startDate);
          const dayWord = diff === 1 ? 'Day' : 'Days';
          return {
            label: next.title,
            value: diff === 0 ? 'Today' : `${diff} ${dayWord}`,
            sub: `Official date: ${formatDisplayDate(next.startDate)} (IST)`,
            confirmed: true,
          };
        }

        function render() {
          const events = getFilteredEvents();
          const datedEvents = getConfirmedDatedEvents(events);
          const eventsByDate = {};
          datedEvents.forEach((ev) => {
            if (!eventsByDate[ev.startDate]) eventsByDate[ev.startDate] = [];
            eventsByDate[ev.startDate].push(ev);
          });

          const countdown = computeCountdown(events);
          const firstDay = new Date(state.year, state.month, 1).getDay();
          const daysInMonth = new Date(state.year, state.month + 1, 0).getDate();

          let cellsHtml = '';
          for (let i = 0; i < firstDay; i++) {
            cellsHtml += '<div class="cal-cell cal-empty" aria-hidden="true"></div>';
          }
          for (let d = 1; d <= daysInMonth; d++) {
            const iso = `${state.year}-${String(state.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const dayEvents = eventsByDate[iso] || [];
            const isToday = iso === today.iso;
            const isSelected = iso === state.selectedDate;
            const markerCls = dayEvents.length > 0 ? (CATEGORY_META[dayEvents[0].category]?.cls || 'ev-info') : '';
            const classes = [
              'cal-cell',
              isToday ? 'cal-today' : '',
              isSelected ? 'cal-selected' : '',
              dayEvents.length > 0 ? `cal-has-event ${markerCls}` : '',
            ].filter(Boolean).join(' ');

            cellsHtml += `<button type="button" class="${classes}" data-date="${iso}" aria-label="${d} ${MONTHS[state.month]} ${state.year}${dayEvents.length ? ', ' + dayEvents.map((e) => e.title).join(', ') : ''}">
              <span>${d}</span>
              ${dayEvents.length ? '<i class="cal-dot" aria-hidden="true"></i>' : ''}
            </button>`;
          }

          const cycleOptions = (data.cycles || [])
            .map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === state.cycle ? 'selected' : ''}>${escapeHtml(c.label)}</option>`)
            .join('');

          const groupOptions = (data.groups || [])
            .map((g) => `<option value="${escapeHtml(g.id)}" ${g.id === state.group ? 'selected' : ''}>${escapeHtml(g.label)}</option>`)
            .join('');

          const selectedEvents = eventsByDate[state.selectedDate] || [];
          const upcomingTwo = events.slice(0, 2);
          const remainingEvents = events.slice(2);

          const renderEventItem = (ev) => {
            const isDated = parseIsoDate(ev.startDate) !== null;
            const badgeCls = CATEGORY_META[ev.category]?.cls || 'ev-info';
            return `<li class="cal-upcoming-item">
                  <div>
                    <span class="cal-pill ${badgeCls}">${escapeHtml(CATEGORY_META[ev.category]?.label || 'Update')}</span>
                    <strong>${escapeHtml(ev.title)}</strong>
                    <div class="cal-upcoming-meta">${isDated ? escapeHtml(formatDisplayDate(ev.startDate)) : 'Official Date Awaited'}</div>
                  </div>
                  <a href="${escapeHtml(ev.officialUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Official link for ${escapeHtml(ev.title)}">↗</a>
                </li>`;
          };

          const upcomingHtml = upcomingTwo.length
            ? upcomingTwo.map(renderEventItem).join('')
            : `<li class="cal-upcoming-empty">${escapeHtml(data.archiveNote || 'No events listed for this cycle.')}</li>`;

          const moreEventsHtml = remainingEvents.length
            ? `<details class="cal-more-events">
                <summary>View All Events (${events.length})</summary>
                <ul class="cal-upcoming-list" style="margin-top:6px;">${remainingEvents.map(renderEventItem).join('')}</ul>
              </details>`
            : '';

          const detailHtml = selectedEvents.length
            ? selectedEvents.map((ev) => `
              <div class="cal-detail-card">
                <div class="cal-detail-title">${escapeHtml(ev.title)}</div>
                <div class="cal-detail-meta">${escapeHtml(formatDisplayDate(ev.startDate))} · ${escapeHtml(ev.authority)}</div>
                <p class="cal-detail-desc">${escapeHtml(ev.description)}</p>
                <a class="cal-detail-link" href="${escapeHtml(ev.officialUrl)}" target="_blank" rel="noopener noreferrer">Official Authority Link →</a>
              </div>`).join('')
            : '';

          root.innerHTML = `
            <div class="adm-cal-card" role="region" aria-label="${escapeHtml(data.title)}">
              <div class="adm-cal-top">
                <div>
                  <h2 class="adm-cal-title">${escapeHtml(data.title)}</h2>
                  <p class="adm-cal-sub">${escapeHtml(data.subtitle)}</p>
                </div>
                <select class="adm-cal-select" data-role="cycle" aria-label="Select admission cycle">${cycleOptions}</select>
              </div>

              <div class="adm-cal-countdown ${countdown.confirmed ? 'is-live' : 'is-awaited'}">
                <div class="adm-cal-cd-label">${escapeHtml(countdown.label)}</div>
                <div class="adm-cal-cd-value">${escapeHtml(countdown.value)}</div>
                <div class="adm-cal-cd-sub">${escapeHtml(countdown.sub)}</div>
              </div>

              ${(data.groups && data.groups.length > 1) ? `
                <div class="adm-cal-filter-row">
                  <select class="adm-cal-select adm-cal-select-full" data-role="group" aria-label="Filter by course group">${groupOptions}</select>
                </div>` : ''}

              <div class="adm-cal-nav">
                <button type="button" class="cal-nav-btn" data-role="prev" aria-label="Previous month">‹</button>
                <div class="cal-month-label">${MONTHS[state.month]} ${state.year}</div>
                <button type="button" class="cal-nav-btn" data-role="next" aria-label="Next month">›</button>
                <button type="button" class="cal-today-btn" data-role="today">Today</button>
              </div>

              <div class="cal-weekdays" aria-hidden="true">
                ${WEEKDAYS.map((w) => `<span>${w}</span>`).join('')}
              </div>
              <div class="cal-grid">
                ${cellsHtml}
              </div>

              <div class="cal-legend">
                <span><i class="dot ev-open"></i>Open</span>
                <span><i class="dot ev-deadline"></i>Deadline</span>
                <span><i class="dot ev-rank"></i>Rank</span>
                <span><i class="dot ev-counselling"></i>Counselling</span>
              </div>

              ${detailHtml}

              <div class="cal-upcoming">
                <div class="cal-upcoming-head">
                  <span>Key Schedule Items</span>
                  <a href="${escapeHtml(data.officialUrl)}" target="_blank" rel="noopener noreferrer">Official Portal ↗</a>
                </div>
                <ul class="cal-upcoming-list">${upcomingHtml}</ul>
                ${moreEventsHtml}
              </div>
            </div>
          `;

          root.querySelector('[data-role="prev"]')?.addEventListener('click', () => {
            state.month -= 1;
            if (state.month < 0) { state.month = 11; state.year -= 1; }
            render();
          });
          root.querySelector('[data-role="next"]')?.addEventListener('click', () => {
            state.month += 1;
            if (state.month > 11) { state.month = 0; state.year += 1; }
            render();
          });
          root.querySelector('[data-role="today"]')?.addEventListener('click', () => {
            state.year = today.year;
            state.month = today.month;
            state.selectedDate = today.iso;
            render();
          });
          root.querySelector('[data-role="cycle"]')?.addEventListener('change', (e) => {
            state.cycle = e.target.value;
            render();
          });
          root.querySelector('[data-role="group"]')?.addEventListener('change', (e) => {
            state.group = e.target.value;
            render();
          });
          root.querySelectorAll('.cal-cell[data-date]').forEach((btn) => {
            btn.addEventListener('click', () => {
              state.selectedDate = btn.getAttribute('data-date');
              render();
            });
          });
        }

        render();
      })
      .catch(() => {
        root.innerHTML = `<div class="adm-cal-card"><h2 class="adm-cal-title">Admission Important Dates</h2><p class="adm-cal-sub">Unable to load calendar data. Please check the official portal directly.</p></div>`;
      });
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-calendar-src]').forEach(initCalendar);
  });
})();
