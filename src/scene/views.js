// How each figure is turned towards the viewer at its stop: turn around the upright axis and extra tilt (radians),
// and how far it reaches to the sides and up and down (1 = the whole figure space), which decides how large it is drawn.
// Figures rebuilt from a picture are reliefs, so they only turn a little; their extent is that of the picture.
const relief = { turn: -0.22, tilt: -0.06 };
export const VIEWS = {
    bits: { turn: -0.6, tilt: 0.2, extent: [0.8, 0.8] },
    uav: { turn: -0.55, tilt: 0.22, extent: [0.95, 0.8] },
    vending: { ...relief, extent: [0.72, 1] },
    wheel: { ...relief, extent: [1, 0.49] },
    vr: { ...relief, extent: [1, 0.51] },
    book: { ...relief, extent: [0.79, 0.8] },
    softbox: { ...relief, extent: [1, 0.42] },
    ship: { ...relief, extent: [1, 0.8] },
    walker: { ...relief, extent: [0.5, 1] },
    parking: { ...relief, extent: [1, 0.67] },
    probe: { ...relief, extent: [0.83, 0.9] },
    joyce: { ...relief, extent: [1, 0.8] }
};
