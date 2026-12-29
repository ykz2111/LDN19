// Compatibility entry: the vendored three.tsl.min.js build side-imports
// "./three.core.js" while the rest of the bundle imports three.core.min.js.
// Re-export the minified core so the module graph resolves in Node and browsers.
export * from './three.core.min.js';
