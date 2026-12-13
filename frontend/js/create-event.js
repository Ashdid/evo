const form = document.getElementById('event-form');
const message = document.getElementById('message');
const privateBox = document.getElementById('is_private');
const inviteGroup = document.getElementById('invite-group');
const inviteInput = document.getElementById('invite_code');

// The calendar only offers now or later, so past days are greyed out and cannot be clicked.
// datetime-local wants "2026-12-20T18:00" in LOCAL time, so shift the clock before cutting the text.
function nowForInput() {
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

const dateInput = document.getElementById('event_date');
dateInput.min = nowForInput();
// if the page stays open for a long time, refresh the limit when the host clicks the date box
dateInput.addEventListener('focus', () => { dateInput.min = nowForInput(); });

// show the invite code area only for private events
privateBox.addEventListener('change', () => {
  inviteGroup.hidden = !privateBox.checked;
});

// make a random code and put it in the box
document.getElementById('generate-btn').addEventListener('click', () => {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  inviteInput.value = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
});

form.addEventListener('submit', async (e) => {
  e.preventDefault(); // stops the page from reloading

  const body = {
    title: document.getElementById('title').value,
    description: document.getElementById('description').value,
    // the form gives "2026-12-20T18:00", MySQL wants "2026-12-20 18:00:00"
    event_date: document.getElementById('event_date').value.replace('T', ' ') + ':00',
    is_private: privateBox.checked,
  };

  // send a code only for private events, and only if the host typed or generated one
  const code = inviteInput.value.trim();
  if (body.is_private && code) {
    body.invite_code = code;
  }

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

    // go to the manage page: the host sees the share link and invite code there, and can add details
    window.location.href = '/manage-event.html?event=' + data.id;
  } catch (err) {
    message.textContent = 'Could not reach the server.';
  }
});