// Core navigation, papers and downloads also work with scripts disabled.
(() => {
  const root = document.documentElement;
  if (location.protocol === 'file:') {
    document.querySelectorAll('a[href="multilingual-chatbot/"]').forEach(a => a.href += 'index.html');
  }
  const themeButton = document.querySelector('.theme');
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const currentTheme = () => root.dataset.theme || (systemTheme.matches ? 'dark' : 'light');
  const updateTheme = () => {
    const isDark = currentTheme() === 'dark';
    themeButton.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#111916' : '#fafaf7');
    document.dispatchEvent(new Event('themechange'));
  };
  if (CSS.supports('color', 'light-dark(white, black)')) {
    themeButton.hidden = false;
    themeButton.addEventListener('click', () => {
      root.dataset.theme = currentTheme() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('appearance', root.dataset.theme); } catch {}
      updateTheme();
    });
    systemTheme.addEventListener('change', updateTheme);
    updateTheme();
  }

  const toggle = document.querySelector('.toggle');
  if (toggle) {
    const menu = document.getElementById('menu');
    const navLinks = [...menu.querySelectorAll('a')];
    function showMenu(open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      toggle.querySelector('path').setAttribute('d',open ? 'M5 5l14 14M5 19 19 5' : 'M2 8h20M2 16h20');
    }
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const opening = toggle.getAttribute('aria-expanded') !== 'true';
      showMenu(opening);
      if (opening) navLinks[0].focus({preventScroll:true});
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        showMenu(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', e => {
      if (!toggle.contains(e.target)) showMenu(false);
    });
    const updateLink = () => {
      const id = document.getElementById(location.hash.slice(1))?.closest('section[id]')?.id;
      const section = navLinks.find(a=>a.hash === (id ? '#' + id : location.hash)) || navLinks[0];
      navLinks.forEach(a=>a.removeAttribute('aria-current'));
      section.setAttribute('aria-current','location');
    };
    window.addEventListener('hashchange', updateLink);
    updateLink();
  }

  const filters = document.querySelector('.filters');
  if (filters) {
    const buttons = [...filters.querySelectorAll('button')];
    const works = [...document.querySelectorAll('#research article[data-kind]')];
    const otherHeading = document.querySelector('#research .other-work');
    const headings = {all: otherHeading.textContent, paper: 'Other papers', project: 'Other projects'};
    const matches = (work, kind) => kind === 'all' || work.dataset.kind === kind;
    function show(kind) {
      otherHeading.textContent = headings[kind];
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.show === kind)));
      works.forEach(work => {
        work.hidden = !matches(work, kind);
        work.classList.remove('first','last');
      });
      const visible = works.filter(work => !work.hidden);
      visible.find(work=>work.classList.contains('work'))?.classList.add('first');
      visible.at(-1)?.classList.add('last');
      document.getElementById('count').textContent = visible.length + ' items shown';
    }
    buttons.forEach(button => {
      const kind = button.dataset.show;
      const count = works.filter(work => matches(work, kind)).length;
      button.append(` (${count})`);
      button.addEventListener('click', () => show(kind));
    });
    filters.hidden = false;
    // Reveal links to research entries even if a filter currently hides them.
    function revealLinkedWork(fragment) {
      const target = works.find(work => '#' + work.id === fragment);
      if (target?.hidden) {
        show('all');
        target.scrollIntoView();
      }
    }
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', () => revealLinkedWork(a.hash)));
    window.addEventListener('hashchange', () => revealLinkedWork(location.hash));
  }

  const toast = document.querySelector('.toast');
  let dismiss;
  document.querySelectorAll('[data-copy]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', async () => {
      const element = document.getElementById(button.dataset.copy);
      let message;
      try {
        await navigator.clipboard.writeText(element.innerText.trim());
        message = button.dataset.copy === 'email' ? 'Email address copied' : button.dataset.copy.startsWith('bib') ? 'BibTeX copied' : 'Bio copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(element);
        const selected = window.getSelection();
        selected.removeAllRanges();
        selected.addRange(range);
        message = 'Text selected. Use your device’s Copy command.';
      }
      toast.textContent = message;
      clearTimeout(dismiss);
      dismiss = setTimeout(() => { toast.textContent = ''; }, 3000);
    });
  });
})();
