import fs from 'node:fs/promises';
import path from 'node:path';

export async function getFile(dir, name) {
  if (!name || name !== path.basename(name) || /[\\/:\0]|[. ]$/.test(name)) {
    throw Object.assign(new Error(), { status: 400 });
  }

  const file = path.join(dir, name);
  const stat = await fs.lstat(file);
  if (!stat.isFile()) throw Object.assign(new Error(), { code: 'ENOENT' });
  return { file, size: stat.size };
}

export async function list(dir) {
  const files = await fs.readdir(dir, { withFileTypes: true });
  const result = [];
  for (const entry of files) {
    if (!entry.isFile()) continue;
    const { size } = await fs.stat(path.join(dir, entry.name));
    result.push({ name: entry.name, size });
  }
  return result;
}
