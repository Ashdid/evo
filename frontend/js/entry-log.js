const logEventId = new URLSearchParams(window.location.search).get('event');
const statusEl = document.getElementById('status');

const RESULT_LABELS = {
  allowed: 'Allowed',
  invalid: 'Rejected: invalid code',
  already_used: 'Rejected: already used',
};

document.getElementById('back-link').href = '/manage-event.html?event=' + encodeURIComponent(logEventId || '');

async function loadLog() {
  if (!logEventId) {
    statusEl.textContent = 'No event selected.';
    return;
  }

  try {
    const res = await fetch('/api/events/' + encodeURIComponent(logEventId) + '/entry-log');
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

    document.getElementById('event-title').textContent = data.event_title;

    const allowed = data.entries.filter((entry) => entry.result === 'allowed').length;
    const rejected = data.entries.length - allowed;
    document.getElementById('summary').textContent = 'Allowed: ' + allowed + '  |  Rejected: ' + rejected;

    if (data.entries.length === 0) {
      statusEl.textContent = 'No scans yet.';
      return;
    }

    const body = document.getElementById('log-body');
    body.textContent = '';
    data.entries.forEach((entry) => {
      const row = document.createElement('tr');
      [
        new Date(entry.scanned_at).toLocaleString(),
        entry.guest_name || '-',
        entry.staff_name || '-',
        RESULT_LABELS[entry.result] || entry.result,
      ].forEach((text) => {
        const cell = document.createElement('td');
        cell.textContent = text;
        row.append(cell);
      });
      body.append(row);
    });
    document.getElementById('log-table').hidden = false;
  } catch (err) {
    statusEl.textContent = 'Could not reach the server.';
  }
}

loadLog();