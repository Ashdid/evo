// Home page: if someone is already logged in, change the main buttons.
(async function () {
  try {
    const res = await fetch('/api/auth/me');
    if (!res.ok) return;
    const user = await res.json();
    for (const id of ['hero-actions', 'cta-actions']) {
      const box = document.getElementById(id);
      if (!box) continue;
      box.textContent = '';
      const a = document.createElement('a');
      a.className = 'btn';
      if (user.role === 'staff') {
        a.href = '/checkin.html';
        a.textContent = 'Open check-in';
      } else {
        a.href = '/my-events.html';
        a.textContent = 'Go to My Events';
      }
      box.append(a);
    }
  } catch (err) { /* keep the default buttons */ }
})();