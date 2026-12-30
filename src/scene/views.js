// How each figure is turned towards the viewer at its stop: turn around the upright axis and extra tilt (radians),
// and how far it reaches to the sides and up and down (1 = the whole figure space), which decides how large it is drawn.
// Figures rebuilt from a picture are reliefs, so they only turn a little; their extent is that of the picture
// (tools/trace.py writes it into traces/<id>.json; the tests compare the two).
const relief = { turn: -0.22, tilt: -0.06 };
export const VIEWS = {
    bits: { turn: -0.6, tilt: 0.2, extent: [0.8, 0.8] },
    uav: { turn: -0.55, tilt: 0.22, extent: [0.95, 0.8] },
    vending: { ...relief, extent: [0.61, 1] },
    wheel: { ...relief, extent: [1, 0.49] },
    vr: { ...relief, extent: [1, 0.82] },
    book: { ...relief, extent: [1, 0.91] },
    tablet: { turn: -0.5, tilt: 0.24, extent: [0.98, 0.76] },
    house: { turn: -0.5, tilt: 0.2, extent: [1, 0.97] },
    softbox: { ...relief, extent: [1, 0.42] },
    ship: { ...relief, extent: [0.94, 1] },
    walker: { ...relief, extent: [0.6, 1] },
    parking: { ...relief, extent: [1, 0.65] },
    probe: { ...relief, extent: [1, 0.91] },
    joyce: { ...relief, extent: [1, 0.8] }
};
