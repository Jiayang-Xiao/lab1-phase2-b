import { EditorError } from '../domain/EditorError.js';
import { Rect } from '../domain/shapes/Rect.js';
import { Circle } from '../domain/shapes/Circle.js';
import { Ellipse } from '../domain/shapes/Ellipse.js';
import { Line } from '../domain/shapes/Line.js';
import { Text } from '../domain/shapes/Text.js';
import { Group } from '../domain/shapes/Group.js';
import type { Shape } from '../domain/shapes/Shape.js';

/** Allowed type-name dispatch point; replace with providers in the plugin phase. */
export class ShapeFactory {
  private readonly constructors = new Map<string, new (id: string) => Shape>([
    ['rect', Rect], ['circle', Circle], ['ellipse', Ellipse],
    ['line', Line], ['text', Text], ['g', Group],
  ]);
  empty(type: string, id: string): Shape {
    const Constructor = this.constructors.get(type);
    if (!Constructor) throw new EditorError(`unknown shape type: ${type} (is the plugin loaded?)`);
    return new Constructor(id);
  }
  create(type: string, id: string, args: readonly string[]): Shape {
    const shape = this.empty(type, id);
    shape.initialize(args);
    return shape;
  }
}
