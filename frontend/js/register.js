const form = document.getElementById('register-form');
const message = document.getElementById('message');

form.addEventListener('submit', async (e) => {
  e.preventDefault(); // stops the page from reloading
  message.textContent = '';

  const body = {
    name: document.getElementById('name').value.trim(),
    email: document.getElementById('email').value.trim(),
    password: document.getElementById('password').value,
    role: document.getElementById('role').value,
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
      return;
    }

    message.textContent = 'Registered! You can now ';
    const a = document.createElement('a');
    a.href = '/login.html';
    a.textContent = 'log in';
    message.append(a);
    message.append('.');
    form.reset();
  } catch (err) {
    message.textContent = 'Could not reach the server.';
  }
});