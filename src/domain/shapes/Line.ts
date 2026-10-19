import { GeometricShape } from './GeometricShape.js';

export class Line extends GeometricShape {
  readonly type = 'line';
  protected readonly geometry = ['x1', 'y1', 'x2', 'y2'];
  protected readonly xCoordinates = ['x1', 'x2'];
  protected readonly yCoordinates = ['y1', 'y2'];
  protected override readonly paint = 'stroke';
  override clone(): Line { const copy = new Line(this.id); this.copyTo(copy); return copy; }
}
