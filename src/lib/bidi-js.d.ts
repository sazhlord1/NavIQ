declare module 'bidi-js' {
  export default function factory(): {
    getEmbeddingLevels(s: string, dir?: 'ltr' | 'rtl' | 'auto'): { levels: Uint8Array; paragraphs: { start: number; end: number; level: number }[] }
    getMirroredCharacter(c: string): string | null
  }
}
