import { createFactory, createHost } from '../src/host/bootstrap.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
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

test('show and tree follow the assignment format for geometry, text and styles', async () => {
  const run = await setup();
  await run('init 400 300');
  await run('create g scene');
  await run('create rect r 1 2 3 4 blue in scene');
  await run('create circle c1 240 50 20 red in scene');
  await run('create ellipse e 10 20 3 4 in scene');
  await run('create line l 1 2 3 4 black in scene');
  await run('create text t 10 30 "Hello world" in scene');
  assert.equal(await run('show c1'), 'circle#c1  parent=g#scene\n  cx=240 cy=50 r=20\n  fill=red');
  assert.equal(await run('show t'), 'text#t  parent=g#scene\n  x=10 y=30\n  text="Hello world"');
  assert.equal(await run('tree scene'), [
    'g#scene', '├── rect#r  x=1 y=2 w=3 h=4 fill=blue',
    '├── circle#c1  cx=240 cy=50 r=20 fill=red',
    '├── ellipse#e  cx=10 cy=20 rx=3 ry=4',
    '├── line#l  (1,2) -> (3,4) stroke=black',
    '└── text#t  (10,30) "Hello world"',
  ].join('\n'));
  assert.equal(await run('show scene'), 'g#scene  parent=svg');
});

test('move, undo, redo and delete feedback identify the restored target', async () => {
  const run = await setup();
  await run('init');
  await run('create g scene');
  await run('create circle c1 100 100 20 red in scene');
  assert.equal(await run('move c1 30 0'), 'circle#c1 moved to (130,100)');
  assert.equal(await run('undo'), 'circle#c1 moved back to (100,100)');
  assert.equal(await run('redo'), 'circle#c1 moved to (130,100)');
  await run('delete c1');
  assert.equal(await run('undo'), 'circle#c1 restored into g#scene');
  assert.equal(await run('redo'), 'circle#c1 deleted');
  await run('undo');
  assert.equal(await run('move scene 0 20'), 'g#scene moved by (0,20)');
  assert.equal(await run('undo'), 'g#scene moved back by (0,-20)');
  await run('create line l 0 0 10 10');
  assert.equal(await run('move l 1 2'), 'line#l moved to (1,2) -> (11,12)');
  await run('set scene fill red');
  assert.equal(await run('undo'), 'g#scene updated: fill=(unset)');
  assert.equal(await run('redo'), 'g#scene updated: fill="red"');
});

const shapeCases: Array<[string, string, string[]]> = [
  ['rect', '1 2 3 4', ['x', 'y', 'width', 'height']],
  ['circle', '1 2 3', ['cx', 'cy', 'r']],
  ['ellipse', '1 2 3 4', ['cx', 'cy', 'rx', 'ry']],
  ['line', '1 2 3 4', ['x1', 'y1', 'x2', 'y2']],
  ['text', '1 2 "original"', ['x', 'y', 'text']],
  ['g', '', []],
];
for (const [type, params, geometry] of shapeCases) {
  test(`${type}: every whitelisted attribute supports set, undo and redo`, async () => {
    const run = await setup();
    await run('init');
    await run(`create ${type} item ${params}`);
    for (const attr of [...geometry, 'fill', 'stroke', 'stroke-width']) {
      const value = attr === 'text' ? 'new content' : ['fill', 'stroke'].includes(attr) ? '#abcdef' : '2.5';
      const before = await run('show item');
      const feedback = await run(`set item ${attr} "${value}"`);
      const after = await run('show item');
      assert.match(after, new RegExp(`${attr}=${attr === 'text' ? '"new content"' : value.replace('.', '\\.')}($|[ \\n])`));
      await run('undo');
      assert.equal(await run('show item'), before);
      assert.equal(await run('redo'), feedback);
      assert.equal(await run('show item'), after);
    }
    const before = await run('tree');
    await assert.rejects(run('set item unsupported 2'), /unknown attribute: unsupported/);
    await assert.rejects(run('set item stroke-width -1'), /must not be negative/);
    assert.equal(await run('tree'), before);
  });
}

for (const operation of [
  'create rect extra 0 0 1 1 in scene', 'delete node', 'move node 2.5 -1.5',
  'scale scene 2', 'set a fill blue', 'group pair a b', 'ungroup node',
  'addto target a', 'front a', 'back b',
]) {
  test(`${operation}: history restores geometry, parents and sibling positions`, async () => {
    const run = await setup();
    await run('init');
    await run('create g scene');
    await run('create rect a 1 2 3 4 in scene');
    await run('create circle b 10 20 5 in scene');
    await run('create g target in scene');
    await run('create g node in scene');
    await run('create text label 3 4 "nested" in node');
    const before = await run('tree');
    const feedback = await run(operation);
    const after = await run('tree');
    assert.notEqual(after, before);
    const undo = await run('undo');
    assert.doesNotMatch(undo, /undo completed/);
    assert.equal(await run('tree'), before);
    await assert.rejects(run('set a unsupported 2'), /unknown attribute/);
    assert.equal(await run('redo'), feedback);
    assert.equal(await run('tree'), after);
  });
}

test('floating coordinates, case-sensitive IDs and omitted paint survive serialization', async () => {
  const factory = await createFactory();
  const codec = new SvgCodec(factory);
  const run = await setup();
  await run('init');
  await run('create rect R 0.5 -1.5 2.5 3.5');
  await run('create rect r 0 0 1 1');
  assert.equal(await run('move R 0.25 0.5'), 'rect#R moved to (0.75,-1)');
  assert.match(await run('show r'), /x=0 y=0/);
  const document = codec.decode('<svg><rect id="R" x="0.5"/><line id="r"/></svg>').document;
  const xml = codec.encode(document);
  assert.doesNotMatch(xml, /fill=|stroke=/);
  assert.match(await run('tree'), /rect#R[\s\S]*rect#r/);
});

test('overflow halfway through a nested edit leaves the document and history intact', async () => {
  const run = await setup();
  await run('init');
  await run('create g scene');
  await run('create circle small 1 2 3 in scene');
  await run('create circle huge 1e308 2 3 in scene');
  const before = await run('tree');
  await assert.rejects(run('scale scene 2'), /invalid number/);
  assert.equal(await run('tree'), before);
  await run('undo');
  await assert.rejects(run('show huge'), /no such shape/);
});
