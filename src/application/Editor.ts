import { EditorError } from '../domain/EditorError.js';
import { SvgDocument } from '../domain/SvgDocument.js';
import { EditorSession } from './EditorSession.js';
import { History } from './History.js';
import { ShapeFactory } from './ShapeFactory.js';
import { TreeFormatter } from './TreeFormatter.js';
import type { DocumentStore } from './ports/DocumentStore.js';
import type { Command } from './commands/Command.js';
import { CommandArguments } from './commands/CommandArguments.js';
import { CreateCommand } from './commands/CreateCommand.js';
import { DeleteCommand } from './commands/DeleteCommand.js';
import { MoveCommand } from './commands/MoveCommand.js';
import { ScaleCommand } from './commands/ScaleCommand.js';
import { SetCommand } from './commands/SetCommand.js';
import { GroupCommand } from './commands/GroupCommand.js';
import { UngroupCommand } from './commands/UngroupCommand.js';
import { AddToCommand } from './commands/AddToCommand.js';
import { ReorderCommand } from './commands/ReorderCommand.js';

export class Editor {
  private readonly session = new EditorSession();
  private readonly history = new History(this.session);
  private readonly formatter = new TreeFormatter();
  private readonly handlers: Map<string, (args: CommandArguments) => string | Promise<string>>;
  private readonly syntax = [
    'init [w] [h]', 'read <file.svg>', 'save [file.svg]', 'canvas [w] [h]',
    'create rect <id> <x> <y> <w> <h> [fill] [in <gid>]',
    'create circle <id> <cx> <cy> <r> [fill] [in <gid>]',
    'create ellipse <id> <cx> <cy> <rx> <ry> [fill] [in <gid>]',
    'create line <id> <x1> <y1> <x2> <y2> [stroke] [in <gid>]',
    'create text <id> <x> <y> "content" [in <gid>]', 'create g <id> [in <gid>]',
    'delete <id>', 'move <id> <dx> <dy>', 'scale <id> <factor>',
    'set <id> <attr> <value>', 'group <newGid> <id1> <id2>…',
    'ungroup <gid>', 'addto <gid> <id>', 'front <id>', 'back <id>',
    'tree [id]', 'show <id>', 'help', 'undo', 'redo',
  ];
  private readonly usage = [
    '', 'New drawing (init creates an empty canvas):',
    '  init 800 600', '  create circle c1 100 100 20 red', '  save preview.svg',
    '', 'Edit an existing drawing:',
    '  read preview.svg', '  tree', '  delete c1', '  save',
    '', 'Opening an SVG in VS Code does not load it into this CLI.',
    'After restarting, use read <file.svg> to continue editing.',
    'Save changes before refreshing the SVG preview.',
    'save without a path uses the read path, or the first successful save path after init.',
    'Saving another copy does not change that default path.',
    'Successful init/read/save or canvas resize blocks undo/redo until the next edit.',
  ];

  constructor(private readonly store: DocumentStore, factory: ShapeFactory) {
    const edit = (command: Command): string => this.history.execute(command);
    // Allowed command-name dispatch point; evolve to command registration later.
    this.handlers = new Map<string, (args: CommandArguments) => string | Promise<string>>([
      ['init', args => this.init(args)], ['read', args => this.read(args)],
      ['save', args => this.save(args)], ['canvas', args => this.canvas(args)],
      ['create', args => edit(new CreateCommand(args, factory))],
      ['delete', args => edit(new DeleteCommand(args))],
      ['move', args => edit(new MoveCommand(args))],
      ['scale', args => edit(new ScaleCommand(args))],
      ['set', args => edit(new SetCommand(args))],
      ['group', args => edit(new GroupCommand(args))],
      ['ungroup', args => edit(new UngroupCommand(args))],
      ['addto', args => edit(new AddToCommand(args))],
      ['front', args => edit(new ReorderCommand(args, true))],
      ['back', args => edit(new ReorderCommand(args, false))],
      ['tree', args => { args.count(0, 1); return this.formatter.tree(this.session.document(), args.rest(0)[0]); }],
      ['show', args => { args.count(1); return this.formatter.show(this.session.document(), args.at(0)); }],
      ['help', args => { args.count(0); return [...this.syntax, ...this.usage].join('\n'); }],
      ['undo', args => { args.count(0); return this.history.undo(); }],
      ['redo', args => { args.count(0); return this.history.redo(); }],
    ]);
  }

  async execute(tokens: readonly string[]): Promise<string> {
    const name = tokens[0];
    if (!name) return '';
    const handler = this.handlers.get(name);
    if (!handler) throw new EditorError(`unknown command: ${name}`);
    return handler(new CommandArguments(tokens.slice(1)));
  }
  private init(args: CommandArguments): string {
    args.count(0, 2);
    const values = args.rest(0);
    const document = new SvgDocument(values[0] === undefined ? 800 : args.number(0), values[1] === undefined ? 600 : args.number(1));
    this.session.replace(document);
    this.history.afterDocumentCommand();
    return `canvas ${document.width}x${document.height} created`;
  }
  private async read(args: CommandArguments): Promise<string> {
    args.count(1);
    const path = args.at(0);
    const { document, warnings } = await this.store.read(path);
    this.session.replace(document, path);
    this.history.afterDocumentCommand();
    return [...warnings, `read ${path} (${document.all().length} elements)`].join('\n');
  }
  private async save(args: CommandArguments): Promise<string> {
    args.count(0, 1);
    const document = this.session.document();
    const path = args.rest(0)[0] ?? this.session.path;
    if (!path) throw new EditorError('no file path. use save <file.svg>');
    await this.store.write(path, document);
    this.session.savedTo(path);
    this.history.afterDocumentCommand();
    return `saved to ${path} (${document.all().length} elements)`;
  }
  private canvas(args: CommandArguments): string {
    const document = this.session.document();
    args.count(0, 2);
    if (args.rest(0).length) {
      args.count(2);
      document.resize(args.number(0), args.number(1));
      this.history.afterDocumentCommand();
    }
    return `canvas ${document.width}x${document.height}`;
  }
}
