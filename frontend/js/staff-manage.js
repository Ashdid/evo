// Manage page: add and remove check-in staff (by email) for this event.
const staffEventId = new URLSearchParams(window.location.search).get('event');
const staffBox = document.getElementById('staff-box');
const staffList = document.getElementById('staff-list');
const staffMessage = document.getElementById('staff-message');

async function loadStaff() {
  if (!staffEventId) return;
  try {
    const res = await fetch('/api/events/' + encodeURIComponent(staffEventId) + '/staff');
    // not logged in, or not your event: the page above already tells the host
    if (!res.ok) return;

    const items = await res.json();
    staffBox.hidden = false;
    staffList.textContent = '';

    if (items.length === 0) {
      const none = document.createElement('p');
      none.className = 'hint';
      none.textContent = 'No staff added yet.';
      staffList.append(none);
      return;
    }

    items.forEach((item) => {
      const box = document.createElement('div');
      box.className = 'extra-block';

      const email = document.createElement('strong');
      email.textContent = item.email;

      const state = document.createElement('p');
      state.className = 'extra-text';
      state.textContent = item.name
        ? 'Account: ' + item.name
        : 'No account yet. This person can register with this email.';

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'secondary';
      remove.textContent = 'Remove';
      remove.addEventListener('click', async () => {
        if (!confirm('Remove ' + item.email + ' from the check-in staff of this event?')) return;
        try {
          const delRes = await fetch('/api/events/' + encodeURIComponent(staffEventId) + '/staff/' + item.id, { method: 'DELETE' });
          const delData = await delRes.json();
          if (delRes.ok) {
            staffMessage.textContent = 'Removed.';
            loadStaff();
          } else {
            staffMessage.textContent = delData.error;
          }
        } catch (err) {
          staffMessage.textContent = 'Could not reach the server.';
        }
      });

      box.append(email, state, remove);
      staffList.append(box);
    });
  } catch (err) {
    staffMessage.textContent = 'Could not reach the server.';
  }
}

// add a staff email
document.getElementById('staff-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  staffMessage.textContent = '';
  const input = document.getElementById('staff-email');
  try {
    const res = await fetch('/api/events/' + encodeURIComponent(staffEventId) + '/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: input.value.trim() }),
    });
    const data = await res.json();
    if (res.ok) {
      input.value = '';
      staffMessage.textContent = 'Added.';
      loadStaff();
    } else {
      staffMessage.textContent = data.error;
    }
  } catch (err) {
    staffMessage.textContent = 'Could not reach the server.';
  }
});

loadStaff();