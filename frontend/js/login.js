const form = document.getElementById('login-form');
const message = document.getElementById('message');

form.addEventListener('submit', async (e) => {
  e.preventDefault(); // stops the page from reloading
  message.textContent = '';

  const body = {
    email: document.getElementById('email').value.trim(),
    password: document.getElementById('password').value,
  };

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    if (!res.ok) {
      message.textContent = data.error;
      return;
    }

    // go back to the page the visitor came from (only paths on this site), else by role
    const next = new URLSearchParams(window.location.search).get('next');
    if (next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')) {
      window.location.href = next;
    } else if (data.role === 'host' || data.role === 'admin') {
      window.location.href = '/my-events.html';
    } else if (data.role === 'staff') {
      window.location.href = '/checkin.html';
    } else {
      window.location.href = '/';
    }
  } catch (err) {
    message.textContent = 'Could not reach the server.';
  }
});