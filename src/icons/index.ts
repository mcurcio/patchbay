// The icons layer (@mcurcio/patchbay/icons): the icon set, Lucide's icons drawn on the glyph grid (docs/icons.md).
// It is the lowest layer, importing no other, so every other layer may draw with it; lucide-react stays an import,
// so an app's bundler keeps only the icons it uses. Its stylesheet is emitted as dist/icons.css, which dist/icons.js
// imports itself.
export * from "./glyphs";
