// How each figure is turned towards the viewer at its stop: turn around the upright axis, extra tilt (radians),
// and a size. Figures rebuilt from a picture are reliefs, so they only turn a little.
const relief = { turn: -0.22, tilt: -0.06 };
export const VIEWS = {
    bits: { turn: -0.6, tilt: 0.2 },
    uav: { turn: -0.55, tilt: 0.22 },
    vending: { ...relief, size: 1.1 },
    wheel: { ...relief, size: 1.15 },
    vr: { ...relief, size: 1.15 },
    book: relief,
    softbox: { ...relief, size: 1.1 },
    ship: relief,
    walker: { ...relief, size: 1.1 },
    parking: relief,
    probe: relief,
    joyce: relief
};
