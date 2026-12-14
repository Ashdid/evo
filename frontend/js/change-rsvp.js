// Shared by the ticket page and My RSVPs: the QR image and the "change answer" form.
function setQr(img, qr) {
  img.hidden = !qr;
  if (qr) img.src = qr;
}

function qrImage(qr) {
  const img = document.createElement('img');
  img.alt = 'Your entry QR code';
  img.width = 200;
  img.height = 200;
  setQr(img, qr);
  return img;
}

function changeForm(current, url, onSaved) {
  const form = document.createElement('form');

  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Your answer');
  for (const [value, text] of [['yes', 'Yes'], ['no', 'No'], ['maybe', 'Maybe']]) {
    select.add(new Option(text, value));
  }
  select.value = current.status || 'yes';

  const plus = document.createElement('input');
  plus.type = 'number';
  plus.min = 0;
  plus.max = 5;
  plus.value = current.plus_one_count || 0;
  plus.setAttribute('aria-label', 'Plus-ones (0 to 5)');

  const button = document.createElement('button');
  button.type = 'submit';
  button.textContent = 'Change answer';
  const note = document.createElement('p');

  form.append(select, plus, button, note);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: select.value, plus_one_count: Number(plus.value) || 0 }),
      });
      const data = await res.json();
      note.textContent = res.ok ? 'Saved.' : data.error;
      if (res.ok) onSaved(data);
    } catch (err) {
      note.textContent = 'Could not reach the server.';
    }
  });
  return form;
}
