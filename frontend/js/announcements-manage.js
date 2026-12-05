const annEventId = new URLSearchParams(window.location.search).get('event');
const annBox = document.getElementById('ann-box');
const annList = document.getElementById('ann-list');
const annMessage = document.getElementById('ann-message');

async function loadAnnouncements() {
  if (!annEventId) return;
  try {
    const res = await fetch('/api/announcements/event/' + encodeURIComponent(annEventId));
    // not logged in, or not your event: the page above already tells the host
    if (!res.ok) return;

    const items = await res.json();
    annBox.hidden = false;
    annList.textContent = '';
    items.forEach((item) => {
      const box = document.createElement('div');
      box.className = 'extra-block';

      const when = document.createElement('strong');
      when.textContent = new Date(item.created_at).toLocaleString();

      const text = document.createElement('p');
      text.className = 'extra-text';
      text.textContent = item.message;

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'secondary';
      del.textContent = 'Delete';
      del.addEventListener('click', async () => {
        if (!confirm('Delete this announcement?')) return;
        try {
          const delRes = await fetch('/api/announcements/' + item.id, { method: 'DELETE' });
          const delData = await delRes.json();
          if (delRes.ok) {
            loadAnnouncements();
          } else {
            annMessage.textContent = delData.error;
          }
        } catch (err) {
          annMessage.textContent = 'Could not reach the server.';
        }
      });

      box.append(when, text, del);
      annList.append(box);
    });
  } catch (err) {
    annMessage.textContent = 'Could not reach the server.';
  }
}

// post a new announcement
document.getElementById('ann-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const res = await fetch('/api/announcements/event/' + encodeURIComponent(annEventId), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: document.getElementById('ann-text').value }),
    });
    const data = await res.json();
    if (!res.ok) {
      annMessage.textContent = data.error;
      return;
    }
    document.getElementById('ann-form').reset();
    annMessage.textContent = 'Announcement posted.';
    loadAnnouncements();
  } catch (err) {
    annMessage.textContent = 'Could not reach the server.';
  }
});

loadAnnouncements();