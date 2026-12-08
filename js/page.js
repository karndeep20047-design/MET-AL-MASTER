/* Utility pages (404, coming soon). Loaded in <head> without defer so the
   saved theme applies before first paint, matching the main site. */
(function () {
  var root = document.documentElement;
  try {
    root.setAttribute('data-theme', localStorage.getItem('mm-theme') === 'dark' ? 'dark' : 'light');
  } catch (err) {
    root.setAttribute('data-theme', 'light');
  }

  // Coming-soon page: name the network the visitor clicked (?on=linkedin).
  document.addEventListener('DOMContentLoaded', function () {
    var slot = document.querySelector('[data-network]');
    if (!slot) return;
    var names = { linkedin: 'LinkedIn', instagram: 'Instagram' };
    var on = new URLSearchParams(window.location.search).get('on');
    if (!names[on]) return;
    slot.textContent = names[on];
    document.title = names[on] + ' coming soon | Met-Al Master Engineering';
  });
})();
