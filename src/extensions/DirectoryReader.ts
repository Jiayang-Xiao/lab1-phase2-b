export interface DirectoryEntry {
  readonly name:string;
  readonly kind:'directory'|'file'|'link'|'other';
}
export interface DirectoryReader {
  currentDirectory():string;
  list(path:string):Promise<readonly DirectoryEntry[]>;
}
