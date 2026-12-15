import { createFactory, createHost } from '../src/host/bootstrap.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, rmdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Editor } from '../src/application/Editor.js';
import { ShapeFactory } from '../src/application/ShapeFactory.js';
import { SvgCodec } from '../src/infrastructure/SvgCodec.js';
import { FileDocumentStore } from '../src/infrastructure/FileDocumentStore.js';
import { Tokenizer } from '../src/cli/Tokenizer.js';

const setup = async () => {
  const factory = await createFactory();
  const codec = new SvgCodec(factory);
  const editor = (await createHost()).editor;
  const tokenizer = new Tokenizer();
  return { codec, run: (line: string) => editor.execute(tokenizer.parse(line)) };
};

test('tokenizer preserves colors, quoted whitespace, escaped quotes and empty text', () => {
  const tokenizer = new Tokenizer();
  assert.deepEqual(tokenizer.parse('  # comment'), []);
  assert.deepEqual(tokenizer.parse('set r fill #ffffff'), ['set', 'r', 'fill', '#ffffff']);
  assert.deepEqual(tokenizer.parse('create text t 0 0 "hello world"'), ['create', 'text', 't', '0', '0', 'hello world']);
  assert.deepEqual(tokenizer.parse('set t text ""'), ['set', 't', 'text', '']);
  assert.deepEqual(tokenizer.parse('set t text "a \\"quote\\""'), ['set', 't', 'text', 'a "quote"']);
  assert.throws(() => tokenizer.parse('set t text "unfinished'), /unterminated/);
});

test('all six shapes, nested composite movement and geometric scaling', async () => {
  const { run } = await setup();
  await run('init');
  await run('create g scene');
  await run('create rect r 10 20 30 40 red in scene');
  await run('create circle c 10 20 5 in scene');
  await run('create ellipse e 10 20 3 4 in scene');
  await run('create line l 10 20 30 40 black in scene');
  await run('create text t 10 20 "hello world" in scene');
  await run('move scene 5 -10');
  await run('scale scene 2');
  assert.match(await run('show r'), /x=30 y=20 width=60 height=80/);
  assert.match(await run('show c'), /cx=30 cy=20 r=10/);
  assert.match(await run('show e'), /cx=30 cy=20 rx=6 ry=8/);
  assert.match(await run('show l'), /x1=30 y1=20 x2=70 y2=60/);
  assert.match(await run('show t'), /x=30 y=20[\s\S]*text="hello world"/);
  assert.match(await run('tree scene'), /^g#scene/);
});

test('group is one undo unit; display and failed edits preserve redo', async () => {
  const { run } = await setup();
  await run('init');
  await run('create rect a 0 0 10 10');
  await run('create circle b 0 0 2');
  const original = await run('tree');
  await run('group bundle b a');
  assert.match(await run('tree bundle'), /rect#a[\s\S]*circle#b/);
  await run('undo');
  assert.equal(await run('tree'), original);
  await assert.rejects(run('move missing 1 1'), /no such shape/);
  await run('show a');
  await run('redo');
  assert.match(await run('tree'), /g#bundle/);
  await run('undo');
  await run('set a fill red');
  await assert.rejects(run('redo'), /nothing to redo/);
});

test('cycles, ancestor selections and invalid attributes leave state unchanged', async () => {
  const { run } = await setup();
  await run('init');
  await run('create g outer');
  await run('create g inner in outer');
  await run('create rect r 0 0 10 10 in inner');
  const before = await run('tree');
  for (const command of [
    'addto inner outer', 'group bad outer r', 'group bad r r',
    'create circle r 1 1 1', 'create g child in r',
    'set r radius 5', 'scale outer 0', 'ungroup outer',
    'create box n 0 0 10 10 "title"',
  ]) {
    await assert.rejects(run(command));
    assert.equal(await run('tree'), before, command);
  }
});

test('nested ungroup and delete restore exact order and parentage', async () => {
  const { run } = await setup();
  await run('init');
  await run('create g outer');
  await run('create g inner in outer');
  await run('create rect a 0 0 10 10 in inner');
  await run('create rect b 0 0 10 10 in inner');
  await run('create rect c 0 0 10 10 in outer');
  const before = await run('tree');
  await run('ungroup inner');
  assert.match(await run('tree outer'), /rect#a[\s\S]*rect#b[\s\S]*rect#c/);
  assert.match(await run('show a'), /parent=g#outer/);
  await run('undo');
  assert.equal(await run('tree'), before);
  await run('delete inner');
  await assert.rejects(run('show a'), /no such shape/);
  await run('undo');
  assert.equal(await run('tree'), before);
});

test('front/back, addto and subtree deletion maintain sibling order', async () => {
  const { run } = await setup();
  await run('init');
  await run('create g g');
  await run('create rect a 0 0 1 1');
  await run('create rect b 0 0 1 1');
  await run('addto g a');
  await run('addto g b');
  await run('front a');
  assert.match(await run('tree g'), /rect#b[\s\S]*rect#a/);
  await run('back a');
  assert.match(await run('tree g'), /rect#a[\s\S]*rect#b/);
  await run('delete g');
  assert.equal(await run('tree'), 'svg (800x600)');
});

test('SVG round trip preserves text, styles, structure and collision-free generated IDs', async () => {
  const { codec } = await setup();
  const source = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><g id="g"><rect x="1" y="2" width="3" height="4"/><text id="t" x="1" y="2">  A &amp; &lt;B&gt; 中文  </text></g><rect id="rect1"/></svg>';
  const { document, warnings } = codec.decode(source);
  assert.deepEqual(warnings, ['warning: assigned id rect2 to unnamed <rect>']);
  assert.equal(document.find('t').textContent, '  A & <B> 中文  ');
  const serialized = codec.encode(document);
  const restored = codec.decode(serialized);
  assert.equal(codec.encode(restored.document), serialized);
  assert.equal(restored.warnings.length, 0);
  assert.throws(() => codec.decode('<svg><rect id="r"/><circle id="r"/></svg>'), /id already exists/);
  assert.throws(() => codec.decode('<svg><g transform="translate(1,2)"/></svg>'), /unknown attribute/);
  assert.throws(() => codec.decode('<svg><path id="p"/></svg>'), /unknown shape type/);
});

test('document commands block history; failed IO and canvas queries preserve it', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'svg-editor-'));
  try {
    const { run } = await setup();
    await assert.rejects(run('tree'), /no document/);
    await run('init 400 300');
    await assert.rejects(run('undo'), /undo not allowed after io command/);
    await run('create rect r 1 2 3 4');
    await run('canvas');
    await assert.rejects(run(`save "${join(directory, 'missing', 'output.svg')}"`), /cannot write file/);
    await run('undo');
    await run('redo');
    const path = join(directory, 'output.svg');
    await run(`save "${path}"`);
    assert.match(await readFile(path, 'utf8'), /<rect id="r"/);
    await assert.rejects(run('redo'), /undo not allowed after io command/);
    await run('move r 5 0');
    await run(`read "${path}"`);
    assert.match(await run('show r'), /x=1 y=2/);
    await assert.rejects(run('undo'), /undo not allowed after io command/);
    await run('move r 2 0');
    const before = await run('tree');
    const invalid = join(directory, 'invalid.svg');
    await writeFile(invalid, '<svg><rect id="r"/><g id="r"/></svg>');
    await assert.rejects(run(`read "${invalid}"`), /id already exists/);
    assert.equal(await run('tree'), before);
    await run('undo');
    assert.match(await run('show r'), /x=1 y=2/);
    await run('canvas 500 400');
    await assert.rejects(run('undo'), /undo not allowed after io command/);
  } finally {
    await unlink(join(directory, 'output.svg')).catch(() => undefined);
    await unlink(join(directory, 'invalid.svg')).catch(() => undefined);
    await rmdir(directory);
  }
});
