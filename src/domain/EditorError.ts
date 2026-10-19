export class EditorError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EditorError';
  }

  static number(value: string | undefined, name: string): number {
    const result = value === undefined || value.trim() === '' ? NaN : Number(value);
    if (!Number.isFinite(result)) throw new EditorError(`invalid number: ${name}`);
    return result;
  }
}
