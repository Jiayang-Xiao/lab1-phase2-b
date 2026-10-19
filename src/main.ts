import { Editor } from './application/Editor.js';
import { ShapeFactory } from './application/ShapeFactory.js';
import { FileDocumentStore } from './infrastructure/FileDocumentStore.js';
import { SvgCodec } from './infrastructure/SvgCodec.js';
import { Repl } from './cli/Repl.js';

// Composition root: concrete infrastructure is wired only here.
const factory = new ShapeFactory();
const store = new FileDocumentStore(new SvgCodec(factory));
await new Repl(new Editor(store, factory)).run();
