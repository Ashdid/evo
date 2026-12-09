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