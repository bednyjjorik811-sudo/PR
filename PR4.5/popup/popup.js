const panel = document.querySelector('section');
const toggle = document.querySelector('#toggle');
const notes = document.querySelector('#notes');
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
let hostname;

async function sendToTab(type, payload = {}) {
  try {
    const data = await chrome.tabs.sendMessage(tab.id, { type, payload });
    hostname = data.hostname;
    panel.hidden = false;
    panel.querySelector('strong').textContent = data.title || hostname;
    document.querySelector('#stats').textContent = [
      data.hostname,
      `Слов: ${data.wordCount}`,
      `Время чтения: ${data.readingTimeMin} мин`,
      `Заголовков: ${data.headingsCount}`,
      `Ссылок: ${data.linksCount}, внешних: ${data.externalLinksCount}`,
      `Изображений без alt: ${data.imagesWithoutAlt}`,
    ].join('\n');
    toggle.textContent = data.visible ? 'Скрыть виджет' : 'Показать виджет';
    document.querySelector('#headings').checked = data.headings;
    document.querySelector('#images').checked = data.images;
  } catch {
    panel.hidden = true;
    document.querySelector('#message').textContent = 'На этой странице инспектор недоступен';
  }
}

toggle.addEventListener('click', () => sendToTab('TOGGLE_WIDGET'));
for (const input of document.querySelectorAll('input')) {
  input.addEventListener('change', () => {
    sendToTab('SET_HIGHLIGHT', { key: input.id, enabled: input.checked });
  });
}

async function loadNotes() {
  const result = await chrome.runtime.sendMessage({ type: 'GET_ALL_NOTES' });
  notes.replaceChildren();
  if (!result.ok) {
    notes.textContent = 'Не удалось загрузить заметки';
    return;
  }
  if (!result.notes.length) notes.textContent = 'Нет заметок';

  for (const note of result.notes) {
    const item = document.createElement('article');
    const link = document.createElement('a');
    link.textContent = note.hostname;
    link.href = 'https://' + note.hostname;
    link.target = '_blank';
    const text = document.createElement('p');
    text.textContent = note.text;
    const remove = document.createElement('button');
    remove.textContent = 'Удалить';
    remove.addEventListener('click', async () => {
      const payload = { hostname: note.hostname, text: '' };
      const response = await chrome.runtime.sendMessage({ type: 'SAVE_DOMAIN_NOTE', payload });
      if (!response.ok) return;
      if (hostname === note.hostname) await sendToTab('SYNC_NOTE', payload);
      await loadNotes();
    });
    item.append(remove, link, text);
    notes.append(item);
  }
}

sendToTab('GET_STATS');
loadNotes();
