import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { compatibilityCss } from './xhs-css.mjs';
import { auditXhsArtifact } from './audit-xhs.mjs';

const output = resolve('dist-xhs');
const assets = resolve('src/xhs/assets');
const zip = resolve('memberscard-minitool.zip');
await mkdir(resolve(output, 'fonts'), { recursive: true });
await copyFile(resolve('src/xhs/index.html'), resolve(output, 'index.html'));
await copyFile(resolve(assets, 'demo.webp'), resolve(output, 'demo.webp'));
for (const font of (await readdir(assets)).filter((name) => name.endsWith('.woff2'))) {
  await copyFile(resolve(assets, font), resolve(output, 'fonts', font));
}
const style = resolve(output, 'style.css');
await writeFile(style, compatibilityCss(await readFile(style, 'utf8')) + '\n' + (await readFile('src/xhs/fonts.css', 'utf8')));
await writeFile(resolve(output, 'licenses.json'), JSON.stringify({
  Poppins: await readFile(resolve(assets, 'OFL-Poppins.txt'), 'utf8'),
  Vue: await readFile('node_modules/vue/LICENSE', 'utf8'),
  Fabric: await readFile('node_modules/fabric/LICENSE', 'utf8'),
  'Reka UI': await readFile('node_modules/reka-ui/LICENSE', 'utf8'),
  Tailwind: await readFile('node_modules/tailwindcss/LICENSE', 'utf8')
}));
const app = resolve(output, 'app.js');
await writeFile(app, (await readFile(app, 'utf8')).replaceAll('https://vuejs.org/error-reference/#runtime-', 'Vue runtime error #'));
await auditXhsArtifact(output);
await rm(zip, { force: true });
execFileSync('zip', ['-q', '-r', zip, '.', '-x', '*.DS_Store'], { cwd: output });
if ((await stat(zip)).size > 10 * 1024 * 1024) {
  await rm(zip);
  throw new Error('ZIP exceeds the 10 MiB platform limit.');
}
