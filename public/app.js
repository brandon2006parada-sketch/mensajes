const messageList = document.getElementById('message-list');
const messageForm = document.getElementById('message-form');
const senderInput = document.getElementById('sender');
const textInput = document.getElementById('text');

async function loadMessages() {
  try {
    const response = await fetch('/messages');
    const messages = await response.json();
    renderMessages(messages);
  } catch (error) {
    console.error('Error cargando mensajes:', error);
  }
}

function renderMessages(messages) {
  messageList.innerHTML = '';
  messages.slice().reverse().forEach(message => {
    const item = document.createElement('li');
    item.className = 'message-item';
    item.innerHTML = `
      <strong>${escapeHtml(message.sender)}</strong>
      <div>${escapeHtml(message.text)}</div>
      <span class="message-time">${formatDate(message.createdAt)}</span>
    `;
    messageList.appendChild(item);
  });
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

messageForm.addEventListener('submit', async event => {
  event.preventDefault();

  const sender = senderInput.value.trim();
  const text = textInput.value.trim();

  if (!sender || !text) {
    return;
  }

  try {
    const response = await fetch('/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender, text })
    });

    if (!response.ok) {
      const body = await response.json();
      alert(body.error || 'No se pudo enviar el mensaje.');
      return;
    }

    senderInput.value = sender;
    textInput.value = '';
    await loadMessages();
  } catch (error) {
    console.error('Error enviando mensaje:', error);
  }
});

loadMessages();
