import type { Shape } from '../domain/shapes/Shape.js';
export interface ShapeRecord {
  readonly id: string;
  readonly tag: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly text?: string;
}
export interface ShapeProvider {
  readonly type: string;
  readonly syntax?: string;
  /** Check the parent before resolving any nested (possibly unsupported) tags. */
  validateContent?(record: ShapeRecord, hasElements: boolean): void;
  create(id: string, args: readonly string[]): Shape;
  read(record: ShapeRecord, children: readonly Shape[]): Shape;
}
