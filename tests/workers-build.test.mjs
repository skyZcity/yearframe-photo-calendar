import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, readdir, mkdtemp, cp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildWorkers, PROJECT_ROOT } from '../scripts/build-workers.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'yearframe-build-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await cp(path.join(PROJECT_ROOT, 'src'), path.join(root, 'src'), { recursive: true });
  await cp(path.join(PROJECT_ROOT, 'cloudflare'), path.join(root, 'cloudflare'), { recursive: true });
  return root;
}

test('Worker config uses a dedicated asset directory and no backend', async () => {
  const config = JSON.parse(await readFile(path.join(PROJECT_ROOT, 'wrangler.jsonc'), 'utf8'));
  assert.equal(config.assets.directory, './dist');
  assert.equal(config.name, 'yearframe-photo-calendar');
  assert.equal(config.preview_urls, false);
  assert.equal(config.main, undefined);
  assert.equal(config.assets.run_worker_first, undefined);
});

test('generated HTML preserves the original source assembly, including mobile code', async (t) => {
  const root = await fixture(t);
  const result = await buildWorkers(root);
  const built = await readFile(path.join(result.dist, 'index.html'));
  const read = (name) => readFile(path.join(root, 'src', name), 'utf8');
  const [shell, css, mobileCss, js, mobileJs] = await Promise.all(
    ['shell.html', 'styles.css', 'mobile.css', 'app.js', 'mobile.js'].map(read),
  );
  const assembledJs = js.split('/*__MOBILE__*/').join(mobileJs);
  const expected = shell.split('/*__STYLE__*/').join(css + '\n' + mobileCss)
    .split('/*__SCRIPT__*/').join(assembledJs);
  assert.equal(built.toString('utf8'), expected);
});

test('build publishes only the allowlist, not credentials/photos/test files', async (t) => {
  const root = await fixture(t);
  await mkdir(path.join(root, 'dist'));
  await writeFile(path.join(root, '.env'), 'FAKE_SECRET=do_not_ship');
  await writeFile(path.join(root, 'dist', 'personal.yearframe.json'), '{"private":true}');
  await writeFile(path.join(root, 'dist', 'old.txt'), 'stale build');
  const result = await buildWorkers(root);
  assert.deepEqual((await readdir(result.dist)).sort(), ['_headers', 'index.html']);
  const html = await readFile(path.join(result.dist, 'index.html'), 'utf8');
  assert.ok(!html.includes('FAKE_SECRET'));
  assert.ok(html.includes('viewport-fit=cover'));
  assert.ok(!html.includes('/*__MOBILE__*/'));
  assert.match(html, /id="preview"/);
});

test('missing source is reported instead of deploying a stale index.html', async (t) => {
  const root = await fixture(t);
  await rm(path.join(root, 'src', 'mobile.js'));
  await assert.rejects(buildWorkers(root), /ENOENT/);
});

test('invalid template markers are rejected', async (t) => {
  const root = await fixture(t);
  const shell = path.join(root, 'src', 'shell.html');
  await writeFile(shell, (await readFile(shell, 'utf8')).replace('/*__STYLE__*/', ''));
  await assert.rejects(buildWorkers(root), /Expected exactly one/);
});

test('broken JavaScript fails the build before assets are written', async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, 'src', 'mobile.js'), 'function invalid( {');
  await assert.rejects(buildWorkers(root), SyntaxError);
});
