// Shared by the figure tool (tools/figures.mjs) and the browser.
// A figure is COUNT line segments. One segment is 16 bytes: two end points as int16 (REACH is 32767), then the
// outward direction of the surface it lies on as int8, then its strength as uint8. The file is gzipped.
export const COUNT = 20000;
export const REACH = 1.2;
export const BYTES = 16;
