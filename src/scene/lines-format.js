// The file format of a figure of light lines (public/lines/*.lin, gzipped): COUNT pieces of 16 bytes each.
// Six int16 for the two ends of a piece, in units of REACH / 32767; three unused bytes; one uint8 for its strength.
export const COUNT = 2000;
export const REACH = 1.2;
export const BYTES = 16;
// A figure rebuilt from a picture matches it when seen from EYE on its axis (tools/trace.py puts each point on the
// ray through its pixel). The picture comes with its depth, public/img/<id>-depth.png: one byte for -DEPTH to DEPTH,
// at most GRID pixels a side.
export const EYE = 4.3;
export const DEPTH = 0.5;
export const GRID = 256;
