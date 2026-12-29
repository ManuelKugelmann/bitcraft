// The one source for the page, the 3D scene and the printed CV.
// Facts come from bitcraft.org and the public repositories on github.com/ManuelKugelmann.

const GH = 'https://github.com/ManuelKugelmann';
const PAGES = 'https://manuelkugelmann.github.io';

export const person = {
    name: 'Manuel Kugelmann',
    company: 'Bitcraft IT Consulting',
    role: 'Senior software engineer',
    place: 'Munich area, Germany',
    claim: 'Real-time graphics, simulation and the software around them.',
    intro:
        'Freelance engineer since 2011, with more than 20 years of experience, mostly in C++, C# and Unity. I build renderers, simulators, ' +
        'native plugins, industrial measurement systems and complete products from the hardware interface to the user interface.',
    links: [
        { label: 'LinkedIn', href: 'https://www.linkedin.com/in/mkugelmann' },
        { label: 'Xing', href: 'https://www.xing.com/profile/Manuel_Kugelmann' },
        { label: 'GitHub', href: GH },
        { label: 'bitcraft.org', href: 'https://bitcraft.org/' }
    ],
    imprint: 'https://bitcraft.org/imprint/'
};

// Stations of the flight, newest first. `id` names the sculpture (tools/sculptures.mjs) and its thumbnail;
// `short` is the title on the distant bubble where the full one is too long.
export const stations = [
    {
        id: 'cornell',
        object: 'Cornell box',
        title: 'VisCache',
        years: '2026',
        client: 'Own research',
        role: 'Author',
        lead: 'Fewer shadow rays for real-time path tracing, without bias.',
        points: [
            'A multi-level hash cache predicts visibility; a correction ray is traced only where the prediction is uncertain.',
            'Builds on my 2006 work on prediction with correction at Ulm University.',
            'In my static-scene tests it saves 3 to 94 % of the shadow rays at matched quality. Paper draft in progress.'
        ],
        tags: ['C++', 'Slang', 'Falcor', 'Path tracing', 'ReSTIR'],
        links: [{ label: 'Code and results', href: `${GH}/VisCache` }],
        image: { src: 'viscache.webp', alt: 'Sponza atrium: render, traced rays, cache maturity and variance side by side' },
        accent: '#e89a55'
    },
    {
        id: 'egg',
        object: 'Dragon egg',
        title: 'Drago-Go',
        years: '2026',
        client: 'Own project',
        role: 'Design and development',
        lead: 'A learning game that puts dragons on the map outside your door.',
        points: [
            'Children walk, meet dragons on a real map and win them over by solving school exercises.',
            'Runs in the browser and installs as an app on Android.',
            '3D map with terrain relief and buildings from open geodata.'
        ],
        tags: ['three.js', 'JavaScript', 'PWA', 'Vector tiles'],
        links: [
            { label: 'Play', href: `${PAGES}/Drago-Go/` },
            { label: 'Code', href: `${GH}/Drago-Go` }
        ],
        image: { src: 'drago.webp', alt: 'Title screen of Drago-Go: a small dragon on a snowy hill above a village' },
        accent: '#8fbf9f'
    },
    {
        id: 'puffer',
        object: 'Pufferfish',
        title: 'Super Lompi Land',
        years: '2026',
        client: 'Own project',
        role: 'Design and development',
        lead: 'An underwater platformer about a small pufferfish and its friends.',
        points: [
            'Biomes from the shallow lagoon to the deep trench, with a flock of rescued friends that swims as boids.',
            'Music layers grow with the animals and plants nearby.',
            'Split screen for two, and a multiplayer preview.'
        ],
        tags: ['Phaser', 'Matter.js', 'JavaScript', 'PWA'],
        links: [
            { label: 'Play', href: `${PAGES}/SuperLompiLand/` },
            { label: 'Code', href: `${GH}/SuperLompiLand` }
        ],
        image: { src: 'lompi.webp', alt: 'A pufferfish and a sea turtle swimming over a coral reef in Super Lompi Land' },
        accent: '#8fc3d9'
    },
    {
        id: 'palette',
        object: 'Painter’s palette',
        title: 'SoftPalette',
        years: '2026',
        client: 'Own project',
        role: 'Author',
        lead: 'Turns a handful of colours into a smooth colour grade.',
        points: [
            'Maps any image into a palette you choose, live in the browser.',
            'Builds a 3D lookup table in which every cell is a distance-weighted blend of the palette colours.',
            'The table can be used for real-time colour grading in a game or a film.'
        ],
        tags: ['3D LUT', 'Colour grading', 'JavaScript'],
        links: [
            { label: 'Try it', href: `${PAGES}/SoftPalette/` },
            { label: 'Code', href: `${GH}/SoftPalette` }
        ],
        image: { src: 'softpalette.webp', alt: 'SoftPalette: palette presets on the left, a hue test image before and after grading, and the lookup table controls' },
        accent: '#e3b3a0'
    },
    {
        id: 'robot',
        short: 'BitBot',
        object: 'Robot head',
        title: 'BitBot and MinMCPSharp',
        years: '2025 – 2026',
        client: 'Open source',
        role: 'Author',
        lead: 'Tools that let AI agents work freely without wrecking the machine.',
        points: [
            'BitBot runs coding assistants in isolated dev containers and keeps critical files out of their reach.',
            'MinMCPSharp is a small Model Context Protocol server and client for .NET and Unity, over HTTP and stdio.'
        ],
        tags: ['C#', '.NET', 'Unity', 'MCP', 'Dev containers', 'Shell'],
        links: [
            { label: 'BitBot', href: `${GH}/BitBot` },
            { label: 'MinMCPSharp', href: `${GH}/MinMCPSharp` }
        ],
        accent: '#c2c7ee'
    },
    {
        id: 'vending',
        short: 'Coffee stations',
        object: 'Self-service coffee station',
        title: 'Coffee stations, payment and fleet management',
        years: '2020 – 2023',
        client: 'iovent GmbH',
        role: 'Full-stack developer',
        lead: 'One system from the coin slot to the fleet dashboard.',
        points: [
            'iovent builds self-service coffee stations and the cloud platform that runs them.',
            'Software on the machine: embedded Linux and the hardware interface.',
            'Payment, back end and web front end for running a whole fleet.'
        ],
        tags: ['C#', 'ASP.NET Core', 'MongoDB', 'Angular', 'Embedded Linux'],
        links: [{ label: 'iovent', href: 'https://www.iovent.net/' }],
        accent: '#ee8b6b'
    },
    {
        id: 'wheel',
        short: 'Driving simulation',
        object: 'Driving simulator',
        title: 'Automotive simulation plugins',
        years: '2017 – 2020',
        client: 'Usaneers GmbH, for BMW and VW',
        role: 'Graphics and systems developer',
        lead: 'Connecting game engines to the networks and displays of real cars.',
        points: [
            'Open Simulation Interface for Unity and Unreal Engine 4, with protobuf and ZeroMQ.',
            'Native Unity plugin for the Ramses renderer, with OpenGL and DirectX interop.',
            'SOME/IP plugin, packet sniffer and dissector for in-car network traffic.'
        ],
        tags: ['C++', 'C#', 'Unity', 'Unreal Engine', 'protobuf', 'SOME/IP', 'OpenGL', 'DirectX'],
        links: [
            { label: 'Usaneers', href: 'https://www.usaneers.de/' },
            { label: 'Ramses', href: 'https://github.com/bmwcarit/ramses' },
            { label: 'Open Simulation Interface', href: 'https://www.asam.net/standards/detail/osi/' }
        ],
        accent: '#9db4d6'
    },
    {
        id: 'vr',
        object: 'VR headset',
        title: 'Flux VR',
        years: '2016 – 2017',
        client: 'Usaneers GmbH',
        role: 'VR developer',
        lead: 'A car interior in VR that you operate with your own hands.',
        points: [
            'Unity VR setup with Leap Motion hand tracking, calibration and inverse kinematics.',
            'Virtual mirrors and working touch screens, tuned for VR frame rates.',
            'Usability tests of the whole setup.'
        ],
        tags: ['Unity', 'C#', 'VR', 'Leap Motion', 'Inverse kinematics'],
        accent: '#8ecfc4'
    },
    {
        id: 'book',
        short: 'tigerbooks',
        object: 'Pop-up book',
        title: 'tigerbooks and TigerCreate',
        years: '2013 – 2016',
        client: 'Tiger Media GmbH',
        role: 'Developer and team coach',
        lead: 'Interactive children’s books, and the editor that makes them.',
        points: [
            'Turned a Flash and Unity code base into one consistent framework with back-end binding.',
            'Augmented reality content and a native EPUB 3 reader.',
            'Build pipeline that produces custom iOS and Android apps straight from the editor.'
        ],
        tags: ['Unity', 'C#', 'Python', 'iOS', 'Android', 'EPUB 3', 'CI'],
        accent: '#f0b450'
    },
    {
        id: 'softbox',
        object: 'Photo studio',
        title: 'set.a.light 3D',
        years: '2011 – 2013',
        client: 'elixxier Software GmbH',
        role: 'Developer',
        lead: 'A photo studio you can light before you book it.',
        points: [
            'Custom physically based rendering, built into Unity’s render pipeline.',
            'A photometric method for measuring large light sources, so virtual softboxes match real ones.',
            'Scene editor, content tools, licensing, installer and updater.'
        ],
        tags: ['Unity', 'C#', 'PBR', 'Photometry', 'Windows', 'macOS'],
        links: [{ label: 'set.a.light 3D', href: 'https://www.elixxier.com/en/set-a-light-3d/' }],
        image: {
            src: 'setalight.webp', alt: 'A virtual studio in set.a.light 3D: a camera on a tripod and an octagonal softbox pointed at a seated model',
            credit: 'set.a.light 3D, version 2.5. Image: elixxier Software GmbH, press material', source: 'https://www.elixxier.com/en/press/'
        },
        accent: '#ffe6b8'
    },
    {
        id: 'ship',
        short: 'Real-time MMOs',
        object: 'Star fighter',
        title: 'Persistent real-time MMOs',
        years: '2009 – 2011',
        client: 'Chimera Entertainment GmbH',
        role: 'Game and network developer',
        lead: 'Europe in Flames, Skylancer and Mission Genesis, on one shared framework.',
        points: [
            'ChBgLib, an MMO framework for more than 1,000 concurrent players: RPC, persistence, entity graph, code generation.',
            'Client and network architecture, physics, AI and latency hiding.'
        ],
        tags: ['C#', 'Unity', 'Silverlight', 'Networking', 'AI'],
        accent: '#f07f4f'
    },
    {
        id: 'walker',
        short: 'Pedestrian models',
        object: 'Pedestrian',
        title: 'Generative pedestrian models',
        years: '2007',
        client: 'Diploma thesis',
        role: 'Author',
        lead: 'Teaching a machine what people on the street look like.',
        points: [
            'Generative shape and texture models for matching and synthesising pedestrians.',
            'Dimensionality reduction, machine learning and a tool chain for experiments on a Linux cluster.'
        ],
        tags: ['Machine learning', 'Computer vision', 'Generative models'],
        accent: '#d9cf7a'
    },
    {
        id: 'parking',
        short: 'Automatic parking',
        object: 'Car tower',
        title: 'Sensors for automatic parking',
        years: '2001 – 2024',
        client: 'PALIS and Parking Technologies GmbH',
        role: 'Solo developer',
        lead: 'Measuring and positioning inside car parks that park the car for you.',
        points: [
            'PALIS makes fully automatic car parks. Its best-known system runs inside the car towers of the Volkswagen Autostadt in Wolfsburg.',
            'Linux-based measuring and positioning system for automatic car parks.',
            'Sensor preprocessing and administration tools.',
            'Extended and kept current over more than two decades.'
        ],
        tags: ['C++', 'Qt', 'Linux', 'Sensors', 'Industrial automation'],
        links: [{ label: 'PALIS', href: 'https://www.palis.de/' }],
        image: {
            src: 'autostadt.webp', alt: 'Glass facade of a car tower at the Autostadt in Wolfsburg',
            credit: 'Car tower at the Autostadt, Wolfsburg. Photo: Triple-green, CC BY-SA 2.0, cropped', source: 'https://commons.wikimedia.org/wiki/File:Ausliefert%C3%BCrme_(37289468880).jpg'
        },
        accent: '#e8604a'
    },
    {
        id: 'probe',
        short: 'Neural-net probe',
        object: 'Space probe',
        title: 'A probe steered by a neural net',
        years: '1998 – 2000',
        client: 'Jugend forscht',
        role: 'Project lead',
        lead: 'A semi-autonomous probe, simulated inside the Quake engine.',
        points: [
            'Physics and sensor simulation, path planning and a neural network at the controls.',
            'Entry for Germany’s youth science competition, built as a team of three.'
        ],
        tags: ['QuakeC', 'Neural networks', 'Simulation'],
        accent: '#9fbfe8'
    },
    {
        id: 'crt',
        short: 'Quake mods',
        object: 'CRT monitor',
        title: 'Quake, then and now',
        years: '1996 – 1998, 2025',
        client: 'Own projects',
        role: 'Modder',
        lead: 'It started with multiplayer mods and never quite stopped.',
        points: [
            'CFRAG and DMF: multiplayer mods with their own effects, skins, maps and game code.',
            'PluQ: an experiment that splits the Quake engine into a back end and a separate front end.'
        ],
        tags: ['QuakeC', 'C', 'Level design', 'IPC'],
        links: [{ label: 'PluQ', href: `${GH}/PluQ` }],
        accent: '#d9a05a'
    },
    {
        id: 'turtle',
        short: 'Logo turtle',
        object: 'Logo turtle',
        title: 'Forward 100, right 90',
        years: '1991',
        client: 'Where it began',
        role: 'Kid with a computer',
        lead: 'Small games and animations in Logo, BASIC and Pascal.',
        points: ['Procedural graphics and pixel art, years before I knew the words for them.'],
        tags: ['Logo', 'BASIC', 'Pascal'],
        accent: '#a9d99a'
    }
];

// Everything, for the CV. Newest first.
export const history = [
    { when: '2025 – now', what: 'Open-source and research projects', who: 'Own work', how: 'VisCache, BitBot, MinMCPSharp, SoftPalette, browser games' },
    { when: '11/2023 – 02/2024', what: 'Sensor preprocessing system, extension', who: 'PALIS Projects & Engineering', how: 'C++, Qt, Linux' },
    { when: '07/2020 – 09/2023', what: 'Vending machine, payment and fleet management software', who: 'iovent GmbH', how: 'C#, ASP.NET Core, MongoDB, Angular, embedded Linux' },
    { when: '03/2020 – 05/2020', what: 'Packet sniffer and SOME/IP dissector', who: 'Usaneers GmbH', how: 'Network analysis' },
    { when: '02/2020 – 05/2020', what: 'Bluetooth LE hardware control app, technical consulting', who: 'NEXT Munich', how: 'Mobile, Bluetooth LE' },
    { when: '10/2019 – 04/2020', what: 'SOME/IP native plugin for Unity', who: 'Usaneers GmbH', how: 'C++, C#' },
    { when: '11/2018 – 03/2020', what: 'Ramses renderer native plugin for Unity', who: 'Usaneers GmbH', how: 'C++, OpenGL, DirectX' },
    { when: '04/2019 – 01/2020', what: 'Open Simulation Interface plugins for Unity and Unreal Engine 4', who: 'Usaneers GmbH', how: 'C#, C++, protobuf, ZeroMQ' },
    { when: '11/2017 – 02/2018', what: 'OBJ loader, motion capture and multichannel audio plugins for Unity', who: 'Usaneers GmbH', how: 'C#, C++' },
    { when: '02/2017 – 03/2017', what: 'VR showroom with planar reflections', who: 'Augmented Minds GbR', how: 'Unity, VR' },
    { when: '10/2016 – 10/2017', what: 'Flux VR, automotive VR setup', who: 'Usaneers GmbH', how: 'Unity, Leap Motion' },
    { when: '07/2016 – 05/2017', what: 'Virtual screen plugin for Unreal Engine 4', who: 'Usaneers GmbH', how: 'C++, DirectShow, VR' },
    { when: '03/2015 – 11/2015', what: 'Das Tal (MMO): wind effects and custom shadow mapping', who: 'The Fairytale Distillery', how: 'Shaders, real-time rendering' },
    { when: '11/2013 – 01/2016', what: 'tigerbooks and TigerCreate media platform', who: 'Tiger Media GmbH', how: 'Unity, C#, Python, iOS, Android' },
    { when: '10/2013 – 11/2013', what: 'Instrument cluster prototype', who: 'Usaneers GmbH', how: 'Unity, data binding' },
    { when: '09/2013 – 10/2013', what: 'Children’s apps, among them Der kleine Drache Kokosnuss, Yakari and Lesestart', who: 'NEXT Munich', how: 'Unity, mobile' },
    { when: '05/2013 – 05/2015', what: 'Sensor preprocessing system, extension', who: 'PALIS Projects & Engineering', how: 'C++, Qt, Linux' },
    { when: '12/2011 – 07/2013', what: 'set.a.light 3D, photo studio simulation', who: 'elixxier Software GmbH', how: 'Unity, C#, physically based rendering' },
    { when: '06/2009 – 09/2011', what: 'Real-time MMOs and the ChBgLib framework', who: 'Chimera Entertainment GmbH', how: 'C#, Unity, Silverlight, networking' },
    { when: '06/2001 – 07/2009', what: 'Sensor preprocessing system', who: 'Parking Technologies GmbH', how: 'C++, Linux' }
];

export const education = [
    { when: '2001 – 2007', what: 'Diplom in computer science (media informatics)', who: 'Ulm University' },
    { when: '02/2007 – 09/2007', what: 'Diploma thesis: Generative Pedestrian Shape-Texture Models for Matching and Synthesis', who: '' },
    { when: '04/2006 – 07/2006', what: 'Teaching assistant: Simulation Algorithms for Animation and Visual Effects', who: 'Ulm University' },
    { when: '11/2005 – 12/2006', what: 'Student research: Efficient Adaptive Global Illumination Algorithms', who: 'Ulm University' },
    { when: '01/2005 – 10/2005', what: 'Animal Race, 3D racing game: project lead and architect, team of 15', who: '' },
    { when: '10/2003 – 05/2004', what: 'High Speed Ray Tracer, a two-person student project', who: '' }
];

export const skills = [
    { area: 'Languages', items: 'C++, C, C#, Python, TypeScript, JavaScript, SQL, HLSL, Cg' },
    { area: 'Graphics and simulation', items: 'Unity, Unreal Engine, OpenGL, DirectX, light transport, PBR, VR and AR' },
    { area: 'Applications', items: '.NET, ASP.NET Core, WPF, Qt, Angular, MongoDB' },
    { area: 'Machine learning', items: 'TensorFlow, computer vision, ONNX Runtime, AI agents and MCP' },
    { area: 'Platforms', items: 'Windows, Linux, macOS, Android, iOS, embedded Linux' },
    { area: 'Spoken', items: 'German (native), English (fluent), French, Italian and Spanish (basic)' }
];
