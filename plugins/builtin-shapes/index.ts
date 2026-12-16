import { EditorError, Group } from '../../src/public.js';
import type { Plugin, PluginContext, Shape, ShapeProvider, ShapeRecord } from '../../src/public.js';
import { Rect } from './Rect.js';
import { Circle } from './Circle.js';
import { Ellipse } from './Ellipse.js';
import { Line } from './Line.js';
import { Text } from './Text.js';

/** Share Phase 1's parsing rules while keeping construction local to the plugin. */
class BuiltinProvider implements ShapeProvider {
  constructor(readonly type: string, private readonly ShapeClass: new (id: string) => Shape) {}

  create(id: string, args: readonly string[]): Shape {
    const shape = new this.ShapeClass(id);
    shape.initialize(args);
    return shape;
  }

  read(record: ShapeRecord, children: readonly Shape[]): Shape {
    const shape = new this.ShapeClass(record.id);
    for (const [key, value] of Object.entries(record.attributes)) {
      if (key !== 'id' && key !== 'data-kind') shape.set(key, value);
    }
    if (shape.isContainer) {
      children.forEach(child => shape.append(child));
    } else if (shape.textContent !== undefined) {
      if (children.length) throw new EditorError('nested text markup is not supported');
      shape.set('text', record.text ?? '');
    } else if (children.length || record.text?.trim()) {
      throw new EditorError(`unexpected children in <${record.tag}>`);
    }
    return shape;
  }
}

export class BuiltinShapesPlugin implements Plugin {
  activate(context: PluginContext): void {
    const providers = [
      new BuiltinProvider('rect', Rect),
      new BuiltinProvider('circle', Circle),
      new BuiltinProvider('ellipse', Ellipse),
      new BuiltinProvider('line', Line),
      new BuiltinProvider('text', Text),
      new BuiltinProvider('g', Group),
    ];
    for (const provider of providers) context.registerShape(provider.type, provider);
  }
}

export default new BuiltinShapesPlugin();
