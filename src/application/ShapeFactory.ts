import { EditorError } from '../domain/EditorError.js';
import type { Shape } from '../domain/shapes/Shape.js';
import type { ShapeRecord } from '../extensions/ShapeProvider.js';
import { ExtensionRegistry } from '../extensions/ExtensionRegistry.js';
export class ShapeFactory {
  constructor(readonly registry: ExtensionRegistry) {}
  create(type: string, id: string, args: readonly string[]): Shape {
    return this.registry.createShape(type,id,args);
  }
  read(record: ShapeRecord, children: readonly Shape[]): Shape {
    const kind = record.attributes['data-kind'];
    const provider = (kind && this.registry.getShape(kind)) || this.registry.getShape(record.tag);
    if (!provider) throw new EditorError(`unknown shape type: ${record.tag} (is the plugin loaded?)`);
    const shape = provider.read(record, children);
    if (shape.id !== record.id) throw new EditorError('shape provider changed the requested id');
    shape.validate();
    return shape;
  }
}
