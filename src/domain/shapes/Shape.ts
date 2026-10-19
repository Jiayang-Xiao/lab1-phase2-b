import { EditorError } from '../EditorError.js';

/** Composite component. State is exposed through copies, never mutable bags. */
export abstract class Shape {
  protected readonly attributes = new Map<string, string>();
  private owner: Shape | null = null;

  constructor(readonly id: string) {
    if (!id || /\s/.test(id)) throw new EditorError('id must be nonempty and contain no whitespace');
  }

  abstract readonly type: string;
  abstract initialize(args: readonly string[]): void;
  abstract move(dx: number, dy: number): void;
  abstract scale(factor: number): void;
  abstract clone(): Shape;

  get parent(): Shape | null { return this.owner; }
  get children(): readonly Shape[] { return []; }
  get isContainer(): boolean { return false; }
  get textContent(): string | undefined { return undefined; }

  attachTo(parent: Shape | null): void { this.owner = parent; }
  getAttributes(): Readonly<Record<string, string>> { return Object.fromEntries(this.attributes); }

  set(name: string, value: string): void {
    if (!['fill', 'stroke', 'stroke-width'].includes(name)) {
      throw new EditorError(`unknown attribute: ${name}`);
    }
    if (name === 'stroke-width' && EditorError.number(value, name) < 0) {
      throw new EditorError('stroke-width must not be negative');
    }
    this.attributes.set(name, value);
  }

  append(_shape: Shape): void { throw new EditorError(`not a container: ${this.id}`); }
  insert(_index: number, _shape: Shape): void { throw new EditorError(`not a container: ${this.id}`); }
  remove(_shape: Shape): void { throw new EditorError(`not a container: ${this.id}`); }

  describe(): string {
    const attrs = [...this.attributes].map(([key, value]) => `${key}=${value}`).join(' ');
    const content = this.textContent === undefined ? '' : ` ${JSON.stringify(this.textContent)}`;
    return `${this.type}#${this.id}${attrs ? `  ${attrs}` : ''}${content}`;
  }

  protected copyTo(target: Shape): void {
    for (const [key, value] of this.attributes) target.attributes.set(key, value);
  }
}
