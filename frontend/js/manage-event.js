const eventId = new URLSearchParams(window.location.search).get('event');
const statusEl = document.getElementById('status');
const message = document.getElementById('message');
const form = document.getElementById('edit-form');

// The calendar only offers now or later, so past days are greyed out and cannot be clicked.
// datetime-local wants "2026-12-20T18:00" in LOCAL time, so shift the clock before cutting the text.
function nowForInput() {
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

// the text boxes that are filled straight from the event data
const fields = ['title', 'description', 'venue_name', 'address', 'directions', 'wifi_info'];

async function loadEvent() {
  if (!eventId) {
    statusEl.textContent = 'No event selected.';
    return;
  }

  try {
    const res = await fetch('/api/events/' + encodeURIComponent(eventId) + '/manage');
    const data = await res.json();

    if (!res.ok) {
      statusEl.textContent = data.error;
      if (res.status === 401) {
        const a = document.createElement('a');
        a.href = '/login.html';
        a.textContent = 'Log in';
        statusEl.append(' ');
        statusEl.append(a);
      }
      return;
    }

    // share section: only the host sees the invite code
    const eventLink = window.location.origin + '/e/' + data.share_slug;
    const shareLink = document.getElementById('share-link');
    shareLink.href = eventLink;
    shareLink.textContent = eventLink;

    if (data.is_private && data.invite_code) {
      document.getElementById('invite-code').textContent = data.invite_code;
      document.getElementById('invite-line').hidden = false;
      const withCode = eventLink + '?invite_code=' + data.invite_code;
      const inviteLink = document.getElementById('invite-link');
      inviteLink.href = withCode;
      inviteLink.textContent = withCode;
      document.getElementById('invite-link-line').hidden = false;
    }
    document.getElementById('share-box').hidden = false;

    // fill the form
    fields.forEach((id) => {
      document.getElementById(id).value = data[id] || '';
    });
    document.getElementById('event_date').value = data.event_date_input || '';
    // only now or later can be picked; an event that already started keeps its date (it cannot be moved)
    const dateInput = document.getElementById('event_date');
    if (data.event_date_input && new Date(data.event_date_input) < new Date()) {
      dateInput.disabled = true;
      document.getElementById('date-hint').hidden = false;
    } else {
      dateInput.min = nowForInput();
    }
    form.hidden = false;
        const deleteBtn = document.getElementById('delete-event-btn');
    deleteBtn.hidden = false;
    deleteBtn.addEventListener('click', async () => {
      if (!confirm('Delete this event and everything in it (guests, RSVPs, announcements)? This cannot be undone.')) return;
      try {
        const delRes = await fetch('/api/events/' + encodeURIComponent(eventId), { method: 'DELETE' });
        const delData = await delRes.json();
        if (delRes.ok) {
          window.location.href = '/create-event.html';
        } else {
          message.textContent = delData.error;
        }
      } catch (err) {
        message.textContent = 'Could not reach the server.';
      }
    });
    
    document.getElementById('entry-log-link').href = '/entry-log.html?event=' + encodeURIComponent(eventId);
    document.getElementById('dashboard-link').href = '/dashboard.html?event=' + encodeURIComponent(eventId);
    document.getElementById('checkin-link').href = '/checkin.html?event=' + encodeURIComponent(eventId);
    document.getElementById('public-link').href = document.getElementById('share-link').href;
    document.getElementById('entry-log-box').hidden = false;

  } catch (err) {
    statusEl.textContent = 'Could not reach the server.';
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault(); // stops the page from reloading

  const body = {};
  fields.forEach((id) => {
    body[id] = document.getElementById(id).value.trim();
  });
  // the form gives "2026-12-20T18:00", MySQL wants "2026-12-20 18:00:00"
  body.event_date = document.getElementById('event_date').value.replace('T', ' ') + ':00';

  try {
    const res = await fetch('/api/events/' + encodeURIComponent(eventId), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    message.textContent = res.ok ? 'Saved.' : data.error;
  } catch (err) {
    message.textContent = 'Could not reach the server.';
  }
});

loadEvent();