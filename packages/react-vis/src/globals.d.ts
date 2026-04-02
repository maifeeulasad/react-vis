// Type declarations for modules without TypeScript definitions

declare module 'global/window' {
  const window: Window & typeof globalThis;
  export default window;
}

declare module 'global/document' {
  const document: Document;
  export default document;
}
