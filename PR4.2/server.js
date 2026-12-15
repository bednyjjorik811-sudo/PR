import express from 'express';
import multer from 'multer';
import fs from 'node:fs';
import { processImage } from './services/mediaService.js';

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 2, fieldSize: 1024 },
});

const manifest = 'uploads/manifest.json';
fs.mkdirSync('uploads', { recursive: true });

function getImages() {
  return fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, 'utf8')) : [];
}

app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

app.get('/api/images', (req, res) => res.json(getImages()));

app.post('/api/images', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Выберите изображение' });

  const image = await processImage(req.file.buffer, {
    watermarkText: String(req.body.watermark || ''),
    quality: req.body.quality,
  });

  fs.writeFileSync(manifest, JSON.stringify([image, ...getImages()]));
  res.status(201).json(image);
});

app.delete('/api/images/:id', (req, res) => {
  const images = getImages();
  const image = images.find(item => item.id === req.params.id);
  if (!image) return res.status(404).json({ error: 'Изображение не найдено' });

  fs.rmSync('.' + image.thumbUrl, { force: true });
  fs.rmSync('.' + image.fullUrl, { force: true });
  fs.writeFileSync(manifest, JSON.stringify(images.filter(item => item.id !== image.id)));
  res.sendStatus(204);
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Размер файла превышает 5 МБ' });
    }
    return res.status(400).json({ error: 'Ошибка загрузки файла' });
  }
  if (err.status === 400) return res.status(400).json({ error: err.message });
  res.status(500).json({ error: 'Ошибка сервера' });
});

app.listen(3000, () => console.log('http://localhost:3000'));
