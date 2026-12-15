import { createReadStream } from 'node:fs';
import { extname } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { getFile } from './files.js';

export default async function stream(req, res) {
  const { file, size } = await getFile('media', req.params.filename);
  const range = req.headers.range;
  res.type(extname(file)).set('Accept-Ranges', 'bytes');

  if (range === undefined) {
    res.set('Content-Length', String(size));
    return pipeline(createReadStream(file), res);
  }

  const match = /^bytes=(\d+)-(\d*)$/.exec(range);
  const start = Number(match?.[1]);
  const end = Math.min(match?.[2] ? Number(match[2]) : start + 1024 * 1024 - 1, size - 1);

  if (!match || start > end) {
    return res.status(416).set('Content-Range', `bytes */${size}`).end();
  }

  res.status(206).set({
    'Content-Range': `bytes ${start}-${end}/${size}`,
    'Content-Length': String(end - start + 1),
  });
  await pipeline(createReadStream(file, { start, end }), res);
}
