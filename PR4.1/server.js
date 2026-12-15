import express from 'express';
import { list } from './services/files.js';
import stream from './services/stream.js';
import archive from './services/archive.js';

const app = express();

app.use(express.static('public'));
app.get('/api/media', async (req, res) => res.json(await list('media')));
app.get('/api/files', async (req, res) => res.json(await list('files')));
app.get('/api/stream/:filename', stream);
app.get('/api/archive', archive);

app.use((err, req, res, next) => {
  if (res.headersSent || res.destroyed) return res.destroy();
  if (err.code === 'ENOENT') return res.status(404).json({ error: 'Файл не найден' });
  if (err.status === 400) return res.status(400).json({ error: 'Неверное имя файла' });
  res.status(500).json({ error: 'Ошибка сервера' });
});

app.listen(3000, () => console.log('http://localhost:3000'));
