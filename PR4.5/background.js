async function handleMessage(type, payload) {
  const key = 'note:' + payload.hostname;

  if (type === 'GET_DOMAIN_NOTE') {
    const data = await chrome.storage.local.get(key);
    return { ok: true, note: data[key]?.text || '' };
  }

  if (type === 'SAVE_DOMAIN_NOTE') {
    const text = payload.text.trim();
    if (text) {
      await chrome.storage.local.set({ [key]: { text, updatedAt: Date.now() } });
    } else {
      await chrome.storage.local.remove(key);
    }
    return { ok: true };
  }

  if (type === 'GET_ALL_NOTES') {
    const data = await chrome.storage.local.get(null);
    const notes = Object.keys(data)
      .filter(key => key.startsWith('note:'))
      .map(key => ({ hostname: key.slice(5), ...data[key] }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
    return { ok: true, notes };
  }
}

chrome.runtime.onMessage.addListener(({ type, payload = {} }, sender, sendResponse) => {
  handleMessage(type, payload).then(sendResponse).catch(() => sendResponse({ ok: false }));
  return true;
});
