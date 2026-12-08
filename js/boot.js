/* Runs before first paint (loaded without defer in <head>): applies the saved
   theme and covers the page for the preloader, so there is no flash of the
   wrong theme. Keep it tiny — it blocks rendering. */
(function () {
  try {
    var stored = localStorage.getItem('mm-theme');
    var theme = (stored === 'dark' || stored === 'light') ? stored : 'light';
    var isLight = theme === 'light';
    var root = document.documentElement;
    var curtainColor = isLight ? '#16191D' : '#FFFFFF';
    root.setAttribute('data-theme', theme);
    root.style.setProperty('--mm-pre', curtainColor);
    root.style.backgroundColor = isLight ? '#FFFFFF' : '#0B0B0C';

    var params = new URLSearchParams(window.location.search);
    var showPre = params.has('preloader') || !sessionStorage.getItem('mm-pre-seen');
    if (showPre) {
      root.classList.add('has-preloader');
      var cover = document.createElement('div');
      cover.id = 'mm-precover';
      cover.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;background:' + curtainColor;
      root.appendChild(cover);
      window.setTimeout(function () {
        if (cover && cover.parentNode) cover.parentNode.removeChild(cover);
      }, 4000);
    }
  } catch (err) {}
})();
