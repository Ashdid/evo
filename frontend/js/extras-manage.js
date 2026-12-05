const extraEventId = new URLSearchParams(window.location.search).get('event');
const extrasBox = document.getElementById('extras-box');
const extrasList = document.getElementById('extras-list');
const extrasMessage = document.getElementById('extras-message');

const TYPE_LABELS = { custom_info: 'Custom info', faq: 'FAQ' };

async function loadExtras() {
  if (!extraEventId) return;
  try {
    const res = await fetch('/api/extras/event/' + encodeURIComponent(extraEventId));
    // not logged in, or not your event: the page above already tells the host
    if (!res.ok) return;

    const blocks = await res.json();
    extrasBox.hidden = false;
    extrasList.textContent = '';
    blocks.forEach(renderBlock);
  } catch (err) {
    extrasMessage.textContent = 'Could not reach the server.';
  }
}

// one block: editable title and content, an on/off box, Save and Delete
function renderBlock(block) {
  const box = document.createElement('div');
  box.className = 'extra-block';

  const label = document.createElement('strong');
  label.textContent = TYPE_LABELS[block.block_type];

  const title = document.createElement('input');
  title.type = 'text';
  title.maxLength = 150;
  title.value = block.title || '';

  const content = document.createElement('textarea');
  content.value = block.content || '';

  const enabledLabel = document.createElement('label');
  enabledLabel.className = 'check';
  const enabled = document.createElement('input');
  enabled.type = 'checkbox';
  enabled.checked = !!block.is_enabled;
  enabledLabel.append(enabled, ' Show on the event page');

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.textContent = 'Save';
  saveBtn.addEventListener('click', async () => {
    try {
      const res = await fetch('/api/extras/' + block.id, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.value.trim(),
          content: content.value.trim(),
          is_enabled: enabled.checked,
        }),
      });
      const data = await res.json();
      extrasMessage.textContent = res.ok ? 'Block saved.' : data.error;
    } catch (err) {
      extrasMessage.textContent = 'Could not reach the server.';
    }
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'secondary';
  deleteBtn.textContent = 'Delete';
  deleteBtn.addEventListener('click', async () => {
    if (!confirm('Delete this block?')) return;
    try {
      const res = await fetch('/api/extras/' + block.id, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        loadExtras();
      } else {
        extrasMessage.textContent = data.error;
      }
    } catch (err) {
      extrasMessage.textContent = 'Could not reach the server.';
    }
  });

  box.append(label, title, content, enabledLabel, saveBtn, deleteBtn);
  extrasList.append(box);
}

// add a new block
document.getElementById('extras-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const res = await fetch('/api/extras/event/' + encodeURIComponent(extraEventId), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        block_type: document.getElementById('extra-type').value,
        title: document.getElementById('extra-title').value,
        content: document.getElementById('extra-content').value,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      extrasMessage.textContent = data.error;
      return;
    }
    document.getElementById('extras-form').reset();
    extrasMessage.textContent = 'Block added.';
    loadExtras();
  } catch (err) {
    extrasMessage.textContent = 'Could not reach the server.';
  }
});

loadExtras();