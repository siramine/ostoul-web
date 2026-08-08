/** Early theme boot — kept external so CSP can use script-src 'self' only. */
(function () {
  try {
    var t = localStorage.getItem('ostoul-theme');
    if (t !== 'dark' && t !== 'light') {
      t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) {}
})();
