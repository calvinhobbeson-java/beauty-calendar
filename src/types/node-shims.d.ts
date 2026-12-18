// Минимальные объявления модулей Node, которые нужны только vite.config.ts
// при сборке service worker. @types/node в проект не добавляем.

declare module 'node:fs' {
  export interface Dirent {
    name: string
    isDirectory(): boolean
    isFile(): boolean
  }

  export function readdirSync(
    path: string,
    options: { withFileTypes: true },
  ): Dirent[]
  export function readFileSync(path: string): Uint8Array
  export function writeFileSync(
    path: string,
    data: string,
    encoding?: string,
  ): void
}

declare module 'node:path' {
  export function join(...parts: string[]): string
  export function resolve(...parts: string[]): string
}

declare module 'node:crypto' {
  export interface Hash {
    update(data: string | Uint8Array): Hash
    digest(encoding: 'hex'): string
  }

  export function createHash(algorithm: string): Hash
}
