/* Recommendations: sugestii pe baza istoricului, cu "pentru ca ai vazut X".
   Plus, mai jos, sectiunea Trend = ce e in voga saptamana asta (TMDB Trending). */

const Recs = (() => {
  let stale = true;
  function api() { return window.pywebview.api; }
  function markStale() { stale = true; }
  function setStatus(msg) { document.getElementById('rec-status').textContent = msg || ''; }

  async function load(force) {
    if (!stale && !force) return;
    setStatus('Îți caut recomandări pe baza istoricului…');
    document.getElementById('rec-grid').innerHTML = '';

    let res;
    try { res = await api().get_recommendations(); }
    catch (e) { setStatus('Ceva n-a mers: ' + e); return; }

    stale = false;

    if (res.reason === 'offline') { setStatus(''); if (window.showOffline) showOffline(); return; }
    if (res.reason === 'no_key') { setStatus('Lipsește cheia TMDB.'); return; }
    if (!res.ready && res.reason === 'empty') {
      setStatus('Adaugă câteva titluri în History și îți sugerez de acolo.'); return;
    }
    if (!res.items || !res.items.length) { setStatus('Nu am găsit sugestii momentan.'); return; }

    setStatus('');
    renderRecs(res.items);
  }

  function renderRecs(list) {
    const grid = document.getElementById('rec-grid');
    grid.innerHTML = list.map(recCard).join('');
    grid.querySelectorAll('.rec-add').forEach(b =>
      b.addEventListener('click', () => addToWatchlist(JSON.parse(b.dataset.item), b)));
  }

  function recCard(i) {
    const poster = i.poster
      ? `<img class="rec-poster" src="${i.poster}" alt="">`
      : `<div class="rec-poster empty">${esc(i.title)}</div>`;
    const badge = i.media_type === 'tv' ? 'Series' : 'Movie';
    const tags = (i.genres || []).slice(0, 3).map(g => `<span class="tag">${esc(g)}</span>`).join('');
    return `<div class="rec-card">
      ${poster}
      <div class="rec-body">
        <div class="rec-title">${esc(i.title)}</div>
        <div class="rec-tags"><span class="type-badge">${badge}</span>${tags}</div>
        <div class="rec-because">${esc(i.because || '')}</div>
        <button class="rec-add" data-item='${esc(JSON.stringify(i))}' title="Adaugă la watchlist">+</button>
      </div>
    </div>`;
  }

  async function addToWatchlist(data, btn) {
    const res = await api().add_to_history({
      tmdb_id: data.tmdb_id, media_type: data.media_type, title: data.title,
      year: data.year, genres: data.genres || [], poster: data.poster,
      status: 'Watchlist', rating: 0,
    });
    if (res.ok) {
      btn.textContent = '✓'; btn.classList.add('done');
      if (window.History) History.markStale();
      if (window.Watchlist) Watchlist.markStale();
    }
  }

  return { load, markStale };
})();


/* ------- Trending (ce e in voga global saptamana asta) ------- */
const Trend = (() => {
  let stale = true;
  function api() { return window.pywebview.api; }
  function markStale() { stale = true; }
  function setStatus(msg) { document.getElementById('trend-status').textContent = msg || ''; }

  async function load(force) {
    if (!stale && !force) return;
    setStatus('Văd ce e în vogă…');
    document.getElementById('trend-grid').innerHTML = '';

    let res;
    try { res = await api().get_trending(); }
    catch (e) { setStatus('Ceva n-a mers: ' + e); return; }
    stale = false;

    if (res.reason === 'offline') { setStatus(''); if (window.showOffline) showOffline(); return; }
    if (res.reason === 'no_key') { setStatus('Lipsește cheia TMDB.'); return; }
    if (!res.items || !res.items.length) { setStatus('Nimic de afișat.'); return; }

    setStatus('');
    render(res.items);
  }

  function render(list) {
    const grid = document.getElementById('trend-grid');
    grid.innerHTML = list.map(card).join('');
    grid.querySelectorAll('.card-add').forEach(b =>
      b.addEventListener('click', () => add(JSON.parse(b.dataset.item), b)));
  }

  function card(i) {
    const poster = i.poster
      ? `<img class="movie-poster" src="${i.poster}" alt="">`
      : `<div class="movie-poster empty">${esc(i.title)}</div>`;
    const badge = i.media_type === 'tv' ? 'Series' : 'Movie';
    const mark = i.in_library
      ? `<span class="in-lib">✓ în bibliotecă</span>`
      : `<button class="btn-mark card-add" data-item='${esc(JSON.stringify(i))}'>+ Watchlist</button>`;
    return `<div class="movie-card">
      ${poster}
      <div class="movie-body">
        <span class="type-badge">${badge}</span>
        <div class="movie-title">${esc(i.title)}</div>
        <div class="movie-date">${esc(i.year || '')}</div>
        ${mark}
      </div>
    </div>`;
  }

  async function add(data, btn) {
    const res = await api().add_to_history({
      tmdb_id: data.tmdb_id, media_type: data.media_type, title: data.title,
      year: data.year, genres: [], poster: data.poster, status: 'Watchlist', rating: 0,
    });
    if (res.ok) {
      btn.outerHTML = `<span class="in-lib">✓ adăugat</span>`;
      if (window.Watchlist) Watchlist.markStale();
      if (window.History) History.markStale();
    }
  }

  return { load, markStale };
})();

window.Recs = Recs;
window.Trend = Trend;

/* ------- News: ce a aparut recent (descoperire, fara matching pe gusturi) ------- */
const News = (() => {
  let stale = true;
  function api() { return window.pywebview.api; }
  function markStale() { stale = true; }
  function setStatus(msg) { document.getElementById('news-status').textContent = msg || ''; }

  async function load(force) {
    if (!stale && !force) return;
    setStatus('Văd ce a apărut recent…');
    document.getElementById('news-grid').innerHTML = '';

    let res;
    try { res = await api().get_new_releases(); }
    catch (e) { setStatus('Ceva n-a mers: ' + e); return; }
    stale = false;

    if (res.reason === 'offline') { setStatus(''); if (window.showOffline) showOffline(); return; }
    if (res.reason === 'no_key') { setStatus('Lipsește cheia TMDB.'); return; }
    if (!res.items || !res.items.length) { setStatus('Nimic de afișat.'); return; }

    setStatus('');
    render(res.items);
  }

  function render(list) {
    const grid = document.getElementById('news-grid');
    grid.innerHTML = list.map(card).join('');
    grid.querySelectorAll('.card-add').forEach(b =>
      b.addEventListener('click', () => add(JSON.parse(b.dataset.item), b)));
  }

  function card(i) {
    const poster = i.poster
      ? `<img class="movie-poster" src="${i.poster}" alt="">`
      : `<div class="movie-poster empty">${esc(i.title)}</div>`;
    const badge = i.media_type === 'tv' ? 'Series' : 'Movie';
    const mark = i.in_library
      ? `<span class="in-lib">✓ în bibliotecă</span>`
      : `<button class="btn-mark card-add" data-item='${esc(JSON.stringify(i))}'>+ Watchlist</button>`;
    return `<div class="movie-card">
      ${poster}
      <div class="movie-body">
        <span class="type-badge">${badge}</span>
        <div class="movie-title">${esc(i.title)}</div>
        <div class="movie-date">${esc(i.release || i.year || '')}</div>
        ${mark}
      </div>
    </div>`;
  }

  async function add(data, btn) {
    const res = await api().add_to_history({
      tmdb_id: data.tmdb_id, media_type: data.media_type, title: data.title,
      year: data.year, genres: [], poster: data.poster, status: 'Watchlist', rating: 0,
    });
    if (res.ok) {
      btn.outerHTML = `<span class="in-lib">✓ adăugat</span>`;
      if (window.Watchlist) Watchlist.markStale();
      if (window.History) History.markStale();
    }
  }

  return { load, markStale };
})();

window.News = News;