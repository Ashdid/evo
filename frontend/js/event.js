// the address is like /e/5cf90320, so the slug is the 3rd piece
const slug = window.location.pathname.split('/')[2];

async function loadEvent() {
  try {
    const res = await fetch('/api/events/' + slug);
    const data = await res.json();

    if (!res.ok) {
      document.getElementById('title').textContent = 'Oops';
      document.getElementById('error').textContent = data.error;
      return;
    }

    document.getElementById('title').textContent = data.title;
    document.getElementById('date').textContent = new Date(data.event_date).toLocaleString();
    document.getElementById('description').textContent = data.description || '';
    document.getElementById('rsvp-link').href = '/rsvp.html?slug=' + slug;
    document.getElementById('rsvp-box').hidden = false;
  } catch (err) {
    document.getElementById('error').textContent = 'Could not reach the server.';
  }
}

loadEvent();