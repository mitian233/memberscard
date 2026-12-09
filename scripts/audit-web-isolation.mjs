import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist');
const forbidden = [
  ['XHS bridge', /saveImageToPhotosAlbum|saveMediaToPhotosAlbum|writeTempFile|window\s*\.\s*xhs\b/],
  ['XHS interface', /确认保存到相册|正在写入临时文件|正在打开笔记|正在准备笔记图片|小红书小工具/],
  ['XHS compatibility CSS', /\.xhs-minitool\b|\.export-progress-track\b|--app-height\b/],
  ['XHS offline assets', /demo\.webp\b|poppins-latin(?:-ext)?-(?:400|700)\.woff2\b/i],
];
const errors = [];
let scanned = 0;
async function scan(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      await scan(path);
      continue;
    }
    const name = relative(root, path);
    if (forbidden[3][1].test(name)) errors.push(`${name}: XHS offline assets`);
    if (!/\.(?:m?js|css|html)$/i.test(entry.name)) continue;
    const text = await readFile(path, 'utf8');
    scanned++;
    for (const [description, pattern] of forbidden) {
      if (pattern.test(text)) errors.push(`${name}: ${description}`);
    }
  }
}
await scan(root);
if (!scanned) errors.push('No Web HTML, JavaScript or CSS assets found.');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Web isolation audit: ${scanned} HTML/JS/CSS files, no XHS-only code or assets.`);
}
