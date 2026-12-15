function collectPageStats() {
  const text = document.body.innerText.trim();
  const wordCount = text ? text.split(/\s+/).length : 0;
  const links = [...document.querySelectorAll('a[href]')];

  return {
    title: document.title,
    hostname: location.hostname,
    wordCount,
    readingTimeMin: Math.max(1, Math.ceil(wordCount / 200)),
    headingsCount: document.querySelectorAll('h1, h2, h3').length,
    linksCount: links.length,
    externalLinksCount: links.filter(link => link.hostname && link.hostname !== location.hostname).length,
    imagesWithoutAlt: [...document.images].filter(img => !img.alt.trim()).length,
  };
}

function mountWidget() {
  if (document.getElementById('page-lens-host')) return;

  const host = document.createElement('div');
  host.id = 'page-lens-host';
  document.documentElement.append(host);
  const shadow = host.attachShadow({ mode: 'open' });

  function add(parent, tag, text = '') {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
  }

  add(shadow, 'style', `
    :host {
      all: initial;
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 2147483647;
      font: 14px/1.45 Arial, sans-serif;
      color: #222;
      color-scheme: light;
    }
    :host([hidden]) { display: none !important; }
    section {
      padding: 12px;
      background: white;
      border: 1px solid #ccc;
      border-radius: 8px;
      box-shadow: 0 3px 16px #0002;
      max-height: 85vh;
      overflow: auto;
    }
    header, footer { display: flex; align-items: center; gap: 12px; }
    header { justify-content: space-between; font-size: 16px; }
    main { width: min(270px, 75vw); }
    p { white-space: pre-line; margin: 10px 0; }
    label { display: block; margin-top: 8px; overflow-wrap: anywhere; }
    button { font: 13px Arial; padding: 4px 8px; cursor: pointer; }
    textarea { box-sizing: border-box; width: 100%; margin: 5px 0; padding: 5px; resize: vertical; font: inherit; }
  `);

  const panel = add(shadow, 'section');
  const header = add(panel, 'header');
  add(header, 'strong', 'Page Lens');
  const toggle = add(header, 'button', 'Свернуть');
  const main = add(panel, 'main');
  const stats = add(main, 'p');
  const refresh = add(main, 'button', 'Обновить');

  toggle.addEventListener('click', () => {
    main.hidden = !main.hidden;
    toggle.textContent = main.hidden ? 'Развернуть' : 'Свернуть';
  });

  function updateStats() {
    const data = collectPageStats();
    stats.textContent = [
      `Слов: ${data.wordCount}`,
      `Время чтения: ${data.readingTimeMin} мин`,
      `Заголовков: ${data.headingsCount}`,
      `Ссылок: ${data.linksCount}, внешних: ${data.externalLinksCount}`,
      `Изображений без alt: ${data.imagesWithoutAlt}`,
    ].join('\n');
    return data;
  }

  updateStats();
  refresh.addEventListener('click', updateStats);

  const highlights = new CSSStyleSheet();
  highlights.replaceSync(`
    .page-lens-headings :is(h1, h2, h3) { outline: 2px solid #2563eb !important; }
    .page-lens-images img:is(:not([alt]), [alt=""]) { outline: 3px solid #dc2626 !important; }
  `);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, highlights];

  function checkbox(text, key) {
    const label = add(main, 'label');
    const input = add(label, 'input');
    input.type = 'checkbox';
    label.append(' ' + text);
    input.addEventListener('change', () => setHighlight(key, input.checked));
    return input;
  }

  const controls = {
    headings: checkbox('Подсветить заголовки (H1-H3)', 'headings'),
    images: checkbox('Подсветить img без alt', 'images'),
  };

  function setHighlight(key, enabled) {
    controls[key].checked = enabled;
    document.documentElement.classList.toggle('page-lens-' + key, enabled);
  }

  const hostname = location.hostname;
  const label = add(main, 'label', 'Заметка для ' + hostname);
  const note = add(label, 'textarea');
  note.rows = 3;
  const footer = add(main, 'footer');
  const save = add(footer, 'button', 'Сохранить');
  const status = add(footer, 'small');

  chrome.runtime.sendMessage({ type: 'GET_DOMAIN_NOTE', payload: { hostname } }).then(result => {
    if (result.ok) note.value = result.note;
  });

  note.addEventListener('input', () => status.textContent = '');
  save.addEventListener('click', async () => {
    const result = await chrome.runtime.sendMessage({
      type: 'SAVE_DOMAIN_NOTE',
      payload: { hostname, text: note.value },
    });
    status.textContent = result.ok ? 'Сохранено' : 'Ошибка сохранения';
  });

  chrome.runtime.onMessage.addListener(({ type, payload }, sender, sendResponse) => {
    if (!['GET_STATS', 'TOGGLE_WIDGET', 'SET_HIGHLIGHT', 'SYNC_NOTE'].includes(type)) return;
    if (type === 'TOGGLE_WIDGET') host.hidden = !host.hidden;
    if (type === 'SET_HIGHLIGHT') setHighlight(payload.key, payload.enabled);
    if (type === 'SYNC_NOTE' && payload.hostname === hostname) {
      note.value = payload.text;
      status.textContent = '';
    }
    sendResponse({
      ...updateStats(),
      visible: !host.hidden,
      headings: controls.headings.checked,
      images: controls.images.checked,
    });
  });
}

mountWidget();
