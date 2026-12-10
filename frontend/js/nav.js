// Shared top menu bar. Add <script src="/js/nav.js" defer></script> to a page and it appears.
// It asks /api/auth/me who is logged in and shows the links for that role.
(async function () {
  let user = null;
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) user = await res.json();
  } catch (err) { /* server down: show the logged-out menu */ }

  // links by role: [text, address]
  const links = [['Home', '/']];
  if (!user) {
    links.push(['Log in', '/login.html']);
  } else if (user.role === 'host') {
    links.push(['My Events', '/my-events.html'], ['Create event', '/create-event.html'], ['Check-in', '/checkin.html']);
  } else if (user.role === 'staff') {
    links.push(['Check-in', '/checkin.html']);
  } else if (user.role === 'admin') {
    links.push(['My Events', '/my-events.html'], ['Create event', '/create-event.html'], ['Check-in', '/checkin.html']);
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
    const who = document.createElement('span');
    who.className = 'user-pill';
    who.textContent = user.name + ' (' + user.role + ')';
    const out = document.createElement('button');
    out.className = 'secondary btn-small';
    out.textContent = 'Log out';
    out.addEventListener('click', async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
      location.href = '/login.html';
    });
    bar.append(who, out);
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