import { addClip, getClips, getSettings } from './utils/storage.js';

async function updateBadge() {
  const clips = await getClips();
  const { badgeColor } = await getSettings();
  const count = clips.filter(clip => !clip.read).length;
  await chrome.action.setBadgeBackgroundColor({ color: badgeColor });
  await chrome.action.setBadgeText({ text: count > 99 ? '99+' : String(count || '') });
}

async function flash(added) {
  await chrome.action.setBadgeBackgroundColor({ color: added ? '#21834a' : '#985500' });
  await chrome.action.setBadgeText({ text: added ? 'OK' : 'DUP' });
  setTimeout(updateBadge, 800);
}

async function save(tab, text = '') {
  if (!tab) return;
  const result = await addClip({
    type: text ? 'quote' : 'page',
    title: tab.title,
    url: tab.url,
    text,
  });
  if (result.reason === 'duplicate') await flash(false);
}

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: 'save-selection',
    title: 'Сохранить цитату в Web Clipper',
    contexts: ['selection'],
  });
  chrome.contextMenus.create({
    id: 'save-page',
    title: 'Сохранить страницу в Web Clipper',
    contexts: ['page'],
  });
  await updateBadge();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'save-selection') save(tab, info.selectionText);
  if (info.menuItemId === 'save-page') save(tab);
});

chrome.commands.onCommand.addListener(async command => {
  if (command !== 'save-current-tab') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await save(tab);
});

chrome.runtime.onStartup.addListener(updateBadge);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.clips) {
    const { oldValue = [], newValue = [] } = changes.clips;
    if (newValue.length && !oldValue.some(clip => clip.id === newValue[0].id)) {
      return flash(true);
    }
    return updateBadge();
  }
  if (area === 'sync' && changes.settings) updateBadge();
});
