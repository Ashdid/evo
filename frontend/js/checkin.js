const form = document.getElementById('checkin-form');
const codeInput = document.getElementById('code');
const resultBox = document.getElementById('result');
const titleEl = document.getElementById('ci-title');
const metaEl = document.getElementById('ci-meta');
const countEl = document.getElementById('ci-count');
const barEl = document.getElementById('ci-bar');
const recentEl = document.getElementById('recent');

// this page is opened from the staff list (or the manage page) with ?event=<id>
const eventId = new URLSearchParams(window.location.search).get('event');
if (!eventId) {
  window.location.href = '/staff.html';
}

// show a message in the result box: kind is 'ok' (green) or 'bad' (red)
function showResult(kind, message) {
  resultBox.className = kind;
  resultBox.textContent = message;
}

// title, counters and the last scans of this event
async function loadEvent() {
  try {
    const res = await fetch('/api/me/staff-events/' + encodeURIComponent(eventId));
    if (res.status === 401) {
      window.location.href = '/login.html?next=' + encodeURIComponent('/checkin.html?event=' + eventId);
      return;
    }
    const data = await res.json();
    if (!res.ok) {
      titleEl.textContent = 'Check-in';
      metaEl.textContent = data.error;
      form.hidden = true;
      return;
    }
    titleEl.textContent = data.title;
    metaEl.textContent = new Date(data.event_date).toLocaleString() + (data.venue_name ? ' - ' + data.venue_name : '');
    countEl.textContent = 'Arrived ' + data.arrived + ' of ' + data.yes_total + ' Yes RSVPs';
    barEl.style.width = data.yes_total ? Math.min(100, Math.round((data.arrived * 100) / data.yes_total)) + '%' : '0%';

    recentEl.textContent = '';
    if (data.recent.length === 0) {
      const none = document.createElement('p');
      none.className = 'hint';
      none.textContent = 'No scans yet.';
      recentEl.append(none);
    }
    data.recent.forEach((scan) => {
      const row = document.createElement('div');
      row.className = 'scan-row';
      const left = document.createElement('span');
      left.textContent = new Date(scan.scanned_at).toLocaleTimeString() + '  ' + (scan.guest_name || 'Unknown code');
      const pill = document.createElement('span');
      pill.className = scan.result === 'allowed' ? 'pill' : 'pill bad';
      pill.textContent = scan.result === 'allowed' ? 'Allowed' : scan.result === 'already_used' ? 'Already used' : 'Invalid';
      row.append(left, pill);
      recentEl.append(row);
    });
  } catch (err) {
    metaEl.textContent = 'Cannot reach the server. Is it running?';
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  try {
    const res = await fetch('/api/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_id: Number(eventId),
        code_token: codeInput.value.trim()
      })
    });
    const data = await res.json();

    if (res.status === 401) {
      showResult('bad', 'Please log in first.');
    } else if (res.status === 403) {
      showResult('bad', 'Your account is not allowed to check in guests for this event.');
    } else if (data.result === 'allowed') {
      const extra = data.plus_one_count > 0 ? ' (+' + data.plus_one_count + ')' : '';
      showResult('ok', 'ALLOWED: ' + (data.guest_name || 'Guest') + extra);
    } else if (data.result === 'already_used') {
      const when = data.used_at ? ' at ' + new Date(data.used_at).toLocaleTimeString() : '';
      showResult('bad', 'REJECTED: this code was already used' + when + '.');
    } else if (data.result === 'invalid') {
      showResult('bad', 'REJECTED: invalid code for this event.');
    } else {
      showResult('bad', data.error || 'Something went wrong.');
    }
  } catch (err) {
    showResult('bad', 'Cannot reach the server. Is it running?');
  }

  // ready for the next guest, and refresh the counters
  codeInput.value = '';
  codeInput.focus();
  loadEvent();
});

loadEvent();