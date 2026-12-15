const network = document.querySelector('#network');
const worker = document.querySelector('#worker');
const install = document.querySelector('#install');
const refresh = document.querySelector('#refresh');
let installPrompt;

function updateNetwork() {
  network.textContent = navigator.onLine ? 'Вы онлайн' : 'Вы офлайн';
  network.classList.toggle('offline', !navigator.onLine);
}

updateNetwork();
window.addEventListener('online', updateNetwork);
window.addEventListener('offline', updateNetwork);

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  install.hidden = false;
});

install.addEventListener('click', async () => {
  await installPrompt.prompt();
  installPrompt = null;
  install.hidden = true;
});

window.addEventListener('appinstalled', () => {
  install.hidden = true;
});

async function loadData(type) {
  const section = document.querySelector('#' + type);
  const time = section.querySelector('small');
  const list = section.querySelector('div, ul');

  try {
    const response = await fetch('/api/' + type);
    if (!response.ok) throw new Error();
    const data = await response.json();
    const date = new Date(data.serverTime || data.updatedAt);
    time.textContent = 'Ответ сервера: ' + date.toLocaleString('ru-RU');
    list.replaceChildren();

    for (const item of data.items) {
      if (type === 'news') {
        const article = document.createElement('article');
        const title = document.createElement('strong');
        const category = document.createElement('small');
        const summary = document.createElement('p');
        title.textContent = item.title;
        category.textContent = item.category;
        summary.textContent = item.summary;
        article.append(title, category, summary);
        list.append(article);
      } else {
        const li = document.createElement('li');
        li.textContent = item;
        list.append(li);
      }
    }
  } catch {
    time.textContent = 'Данные недоступны';
  }
}

async function updateData() {
  refresh.disabled = true;
  await Promise.all([loadData('news'), loadData('tips')]);
  refresh.disabled = false;
}

async function start() {
  refresh.disabled = true;
  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise(resolve => {
          navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true });
        });
      }
      worker.textContent = 'Service Worker активен';
    } catch {
      worker.textContent = 'Ошибка регистрации Service Worker';
    }
  } else {
    worker.textContent = 'Service Worker не поддерживается';
  }
  await updateData();
}

refresh.addEventListener('click', updateData);
start();
