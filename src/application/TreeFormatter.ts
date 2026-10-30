import type { SvgDocument } from '../domain/SvgDocument.js';
import type { Shape } from '../domain/shapes/Shape.js';

export class TreeFormatter {
  tree(document: SvgDocument, id?: string): string {
    if (id !== undefined) {
      const shape = document.find(id);
      return [shape.describe(), ...this.children(shape.children, '')].join('\n');
    }
    return [`svg (${document.width}x${document.height})`, ...this.children(document.children, '')].join('\n');
  }
  show(document: SvgDocument, id: string): string {
    const shape = document.find(id);
    const parent = shape.parent;
    const parentLabel = parent?.parent ? `${parent.type}#${parent.id}` : 'svg';
    return [
      `${shape.type}#${shape.id}  parent=${parentLabel}`,
      ...[shape.geometrySummary(), shape.styleSummary(),
        shape.textContent === undefined ? '' : `text=${JSON.stringify(shape.textContent)}`]
        .filter(Boolean).map(line => `  ${line}`),
    ].join('\n');
  }
  private children(shapes: readonly Shape[], prefix: string): string[] {
    return shapes.flatMap((shape, index) => {
      const last = index === shapes.length - 1;
      return [
        `${prefix}${last ? '└── ' : '├── '}${shape.describe()}`,
        ...this.children(shape.children, prefix + (last ? '    ' : '│   ')),
      ];
    });
  }
}
