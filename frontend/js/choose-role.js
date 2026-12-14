// Role page: three cards with a count each.
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

async function load() {
  try {
    const me = await fetch('/api/auth/me');
    if (me.status === 401) {
      window.location.href = '/login.html?next=' + encodeURIComponent('/choose-role.html');
      return;
    }
    const user = await me.json();
    document.getElementById('greeting').textContent = 'Welcome, ' + user.name + '. How do you want to use EvO?';

    const res = await fetch('/api/me/summary');
    const s = await res.json();
    if (!res.ok) return;
    document.getElementById('count-host').textContent = s.hosted ? plural(s.hosted, 'event', 'events') : 'No events yet';
    document.getElementById('count-guest').textContent = s.rsvps ? plural(s.rsvps, 'RSVP', 'RSVPs') : "No RSVPs yet";
    document.getElementById('count-staff').textContent = s.staff
      ? plural(s.staff, 'event', 'events') + ' to check in'
      : 'No events yet. Ask a host to add your email.';
  } catch (err) {
    document.getElementById('greeting').textContent = 'Could not reach the server.';
  }
}
load();