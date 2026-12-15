import type { Shape } from '../domain/shapes/Shape.js';
import type { SvgDocument } from '../domain/SvgDocument.js';
export interface AttributeHandler {
  handles(shape: Shape, attribute: string): boolean;
  apply(document: SvgDocument, shapeId: string, attribute: string, value: string): void;
  read?(shape: Shape, attribute: string): string | undefined;
}
