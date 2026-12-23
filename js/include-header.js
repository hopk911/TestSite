(function(){
  async function fetchWithFallbacks(urls){
    for (const u of urls){
      try {
        const res = await fetch(u, {cache:'no-cache'});
        if (res.ok) return res.text();
      } catch(_) {}
    }
    throw new Error('Failed to load header from: ' + urls.join(', '));
  }

  function resolveHeaderSrc(placeholder){
    const attr = placeholder.getAttribute('data-src');
    if (attr && attr.trim()) return [attr.trim()];
    // Try common locations relative to the page
    return ['header.html', '../header.html', '/header.html', '/partials/header.html'];
  }

  function bindHamburger(header){
    if (!header || header.dataset.hamburgerBound === '1') return;
    header.dataset.hamburgerBound = '1';

    const btn  = header.querySelector('.nav__toggle');
    const menu = header.querySelector('#primary-nav');
    if (!btn || !menu) return;

    function close(){ header.classList.remove('menu-open'); btn.setAttribute('aria-expanded','false'); }
    function toggle(){
      const open = header.classList.toggle('menu-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', toggle);
    menu.addEventListener('click', e => { if (e.target.tagName === 'A') close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    window.addEventListener('resize', () => { if (matchMedia('(min-width:900px)').matches) close(); });
    document.addEventListener('click', e => { if (!header.contains(e.target)) close(); });
  }

  async function loadHeaderInto(placeholder){
    try {
      const candidates = resolveHeaderSrc(placeholder);
      const html = await fetchWithFallbacks(candidates);
      placeholder.innerHTML = html;
      bindHamburger(placeholder.querySelector('.site-header'));
      // Highlight the page you are on
      const here = location.pathname.split('/').pop() || 'index.html';
      placeholder.querySelectorAll('.nav__links a').forEach(link => {
        if (link.getAttribute('href') === here) link.setAttribute('aria-current', 'page');
      });
    } catch (e){
      console.error('[include-header] Error:', e);
    }
  }

  function init(){
    document.querySelectorAll('#header-placeholder').forEach(loadHeaderInto);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // expose (optional)
  window.__includeHeader = { loadHeaderInto, bindHamburger };
})();

/* ===== Compartment bar on equipment pages ===== */
(function () {
  function build() {
    const nav = document.querySelector('.compartment-nav');
    if (!nav) return;
    const exists = a => document.getElementById(a.dataset.target); // skip links with no section
    const groups = Array.from(nav.querySelectorAll('.comp-dropdown'), d => ({
      name: d.querySelector('.comp-btn').textContent.replace('▾', '').trim(),
      links: Array.from(d.querySelectorAll('a[data-target]')).filter(exists)
    }));
    const all = Array.from(nav.querySelectorAll('a[data-target]'));
    const pick = ids => all.filter(a => ids.includes(a.dataset.target) && exists(a));
    groups.push({ name: 'Front and rear', links: pick(['Front', 'Rear', 'RearHose', 'RearLadder']) });
    groups.push({ name: 'Cab and top', links: pick(['Cab', 'Top']) });

    const tabs = document.createElement('div');
    tabs.className = 'cn-tabs';
    const rows = [];
    const show = i => {
      rows.forEach((r, n) => { r.hidden = n !== i; });
      Array.from(tabs.children).forEach((t, n) => t.setAttribute('aria-pressed', n === i));
    };
    const choose = (link, i) => { show(i); link.click(); };

    groups.filter(g => g.links.length).forEach((g, i) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.textContent = g.name;
      tab.addEventListener('click', () => choose(g.links[0], i));
      tabs.append(tab);
      const row = document.createElement('div');
      row.className = 'cn-row';
      row.append(...g.links);
      rows.push(row);
    });
    nav.replaceChildren(tabs, ...rows);

    nav.addEventListener('click', e => {
      const link = e.target.closest('a[data-target]');
      if (!link) return;
      history.replaceState(null, '', '#' + link.dataset.target);
      const frame = document.getElementById('compartment-frame');
      setTimeout(() => {
        if (frame.getBoundingClientRect().top < nav.getBoundingClientRect().bottom) {
          window.scrollBy(0, frame.getBoundingClientRect().top - nav.offsetHeight - 8);
        }
      });
    });

    // Open the compartment named in the address, otherwise the first one
    let start = 0;
    const wanted = rows.findIndex(r => r.querySelector('[data-target="' + CSS.escape(location.hash.slice(1)) + '"]'));
    if (wanted >= 0) start = wanted;
    const link = rows[start] && (rows[start].querySelector('[data-target="' + CSS.escape(location.hash.slice(1)) + '"]') || rows[start].firstElementChild);
    if (link) choose(link, start);
  }
  if (document.readyState === 'complete') build();
  else window.addEventListener('load', build);
})();


/* ===== Image popup: tap anywhere or press Escape to close ===== */
(function () {
  const close = () => {
    const modal = document.getElementById('imgModal');
    if (modal) modal.style.display = 'none';
  };
  document.addEventListener('click', e => { if (e.target.closest('#imgModal')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();


/* ===== Checks and chores: highlight today and jump to it ===== */
document.addEventListener('click', e => {
  if (!e.target.closest('[data-modal="#modal-checks-chores"]')) return;
  const day = String(new Date().getDay());
  setTimeout(() => {
    document.querySelectorAll('.week .day').forEach(d => d.classList.toggle('today', d.dataset.day === day));
    const today = document.querySelector('.week .today');
    if (today) today.scrollIntoView({ block: 'nearest' });
  });
});


/* ===== Back-to-top button on equipment pages (shown on phones) ===== */
(function () {
  if (!document.querySelector('.compartment-nav')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'to-top';
  btn.textContent = '↑ Top';
  btn.setAttribute('aria-label', 'Back to top of page');
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.body.append(btn);
  window.addEventListener('scroll', () => btn.classList.toggle('show', window.scrollY > 300), { passive: true });
})();
