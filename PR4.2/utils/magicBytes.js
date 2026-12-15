export function detectImageFormat(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpeg';
  if (buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return null;
}
