// Guest area: the events I RSVP'd to.
const status = document.getElementById('status');
const list = document.getElementById('events');
const ANSWER = { yes: 'Yes', no: 'No', maybe: 'Maybe' };

async function load() {
  try {
    const res = await fetch('/api/me/rsvps');
    if (res.status === 401) {
      window.location.href = '/login.html?next=' + encodeURIComponent('/my-rsvps.html');
      return;
    }
    const items = await res.json();
    if (!res.ok) {
      status.textContent = items.error || 'Could not load your RSVPs';
      return;
    }
    if (items.length === 0) {
      const box = document.createElement('div');
      box.className = 'tile empty';
      box.style.gridColumn = '1 / -1';
      const h = document.createElement('h3');
      h.textContent = 'No events you have RSVP\'d';
      const p = document.createElement('p');
      p.textContent = 'Open an event link from a host and RSVP. It will show up here.';
      box.append(h, p);
      list.append(box);
      return;
    }
    for (const it of items) {
      const card = document.createElement('div');
      card.className = 'tile event-card';

      const pill = document.createElement('span');
      pill.className = it.status === 'yes' ? 'pill' : 'pill private';
      const plus = it.plus_one_count > 0 ? ' (+' + it.plus_one_count + ')' : '';
      pill.textContent = it.status ? 'Your answer: ' + ANSWER[it.status] + plus : 'No answer yet';

      const title = document.createElement('h3');
      title.textContent = it.title;

      const when = document.createElement('div');
      when.className = 'when';
      when.textContent = new Date(it.event_date).toLocaleString() + (it.venue_name ? ' - ' + it.venue_name : '');

      const tools = document.createElement('div');
      tools.className = 'tools';
      const go = document.createElement('a');
      go.className = 'btn btn-small ghost';
      go.href = '/e/' + it.share_slug;
      go.textContent = 'View event page';
      tools.append(go);

      card.append(pill, title, when);
      const img = qrImage(it.qr);
      const form = changeForm(it, '/api/me/rsvps/' + it.guest_id, (data) => {
        const extra = data.plus_one_count > 0 ? ' (+' + data.plus_one_count + ')' : '';
        pill.textContent = 'Your answer: ' + ANSWER[data.status] + extra;
        pill.className = data.status === 'yes' ? 'pill' : 'pill private';
        setQr(img, data.qr);
      });
      card.append(img, form, tools);
      list.append(card);
    }
  } catch (err) {
    status.textContent = 'Could not reach the server.';
  }
}
load();