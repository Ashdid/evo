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
      a.href = '/choose-role.html';
      a.textContent = 'Choose your role';
      box.append(a);
    }
  } catch (err) { /* keep the default buttons */ }
})();