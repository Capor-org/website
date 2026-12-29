// Small enhancements: mobile menu, article search and filter, citation copy, email submission fallback.
(function () {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  // Research page: search box and topic chips
  const list = document.getElementById('article-list');
  if (list) {
    const search = document.getElementById('article-search');
    const chips = document.querySelectorAll('.chip');
    const empty = document.getElementById('no-results');
    let tag = '';
    const apply = () => {
      const q = (search.value || '').trim().toLowerCase();
      let shown = 0;
      list.querySelectorAll('.article-card').forEach(card => {
        const okTag = !tag || card.dataset.tags.split('|').includes(tag);
        const okText = !q || card.dataset.search.includes(q);
        card.hidden = !(okTag && okText);
        if (!card.hidden) shown++;
      });
      empty.hidden = shown > 0;
    };
    search.addEventListener('input', apply);
    chips.forEach(c => c.addEventListener('click', () => {
      chips.forEach(x => x.classList.remove('active'));
      c.classList.add('active');
      tag = c.dataset.tag;
      apply();
    }));
  }

  // Copy citation
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const el = document.querySelector(btn.dataset.copy);
      try { await navigator.clipboard.writeText(el.textContent.trim()); btn.textContent = 'Copied'; }
      catch (e) { btn.textContent = 'Select the text to copy'; }
      setTimeout(() => (btn.textContent = 'Copy citation'), 2000);
    });
  });

  // Submission form without a form service: open the contributor's email app with the details
  document.querySelectorAll('form[data-mailto]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const d = new FormData(form);
      const lines = [];
      for (const [k, v] of d.entries()) lines.push(`${k.replace(/_/g, ' ')}: ${v === 'on' ? 'Yes' : v}`);
      const subject = `Article proposal: ${d.get('title')}`;
      window.location.href = `mailto:${form.dataset.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n\n'))}`;
    });
  });
})();
