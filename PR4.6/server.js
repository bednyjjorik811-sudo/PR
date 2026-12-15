import express from 'express';

const app = express();
app.use(express.static('public'));

const news = [
  { id: 1, title: 'Как работает Service Worker', category: 'PWA', summary: 'Разбираем установку, активацию и перехват запросов.' },
  { id: 2, title: 'Отладка сайта без сети', category: 'DevTools', summary: 'Проверяем загрузку страницы в режиме Offline.' },
  { id: 3, title: 'Три стратегии кэширования', category: 'JavaScript', summary: 'Выбираем порядок обращения к сети и кэшу для разных ресурсов.' },
  { id: 4, title: 'Иконки для веб-приложения', category: 'PWA', summary: 'Готовим PNG разных размеров для домашнего экрана.' },
  { id: 5, title: 'Обработка ошибок fetch', category: 'JavaScript', summary: 'Отличаем ошибку соединения от ответа сервера со статусом 404.' },
  { id: 6, title: 'Проверка содержимого кэша', category: 'DevTools', summary: 'Ищем сохранённые ответы API в разделе Cache Storage.' },
];

const tips = [
  'Проверяйте response.ok перед записью ответа в кэш.',
  'Используйте response.clone(), чтобы сохранить копию ответа.',
  'Меняйте версию кэша при обновлении статики.',
  'Проверяйте область действия Service Worker после регистрации.',
];

app.get('/api/news', (req, res) => {
  res.json({ items: news, serverTime: new Date().toISOString() });
});

app.get('/api/tips', (req, res) => {
  setTimeout(() => {
    res.json({ items: tips, updatedAt: new Date().toISOString() });
  }, 700);
});

app.listen(3000, () => console.log('http://localhost:3000'));
