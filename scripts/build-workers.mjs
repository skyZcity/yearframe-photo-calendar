#!/usr/bin/env node
/** Build the existing Yearframe sources without Python or a framework.
 *  Publish an allowlist only: dist/index.html and dist/_headers.
 *  Private photos, project backups, tests and source files are never copied.
 */
import { readFile, writeFile, mkdir, rm, lstat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

export const PROJECT_ROOT = fileURLToPath(new URL('../', import.meta.url));

function injectOnce(template, marker, content) {
  const parts = template.split(marker);
  if (parts.length !== 2) {
    throw new Error(`Expected exactly one ${marker} placeholder; got ${parts.length - 1}.`);
  }
  // Concatenation preserves literal $&, $', and other JavaScript sequences.
  return parts[0] + content + parts[1];
}

export async function buildWorkers(projectRoot = PROJECT_ROOT) {
  const root = path.resolve(projectRoot);
  const read = (file) => readFile(path.join(root, file), 'utf8');
  const [shell, baseCss, mobileCss, coreJs, mobileJs, headers] = await Promise.all([
    read('src/shell.html'), read('src/styles.css'), read('src/mobile.css'),
    read('src/app.js'), read('src/mobile.js'), read('cloudflare/_headers'),
  ]);
  const js = injectOnce(coreJs, '/*__MOBILE__*/', mobileJs);
  if (/<\/script/i.test(js)) throw new Error('Inline JavaScript contains a closing script tag.');
  new Script(js, { filename: 'yearframe.bundle.js' }); // Parse, do not execute DOM code.
  const html = injectOnce(
    injectOnce(shell, '/*__STYLE__*/', baseCss + '\n' + mobileCss),
    '/*__SCRIPT__*/', js,
  );
  if (/\/\*__(?:STYLE|SCRIPT|MOBILE)__\*\//.test(html)) {
    throw new Error('The generated HTML still contains an unresolved build marker.');
  }
  const dist = path.join(root, 'dist');
  const previous = await lstat(dist).catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (previous?.isSymbolicLink()) throw new Error('Refusing to replace a symlinked dist directory.');
  // dist is generated output. Remove previous output to avoid publishing stale files.
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });
  await Promise.all([
    writeFile(path.join(dist, 'index.html'), html, 'utf8'),
    writeFile(path.join(root, 'index.html'), html, 'utf8'),
    writeFile(path.join(dist, '_headers'), headers, 'utf8'),
  ]);
  return { dist, bytes: Buffer.byteLength(html, 'utf8'), files: ['index.html', '_headers'] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await buildWorkers();
    console.log(`Built ${result.dist}/index.html (${result.bytes} bytes)`);
    console.log('Publish allowlist: index.html, _headers. No source/photos/backups copied.');
  } catch (error) {
    console.error(`Build failed: ${error.message}`);
    process.exitCode = 1;
  }
}
