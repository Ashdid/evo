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

    message.textContent = 'Welcome, ' + data.name + '! You are logged in as ' + data.role + '. ';
    const a = document.createElement('a');
    a.href = '/create-event.html';
    a.textContent = 'Create an event';
    message.append(a);
    form.reset();
  } catch (err) {
    message.textContent = 'Could not reach the server.';
  }
});