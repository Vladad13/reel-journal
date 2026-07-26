/* Watchlist: e practic History filtrat pe status = "Watchlist".
   Folosim aceleasi date (get_history) si aceleasi carduri, plus un buton
   "am văzut" care mută titlul la Watched. */

const Watchlist = (() => {
  let stale = true;
  function api() { return window.pywebview.api; }
  function markStale() { stale = true; }

  async function load(force) {
    if (!stale && !force) return;
    const all = await api().get_history();
    stale = false;
    render(all.filter(i => i.status === 'Watchlist'));
  }

  function render(items) {
    const grid = document.getElementById('watchlist-grid');
    if (!items.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
        <strong>Watchlist is empty</strong>
        Add titles from Recommendations or Trending (the + button) and they show up here.</div>`;
      return;
    }
    grid.innerHTML = items.map(cardHtml).join('');
    wire(grid);
  }

  function cardHtml(i) {
    const poster = i.poster
      ? `<img class="movie-poster" src="${i.poster}" alt="">`
      : `<div class="movie-poster empty">${esc(i.title)}</div>`;
    const badge = i.media_type === 'tv' ? 'Series' : 'Movie';
    const tags = (i.genres || []).slice(0, 3).map(g => `<span class="tag">${esc(g)}</span>`).join('');
    return `<div class="movie-card">
      <button class="card-del" data-del="${i.id}" title="Delete">✕</button>
      ${poster}
      <div class="movie-body">
        <span class="type-badge">${badge}</span>
        <div class="movie-title">${esc(i.title)}</div>
        <div class="movie-tags">${tags}</div>
        <button class="btn-mark" data-watched="${i.id}">✓ Watched</button>
      </div>
    </div>`;
  }

  function wire(grid) {
    grid.querySelectorAll('.btn-mark').forEach(b =>
      b.addEventListener('click', async () => {
        await api().update_item(+b.dataset.watched, { status: 'Watched' });
        if (window.History) History.markStale();
        if (window.Stats) Stats.markStale();
        stale = true; load(true);
      }));
    grid.querySelectorAll('.card-del').forEach(b =>
      b.addEventListener('click', async () => {
        await api().delete_item(+b.dataset.del);
        stale = true; load(true);
        if (window.History) History.markStale();
      }));
  }

  return { load, markStale };
})();

window.Watchlist = Watchlist;