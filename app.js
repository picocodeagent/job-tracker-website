/* eslint-disable no-undef */

// ====== Color palette (matches CSS vars) ======
const PALETTE = {
  violet: '#8b5cf6',
  pink: '#ec4899',
  cyan: '#06b6d4',
  amber: '#f59e0b',
  emerald: '#10b981',
  red: '#ef4444',
  blue: '#3b82f6',
  text: '#9b96b5',
};
const CATEGORY_COLORS = {
  'Product':       PALETTE.violet,
  'Strategy & Ops': PALETTE.pink,
  'Program':       PALETTE.cyan,
  'Operations':    PALETTE.amber,
  'Other':         PALETTE.blue,
};
const STATUS_COLORS = {
  applied:   PALETTE.violet,
  interview: PALETTE.amber,
  rejected:  PALETTE.red,
  offer:     PALETTE.emerald,
};

// ====== Helpers ======
const fmt = n => n.toLocaleString();
const today = '2026-05-16';
const startOfWeek = (() => {
  const d = new Date(today);
  const day = d.getDay();
  const diff = d.getDate() - day;
  return new Date(d.setDate(diff)).toISOString().slice(0,10);
})();

function companyInitial(name) {
  const cleaned = name.replace(/^The\s/i, '').trim();
  const words = cleaned.split(/[\s.&\/]+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return cleaned.slice(0, 2).toUpperCase();
}

// Stable hash → hue, for company logo color
function companyColor(name) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff;
  const hue = Math.abs(h) % 360;
  return `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue+45)%360} 70% 45%))`;
}

// ====== Stat aggregates ======
const total = APPLICATIONS.length;
const todayCount = APPLICATIONS.filter(a => a.date === today).length;
const weekCount = APPLICATIONS.filter(a => a.date >= startOfWeek).length;
const uniqueCompanies = new Set(APPLICATIONS.map(a => a.company)).size;
const rejectedCount = APPLICATIONS.filter(a => a.status === 'rejected').length;
const responseRate = total > 0 ? Math.round((rejectedCount / total) * 100) : 0; // only signal we have so far

// ====== Stat cards ======
const stats = [
  {
    label: 'Total applications',
    value: total,
    meta: `<span class="delta-pos">+${todayCount}</span> today`,
    grad: 'linear-gradient(135deg,#8b5cf6,#ec4899)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18M3 12h18M3 17h18"/></svg>`,
  },
  {
    label: 'This week',
    value: weekCount,
    meta: `since ${startOfWeek}`,
    grad: 'linear-gradient(135deg,#06b6d4,#8b5cf6)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  },
  {
    label: 'Unique companies',
    value: uniqueCompanies,
    meta: `${(total/uniqueCompanies).toFixed(1)} apps per company`,
    grad: 'linear-gradient(135deg,#10b981,#06b6d4)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4"/></svg>`,
  },
  {
    label: 'Response rate',
    value: `${responseRate}%`,
    meta: `${rejectedCount} response${rejectedCount===1?'':'s'} so far`,
    grad: 'linear-gradient(135deg,#f59e0b,#ec4899)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
  },
];

document.getElementById('stats').innerHTML = stats.map(s => `
  <div class="stat" style="--accent-grad:${s.grad}">
    <div class="stat-icon" style="background:${s.grad}">${s.icon}</div>
    <div class="stat-label">${s.label}</div>
    <div class="stat-value">${typeof s.value === 'number' ? fmt(s.value) : s.value}</div>
    <div class="stat-meta">${s.meta}</div>
  </div>
`).join('');

// ====== Job-type stat row ======
const TYPE_GRAD = {
  'Product':         'linear-gradient(135deg,#8b5cf6,#6366f1)',
  'Strategy & Ops':  'linear-gradient(135deg,#ec4899,#f472b6)',
  'Program':         'linear-gradient(135deg,#06b6d4,#0ea5e9)',
  'Operations':      'linear-gradient(135deg,#f59e0b,#ef4444)',
  'Consulting':      'linear-gradient(135deg,#10b981,#06b6d4)',
};
const TYPE_ICON = {
  'Product':        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.27 6.96 8.73 5.05 8.73-5.05M12 22.08V12"/></svg>`,
  'Strategy & Ops': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>`,
  'Program':        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>`,
  'Operations':     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  'Consulting':     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7h-3V5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M9 7V5h6v2"/></svg>`,
};
const typeCounts = {};
APPLICATIONS.forEach(a => { typeCounts[a.category] = (typeCounts[a.category] || 0) + 1; });
const typeEntries = Object.entries(typeCounts).sort((a,b) => b[1]-a[1]);
document.getElementById('type-stats').innerHTML = typeEntries.map(([cat, count]) => {
  const grad = TYPE_GRAD[cat] || 'linear-gradient(135deg,#6b7280,#374151)';
  const icon = TYPE_ICON[cat] || TYPE_ICON['Operations'];
  const pct = Math.round((count / total) * 100);
  return `
    <div class="stat" style="--accent-grad:${grad}; cursor:pointer" data-jump-filter="${cat}">
      <div class="stat-icon" style="background:${grad}">${icon}</div>
      <div class="stat-label">${cat}</div>
      <div class="stat-value">${count}</div>
      <div class="stat-meta">${pct}% of total</div>
    </div>
  `;
}).join('');

// Make type cards filter the table
document.querySelectorAll('[data-jump-filter]').forEach(el => {
  el.addEventListener('click', () => {
    const cat = el.dataset.jumpFilter;
    document.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c.dataset.filter === cat));
    STATE.filter = cat;
    renderTable();
    document.querySelector('.section').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

// ====== Theme handling ======
// Light is the default. localStorage 'theme' override only if explicitly set to 'dark'.
const root = document.documentElement;
const stored = localStorage.getItem('theme');
if (stored !== 'dark') root.setAttribute('data-theme', 'light');

function themeColors() {
  const cs = getComputedStyle(root);
  return {
    text: cs.getPropertyValue('--text-dim').trim() || '#9b96b5',
    grid: cs.getPropertyValue('--border').trim() || 'rgba(255,255,255,0.06)',
    canvas: cs.getPropertyValue('--canvas-bg').trim() || '#07060d',
    tooltip: cs.getPropertyValue('--tooltip-bg').trim() || 'rgba(15,12,28,0.95)',
    label: cs.getPropertyValue('--text').trim() || '#ECEAF6',
  };
}

let chartInstances = [];
function applyChartDefaults() {
  const c = themeColors();
  Chart.defaults.color = c.text;
  Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.borderColor = c.grid;
}
applyChartDefaults();

// ====== Timeline chart ======
function buildTimeline() {
  const counts = {};
  APPLICATIONS.forEach(a => { counts[a.date] = (counts[a.date] || 0) + 1; });
  const dates = Object.keys(counts).sort();
  const data = dates.map(d => counts[d]);

  const ctx = document.getElementById('timeline').getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 280);
  grad.addColorStop(0, 'rgba(139,92,246,0.55)');
  grad.addColorStop(1, 'rgba(139,92,246,0)');
  const tc = themeColors();

  const c = new Chart(ctx, {
    type: 'line',
    data: {
      labels: dates,
      datasets: [{
        label: 'Applications',
        data,
        fill: true,
        backgroundColor: grad,
        borderColor: PALETTE.violet,
        borderWidth: 2.5,
        pointBackgroundColor: PALETTE.pink,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 8,
        tension: 0.35,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tc.tooltip,
          titleColor: '#fff', bodyColor: '#fff',
          borderColor: 'rgba(139,92,246,0.4)',
          borderWidth: 1,
          padding: 12, cornerRadius: 10,
          titleFont: { weight: '600' },
          callbacks: {
            label: ctx => `${ctx.parsed.y} applications`,
          }
        }
      },
      scales: {
        x: { grid: { color: tc.grid }, ticks: { color: tc.text } },
        y: { beginAtZero: true, grid: { color: tc.grid }, ticks: { color: tc.text, stepSize: 5 } }
      }
    }
  });
  chartInstances.push(c);
}

// ====== Category doughnut ======
function buildCategory() {
  const counts = {};
  APPLICATIONS.forEach(a => { counts[a.category] = (counts[a.category] || 0) + 1; });
  const entries = Object.entries(counts).sort((a,b) => b[1]-a[1]);
  const labels = entries.map(e => e[0]);
  const data = entries.map(e => e[1]);
  const colors = labels.map(l => CATEGORY_COLORS[l] || PALETTE.blue);

  const ctx = document.getElementById('category').getContext('2d');
  const tc = themeColors();
  const c = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderColor: tc.canvas,
        borderWidth: 3,
        hoverOffset: 8,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: tc.label,
            padding: 14, usePointStyle: true, pointStyle: 'circle',
            boxWidth: 8, boxHeight: 8,
            font: { size: 12 },
          }
        },
        tooltip: {
          backgroundColor: tc.tooltip,
          titleColor: '#fff', bodyColor: '#fff',
          padding: 12, cornerRadius: 10,
          callbacks: {
            label: ctx => `${ctx.label}: ${ctx.parsed} (${Math.round(100*ctx.parsed/total)}%)`,
          }
        }
      }
    }
  });
  chartInstances.push(c);
}

// ====== Source bar chart ======
function buildSource() {
  const counts = {};
  APPLICATIONS.forEach(a => { counts[a.source] = (counts[a.source] || 0) + 1; });
  const entries = Object.entries(counts).sort((a,b) => b[1]-a[1]);
  const labels = entries.map(e => e[0]);
  const data = entries.map(e => e[1]);

  const ctx = document.getElementById('source').getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 600, 0);
  grad.addColorStop(0, PALETTE.violet);
  grad.addColorStop(0.5, PALETTE.pink);
  grad.addColorStop(1, PALETTE.amber);

  const tc = themeColors();
  const c = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: grad,
        borderRadius: 8,
        borderSkipped: false,
        barThickness: 18,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tc.tooltip,
          titleColor: '#fff', bodyColor: '#fff',
          padding: 12, cornerRadius: 10,
          callbacks: {
            label: ctx => `${ctx.parsed.x} apps via ${ctx.label}`,
          }
        }
      },
      scales: {
        x: { beginAtZero: true, grid: { color: tc.grid }, ticks: { color: tc.text } },
        y: { grid: { display: false }, ticks: { color: tc.label, font: { weight: '500' } } }
      }
    }
  });
  chartInstances.push(c);
}

// ====== Top companies grid ======
function buildCompanies() {
  const counts = {};
  APPLICATIONS.forEach(a => { counts[a.company] = (counts[a.company] || 0) + 1; });
  const entries = Object.entries(counts).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0]));
  const top = entries.slice(0, 24);

  document.getElementById('companies').innerHTML = top.map(([name, count]) => `
    <div class="company-pill">
      <div class="company-logo" style="background:${companyColor(name)}">${companyInitial(name)}</div>
      <div>
        <div class="company-name">${name}</div>
        <div class="company-count">${count} role${count > 1 ? 's' : ''}</div>
      </div>
    </div>
  `).join('');
}

// ====== Application table with search + filter ======
const STATE = { filter: 'all', search: '' };

function renderTable() {
  let rows = APPLICATIONS.slice().sort((a,b) => b.date.localeCompare(a.date) || a.company.localeCompare(b.company));

  if (STATE.filter !== 'all') {
    rows = rows.filter(r => r.status === STATE.filter || r.category === STATE.filter);
  }
  if (STATE.search) {
    const q = STATE.search.toLowerCase();
    rows = rows.filter(r =>
      r.company.toLowerCase().includes(q) ||
      r.role.toLowerCase().includes(q) ||
      r.source.toLowerCase().includes(q)
    );
  }

  const tbody = document.getElementById('rows');
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty">No matches</td></tr>`;
    document.getElementById('row-count').textContent = '0';
    return;
  }

  tbody.innerHTML = rows.map((r, i) => `
    <tr class="row-clickable" data-idx="${APPLICATIONS.indexOf(r)}">
      <td>
        <div class="row-company">
          <div class="company-logo" style="background:${companyColor(r.company)}; width:30px; height:30px; font-size:11px;">${companyInitial(r.company)}</div>
          ${r.company}
        </div>
      </td>
      <td>${r.role}</td>
      <td><span class="cat-tag">${r.category}</span></td>
      <td style="color:var(--text-dim)">${r.source}</td>
      <td style="color:var(--text-dim); font-variant-numeric:tabular-nums">${r.date}</td>
      <td><span class="tag tag-${r.status}">${r.status}</span></td>
    </tr>
  `).join('');
  document.getElementById('row-count').textContent = rows.length;

  tbody.querySelectorAll('.row-clickable').forEach(tr => {
    tr.addEventListener('click', () => openDrawer(APPLICATIONS[+tr.dataset.idx]));
  });
}

// ====== Drawer ======
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function fieldOrEmpty(value, fmt) {
  if (value === null || value === undefined || value === '') return '<span class="kv-empty">—</span>';
  return fmt ? fmt(value) : escapeHtml(value);
}

function openDrawer(r) {
  const header = `
    <div class="drawer-company">
      <div class="company-logo" style="background:${companyColor(r.company)}">${companyInitial(r.company)}</div>
      <div class="drawer-company-meta">
        <h4>${escapeHtml(r.company)}</h4>
        <div class="sub">Applied ${r.date} · via ${escapeHtml(r.source)}</div>
      </div>
    </div>
    <div class="drawer-role">${escapeHtml(r.role)}</div>
    <div class="drawer-tags">
      <span class="tag tag-${r.status}">${r.status}</span>
      <span class="cat-tag">${r.category}</span>
      ${r.location ? `<span class="cat-tag">📍 ${escapeHtml(r.location)}</span>` : ''}
      ${r.salary ? `<span class="cat-tag">💰 ${escapeHtml(r.salary)}</span>` : ''}
    </div>
  `;

  const linkFmt = url => `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(url)}</a>`;
  const resumeFmt = v => /^https?:/.test(v) ? linkFmt(v) : `<code>${escapeHtml(v)}</code>`;

  const body = `
    <dl class="kv-grid">
      <dt>Company</dt>     <dd>${escapeHtml(r.company)}</dd>
      <dt>Role</dt>        <dd>${escapeHtml(r.role)}</dd>
      <dt>Category</dt>    <dd>${escapeHtml(r.category)}</dd>
      <dt>Status</dt>      <dd><span class="tag tag-${r.status}">${r.status}</span></dd>
      <dt>Applied</dt>     <dd>${r.date}</dd>
      <dt>Source</dt>      <dd>${escapeHtml(r.source)}</dd>
      <dt>Location</dt>    <dd>${fieldOrEmpty(r.location)}</dd>
      <dt>Compensation</dt><dd>${fieldOrEmpty(r.salary)}</dd>
      <dt>Job posting</dt> <dd>${fieldOrEmpty(r.job_url, linkFmt)}</dd>
      <dt>Resume</dt>      <dd>${fieldOrEmpty(r.resume, resumeFmt)}</dd>
      <dt>Notes</dt>       <dd>${fieldOrEmpty(r.notes)}</dd>
    </dl>

    <div class="drawer-actions">
      ${r.job_url ? `<a class="btn btn-primary" href="${escapeHtml(r.job_url)}" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14 21 3"/></svg>
        Open job posting
      </a>` : ''}
      <button class="btn btn-secondary" id="drawer-search-gmail">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        Search Gmail
      </button>
    </div>
  `;

  document.getElementById('drawer-header-content').innerHTML = header;
  document.getElementById('drawer-body').innerHTML = body;
  document.getElementById('drawer').classList.add('open');
  document.getElementById('drawer').setAttribute('aria-hidden', 'false');
  document.getElementById('drawer-backdrop').classList.add('open');

  document.getElementById('drawer-search-gmail').addEventListener('click', () => {
    const q = encodeURIComponent(`${r.company} ${r.role}`);
    window.open(`https://mail.google.com/mail/u/0/#search/${q}`, '_blank', 'noopener');
  });
}

function closeDrawer() {
  document.getElementById('drawer').classList.remove('open');
  document.getElementById('drawer').setAttribute('aria-hidden', 'true');
  document.getElementById('drawer-backdrop').classList.remove('open');
}
document.getElementById('drawer-close').addEventListener('click', closeDrawer);
document.getElementById('drawer-backdrop').addEventListener('click', closeDrawer);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

// Filter chips
document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    STATE.filter = chip.dataset.filter;
    renderTable();
  });
});

// Search box
document.getElementById('search').addEventListener('input', e => {
  STATE.search = e.target.value.trim();
  renderTable();
});

// ====== Boot ======
function buildCharts() {
  chartInstances.forEach(c => c.destroy());
  chartInstances = [];
  applyChartDefaults();
  buildTimeline();
  buildCategory();
  buildSource();
}

buildCharts();
buildCompanies();
renderTable();

// Theme toggle
document.getElementById('theme-toggle').addEventListener('click', () => {
  const isLight = root.getAttribute('data-theme') === 'light';
  if (isLight) {
    root.removeAttribute('data-theme');
    localStorage.setItem('theme', 'dark');
  } else {
    root.setAttribute('data-theme', 'light');
    localStorage.setItem('theme', 'light');
  }
  buildCharts();
});
