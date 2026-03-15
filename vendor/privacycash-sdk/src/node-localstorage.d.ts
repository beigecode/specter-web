declare module 'node-localstorage' {
  export class LocalStorage {
    constructor(path: string, quota?: number);
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
    clear(): void;
  }
}
