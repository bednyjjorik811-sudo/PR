import { getAllTasks, getOutbox, saveChange } from './db.js';
import { syncOutbox } from './sync.js';

const form = document.querySelector('form');
const list = document.querySelector('#tasks');
const template = document.querySelector('template');
const network = document.querySelector('#network');
const journal = document.querySelector('#log');
const priorities = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };

function log(message) {
  const line = document.createElement('div');
  line.textContent = new Date().toLocaleTimeString('ru-RU') + ' ' + message;
  journal.prepend(line);
  if (journal.children.length > 6) journal.lastChild.remove();
}

function updateNetwork() {
  network.textContent = navigator.onLine ? 'Онлайн' : 'Офлайн';
  network.classList.toggle('offline', !navigator.onLine);
}

async function render() {
  const [tasks, queue] = await Promise.all([getAllTasks(), getOutbox()]);
  document.querySelector('#count').textContent = queue.length;
  list.replaceChildren();

  for (const task of tasks.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))) {
    const item = template.content.firstElementChild.cloneNode(true);
    item.querySelector('label span').textContent = task.title;
    item.querySelector('small').textContent = priorities[task.priority];
    const pending = task.syncStatus === 'pending';
    const status = item.querySelector('.status');
    status.textContent = pending ? 'Ожидает отправки' : 'Синхронизировано';
    status.classList.toggle('pending', pending);

    const checkbox = item.querySelector('input');
    checkbox.checked = task.done;
    checkbox.onchange = () => change('UPDATE', { ...task, done: checkbox.checked });
    item.querySelector('button').onclick = () => change('DELETE', task);
    list.append(item);
  }

  if (!tasks.length) list.textContent = 'Нет задач';
}

function sync() {
  if (navigator.onLine) syncOutbox(render, log);
  else log('Нет подключения к сети');
}

async function change(type, task) {
  task.updatedAt = new Date().toISOString();
  await saveChange(type, task);
  await render();
  log(`Операция ${type} добавлена в очередь`);
  if (navigator.onLine) sync();
}

form.onsubmit = event => {
  event.preventDefault();
  const title = form.elements.title.value.trim();
  if (!title) return;
  change('CREATE', { id: crypto.randomUUID(), title, priority: form.priority.value, done: false });
  form.reset();
};

document.querySelector('#sync').onclick = sync;
window.addEventListener('offline', () => {
  updateNetwork();
  log('Соединение потеряно');
});
window.addEventListener('online', () => {
  updateNetwork();
  log('Сеть восстановлена');
  sync();
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
updateNetwork();
await render();
sync();
