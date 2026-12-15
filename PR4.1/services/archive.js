import { ZipArchive } from 'archiver';
import { getFile } from './files.js';

export default async function archive(req, res) {
  const files = req.query.files;
  if (!files) return res.status(400).json({ error: 'Выберите файлы' });

  const names = Array.isArray(files) ? files : [files];
  const paths = await Promise.all(names.map(name => getFile('files', name)));
  const zip = new ZipArchive({ zlib: { level: 9 } });

  res.attachment('bundle.zip');
  res.on('close', () => {
    if (!res.writableFinished) zip.abort();
  });
  zip.on('error', err => res.destroy(err));
  zip.pipe(res);
  paths.forEach(({ file }, i) => zip.file(file, { name: names[i] }));
  zip.append([new Date().toLocaleString('ru-RU'), ...names].join('\n'), { name: 'manifest.txt' });
  await zip.finalize();
}
