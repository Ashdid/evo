const message = document.getElementById('message');

// read the event id from the address, e.g. dashboard.html?event=5
const eventId = new URLSearchParams(window.location.search).get('event');

// the guest that is being edited in the VIP form (null = none)
let editingGuestId = null;

// 401 means nobody is logged in: go to login and come back here afterwards
function goToLogin() {
  const next = window.location.pathname + window.location.search;
  window.location.replace('/login.html?next=' + encodeURIComponent(next));
}

async function loadDashboard() {
  if (!eventId) {
    message.textContent = 'This link is missing the event id.';
    return;
  }

  try {
    const response = await fetch('/api/rsvp/event/' + encodeURIComponent(eventId) + '/dashboard');
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        goToLogin();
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

    // the host is allowed here, so show the guest list too
    document.getElementById('guest-section').hidden = false;
    document.getElementById('export-link').href = '/api/rsvp/event/' + encodeURIComponent(eventId) + '/export.csv';
    loadGuests();
  } catch (err) {
    message.textContent = 'Could not reach the server. Is it running?';
  }
}

// guest list, with the search box and the answer filter
async function loadGuests() {
  const guestMessage = document.getElementById('guest-message');
  const table = document.getElementById('guest-table');
  const body = document.getElementById('guest-body');

  const params = new URLSearchParams();
  const status = document.getElementById('status-filter').value;
  const search = document.getElementById('search-input').value.trim();
  if (status) params.set('status', status);
  if (search) params.set('search', search);

  try {
    const response = await fetch('/api/rsvp/event/' + encodeURIComponent(eventId) + '/guests?' + params.toString());
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        goToLogin();
        return;
      }
      guestMessage.textContent = data.error;
      table.hidden = true;
      return;
    }

    body.textContent = '';
    data.guests.forEach((guest) => {
      const row = document.createElement('tr');
      const cells = [
        guest.name || '',
        guest.email || '',
        guest.status,
        String(guest.plus_one_count),
        guest.is_vip ? 'VIP' : '',
      ];
      cells.forEach((text) => {
        const cell = document.createElement('td');
        cell.textContent = text;
        row.append(cell);
      });

      const actionCell = document.createElement('td');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Edit VIP';
      button.addEventListener('click', () => openVipForm(guest));
      actionCell.append(button);
      row.append(actionCell);

      body.append(row);
    });

    table.hidden = data.guests.length === 0;
    guestMessage.textContent = data.guests.length === 0 ? 'No guests found.' : '';
  } catch (err) {
    guestMessage.textContent = 'Could not reach the server. Is it running?';
  }
}

// show the VIP form filled with this guest's current details
function openVipForm(guest) {
  editingGuestId = guest.id;
  document.getElementById('vip-form-title').textContent = 'VIP details for ' + (guest.name || 'this guest');
  document.getElementById('vip-check').checked = Boolean(guest.is_vip);
  document.getElementById('vip-title').value = guest.vip_title || '';
  document.getElementById('vip-table').value = guest.table_number || '';
  document.getElementById('vip-notes').value = guest.vip_notes || '';
  document.getElementById('vip-message').textContent = '';
  document.getElementById('vip-form').hidden = false;
}

function closeVipForm() {
  editingGuestId = null;
  document.getElementById('vip-form').hidden = true;
}

document.getElementById('filter-form').addEventListener('submit', (e) => {
  e.preventDefault();
  loadGuests();
});
document.getElementById('status-filter').addEventListener('change', loadGuests);
document.getElementById('vip-cancel').addEventListener('click', closeVipForm);

// save the VIP details of the guest being edited
document.getElementById('vip-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const vipMessage = document.getElementById('vip-message');
  if (editingGuestId === null) return;

  const body = {
    is_vip: document.getElementById('vip-check').checked,
    vip_title: document.getElementById('vip-title').value,
    table_number: document.getElementById('vip-table').value,
    vip_notes: document.getElementById('vip-notes').value,
  };

  try {
    const response = await fetch(
      '/api/rsvp/event/' + encodeURIComponent(eventId) + '/guests/' + encodeURIComponent(editingGuestId) + '/vip',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        goToLogin();
        return;
      }
      vipMessage.textContent = data.error;
      return;
    }

    vipMessage.textContent = 'VIP details saved.';
    closeVipForm();
    loadDashboard(); // refresh the numbers, the VIP list and the guest list
  } catch (err) {
    vipMessage.textContent = 'Could not reach the server. Is it running?';
  }
});

loadDashboard();