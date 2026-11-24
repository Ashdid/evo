const form = document.getElementById('event-form');
const message = document.getElementById('message');

form.addEventListener('submit', async (e) => {
  e.preventDefault(); // stops the page from reloading

  const body = {
    title: document.getElementById('title').value,
    description: document.getElementById('description').value,
    // the form gives "2026-12-20T18:00", MySQL wants "2026-12-20 18:00:00"
    event_date: document.getElementById('event_date').value.replace('T', ' ') + ':00',
    is_private: document.getElementById('is_private').checked,
  };

  try {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    if (!res.ok) {
      message.textContent = data.error;
      return;
    }

    const fullLink = window.location.origin + data.link;
    const a = document.createElement('a');
    a.href = fullLink;
    a.textContent = fullLink;
    message.textContent = 'Event created! Share this link: ';
    message.append(a);
  } catch (err) {
    message.textContent = 'Could not reach the server.';
  }
});