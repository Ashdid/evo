const form = document.getElementById('rsvp-form');
const message = document.getElementById('message');

// read the share code from the address, e.g. rsvp.html?slug=eeeb2cec
const slug = new URLSearchParams(window.location.search).get('slug');

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!slug) {
    message.textContent = 'This link is missing the event code.';
    return;
  }

const status = form.elements['status'].value;
const plusOnes = Number(document.getElementById('plus-ones').value);
const inviteCode = document.getElementById('invite-code').value.trim();

  try {
    const response = await fetch('/api/rsvp/' + encodeURIComponent(slug), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: status, plus_one_count: plusOnes, invite_code: inviteCode })
    });
    const data = await response.json();

    if (response.ok) {
      message.textContent = 'Thank you! Your RSVP (' + data.status + ') was saved.';
    } else {
      message.textContent = data.error;
    }
  } catch (err) {
    message.textContent = 'Could not reach the server. Is it running?';
  }
});