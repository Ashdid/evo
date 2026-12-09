// My Events page: lists the logged-in host's events with quick buttons.
const status = document.getElementById('status');
const list = document.getElementById('events');

function addLink(parent, text, href, ghost) {
  const a = document.createElement('a');
  a.className = 'btn btn-small' + (ghost ? ' ghost' : '');
  a.href = href;
  a.textContent = text;
  parent.append(a);
}

async function load() {
  try {
    const res = await fetch('/api/events/mine');
    if (res.status === 401) {
      window.location.href = '/login.html?next=' + encodeURIComponent('/my-events.html');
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
      p.textContent = 'Create your first event and share its link with your guests.';
      box.append(h, p);
      list.append(box);
      return;
    }
    for (const ev of events) {
      const card = document.createElement('div');
      card.className = 'tile event-card';

      const pill = document.createElement('span');
      pill.className = ev.is_private ? 'pill private' : 'pill';
      pill.textContent = ev.is_private ? 'Private' : 'Public';

      const title = document.createElement('h3');
      title.textContent = ev.title;

      const when = document.createElement('div');
      when.className = 'when';
      when.textContent = new Date(ev.event_date).toLocaleString();

      const tools = document.createElement('div');
      tools.className = 'tools';
      addLink(tools, 'Manage', '/manage-event.html?event=' + ev.id);
      addLink(tools, 'Dashboard', '/dashboard.html?event=' + ev.id, true);
      addLink(tools, 'Entry log', '/entry-log.html?event=' + ev.id, true);
      addLink(tools, 'Check-in', '/checkin.html?event=' + ev.id, true);
      addLink(tools, 'View page', '/e/' + ev.share_slug, true);

      card.append(pill, title, when, tools);
      list.append(card);
    }
  } catch (err) {
    status.textContent = 'Could not reach the server.';
  }
}
load();