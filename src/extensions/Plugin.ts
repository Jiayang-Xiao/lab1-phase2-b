import type { ShapeProvider } from './ShapeProvider.js';
import type { Command } from './Command.js';
import type { TreeDecorator } from './TreeDecorator.js';
import type { AttributeHandler } from './AttributeHandler.js';
import type { DirectoryReader } from './DirectoryReader.js';
import type { Shape } from '../domain/shapes/Shape.js';
export interface Contributions {
  shapes?: readonly string[];
  commands?: readonly string[];
  decorators?: readonly string[];
  attributes?: readonly string[];
}
export interface PluginManifest { name: string; contributes?: Contributions }
export interface PluginContext {
  readonly directory: DirectoryReader;
  createShape(type:string,id:string,args:readonly string[]):Shape;
  registerShape(name: string, provider: ShapeProvider): void;
  registerCommand(name: string, command: Command): void;
  registerDecorator(name: string, decorator: TreeDecorator): void;
  registerAttribute(name: string, handler: AttributeHandler): void;
}
export interface Plugin {
  activate(context: PluginContext, options?: unknown): void | Promise<void>;
}
