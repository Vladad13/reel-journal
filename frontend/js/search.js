/* Search: scrii un titlu -> apar mai multe rezultate, unul sub altul.
   Dai click pe cel dorit -> se deschide cardul editabil -> Add to my history. */

/* Search: type a title -> several results appear, one below another.
   Click the one you want -> the editable card opens -> Add to my history. */

const Search = (() => {
  let current = null;   // the chosen result (editable)
  let genres = [];      // current genres (editable)

  function api() { return window.pywebview.api; }

  function init() {
    const input = document.getElementById('search-input');
    const clear = document.getElementById('search-clear');
    input.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(input.value); });
    clear.addEventListener('click', () => {
      input.value = '';
      document.getElementById('search-result').innerHTML = '';
      setStatus(''); input.focus();
    });
  }

  function setStatus(msg, isError) {
    const el = document.getElementById('search-status');
    el.textContent = msg;
    el.className = 'search-status' + (isError ? ' error' : '');
  }

  // step 1: list of results
  async function doSearch(query) {
    query = (query || '').trim();
    if (!query) return;
    setStatus('Searching for "' + query + '"...');
    document.getElementById('search-result').innerHTML = '';

    let res;
    try { res = await api().search_title(query); }
    catch (e) { setStatus('Something went wrong: ' + e, true); return; }

    if (res.error === 'offline') { setStatus('You are offline. Search needs an internet connection.', true); if (window.showOffline) showOffline(); return; }
    if (res.error === 'no_key') { setStatus('Missing TMDB key. Add it in config.py or tmdb_key.txt.', true); return; }
    if (res.error) { setStatus(res.error, true); return; }
    if (!res.found || !res.results.length) { setStatus('No results found for "' + query + '".', true); return; }

    setStatus(res.results.length + ' results -> pick one:');
    renderList(res.results);
  }

  function renderList(results) {
    const box = document.getElementById('search-result');
    box.innerHTML = `<div class="result-list">` + results.map(r => {
      const poster = r.poster
        ? `<img class="row-poster" src="${r.poster}" alt="">`
        : `<div class="row-poster empty">?</div>`;
      const badge = r.media_type === 'tv' ? 'Series' : 'Movie';
      return `<button class="result-row" data-id="${r.tmdb_id}" data-type="${r.media_type}">
        ${poster}
        <div class="row-info">
          <span class="row-title">${esc(r.title)}</span>
          <span class="row-meta"><span class="type-badge">${badge}</span> ${esc(r.year || '')}</span>
        </div>
        <span class="row-arrow">→</span>
      </button>`;
    }).join('') + `</div>`;

    box.querySelectorAll('.result-row').forEach(row =>
      row.addEventListener('click', () => pick(+row.dataset.id, row.dataset.type)));
  }

  // step 2: the editable card for the chosen result
  async function pick(tmdbId, mediaType) {
    setStatus('Loading details...');
    let res;
    try { res = await api().pick_title(tmdbId, mediaType); }
    catch (e) { setStatus('Something went wrong: ' + e, true); return; }
    if (res.error === 'offline') { setStatus('You are offline.', true); if (window.showOffline) showOffline(); return; }
    if (res.error) { setStatus(res.error, true); return; }

    setStatus('');
    current = res;
    genres = [...(res.genres || [])];
    renderCard();
  }

  function renderCard() {
    const r = current;
    const posterHtml = r.poster
      ? `<img class="result-poster" src="${r.poster}" alt="">`
      : `<div class="result-poster empty">no poster</div>`;

    document.getElementById('search-result').innerHTML = `
      <button class="back-link" id="back-link">← back to results</button>
      <div class="result-card">
        ${posterHtml}
        <div class="result-fields">
          <div class="field">
            <label class="field-label">Title</label>
            <div class="field-title-row"><input class="field-input" id="e-title" value="${esc(r.title)}"></div>
          </div>
          <div class="field">
            <label class="field-label">Genres</label>
            <div class="genre-editor" id="genre-editor"></div>
          </div>
          <div class="field">
            <label class="field-label">Year</label>
            <input class="field-input" id="e-year" value="${esc(r.year)}" style="max-width:120px">
          </div>
          <div class="field">
            <label class="field-label">Description</label>
            <textarea class="field-textarea" id="e-overview">${esc(r.overview)}</textarea>
          </div>
          <div class="field">
            <label class="field-label">My note <span style="text-transform:none;color:var(--accent)">(your own take)</span></label>
            <textarea class="field-textarea" id="e-notes" placeholder="Your opinion, a quote, why you liked it..." style="min-height:60px"></textarea>
          </div>
        </div>
        <div class="result-side">
          <div class="field" style="margin:0;max-width:200px">
            <label class="field-label">Type</label>
            <select class="field-input" id="e-type">
              <option value="movie" ${r.media_type === 'movie' ? 'selected' : ''}>Movie</option>
              <option value="tv" ${r.media_type === 'tv' ? 'selected' : ''}>Series</option>
            </select>
          </div>
          <div class="watch-note">
            <label class="field-label">Where to watch</label>
            <input id="e-watch" placeholder="Netflix, download, ...">
            <label class="field-label">Status</label>
            <select id="e-status" style="font-family:'Caveat',cursive;font-size:18px">
              <option>Watched</option><option>Watchlist</option>
            </select>
          </div>
          <button class="btn-add" id="btn-add">+ &nbsp;Add to my history</button>
        </div>
      </div>`;

    renderGenres();
    document.getElementById('btn-add').addEventListener('click', addToHistory);
    document.getElementById('back-link').addEventListener('click', () =>
      doSearch(document.getElementById('search-input').value));
  }

  function renderGenres() {
    const box = document.getElementById('genre-editor');
    box.innerHTML = genres.map((g, i) =>
      `<span class="tag">${esc(g)} <span class="tag-x" data-i="${i}">✕</span></span>`
    ).join('') + `<button class="tag-add" id="genre-add">+</button>`;
    box.querySelectorAll('.tag-x').forEach(x =>
      x.addEventListener('click', () => { genres.splice(+x.dataset.i, 1); renderGenres(); }));
    document.getElementById('genre-add').addEventListener('click', () => {
      const g = prompt('Add genre:');
      if (g && g.trim()) { genres.push(g.trim()); renderGenres(); }
    });
  }

  async function addToHistory() {
    const payload = {
      tmdb_id: current.tmdb_id,
      media_type: document.getElementById('e-type').value,
      title: document.getElementById('e-title').value,
      year: document.getElementById('e-year').value,
      genres: genres,
      overview: document.getElementById('e-overview').value,
      poster: current.poster,
      where_to_watch: document.getElementById('e-watch').value,
      status: document.getElementById('e-status').value,
      notes: document.getElementById('e-notes').value,
      rating: 0,
    };
    const res = await api().add_to_history(payload);
    const btn = document.getElementById('btn-add');
    if (res.ok) {
      btn.textContent = '✓  Added to history';
      btn.classList.add('done');
      if (window.History) History.markStale();
      if (window.Recs) Recs.markStale();
      if (window.Stats) Stats.markStale();
      if (window.Watchlist) Watchlist.markStale();
    } else {
      setStatus(res.error || 'Could not save.', true);
    }
  }

  return { init };
})();

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}