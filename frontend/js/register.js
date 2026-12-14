const form = document.getElementById('register-form');
const message = document.getElementById('message');

form.addEventListener('submit', async (e) => {
  e.preventDefault(); // stops the page from reloading
  message.textContent = '';

  const body = {
    name: document.getElementById('name').value.trim(),
    email: document.getElementById('email').value.trim(),
    password: document.getElementById('password').value,
  };

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    if (!res.ok) {
      message.textContent = data.error;
      if (data.exists) {
        // this email already has an account: send the person to the login page
        message.append(' ');
        const a = document.createElement('a');
        a.href = '/login.html';
        a.textContent = 'Go to the login page';
        message.append(a);
      }
      return;
    }

    // the account is created and the person is already logged in:
    // go back to the page they came from (only paths on this site), else to the role page
    const next = new URLSearchParams(window.location.search).get('next');
    if (next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')) {
      window.location.href = next;
    } else {
      window.location.href = '/choose-role.html';
    }
  } catch (err) {
    message.textContent = 'Could not reach the server.';
  }
});