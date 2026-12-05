// the address is like /e/5cf90320, so the slug is the 3rd piece
const slug = window.location.pathname.split('/')[2];
const inviteCode = new URLSearchParams(window.location.search).get('invite_code');

// venue lines: [field from the server, id on the page]
const venueFields = [
  ['venue_name', 'venue-name'],
  ['address', 'venue-address'],
  ['directions', 'venue-directions'],
  ['wifi_info', 'venue-wifi'],
];

async function loadEvent() {
  try {
    const url = '/api/events/' + slug + (inviteCode ? '?invite_code=' + encodeURIComponent(inviteCode) : '');
    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 403) {
        // private event: ask for the invite code
        document.getElementById('title').textContent = 'This event is private';
        document.getElementById('error').textContent = inviteCode
          ? 'That invite code is not correct. Try again.'
          : 'Enter your invite code to open it.';
        document.getElementById('invite-form').hidden = false;
      } else {
        document.getElementById('title').textContent = 'Oops';
        document.getElementById('error').textContent = data.error;
      }
      return;
    }

    document.getElementById('title').textContent = data.title;
    document.getElementById('date').textContent = new Date(data.event_date).toLocaleString();
    document.getElementById('description').textContent = data.description || '';

    // venue info: show a line only when the host filled it in
    let hasVenue = false;
    venueFields.forEach(([field, id]) => {
      if (data[field]) {
        document.getElementById(id).textContent = data[field];
        document.getElementById(id + '-line').hidden = false;
        hasVenue = true;
      }
    });
    document.getElementById('venue-box').hidden = !hasVenue;

    document.getElementById('rsvp-link').href = '/rsvp.html?slug=' + slug;
    document.getElementById('rsvp-box').hidden = false;
  } catch (err) {
    document.getElementById('error').textContent = 'Could not reach the server.';
  }
}

// when the guest types a code, reload the page with the code in the address
document.getElementById('invite-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = document.getElementById('invite-input').value.trim();
  window.location.href = '/e/' + slug + '?invite_code=' + encodeURIComponent(code);
});

loadEvent();