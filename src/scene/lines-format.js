// The file format of a figure of light lines (public/lines/*.lin, gzipped): COUNT pieces of 16 bytes each.
// Six int16 for the two ends of a piece, in units of REACH / 32767; three unused bytes; one uint8 for its strength.
export const COUNT = 3000;
export const REACH = 1.2;
export const BYTES = 16;
/** The length of a piece, in figure units, unless a figure has more line than COUNT such pieces. */
export const STEP = 0.016;
