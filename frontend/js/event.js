// the address is like /e/5cf90320, so the slug is the 3rd piece
const slug = window.location.pathname.split('/')[2];
const inviteCode = new URLSearchParams(window.location.search).get('invite_code');

async function loadEvent() {
  try {
    const url = '/api/events/' + slug + (inviteCode ? '?invite_code=' + encodeURIComponent(inviteCode) : '');
    const res = await fetch(url);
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