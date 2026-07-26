/* History: grila cu ce ai vazut, filtre, rating cu stele (click), nota personala, stergere. */

const History = (() => {
  let items = [];
  let stale = true;

  function api() { return window.pywebview.api; }
  function markStale() { stale = true; }

  async function load(force) {
    if (!stale && !force) { render(); return; }
    items = await api().get_history();
    stale = false;
    populateGenreFilter();
    render();
  }

  function populateGenreFilter() {
    const set = new Set();
    items.forEach(i => (i.genres || []).forEach(g => set.add(g)));
    const sel = document.getElementById('f-genre');
    const cur = sel.value;
    sel.innerHTML = '<option value="">All genres</option>' +
      [...set].sort().map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join('');
    sel.value = cur;
  }

  function filtered() {
    const type = document.getElementById('f-type').value;
    const genre = document.getElementById('f-genre').value;
    const sort = document.getElementById('f-sort').value;

    let out = items.filter(i =>
      (!type || i.media_type === type) &&
      (!genre || (i.genres || []).includes(genre)));

    if (sort === 'rating') out.sort((a, b) => b.rating - a.rating);
    else if (sort === 'title') out.sort((a, b) => a.title.localeCompare(b.title));
    return out;
  }

  function render() {
    const grid = document.getElementById('history-grid');
    const data = filtered();

    if (!items.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
        <strong>Încă nimic în colecție</strong>
        Caută un titlu în Search și adaugă-l — apare aici.</div>`;
      return;
    }
    if (!data.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
        Niciun titlu pentru filtrele astea.</div>`;
      return;
    }

    grid.innerHTML = data.map(cardHtml).join('');
    wire(grid);
  }

  function cardHtml(i) {
    const poster = i.poster
      ? `<img class="movie-poster" src="${i.poster}" alt="">`
      : `<div class="movie-poster empty">${esc(i.title)}</div>`;
    const badge = i.media_type === 'tv' ? 'Series' : 'Movie';
    const tags = (i.genres || []).slice(0, 3)
      .map(g => `<span class="tag">${esc(g)}</span>`).join('');
    const stars = [1, 2, 3, 4, 5].map(n =>
      `<span class="star ${n <= Math.round(i.rating) ? 'on' : ''}" data-id="${i.id}" data-n="${n}">★</span>`
    ).join('');

    const note = (i.notes || '').trim();
    const noteHtml = note
      ? `<div class="movie-note" data-note="${i.id}" title="Editează nota">“${esc(note)}”</div>`
      : `<button class="note-add" data-note="${i.id}">+ notă</button>`;

    return `<div class="movie-card">
      <button class="card-del" data-del="${i.id}" title="Șterge">✕</button>
      ${poster}
      <div class="movie-body">
        <span class="type-badge">${badge}</span>
        <div class="movie-title">${esc(i.title)}</div>
        <div class="movie-tags">${tags}</div>
        <div class="movie-date">${esc(i.date_added || '')}</div>
        <div class="stars">${stars}</div>
        ${noteHtml}
      </div>
    </div>`;
  }

  function wire(grid) {
    grid.querySelectorAll('.star').forEach(s =>
      s.addEventListener('click', async e => {
        e.stopPropagation();
        const id = +s.dataset.id, n = +s.dataset.n;
        await api().set_rating(id, n);
        const it = items.find(x => x.id === id);
        if (it) it.rating = n;
        render();
      }));

    grid.querySelectorAll('.card-del').forEach(b =>
      b.addEventListener('click', async e => {
        e.stopPropagation();
        const id = +b.dataset.del;
        await api().delete_item(id);
        items = items.filter(x => x.id !== id);
        if (window.Recs) Recs.markStale();
        if (window.Stats) Stats.markStale();
        render();
      }));

    // editare nota (click pe nota existenta sau pe butonul "+ nota")
    grid.querySelectorAll('[data-note]').forEach(el =>
      el.addEventListener('click', async e => {
        e.stopPropagation();
        const id = +el.dataset.note;
        const it = items.find(x => x.id === id);
        const current = it ? (it.notes || '') : '';
        const text = prompt('Nota ta despre acest titlu:', current);
        if (text === null) return;               // a apasat Cancel
        await api().update_item(id, { notes: text });
        if (it) it.notes = text;
        render();
      }));
  }

  function bindFilters() {
    ['f-type', 'f-genre', 'f-sort'].forEach(id =>
      document.getElementById(id).addEventListener('change', render));
  }

  return { load, markStale, bindFilters };
})();

window.History = History;