// the address is like /e/5cf90320, so the slug is the 3rd piece
const slug = window.location.pathname.split('/')[2];
const inviteCode = new URLSearchParams(window.location.search).get('invite_code');

// venue lines: [field from the server, id on the page]
const venueFields = [
  ['venue_name', 'venue-name'],
  ['address', 'venue-address'],
  ['directions', 'venue-directions'],
  ['wifi_info', 'venue-wifi'],
];

// countdown to the event start, updated every second
function startCountdown(start) {
  const el = document.getElementById('countdown');
  if (isNaN(start.getTime())) return;

  function tick() {
    const diff = start.getTime() - Date.now();
    if (diff <= 0) {
      el.textContent = 'This event has started.';
      return false;
    }
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    el.textContent = 'Starts in ' + days + 'd ' + hours + 'h ' + minutes + 'm ' + seconds + 's';
    return true;
  }

  if (tick()) {
    const timer = setInterval(() => {
      if (!tick()) clearInterval(timer);
    }, 1000);
  }
}

async function loadEvent() {
  try {
    const url = '/api/events/' + slug + (inviteCode ? '?invite_code=' + encodeURIComponent(inviteCode) : '');
    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 403) {
        // private event: ask for the invite code
        document.getElementById('title').textContent = 'This event is private';
        document.getElementById('error').textContent = inviteCode
          ? 'That invite code is not correct. Try again.'
          : 'Enter your invite code to open it.';
        document.getElementById('invite-form').hidden = false;
      } else {
        document.getElementById('title').textContent = 'Oops';
        document.getElementById('error').textContent = data.error;
      }
      return;
    }

    document.getElementById('title').textContent = data.title;
    document.getElementById('date').textContent = new Date(data.event_date).toLocaleString();

    document.getElementById('description').textContent = data.description || '';

        startCountdown(new Date(data.event_date));

    // venue info: show a line only when the host filled it in
    let hasVenue = false;
    venueFields.forEach(([field, id]) => {
      if (data[field]) {
        document.getElementById(id).textContent = data[field];
        document.getElementById(id + '-line').hidden = false;
        hasVenue = true;
      }
    });
    document.getElementById('venue-box').hidden = !hasVenue;
        // extras: custom info and FAQ blocks the host turned on
    const extrasPublic = document.getElementById('extras-public');
    extrasPublic.textContent = '';
    (data.extras || []).forEach((block) => {
      const item = document.createElement('div');
      item.className = 'extra-block';

      const heading = document.createElement('strong');
      heading.textContent = block.block_type === 'faq' ? 'Q: ' + block.title : block.title;

      const text = document.createElement('p');
      text.className = 'extra-text';
      text.textContent = block.block_type === 'faq' ? 'A: ' + block.content : block.content;

      item.append(heading, text);
      extrasPublic.append(item);
    });
    document.getElementById('extras-public-box').hidden = !(data.extras && data.extras.length > 0);

        // announcements from the host, newest first
    const annPublic = document.getElementById('announcements-public');
    annPublic.textContent = '';
    (data.announcements || []).forEach((item) => {
      const box = document.createElement('div');
      box.className = 'extra-block';

      const when = document.createElement('strong');
      when.textContent = new Date(item.created_at).toLocaleString();

      const text = document.createElement('p');
      text.className = 'extra-text';
      text.textContent = item.message;

      box.append(when, text);
      annPublic.append(box);
    });
    document.getElementById('announcements-box').hidden = !(data.announcements && data.announcements.length > 0);
    

    if (data.is_host) {
      // the host does not RSVP: show a note with a link to the manage page instead of the form
      document.getElementById('host-note').hidden = false;
      document.getElementById('host-manage-link').href = '/manage-event.html?event=' + data.id;
    } else {
      // the RSVP form is at the bottom of the page
      document.getElementById('rsvp-box').hidden = false;
      fillFromLogin();
    }
  } catch (err) {
    document.getElementById('error').textContent = 'Could not reach the server.';
  }
}

// a logged-in person gets their own name and email filled in (the email cannot be changed);
// a person who is not logged in sees empty boxes
async function fillFromLogin() {
  try {
    const res = await fetch('/api/auth/me');
    if (!res.ok) return;
    const me = await res.json();
    document.getElementById('rsvp-name').value = me.name;
    const emailBox = document.getElementById('rsvp-email');
    emailBox.value = me.email;
    emailBox.readOnly = true;
    document.getElementById('rsvp-hint').hidden = false;
  } catch (err) {
    // not logged in or server problem: leave the boxes empty
  }
}

// when the guest types a code, reload the page with the code in the address
document.getElementById('invite-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = document.getElementById('invite-input').value.trim();
  window.location.href = '/e/' + slug + '?invite_code=' + encodeURIComponent(code);
});

// this browser remembers the ticket code of a quick RSVP
const ticketKey = 'evo_ticket_' + slug;
function savedTicket() {
  try { return localStorage.getItem(ticketKey); } catch (e) { return null; }
}
function showTicketLink(code, text) {
  const link = document.getElementById('ticket-link');
  link.href = '/ticket.html?code=' + encodeURIComponent(code);
  link.textContent = text;
  document.getElementById('ticket-line').hidden = false;
}
if (savedTicket()) showTicketLink(savedTicket(), "You already RSVP'd. View your ticket.");

// send the RSVP: name + email, changes go through the ticket page or login
const rsvpForm = document.getElementById('rsvp-form');
rsvpForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const rsvpMessage = document.getElementById('rsvp-message');
  const qrBox = document.getElementById('qr-box');
  const qrImage = document.getElementById('qr-image');
  qrBox.hidden = true; // hide the old QR while we send the new answer

  const body = {
    name: document.getElementById('rsvp-name').value,
    email: document.getElementById('rsvp-email').value,
    status: rsvpForm.elements['rsvp-status'].value,
    plus_one_count: Number(document.getElementById('rsvp-plus-ones').value) || 0,
  };
  // a private event was already opened with its code, so the same code goes with the RSVP
  if (inviteCode) {
    body.invite_code = inviteCode;
  }

  try {
    const res = await fetch('/api/rsvp/' + encodeURIComponent(slug), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    if (!res.ok) {
      rsvpMessage.textContent = data.error;
      return;
    }
    rsvpMessage.textContent = data.updated
      ? 'Your answer was updated: ' + data.status + '.'
      : 'Thank you! Your RSVP (' + data.status + ') was saved.';

// a "yes" brings a QR, no or maybe does not
    if (data.ticket) {
      try { localStorage.setItem(ticketKey, data.ticket); } catch (e) { /* private mode */ }
    }
    if (data.status === 'yes') {
      // the QR lives on the ticket page; a logged-in guest has no secret link, so My RSVPs is their ticket page
      rsvpMessage.textContent += ' Taking you to your ticket...';
      const target = data.ticket ? '/ticket.html?code=' + encodeURIComponent(data.ticket) : '/my-rsvps.html';
      setTimeout(() => { window.location.href = target; }, 700);
      return;
    }
    if (data.ticket) {
      showTicketLink(data.ticket, 'Your ticket page. Save this link: it lets you change your answer.');
    }
  } catch (err) {
    rsvpMessage.textContent = 'Could not reach the server.';
  }
});

loadEvent();