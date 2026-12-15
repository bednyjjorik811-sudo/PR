const defaults = { badgeColor: '#1f1f1f', maxItems: 50, autoMarkRead: true };

export async function getSettings() {
  const { settings } = await chrome.storage.sync.get({ settings: defaults });
  return settings;
}

export async function saveSettings(settings) {
  await chrome.storage.sync.set({ settings });
  const clips = await getClips();
  if (clips.length > settings.maxItems) {
    await chrome.storage.local.set({ clips: clips.slice(0, settings.maxItems) });
  }
}

export async function getClips() {
  const { clips } = await chrome.storage.local.get({ clips: [] });
  return clips;
}

export async function addClip({ type, text = '', title, url }) {
  if (!/^https?:\/\//.test(url)) return { added: false, reason: 'invalid' };
  const clips = await getClips();
  if (clips.some(clip => clip.url === url && clip.text === text)) {
    return { added: false, reason: 'duplicate' };
  }

  const { maxItems } = await getSettings();
  const clip = { id: crypto.randomUUID(), type, text, title, url, createdAt: Date.now(), read: false };
  await chrome.storage.local.set({ clips: [clip, ...clips].slice(0, maxItems) });
  return { added: true };
}

export async function removeClip(id) {
  const clips = await getClips();
  await chrome.storage.local.set({ clips: clips.filter(clip => clip.id !== id) });
}

export async function toggleClipRead(id) {
  const clips = await getClips();
  const clip = clips.find(item => item.id === id);
  if (clip) {
    clip.read = !clip.read;
    await chrome.storage.local.set({ clips });
  }
}

export async function clearReadClips() {
  const clips = await getClips();
  await chrome.storage.local.set({ clips: clips.filter(clip => !clip.read) });
}
