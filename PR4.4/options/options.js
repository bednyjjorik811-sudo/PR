import { getSettings, saveSettings } from '../utils/storage.js';

const form = document.querySelector('form');
const settings = await getSettings();
form.badgeColor.value = settings.badgeColor;
form.maxItems.value = settings.maxItems;
form.autoMarkRead.checked = settings.autoMarkRead;

form.addEventListener('submit', async event => {
  event.preventDefault();
  await saveSettings({
    badgeColor: form.badgeColor.value,
    maxItems: form.maxItems.valueAsNumber,
    autoMarkRead: form.autoMarkRead.checked,
  });
  form.querySelector('output').textContent = 'Настройки сохранены';
});
