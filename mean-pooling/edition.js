// Follow the visitor’s local calendar. Preview links never change a saved preference.
(() => {
  const root = document.documentElement;
  const preview = new URLSearchParams(location.search).get('edition');
  let timer;
  function update() {
    clearTimeout(timer);
    const now = new Date();
    const seasonal = preview === 'christmas' || (preview !== 'regular' && now.getMonth() === 11);
    if (root.hasAttribute('data-christmas') !== seasonal) {
      root.toggleAttribute('data-christmas', seasonal);
      document.dispatchEvent(new Event('editionchange'));
    }
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1);
    timer = setTimeout(update, midnight - now + 50);
  }
  // Keep an explicit preview when travelling between the two illustrations.
  for (const link of document.querySelectorAll('a[href^="mean-pooling/"], a[href^="story/"], a[href^="../index.html"]')) {
    const companion = link.pathname.endsWith('/mean-pooling/story/');
    if (location.protocol === 'file:' && link.pathname.endsWith('/')) {
      link.pathname += 'index.html';
    }
    if (companion) continue;
    if (preview === 'christmas' || preview === 'regular') link.search = '?edition=' + preview;
  }
  const scene = document.querySelector('.orbit');
  if (scene) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'snow-switch';
    function setPaused(paused) {
      root.toggleAttribute('data-snow-paused', paused);
      button.title = paused ? 'Resume snowfall' : 'Pause snowfall';
      button.setAttribute('aria-label', button.title);
    }
    setPaused(false);
    button.addEventListener('click', () => setPaused(!root.hasAttribute('data-snow-paused')));
    scene.append(button);
  }
  update();
  window.addEventListener('pageshow', update);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) update();
  });
})();
