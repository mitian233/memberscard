import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, extname, relative, resolve } from 'node:path';
import { parse } from 'acorn';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

const allowed = new Set(['.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.woff', '.woff2', '.json']);

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map((e) => {
    const path = resolve(directory, e.name);
    if (e.name.startsWith('.') || e.isSymbolicLink()) throw new Error('Forbidden archive entry: ' + e.name);
    return e.isDirectory() ? walk(path) : path;
  }))).flat();
}

// Fail the build if a future refactor moves a native album write out of a
// synchronous, explicitly registered click callback in the shipped bundle.
function auditAlbumGesture(program) {
  const album = new Set(['saveMediaToPhotosAlbum', 'saveImageToPhotosAlbum']);
  const found = new Set();
  const name = (node) => node?.type === 'Identifier' ? node.name : node?.type === 'TemplateLiteral' && !node.expressions.length ? node.quasis[0]?.value.cooked : node?.value;
  function walk(node, insideClick = false) {
    if (!node || typeof node.type !== 'string') return;
    const callee = node.type === 'CallExpression' ? node.callee : null;
    const member = callee?.type === 'MemberExpression' ? name(callee.property) : null;
    if (album.has(member)) {
      if (!insideClick) throw new Error('Album write outside a direct synchronous click handler: ' + member);
      found.add(member);
    }
    for (const value of Object.values(node)) {
      for (const child of Array.isArray(value) ? value : [value]) {
        const isFunction = /^(?:ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/.test(child?.type || '');
        const listener = member === 'addEventListener' && name(node.arguments[0]) === 'click' &&
          node.arguments[1] === child ? child : null;
        const fn = listener?.type === 'AssignmentExpression' ? listener.right : listener;
        if (fn && /^(?:ArrowFunctionExpression|FunctionExpression)$/.test(fn.type) && !fn.async) {
          walk(fn.body, true);
        } else {
          walk(child, insideClick && !isFunction);
        }
      }
    }
  }
  walk(program);
  if (found.size !== album.size) throw new Error('Missing a documented album write variant in direct click handler.');
}

export async function auditXhsArtifact(directory) {
  const root = resolve(directory);
  const files = await walk(root);
  const html = resolve(root, 'index.html');
  if (!files.includes(html)) throw new Error('ZIP root has no index.html.');
  if (files.filter((file) => extname(file) === '.js').length !== 1) throw new Error('Expected one classic app.js.');
  for (const file of files) {
    const suffix = extname(file);
    if (!allowed.has(suffix) || (suffix === '.html' && file !== html)) {
      throw new Error('Forbidden package path: ' + relative(root, file));
    }
    if (!['.html', '.css', '.js', '.svg'].includes(suffix)) continue;
    const source = await readFile(file, 'utf8');
    const local = (url) => {
      if (/^(?:data:image\/|#)/i.test(url)) return;
      if (!url || /^[a-z][a-z\d+.-]*:|^\/|^\\/i.test(url)) throw new Error('Non-local resource: ' + url);
      if (!files.includes(resolve(dirname(file), url))) throw new Error('Missing package resource: ' + url);
    };
    if (suffix === '.html') {
      if (/<(?:base|iframe|object)\b|\bon\w+\s*=|\btype\s*=\s*["']module|\sdownload(?:\s|=|>)/i.test(source)) throw new Error('Unsupported HTML feature.');
      for (const match of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
        if (!/\bsrc\s*=/i.test(match[1]) || match[2].trim()) throw new Error('Inline script.');
      }
      for (const match of source.matchAll(/\b(?:src|href)=(["'])(.*?)\1/gi)) local(match[2]);
    }
    if (suffix === '.css') {
      if (/@import\b|:has\(|:where\(/i.test(source)) throw new Error('Unsupported CSS feature.');
      for (const match of source.matchAll(/url\(\s*["']?([^"'\s)]+)["']?\s*\)/gi)) local(match[1]);
      postcss.parse(source).walkDecls((decl) => {
        if (/\brgb\((?:\d+\s+\d+|var\(--color-[\w-]+\)\s*\/)/i.test(decl.value)) {
          throw new Error('Non-baseline RGB channels in ' + decl.prop + ': ' + decl.value);
        }
      });
    }
    if (suffix === '.js') {
      auditAlbumGesture(parse(source, { ecmaVersion: 2017, sourceType: 'script' }));
      if (/\b(?:eval|Function)\s*\(|\bimport\s*\(|\b(?:fetch|XMLHttpRequest|WebSocket|Worker|SharedWorker|RTCPeerConnection|WebAssembly)\s*\(|\b(?:navigator\.(?:clipboard|geolocation|serviceWorker)|localStorage|sessionStorage|indexedDB)\b/.test(source)) {
        throw new Error('Unsupported executable Web API in app.js.');
      }
      for (const match of source.matchAll(/["'`]((?:\.\/)?assets\/[^"'`]+)["'`]/g)) local(match[1]);
    }
    const withoutNamespaces = source.replace(/https?:\/\/www\.w3\.org\/(?:2000\/svg|1999\/xlink|1998\/Math\/MathML|Graphics\/SVG\/1\.1\/DTD\/svg11\.dtd)/g, '');
    if (/https?:\/\/[a-z0-9.-]+/i.test(withoutNamespaces)) throw new Error('External URL in ' + relative(root, file));
    for (const match of source.matchAll(/[\w/+]{1365344,}={0,2}/g)) {
      if (Buffer.from(match[0], 'base64').length > 1024 * 1024) throw new Error('Oversized inline Base64.');
    }
  }
  console.log(`XHS audit: ${files.length} files; classic ES2017 JS, relative resources and CSP checks passed.`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const directory = process.argv[2] ?? 'dist-xhs';
  await auditXhsArtifact(directory);
  console.log(`app.js: ${(await stat(resolve(directory, 'app.js'))).size} bytes`);
}
