const message = document.getElementById('message');

// read the event id from the address, e.g. dashboard.html?event=5
const eventId = new URLSearchParams(window.location.search).get('event');

async function loadDashboard() {
  if (!eventId) {
    message.textContent = 'This link is missing the event id.';
    return;
  }

  try {
    const response = await fetch('/api/rsvp/event/' + encodeURIComponent(eventId) + '/dashboard');
    const data = await response.json();

    if (!response.ok) {
      // 401 means nobody is logged in: go to login and come back here afterwards
      if (response.status === 401) {
        const next = window.location.pathname + window.location.search;
        window.location.replace('/login.html?next=' + encodeURIComponent(next));
        return;
      }
      message.textContent = data.error;
      return;
    }

    document.getElementById('yes').textContent = data.yes;
    document.getElementById('no').textContent = data.no;
    document.getElementById('maybe').textContent = data.maybe;
    document.getElementById('headcount').textContent = data.headcount;
    document.getElementById('arrived').textContent = data.arrived;
    document.getElementById('rsvped').textContent = data.rsvped;
    document.getElementById('counts').hidden = false;
    document.getElementById('manage-link').href = '/manage-event.html?event=' + encodeURIComponent(eventId);
    document.getElementById('nav-links').hidden = false;

    
    // VIP guests: one line each (textContent keeps it safe)
    const vipList = document.getElementById('vip-list');
    vipList.textContent = '';
    data.vip_guests.forEach((guest) => {
      const item = document.createElement('li');
      const parts = [guest.name || 'Guest', guest.vip_title, guest.table_number ? 'Table ' + guest.table_number : null, guest.vip_notes];
      item.textContent = parts.filter(Boolean).join(' | ');
      vipList.append(item);
    });
    document.getElementById('vip-heading').hidden = data.vip_guests.length === 0;
  } catch (err) {
    message.textContent = 'Could not reach the server. Is it running?';
  }
}

loadDashboard();