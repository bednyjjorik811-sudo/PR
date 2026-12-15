import { getClips, addClip, removeClip, toggleClipRead, clearReadClips, getSettings } from '../utils/storage.js';

const list = document.querySelector('#list');
const search = document.querySelector('input');
const filter = document.querySelector('select');
const message = document.querySelector('#message');
const template = document.querySelector('template');

async function render() {
  const clips = await getClips();
  const query = search.value.trim().toLowerCase();
  list.replaceChildren();

  for (const clip of clips) {
    if (filter.value === 'unread' && clip.read) continue;
    if (filter.value === 'quote' && clip.type !== 'quote') continue;
    if (![clip.title, clip.text, clip.url].some(value => value.toLowerCase().includes(query))) continue;

    const item = template.content.firstElementChild.cloneNode(true);
    item.dataset.id = clip.id;
    item.classList.toggle('read', clip.read);
    item.querySelector('span').textContent = clip.type === 'quote' ? 'Цитата' : 'Страница';
    const date = new Date(clip.createdAt).toLocaleDateString('ru-RU');
    item.querySelector('small').textContent = new URL(clip.url).hostname + ' · ' + date;
    const link = item.querySelector('a');
    link.href = clip.url;
    link.textContent = clip.text || clip.title || clip.url;
    item.querySelector('[data-action="read"]').textContent = clip.read ? 'Прочитано' : 'Не прочитано';
    list.append(item);
  }

  if (!list.children.length) list.textContent = 'Нет записей';
}

document.querySelector('#save').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const result = await addClip({ type: 'page', title: tab.title, url: tab.url });
  if (result.added) message.textContent = 'Страница сохранена';
  else if (result.reason === 'duplicate') message.textContent = 'Страница уже сохранена';
  else message.textContent = 'Системную страницу сохранить нельзя';
});

list.addEventListener('click', async event => {
  const target = event.target.closest('button, a');
  if (!target) return;
  event.preventDefault();
  const id = target.closest('article').dataset.id;
  const clip = (await getClips()).find(item => item.id === id);
  if (!clip) return;

  if (target.tagName === 'A') {
    const { autoMarkRead } = await getSettings();
    if (autoMarkRead && !clip.read) await toggleClipRead(id);
    await chrome.tabs.create({ url: clip.url });
  }
  if (target.dataset.action === 'read') await toggleClipRead(id);
  if (target.dataset.action === 'remove') await removeClip(id);
  if (target.dataset.action === 'copy') {
    await navigator.clipboard.writeText(clip.text || clip.url);
    message.textContent = 'Скопировано';
  }
});

document.querySelector('#clear').addEventListener('click', clearReadClips);
document.querySelector('#options').addEventListener('click', event => {
  event.preventDefault();
  chrome.runtime.openOptionsPage();
});

document.querySelector('#export').addEventListener('click', async () => {
  const clips = await getClips();
  const blob = new Blob([JSON.stringify(clips, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'web-clipper-export.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

search.addEventListener('input', render);
filter.addEventListener('change', render);
chrome.storage.onChanged.addListener(changes => {
  if (changes.clips) render();
});
render();
