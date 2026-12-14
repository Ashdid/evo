// Ticket page: the secret code in the address is the guest's key.
const code = new URLSearchParams(window.location.search).get('code') || '';
const url = '/api/rsvp/ticket/' + encodeURIComponent(code);
const message = document.getElementById('message');

async function load() {
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok) {
      message.textContent = data.error;
      return;
    }
    document.getElementById('title').textContent = data.title;
    document.getElementById('details').textContent = data.name + ' - ' +
      new Date(data.event_date).toLocaleString() + (data.venue_name ? ' - ' + data.venue_name : '');
    if (data.used) message.textContent = 'This QR code was already used at the entrance.';

    const img = qrImage(data.qr);
    const page = document.createElement('a');
    page.href = '/e/' + data.share_slug;
    page.textContent = 'View event page';
    // private events will still ask for the invite code on the event page
    document.getElementById('ticket').append(img, changeForm(data, url, (saved) => setQr(img, saved.qr)), page);
  } catch (err) {
    message.textContent = 'Could not reach the server.';
  }
}
load();
