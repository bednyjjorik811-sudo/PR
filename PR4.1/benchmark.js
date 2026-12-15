import fs from 'node:fs';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { createGzip, gzipSync } from 'node:zlib';

const file = 'tmp/big.log';
const memory = () => (process.memoryUsage().rss / 1024 / 1024).toFixed(2);

async function generate() {
  await fs.promises.mkdir('tmp', { recursive: true });
  const output = fs.createWriteStream(file);
  const line = '2026-12-15 GET /api/files 200 OK\n'.repeat(100);
  for (let i = 0; i < 50 * 1024 * 1024; i += line.length) {
    if (!output.write(line)) await once(output, 'drain');
  }
  output.end();
  await once(output, 'finish');
}

async function compress(mode) {
  const dest = `tmp/big-${mode}.gz`;
  console.log(mode === 'buffer' ? 'Буферизация' : 'Потоки');
  console.log('RSS до:', memory(), 'МБ');
  console.time('Время');
  if (mode === 'buffer') {
    const data = await fs.promises.readFile(file);
    await fs.promises.writeFile(dest, gzipSync(data));
  } else {
    await pipeline(fs.createReadStream(file), createGzip(), fs.createWriteStream(dest));
  }
  console.timeEnd('Время');
  console.log('RSS после:', memory(), 'МБ');
  console.log('Пик RSS:', (process.resourceUsage().maxRSS / 1024).toFixed(2), 'МБ');
  console.log(dest, fs.statSync(dest).size, 'байт\n');
}

if (process.argv[2]) {
  await compress(process.argv[2]);
} else {
  await generate();
  for (const mode of ['buffer', 'stream']) {
    execFileSync(process.execPath, [process.argv[1], mode], { stdio: 'inherit' });
  }
}
