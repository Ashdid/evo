const form = document.getElementById('checkin-form');
const eventInput = document.getElementById('event-id');
const codeInput = document.getElementById('code');
const resultBox = document.getElementById('result');

// the manage page links here with ?event=<id>, so staff do not type it
const presetEvent = new URLSearchParams(window.location.search).get('event');
if (presetEvent) eventInput.value = presetEvent;

// show a message in the result box: kind is 'ok' (green) or 'bad' (red)
function showResult(kind, message) {
  resultBox.className = kind;
  resultBox.textContent = message;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  try {
    const res = await fetch('/api/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_id: Number(eventInput.value),
        code_token: codeInput.value.trim()
      })
    });
    const data = await res.json();

    if (res.status === 401) {
      showResult('bad', 'Please log in as staff first.');
    } else if (res.status === 403) {
      showResult('bad', 'Your account is not allowed to check in guests.');
    } else if (data.result === 'allowed') {
      const extra = data.plus_one_count > 0 ? ' (+' + data.plus_one_count + ')' : '';
      showResult('ok', 'ALLOWED: ' + (data.guest_name || 'Guest') + extra);
    } else if (data.result === 'already_used') {
      showResult('bad', 'REJECTED: this code was already used.');
    } else if (data.result === 'invalid') {
      showResult('bad', 'REJECTED: invalid code for this event.');
    } else {
      showResult('bad', data.error || 'Something went wrong.');
    }
  } catch (err) {
    showResult('bad', 'Cannot reach the server. Is it running?');
  }

  // ready for the next guest
  codeInput.value = '';
  codeInput.focus();
});