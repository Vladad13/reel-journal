/* Bootstrap: navigatie intre view-uri, pornire dupa ce pywebview e gata,
   incarcarea profilului si gestionarea bannerului de offline. */

(function () {

  // --- banner offline ---------------------------------------------------
  function setOffline(isOff) {
    document.getElementById('offline-banner').classList.toggle('show', isOff);
  }
  // il expunem global ca sa-l poata chema search/recs/trending cand un apel
  // pica din cauza lipsei de net
  window.showOffline = () => setOffline(true);

  function watchConnection() {
    // navigator.onLine reactioneaza la conectare/deconectare
    window.addEventListener('offline', () => setOffline(true));
    window.addEventListener('online', () => setOffline(false));
    if (navigator.onLine === false) setOffline(true);
  }

  // --- navigatie --------------------------------------------------------
  function switchView(name) {
    document.querySelectorAll('.nav-item').forEach(b =>
      b.classList.toggle('active', b.dataset.view === name));
    document.querySelectorAll('.view').forEach(v =>
      v.classList.toggle('active', v.id === 'view-' + name));

    // incarcam datele la nevoie, cand intri pe fiecare view
    if (name === 'history' && window.History) History.load();
    if (name === 'recommendations') { if (window.Recs) Recs.load(); if (window.Trend) Trend.load(); if (window.News) News.load();}
    if (name === 'watchlist' && window.Watchlist) Watchlist.load();
    if (name === 'statistics' && window.Stats) Stats.load();
  }

  function bindNav() {
    document.querySelectorAll('.nav-item').forEach(btn =>
      btn.addEventListener('click', () => switchView(btn.dataset.view)));
  }

  function start() {
    bindNav();
    Search.init();
    History.bindFilters();
    Settings.init();
    Settings.loadProfile();      // pune numele + poza in sidebar
    watchConnection();
    document.getElementById('search-input').focus();
  }

  // pywebview injecteaza window.pywebview.api asincron; asteptam semnalul.
  if (window.pywebview && window.pywebview.api) {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    window.addEventListener('pywebviewready', () => {
      if (document.readyState === 'loading')
        document.addEventListener('DOMContentLoaded', start);
      else start();
    });
  }
})();
