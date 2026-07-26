/* Settings: nume + poza de profil. Poza o citim ca base64 (FileReader) si o
   trimitem la backend, care o salveaza local. Sidebar-ul se actualizeaza. */

const Settings = (() => {
  let pendingAvatar = null;   // data URL noua, sau null daca nu s-a schimbat
  function api() { return window.pywebview.api; }

  // aplica profilul in sidebar (nume + avatar)
  function apply(profile) {
    document.getElementById('side-name').textContent = profile.name || 'Alex';
    const av = document.getElementById('side-avatar');
    if (profile.avatar) av.innerHTML = `<img src="${profile.avatar}" alt="">`;
    else av.textContent = (profile.name || 'A').trim().charAt(0).toUpperCase();
  }

  async function loadProfile() {
    const p = await api().get_profile();
    apply(p);
    // pre-completeaza ecranul de settings
    document.getElementById('name-input').value = p.name || '';
    const prev = document.getElementById('avatar-preview');
    if (p.avatar) prev.innerHTML = `<img src="${p.avatar}" alt="">`;
    else prev.textContent = (p.name || 'A').trim().charAt(0).toUpperCase();
  }

  function init() {
    // cand alegi o poza noua -> o citim si o aratam in preview
    document.getElementById('avatar-input').addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        pendingAvatar = reader.result;           // "data:image/...;base64,...."
        document.getElementById('avatar-preview').innerHTML = `<img src="${pendingAvatar}" alt="">`;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('save-profile').addEventListener('click', async () => {
      const name = document.getElementById('name-input').value;
      const res = await api().save_profile(name, pendingAvatar); // null = pastreaza poza veche
      pendingAvatar = null;
      apply(res.profile);
      const st = document.getElementById('settings-status');
      st.textContent = '✓ Salvat';
      setTimeout(() => (st.textContent = ''), 1800);
    });
  }

  return { init, loadProfile, apply };
})();

window.Settings = Settings;