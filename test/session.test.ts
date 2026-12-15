import { createFactory, createHost } from '../src/host/bootstrap.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, readdir, rmdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Editor } from '../src/application/Editor.js';
import { ShapeFactory } from '../src/application/ShapeFactory.js';
import { SvgCodec } from '../src/infrastructure/SvgCodec.js';
import { FileDocumentStore } from '../src/infrastructure/FileDocumentStore.js';
import { Tokenizer } from '../src/cli/Tokenizer.js';

const setup = async () => {
  const factory = await createFactory();
  const editor = (await createHost()).editor;
  const tokenizer = new Tokenizer();
  return (line: string) => editor.execute(tokenizer.parse(line));
};

const withDirectory = async (action: (directory: string) => Promise<void>) => {
  const directory = await mkdtemp(join(tmpdir(), 'svg-session-'));
  try { await action(directory); }
  finally {
    // These tests create only direct files; never recursively remove a computed directory.
    for (const filename of await readdir(directory)) await unlink(join(directory, filename));
    await rmdir(directory);
  }
};

test('new sessions have no document; help explains loading; init starts an empty canvas', async () => {
  const run = await setup();
  for (const command of ['tree', 'delete c1', 'save']) {
    await assert.rejects(run(command), /no document\. use 'init' or 'read' first/);
  }
  const help = await run('help');
  assert.match(help, /init 800 600/);
  assert.match(help, /read preview\.svg/);
  assert.match(help, /VS Code does not load it/);
  await assert.rejects(run('tree'), /no document/);
  await run('init');
  await run('create circle c1 20 20 10');
  await run('init 400 300');
  assert.equal(await run('tree'), 'svg (400x300)');
  await assert.rejects(run('delete c1'), /no such shape: c1/);
});

test('a restarted editor must read the saved SVG before deleting its circle', async () => {
  await withDirectory(async directory => {
    const path = join(directory, 'drawing.svg');
    const first = await setup();
    await first('init');
    await first('create circle c1 20 20 10 red');
    await first(`save "${path}"`);
    const restarted = await setup();
    await assert.rejects(restarted('delete c1'), /no document/);
    await restarted(`read "${path}"`);
    await restarted('delete c1');
    assert.equal(await restarted('tree'), 'svg (800x600)');
    // Editing affects memory until save writes the file used by the preview.
    assert.match(await readFile(path, 'utf8'), /id="c1"/);
    await restarted('save');
    assert.doesNotMatch(await readFile(path, 'utf8'), /id="c1"/);
  });
});

test('save without a path keeps the read path after saving another copy', async () => {
  await withDirectory(async directory => {
    const original = join(directory, 'a.svg'), copy = join(directory, 'b.svg');
    await writeFile(original, '<svg width="800" height="600"><circle id="c1" cx="20" cy="20" r="10"/></svg>');
    const run = await setup();
    await run(`read "${original}"`);
    await run(`save "${copy}"`);
    const copyBefore = await readFile(copy, 'utf8');
    await run('move c1 10 0');
    await run('save');
    assert.match(await readFile(original, 'utf8'), /cx="30"/);
    assert.equal(await readFile(copy, 'utf8'), copyBefore);
    await assert.rejects(run('undo'), /undo not allowed after io command/);
    const next = join(directory, 'next.svg');
    await writeFile(next, '<svg><circle id="c1" cx="50" cy="20" r="10"/></svg>');
    await run(`read "${next}"`);
    await run('move c1 1 0');
    await run('save');
    assert.match(await readFile(next, 'utf8'), /cx="51"/);
    assert.match(await readFile(original, 'utf8'), /cx="30"/);
  });
});

test('new documents use their first successful save path until init resets it', async () => {
  await withDirectory(async directory => {
    const original = join(directory, 'first.svg'), copy = join(directory, 'copy.svg');
    const run = await setup();
    await run('init');
    await run('create circle c1 20 20 10');
    await assert.rejects(run('save'), /no file path/);
    await run(`save "${original}"`);
    await run(`save "${copy}"`);
    const copyBefore = await readFile(copy, 'utf8');
    await run('move c1 10 0');
    await run('save');
    assert.match(await readFile(original, 'utf8'), /cx="30"/);
    assert.equal(await readFile(copy, 'utf8'), copyBefore);
    await run(`read "${copy}"`);
    await run('init');
    await assert.rejects(run('save'), /no file path/);
    assert.match(await readFile(original, 'utf8'), /cx="30"/);
  });
});

test('failed saves preserve the default path, document and undo/redo history', async () => {
  await withDirectory(async directory => {
    const original = join(directory, 'original.svg');
    const invalid = join(directory, 'missing', 'copy.svg');
    await writeFile(original, '<svg><circle id="c1" cx="20" cy="20" r="10"/></svg>');
    const run = await setup();
    await run(`read "${original}"`);
    const diskBefore = await readFile(original, 'utf8');
    await run('move c1 10 0');
    await run('undo');
    const before = await run('tree');
    await assert.rejects(run(`save "${invalid}"`), /cannot write file/);
    assert.equal(await run('tree'), before);
    assert.equal(await readFile(original, 'utf8'), diskBefore);
    await run('redo');
    assert.match(await run('show c1'), /cx=30/);
    await assert.rejects(run(`save "${invalid}"`), /cannot write file/);
    await run('undo');
    assert.equal(await run('tree'), before);
    await run('redo');
    await run('save');
    assert.match(await readFile(original, 'utf8'), /cx="30"/);
  });
});

test('a failed first save does not establish a path or block editing history', async () => {
  await withDirectory(async directory => {
    const run = await setup();
    await run('init');
    await run('create circle c1 20 20 10');
    await assert.rejects(run(`save "${join(directory, 'missing', 'first.svg')}"`), /cannot write file/);
    await assert.rejects(run('save'), /no file path/);
    await run('undo');
    assert.equal(await run('tree'), 'svg (800x600)');
    await run('redo');
    const path = join(directory, 'valid.svg');
    await run(`save "${path}"`);
    await run('delete c1');
    await run('save');
    assert.doesNotMatch(await readFile(path, 'utf8'), /id="c1"/);
  });
});
