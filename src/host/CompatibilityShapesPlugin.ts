import type { Plugin,PluginContext } from '../extensions/Plugin.js';
import { BuiltinShapeProvider } from './BuiltinShapeProvider.js';
import { Rect } from '../domain/shapes/Rect.js';
import { Circle } from '../domain/shapes/Circle.js';
import { Ellipse } from '../domain/shapes/Ellipse.js';
import { Line } from '../domain/shapes/Line.js';
import { Text } from '../domain/shapes/Text.js';
import { Group } from '../domain/shapes/Group.js';
import type { Shape } from '../domain/shapes/Shape.js';
export class CompatibilityShapesPlugin implements Plugin {
  activate(context:PluginContext):void {
    const constructors: Array<[string,new(id:string)=>Shape]> = [['rect',Rect],['circle',Circle],['ellipse',Ellipse],['line',Line],['text',Text],['g',Group]];
    for(const [name,Constructor] of constructors) context.registerShape(name,new BuiltinShapeProvider(name,Constructor));
  }
}
