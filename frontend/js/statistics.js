/* Statistics: cifrele de baza + Dashboard cu activitatea in timp
   (cate ai vazut pe saptamana / luna / an). Totul din get_stats, local. */

const Stats = (() => {
  let stale = true;
  let data = null;
  let period = 'month';   // 'week' | 'month' | 'year'

  function api() { return window.pywebview.api; }
  function markStale() { stale = true; }

  async function load(force) {
    if (!stale && !force) return;
    data = await api().get_stats();
    stale = false;
    render();
  }

  function render() {
    const s = data;
    const body = document.getElementById('stats-body');
    if (!s.total_watched && !s.watchlist) {
      body.innerHTML = `<div class="empty-state">
        <strong>Încă nu sunt date</strong>
        Adaugă câteva titluri în History și statisticile apar aici.</div>`;
      return;
    }

    const maxGenre = Math.max(1, ...s.top_genres.map(g => g.count));
    const bars = s.top_genres.map(g => `
      <div class="bar-row">
        <span class="bar-label">${esc(g.genre)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${(g.count / maxGenre) * 100}%"></div></div>
        <span class="bar-count">${g.count}</span>
      </div>`).join('') || '<p class="muted">Niciun gen încă.</p>';

    body.innerHTML = `
      <div class="stat-cards">
        <div class="stat-card"><span class="stat-num">${s.total_watched}</span><span class="stat-lbl">Watched</span></div>
        <div class="stat-card"><span class="stat-num">${s.movies}</span><span class="stat-lbl">Movies</span></div>
        <div class="stat-card"><span class="stat-num">${s.series}</span><span class="stat-lbl">Series</span></div>
        <div class="stat-card"><span class="stat-num">${s.watchlist}</span><span class="stat-lbl">Watchlist</span></div>
        <div class="stat-card accent"><span class="stat-num">${s.avg_rating || '—'}<small>★</small></span><span class="stat-lbl">Avg rating (${s.rated_count})</span></div>
      </div>

      <div class="stat-block">
        <div class="block-head">
          <h3>Activity over time</h3>
          <div class="period-toggle">
            <button data-p="week">Week</button>
            <button data-p="month">Month</button>
            <button data-p="year">Year</button>
          </div>
        </div>
        <div id="timeline-chart"></div>
      </div>

      <div class="stat-block">
        <h3>Most watched genres</h3>
        <div class="bars">${bars}</div>
      </div>`;

    body.querySelectorAll('.period-toggle button').forEach(b => {
      b.classList.toggle('on', b.dataset.p === period);
      b.addEventListener('click', () => { period = b.dataset.p; render(); });
    });

    renderTimeline();
  }

   function renderTimeline() {
    const series = (data.timeline && data.timeline[period]) || [];
    const chart = document.getElementById('timeline-chart');
    if (!series.length) { chart.innerHTML = '<p class="muted">Nimic de arătat aici.</p>'; return; }

    // dimensiuni interne ale graficului (viewBox scalabil)
    const W = 760, H = 220, padX = 30, padTop = 34, padBot = 38;
    const n = series.length;
    const max = Math.max(1, ...series.map(x => x.count));
    const innerW = W - padX * 2;
    const innerH = H - padTop - padBot;

    const X = i => padX + (n === 1 ? innerW / 2 : innerW * i / (n - 1));
    const Y = c => padTop + innerH * (1 - c / max);
    const pts = series.map((s, i) => ({ x: X(i), y: Y(s.count), count: s.count, label: s.label }));

    // curba lina (Catmull-Rom -> Bezier)
    const line = smooth(pts);
    const base = padTop + innerH;
    const area = `${line} L ${pts[n - 1].x} ${base} L ${pts[0].x} ${base} Z`;

    const dots = pts.map(p => `<circle cx="${p.x}" cy="${p.y}" r="4.5" class="tl-dot"></circle>`).join('');
    const vals = pts.map(p => p.count
      ? `<text x="${p.x}" y="${p.y - 12}" class="tl-val" text-anchor="middle">${p.count}</text>` : '').join('');
    const labels = pts.map(p =>
      `<text x="${p.x}" y="${H - 14}" class="tl-lbl" text-anchor="middle">${esc(p.label)}</text>`).join('');

    chart.innerHTML = `
      <svg class="tl-svg" viewBox="0 0 ${W} ${H}">
        <defs>
          <linearGradient id="tlFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" class="tl-fill-top"/>
            <stop offset="100%" class="tl-fill-bot"/>
          </linearGradient>
        </defs>
        <path d="${area}" class="tl-area" fill="url(#tlFill)"/>
        <path d="${line}" class="tl-line"/>
        ${dots}${vals}${labels}
      </svg>`;
  }

  // transforma o serie de puncte intr-o curba neteda (control points din vecini)
  function smooth(pts) {
    if (pts.length < 2) return pts.length ? `M ${pts[0].x} ${pts[0].y}` : '';
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
    }
    return d;
  }

  return { load, markStale };
})();

window.Stats = Stats;