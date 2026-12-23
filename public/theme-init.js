// Paint the right theme before React mounts. The key "theme" is shared by every
// app on aseemmehta.github.io; when it is unset, follow the system preference.
(function () {
  var d = document.documentElement;
  d.classList.add('js');

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light';
  }
  function apply(t) {
    d.dataset.theme = t === 'light' || t === 'dark' ? t : systemTheme();
  }

  var stored;
  try { stored = localStorage.getItem('theme'); } catch (e) { /* storage blocked */ }
  apply(stored);

  window.addEventListener('storage', function (e) {
    if (e.key === 'theme') apply(e.newValue);
  });
})();
