// Staff area: the events where I can check guests in.
const status = document.getElementById('status');
const list = document.getElementById('events');

async function load() {
  try {
    const res = await fetch('/api/me/staff-events');
    if (res.status === 401) {
      window.location.href = '/login.html?next=' + encodeURIComponent('/staff.html');
      return;
    }
    const events = await res.json();
    if (!res.ok) {
      status.textContent = events.error || 'Could not load your events';
      return;
    }
    if (events.length === 0) {
      const box = document.createElement('div');
      box.className = 'tile empty';
      box.style.gridColumn = '1 / -1';
      const h = document.createElement('h3');
      h.textContent = 'No events yet';
      const p = document.createElement('p');
      p.textContent = 'Ask a host to add your email as check-in staff. Then the event shows up here.';
      box.append(h, p);
      list.append(box);
      return;
    }
    for (const ev of events) {
      const card = document.createElement('div');
      card.className = 'tile event-card';

      const pill = document.createElement('span');
      pill.className = ev.is_host ? 'pill private' : 'pill';
      pill.textContent = ev.is_host ? 'You are the host' : 'You are staff';

      const title = document.createElement('h3');
      title.textContent = ev.title;

      const when = document.createElement('div');
      when.className = 'when';
      when.textContent = new Date(ev.event_date).toLocaleString() + (ev.venue_name ? ' - ' + ev.venue_name : '');

      const host = document.createElement('div');
      host.className = 'when';
      host.textContent = 'Host: ' + ev.host_name;

      const tools = document.createElement('div');
      tools.className = 'tools';
      const go = document.createElement('a');
      go.className = 'btn btn-small';
      go.href = '/checkin.html?event=' + ev.id;
      go.textContent = 'Open check-in';
      tools.append(go);

      card.append(pill, title, when, host, tools);
      list.append(card);
    }
  } catch (err) {
    status.textContent = 'Could not reach the server.';
  }
}
load();