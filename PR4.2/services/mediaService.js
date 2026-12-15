import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { detectImageFormat } from '../utils/magicBytes.js';

function watermark(text, width, height) {
  const size = Math.min(20, height / 2, width / (text.length + 2));
  const w = Math.min(width, Math.ceil(size * (text.length + 2)));
  const h = Math.min(height, Math.ceil(size * 2));
  const safe = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <rect width="100%" height="100%" fill="black" opacity="0.5"/>
      <text x="50%" y="67%" text-anchor="middle" fill="white" font-family="Arial" font-size="${size}">${safe}</text>
    </svg>
  `);
}

export async function processImage(buffer, { watermarkText = '', quality = 80 } = {}) {
  const format = detectImageFormat(buffer);
  if (!format) throw Object.assign(new Error('Допустимы только изображения JPEG, PNG и WebP'), { status: 400 });

  const id = randomUUID();
  const thumbUrl = `/uploads/${id}-thumb.webp`;
  const fullUrl = `/uploads/${id}-full.webp`;
  const text = watermarkText.trim().slice(0, 30);
  const value = Math.max(30, Math.min(95, Math.round(Number(quality)) || 80));
  let thumb, full;

  try {
    const image = sharp(buffer).rotate();
    const { autoOrient } = await image.metadata();
    thumb = await image.clone().resize(300, 300, { fit: 'cover' }).webp({ quality: 75 }).toBuffer();
    image.resize({ width: 1200, withoutEnlargement: true });

    if (text) {
      const width = Math.min(1200, autoOrient.width);
      const height = Math.max(1, Math.floor(autoOrient.height * width / autoOrient.width));
      image.composite([{ input: watermark(text, width, height), gravity: 'southeast' }]);
    }

    full = await image.webp({ quality: value }).toBuffer({ resolveWithObject: true });
  } catch {
    throw Object.assign(new Error('Изображение повреждено'), { status: 400 });
  }

  await writeFile('.' + thumbUrl, thumb);
  await writeFile('.' + fullUrl, full.data);

  return {
    id, format, thumbUrl, fullUrl,
    originalSize: buffer.length,
    fullSize: full.data.length,
    compression: Math.round((1 - full.data.length / buffer.length) * 100),
    width: full.info.width,
    height: full.info.height,
  };
}
