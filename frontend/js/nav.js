// Shared top menu bar. Add <script src="/js/nav.js" defer></script> to a page and it appears.
// One account has three roles (areas): Host, Guest and Staff. The role menu at the top right
// switches between them. It only changes what you SEE; the server checks every request.
(async function () {
  let user = null;
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) user = await res.json();
  } catch (err) { /* server down: show the logged-out menu */ }

  const AREAS = [
    { label: 'Host', icon: '\u{1F3AA}', home: '/my-events.html',
      links: [['My Events', '/my-events.html'], ['Create event', '/create-event.html']],
      pages: ['/my-events.html', '/create-event.html', '/manage-event.html', '/dashboard.html', '/entry-log.html'] },
    { label: 'Guest', icon: '\u{1F39F}\uFE0F', home: '/my-rsvps.html',
      links: [['My RSVPs', '/my-rsvps.html']],
      pages: ['/my-rsvps.html', '/ticket.html'] },
    { label: 'Staff', icon: '\u2705', home: '/staff.html',
      links: [['My check-in events', '/staff.html']],
      pages: ['/staff.html', '/checkin.html'] }
  ];
  const current = AREAS.find((a) => a.pages.includes(location.pathname));

  // links in the middle of the bar: [text, address]
  const links = [['Home', '/']];
  if (!user) {
    links.push(['Log in', '/login.html']);
  } else if (current) {
    links.push(...current.links);
  } else {
    links.push(['Choose role', '/choose-role.html']);
  }

  const bar = document.createElement('header');
  bar.className = 'topbar';

  const brand = document.createElement('a');
  brand.href = '/';
  brand.className = 'brand';
  const logo = document.createElement('span');
  logo.className = 'brand-logo';
  logo.textContent = 'E';
  brand.append(logo, 'EvO');
  bar.append(brand);

  const nav = document.createElement('nav');
  for (const [text, href] of links) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    if (href === location.pathname) a.className = 'active';
    nav.append(a);
  }
  bar.append(nav);

  if (user) {
    // role switcher: shows the current role and your name, opens a menu with the three roles and Log out
    const wrap = document.createElement('div');
    wrap.className = 'role-switch';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'secondary btn-small role-btn';
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    btn.textContent = (current ? current.icon + ' ' + current.label + ' \u00B7 ' : '') + user.name + ' \u25BE';

    const menu = document.createElement('div');
    menu.className = 'role-menu';
    menu.hidden = true;

    const title = document.createElement('div');
    title.className = 'menu-title';
    title.textContent = 'Switch role';
    menu.append(title);

    for (const area of AREAS) {
      const a = document.createElement('a');
      a.href = area.home;
      a.textContent = area.icon + ' ' + area.label + (area === current ? ' (current)' : '');
      if (area === current) a.className = 'current';
      menu.append(a);
    }
    menu.append(document.createElement('hr'));

    const out = document.createElement('button');
    out.type = 'button';
    out.className = 'secondary btn-small';
    out.textContent = 'Log out';
    out.addEventListener('click', async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
      location.href = '/login.html';
    });
    menu.append(out);

    const setOpen = (open) => {
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    btn.addEventListener('click', () => setOpen(menu.hidden));
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

    wrap.append(btn, menu);
    bar.append(wrap);
  } else {
    const reg = document.createElement('a');
    reg.href = '/register.html';
    reg.className = 'btn btn-small';
    reg.textContent = 'Register';
    bar.append(reg);
  }

  document.body.prepend(bar);
})();

// When you click a link, the clicked button grows until it fills the screen, then the next page opens (see style.css).
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || a.target || a.hasAttribute('download') || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (a.origin !== location.origin) return;
    if (a.pathname === location.pathname && a.search === location.search) return;
    e.preventDefault();
    const box = a.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const start = Math.max(box.width, box.height) / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const fill = document.createElement('div');
    fill.className = 'zoom-fill';
    fill.textContent = 'EvO';
    document.body.append(fill);
    fill.animate(
      [{ clipPath: 'circle(' + start + 'px at ' + x + 'px ' + y + 'px)' },
       { clipPath: 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)' }],
      { duration: 520, easing: 'cubic-bezier(.7, 0, .2, 1)', fill: 'forwards' }
    );
    setTimeout(() => { location.href = a.href; }, 500);
  });
  // coming back with the Back button: remove the old fill
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) document.querySelectorAll('.zoom-fill').forEach((x) => x.remove());
  });
}