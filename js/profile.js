/* ==============================================
   PROFILE.JS — Settings page logic
   ============================================== */

document.addEventListener('DOMContentLoaded', () => {
  const profile = Storage.getProfile();
  const prefs = Storage.getPrefs();

  // Load profile data
  document.getElementById('profile-name').value = profile.name || '';
  document.getElementById('profile-email').value = profile.email || '';
  const avatar = document.getElementById('profile-avatar');
  if (avatar && profile.initials) avatar.textContent = profile.initials;

  // Load preferences
  const darkToggle = document.getElementById('dark-mode-toggle');
  darkToggle.checked = (document.documentElement.getAttribute('data-theme') === 'dark');
  darkToggle.addEventListener('change', () => {
    App.toggleTheme();
  });

  const fontSelect = document.getElementById('default-font-select');
  fontSelect.value = prefs.defaultFont || 'Inter';
  fontSelect.addEventListener('change', () => {
    Storage.updatePrefs({ defaultFont: fontSelect.value });
    App.showToast('Default font updated', 'success');
  });

  const autosaveSelect = document.getElementById('autosave-select');
  autosaveSelect.value = String(prefs.autoSaveInterval || 2000);
  autosaveSelect.addEventListener('change', () => {
    Storage.updatePrefs({ autoSaveInterval: parseInt(autosaveSelect.value) });
    App.showToast('Auto-save interval updated', 'success');
  });

  // View mode tabs
  document.querySelectorAll('.tab[data-view]').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.view === (prefs.viewMode || 'grid'));
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab[data-view]').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      Storage.updatePrefs({ viewMode: tab.dataset.view });
      App.showToast('Default view updated', 'success');
    });
  });

  // Save profile
  document.getElementById('save-profile-btn').addEventListener('click', () => {
    const name = document.getElementById('profile-name').value.trim();
    const email = document.getElementById('profile-email').value.trim();
    if (name) {
      const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
      Storage.updateProfile({ name, email, initials });
      avatar.textContent = initials;
      App.showToast('Profile saved', 'success');
    }
  });

  // Clear data
  document.getElementById('clear-data-btn').addEventListener('click', () => {
    if (confirm('This will delete ALL documents and reset all settings. Are you sure?')) {
      localStorage.removeItem(Storage.DOCS_KEY);
      localStorage.removeItem(Storage.PREFS_KEY);
      localStorage.removeItem(Storage.PROFILE_KEY);
      Storage.init();
      App.showToast('All data cleared', 'info');
      setTimeout(() => window.location.reload(), 1000);
    }
  });
});
