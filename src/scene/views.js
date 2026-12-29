// How each sculpture is turned towards the viewer at its stop: turn around the upright axis, extra tilt (radians),
// and a size for those that fill their box to the corners.
export const VIEWS = {
    bits: { turn: -0.6, tilt: 0.25 },
    cornell: { turn: -0.25, tilt: -0.05, size: 0.9 },
    egg: { turn: 0 },
    puffer: { turn: -0.45 },
    palette: { turn: -0.3, tilt: -0.1 },
    robot: { turn: -0.4, tilt: -0.1 },
    vending: { turn: -0.5, tilt: -0.05 },
    wheel: { turn: -0.55, tilt: 0.12 },
    vr: { turn: -0.6 },
    book: { turn: -0.35, tilt: 0.25 },
    softbox: { turn: -0.75, tilt: -0.1 },
    ship: { turn: -0.75, tilt: 0.15 },
    walker: { turn: -0.7, tilt: -0.05 },
    parking: { turn: -0.45, tilt: 0.1, size: 1.22 },
    probe: { turn: -0.4 },
    crt: { turn: -0.4 },
    turtle: { turn: -0.6, tilt: 0.25 }
};
