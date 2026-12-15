import type { Shape } from '../domain/shapes/Shape.js';
import type { ShapeProvider, ShapeRecord } from '../extensions/ShapeProvider.js';
import { EditorError } from '../domain/EditorError.js';
/** Compatibility adapter; B can replace registrations with independent providers. */
export class BuiltinShapeProvider implements ShapeProvider {
  constructor(readonly type: string, private readonly Constructor: new(id:string)=>Shape) {}
  create(id:string,args:readonly string[]):Shape { const shape=new this.Constructor(id); shape.initialize(args); return shape; }
  read(record:ShapeRecord,children:readonly Shape[]):Shape {
    const shape=new this.Constructor(record.id);
    for(const [key,value] of Object.entries(record.attributes)) if(key !== 'id' && key !== 'data-kind') shape.set(key,value);
    if(shape.textContent !== undefined) {
      if(children.length) throw new EditorError('nested text markup is not supported');
      shape.set('text',record.text ?? '');
    } else if(shape.isContainer) children.forEach(child=>shape.append(child));
    else if(children.length || record.text?.trim()) throw new EditorError(`unexpected children in <${record.tag}>`);
    return shape;
  }
}
