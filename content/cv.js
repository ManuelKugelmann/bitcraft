// The one source for the page, the 3D reel and the printed CV.
// Facts about my work come from bitcraft.org, my LinkedIn and Xing profiles and from me; facts about a client's product come from
// that client's site, its press releases or its app store listing.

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

// The six threads that run through the work. Which station pulls on which thread is my own reading of the projects.
export const core = ['AI', 'Graphics', 'Simulation', 'Algorithms', 'Networks', 'VR'];

// Stations of the reel, newest first. `id` names the figure of light lines (public/lines) and its thumbnail.
// A station with an `image` has its figure rebuilt from that picture (tools/trace.py), and shows it on hover.
export const stations = [
    {
        id: 'uav',
        short: 'UAV simulation',
        object: 'An unmanned aircraft above terrain',
        title: 'UAV training simulation and digital twins',
        years: 'Since 2026',
        client: 'HENSOLDT / ESG',
        role: 'Senior expert: kick-starting the path from geodata to scenario',
        lead: 'Training simulation for unmanned aircraft, and the geodata behind its digital twin.',
        points: [
            'Training simulation for unmanned aerial vehicles.',
            'Geodata processing for the digital twin.'
        ],
        tags: ['Simulation', 'Geodata', 'Digital twin'],
        skills: ['Simulation', 'Graphics', 'Algorithms'],
        links: [{ label: 'HENSOLDT', href: 'https://www.hensoldt.net/' }],
        accent: '#9fc4d8'
    },
    {
        id: 'softbox',
        object: 'A photo studio',
        title: 'set.a.light 3D',
        years: '2011 – 2013, since 2024',
        client: 'elixxier Software GmbH',
        role: 'Lead developer, now core developer',
        lead: 'A photo studio you can light before you book it.',
        points: [
            'set.a.light 3D lets photographers plan and preview their lighting in a virtual studio, on Windows and macOS.',
            'Custom physically based rendering, built into Unity’s render pipeline.',
            'A photometric method for measuring large light sources, so virtual softboxes match real ones.',
            'Scene editor, content tools, licensing, installer and updater.',
            'Since 2024 on version 3: rendering algorithms with interactive global illumination, optimisation, the new interface and AI tools.'
        ],
        tags: ['Unity', 'C#', 'PBR', 'Global illumination', 'Photometry', 'Windows', 'macOS'],
        skills: ['Graphics', 'Simulation', 'Algorithms', 'AI'],
        links: [{ label: 'set.a.light 3D', href: 'https://www.elixxier.com/en/set-a-light-3d/' }],
        image: {
            src: 'softbox.webp', alt: 'A virtual studio in set.a.light 3D: a camera on a tripod and a softbox on a stand, pointed at a seated model',
            credit: 'Picture: elixxier Software GmbH, press material for version 2.5', source: 'https://www.elixxier.com/en/press/'
        },
        accent: '#efe0bd'
    },
    {
        id: 'vending',
        short: 'Coffee stations',
        object: 'A self-service coffee station',
        title: 'Coffee stations, payment and fleet management',
        years: '2020 – 2023',
        client: 'iovent GmbH',
        role: 'Senior software engineer: help with the scale-up',
        lead: 'One system from the coin slot to the fleet dashboard.',
        points: [
            'iovent builds self-service coffee stations with cashless payment, controlled from the cloud in real time. It counts more than 1,000 connected systems.',
            'Software on the machine: embedded Linux and the hardware interface.',
            'Payment, back end and web front end for running a whole fleet.'
        ],
        tags: ['C#', 'ASP.NET Core', 'MongoDB', 'Angular', 'Embedded Linux'],
        skills: ['Networks', 'Algorithms'],
        links: [{ label: 'iovent coffee stations', href: 'https://www.iovent.net/produkte' }],
        image: {
            src: 'vending.webp', alt: 'An iovent coffee station: a tall cabinet with a touch screen, a cup outlet and a payment terminal',
            credit: 'Picture: iovent GmbH', source: 'https://www.iovent.net/whitepaper-tankstelle'
        },
        accent: '#e8a27c'
    },
    {
        id: 'house',
        short: 'Solar and home automation',
        object: 'A house with solar panels, a battery and a heat pump',
        title: 'Solar power and home automation',
        years: '2023 – 2024',
        client: 'Private installations',
        role: 'Installer and software engineer',
        lead: 'Photovoltaic systems with telemetry, and heat pumps that follow the power at hand.',
        points: [
            'Complete installation of a 25 kWp photovoltaic power plant with telemetry.',
            'Prototype of a 1 kWp system that end users get as hardware as a service.',
            'Home automation in several buildings in 2024: heat pumps draw their power when sun and battery can supply it.'
        ],
        tags: ['Photovoltaics', 'Telemetry', 'Building automation', 'IoT'],
        skills: ['Networks'],
        accent: '#e3d27e'
    },
    {
        id: 'wheel',
        short: 'Driving simulation',
        object: 'The view from a driving simulator',
        title: 'Automotive simulation plugins',
        years: '2017 – 2020',
        client: 'Usaneers GmbH, for BMW and VW',
        role: 'Graphics and systems developer: integration plugins',
        lead: 'Connecting game engines to the networks and displays of real cars.',
        points: [
            'Open Simulation Interface for Unity and Unreal Engine 4, with protobuf and ZeroMQ: the ASAM standard that connects sensors, driving functions and simulators.',
            'Native Unity plugin for Ramses, the open-source renderer used in BMW vehicles, with OpenGL and DirectX interop.',
            'SOME/IP plugin, packet sniffer and dissector for the service protocol of in-car networks.'
        ],
        tags: ['C++', 'C#', 'Unity', 'Unreal Engine', 'protobuf', 'SOME/IP', 'OpenGL', 'DirectX'],
        skills: ['Simulation', 'Graphics', 'Networks'],
        links: [
            { label: 'Usaneers simulators', href: 'https://www.usaneers.de/simulatoren-trainings/' },
            { label: 'Ramses', href: 'https://github.com/bmwcarit/ramses' },
            { label: 'Open Simulation Interface', href: 'https://www.asam.net/standards/detail/osi/' }
        ],
        image: {
            src: 'wheel.webp', alt: 'The driver’s view in a driving simulation: steering wheel and dashboard, a motorway and mountains beyond the windscreen',
            credit: 'Picture: Usaneers GmbH, 2017', source: 'https://web.archive.org/web/20170811132608/http://www.usaneers.de:80/index.php/samples'
        },
        accent: '#a9bfdc'
    },
    {
        id: 'vr',
        object: 'A driver in a VR test rig',
        title: 'Flux VR',
        years: '2016 – 2017',
        client: 'Usaneers GmbH',
        role: 'VR developer: base implementation of the simulator',
        lead: 'A car interior in VR that you operate with your own hands.',
        points: [
            'Unity VR setup with Leap Motion hand tracking, calibration and inverse kinematics.',
            'Virtual mirrors and working touch screens, tuned for VR frame rates, and usability tests of the whole setup.',
            'Usaneers used such rigs to judge operating concepts and driver distraction before a real cockpit existed.',
            'In the same year: a VR showroom with planar reflections for Augmented Minds.'
        ],
        tags: ['Unity', 'C#', 'VR', 'Leap Motion', 'Inverse kinematics'],
        skills: ['VR', 'Graphics', 'Simulation'],
        links: [
            { label: 'Usaneers', href: 'https://www.usaneers.de/' },
            { label: 'Augmented Minds', href: 'https://www.augmented-minds.com/' }
        ],
        image: {
            src: 'vr.webp', alt: 'A person wearing a VR headset sits in an open car, one hand on the wheel, the other reaching for the dashboard',
            credit: 'Picture: Usaneers GmbH, 2017', source: 'https://web.archive.org/web/20170811132608/http://www.usaneers.de:80/index.php/samples'
        },
        accent: '#9fd0c6'
    },
    {
        id: 'book',
        short: 'tigerbooks',
        object: 'A pop-up book',
        title: 'tigerbooks and TigerCreate',
        years: '2013 – 2016',
        client: 'Tiger Media GmbH',
        role: 'Developer and team coach',
        lead: 'Interactive children’s books, and the editor that makes them.',
        points: [
            'tigerbooks is a bookshop and reader app for children. In 2015 it counted more than 100,000 registered customers and 3,500 e-books and films from over 20 publishers.',
            'TigerCreate is its editor: publishers turn picture books into animated, interactive ones without programming, among them Oetinger’s Lindbergh.',
            'Turned a Flash and Unity code base into one consistent framework with back-end binding, continuous integration and static analysis, and coached the team of eight.',
            'Augmented reality content, a native EPUB 3 reader, and a build pipeline that produces iOS and Android apps straight from the editor.'
        ],
        tags: ['Unity', 'C#', 'Python', 'iOS', 'Android', 'EPUB 3', 'AR', 'CI'],
        skills: ['Graphics', 'VR', 'Algorithms'],
        links: [
            { label: 'Tiger Media', href: 'https://tiger.media/' },
            { label: 'TigerCreate in 2014', href: 'https://web.archive.org/web/20140711044042/http://tigercreate.com/' }
        ],
        accent: '#e6bd72'
    },
    {
        id: 'tablet',
        short: 'Children’s apps',
        object: 'A tablet with a card game',
        title: 'Learning games and picture-book apps',
        years: '2013 – 2024',
        client: 'NEXT Munich',
        role: 'Developer and consultant: reusable app templates',
        lead: 'Apps for children on tablets and phones, built in Unity.',
        points: [
            'Der kleine Drache Kokosnuss – Lernspaß, published by Random House in 2013: seven learning games and three bonus games for children from four to six.',
            'Its framework, 2D mini games, interface and saved progress, in a team of two programmers and an artist.',
            'Interactive picture-book apps in the same year: Lesestart for the publisher Oetinger, Yakari, Elefantenpups and Finn.',
            'For the same agency since: project starts, architecture and training, a Bluetooth LE control app in 2020 and a viewer for medical 3D data in 2024.'
        ],
        tags: ['Unity', 'C#', 'NGUI', 'iOS', 'Android'],
        skills: ['Graphics', 'Algorithms'],
        links: [
            { label: 'NEXT Munich', href: 'https://next-munich.com/' },
            { label: 'The Kokosnuss app in NEXT Munich’s references, 2014', href: 'https://web.archive.org/web/20141001234859/http://www.next-munich.com/referenzen-kokosnuss.html' }
        ],
        accent: '#b5d68f'
    },
    {
        id: 'ship',
        short: 'Real-time MMOs',
        object: 'Key art of Warstory: a pilot, a fighter plane and a tank',
        title: 'Persistent real-time MMOs',
        years: '2009 – 2011',
        client: 'Chimera Entertainment GmbH',
        role: 'Lead programmer: MMO infrastructure libraries in .NET',
        lead: 'Warstory – Europe in Flames, Skylancer and Mission Genesis, on one shared framework.',
        points: [
            'Warstory, a strategy MMO for the browser, went live with Bigpoint in 2010 as one of the first MMOs built on Silverlight.',
            'ChBgLib, an MMO framework for more than 1,000 concurrent players: RPC, persistence, entity graph, code generation.',
            'Client and network architecture, physics, AI and latency hiding.'
        ],
        tags: ['C#', 'Unity', 'Silverlight', 'Networking', 'AI'],
        skills: ['Networks', 'AI', 'Simulation', 'Algorithms'],
        links: [
            { label: 'Warstory', href: 'https://chimera-entertainment.com/warstory/' },
            { label: 'Skylancer', href: 'https://chimera-entertainment.com/skylancer/' }
        ],
        image: {
            src: 'ship.webp', alt: 'Key art of Warstory – Europe in Flames: a pilot shades his eyes and looks out, a fighter plane above him',
            credit: 'Picture: Chimera Entertainment GmbH', source: 'https://chimera-entertainment.com/warstory/'
        },
        accent: '#e59a72'
    },
    {
        id: 'walker',
        short: 'Pedestrian models',
        object: 'A pedestrian',
        title: 'Generative pedestrian models',
        years: '2007',
        client: 'Diploma thesis at DaimlerChrysler Research, Ulm',
        role: 'Author',
        lead: 'Teaching a machine what people on the street look like.',
        points: [
            'Generative shape and texture models for matching and synthesising pedestrians.',
            'Dimensionality reduction, machine learning and a tool chain for experiments on a Linux cluster. The thesis was recommended for special distinction.',
            'Earlier at Ulm University: research on efficient adaptive global illumination, and a high-speed ray tracer.'
        ],
        tags: ['Machine learning', 'Computer vision', 'Generative models'],
        skills: ['AI', 'Algorithms', 'Graphics'],
        accent: '#d8cf8c'
    },
    {
        id: 'parking',
        short: 'Automatic parking',
        object: 'A car on the lift of a car tower',
        title: 'Sensors for automatic parking',
        years: '2001 – 2024',
        client: 'PALIS and Parking Technologies GmbH',
        role: 'Principal maintainer of the industrial embedded sensor fusion system',
        lead: 'Measuring and positioning inside car parks that park the car for you.',
        points: [
            'PALIS makes fully automatic car parks and calls the car towers of the Autostadt in Wolfsburg its showcase: 400 cars in each tower.',
            'Safety-critical measuring and positioning software on Linux, tied into the parking system and commissioned on site, also abroad.',
            'Design of a multi-agent route planner that saves time, and administration tools; extended and kept current over more than two decades.',
            'Latest step, 2023 – 2024: sensor fusion that reads steering angle and skewed tyres from weight sensors in real time.'
        ],
        tags: ['C++', 'Qt', 'Linux', 'Sensor fusion', 'Multithreading', 'Industrial automation'],
        skills: ['Algorithms', 'Networks'],
        links: [{ label: 'PALIS round towers', href: 'https://www.palis.de/automatic-parking-products/round-palis/' }],
        image: {
            src: 'parking.webp', alt: 'Inside a round car tower: a lift carries a red car past bays filled with cars',
            credit: 'Picture: from palis.de', source: 'https://www.palis.de/automatic-parking-products/round-palis/'
        },
        accent: '#e38a76'
    },
    {
        id: 'probe',
        short: 'Neural-net probe',
        object: 'A space probe',
        title: 'A probe steered by a neural net',
        years: '1998 – 2000',
        client: 'Jugend forscht',
        role: 'Project lead',
        lead: 'A semi-autonomous probe, simulated inside the Quake engine.',
        points: [
            'Physics and sensor simulation, path planning and a neural network at the controls.',
            'Entry for Jugend forscht, Germany’s science competition for school students, built as a team of three.',
            'In 2000 it won the Bavarian state prize for mathematics and computer science and a national special prize for aerospace.'
        ],
        tags: ['QuakeC', 'Neural networks', 'Simulation'],
        skills: ['AI', 'Simulation'],
        links: [{ label: 'Jugend forscht', href: 'https://www.jugend-forscht.de/' }],
        accent: '#a9c3e6'
    },
    {
        id: 'joyce',
        short: 'First programs',
        object: 'A Schneider Joyce',
        title: 'Where it began',
        years: '1989 – 1998',
        client: 'Own projects',
        role: 'Kid with a computer',
        lead: 'ASCII demakes of Wings of Fury and other Atari and C64 classics, on a Schneider Joyce, from primary school on.',
        points: [
            'Then small games and animations in Logo, BASIC and Pascal: procedural graphics and pixel art, years before I knew the words for them.',
            'From 1996, multiplayer mods for Quake (CFRAG, DMF) with their own effects, skins, maps and game code.'
        ],
        tags: ['BASIC', 'Logo', 'Pascal', 'QuakeC'],
        skills: ['Graphics', 'Algorithms'],
        image: {
            src: 'joyce.webp', alt: 'A Schneider Joyce PCW 8256: a monitor with built-in disk drives, and its keyboard',
            credit: 'Picture: Bobo11, CC BY-SA 3.0, cropped', source: 'https://commons.wikimedia.org/wiki/File:Schneider-Joyce-PCW-8256--Museum-Enter-6094720_(cropped).jpg'
        },
        accent: '#b9d6a6'
    }
];

// Own projects beside the client work.
export const side = [
    { when: '2026', what: 'VisCache', how: 'Fewer shadow rays for real-time path tracing: a hash cache predicts visibility, a correction ray keeps the result unbiased. C++, Slang, Falcor.', links: [{ label: 'Code and results', href: `${GH}/VisCache` }] },
    { when: '2025 – 2026', what: 'BitBot and MinMCPSharp', how: 'Coding assistants in isolated dev containers, and a small Model Context Protocol server and client for .NET and Unity.', links: [{ label: 'BitBot', href: `${GH}/BitBot` }, { label: 'MinMCPSharp', href: `${GH}/MinMCPSharp` }] },
    { when: '2026', what: 'SoftPalette', how: 'Turns a handful of colours into a smooth colour grade, as a 3D lookup table.', links: [{ label: 'Try it', href: `${PAGES}/SoftPalette/` }, { label: 'Code', href: `${GH}/SoftPalette` }] },
    { when: '2026', what: 'Drago-Go', how: 'A learning game that puts dragons on the map outside your door. three.js, open geodata.', links: [{ label: 'Play', href: `${PAGES}/Drago-Go/` }, { label: 'Code', href: `${GH}/Drago-Go` }] },
    { when: '2026', what: 'Super Lompi Land', how: 'An underwater platformer about a small pufferfish and its friends. Phaser.', links: [{ label: 'Play', href: `${PAGES}/SuperLompiLand/` }, { label: 'Code', href: `${GH}/SuperLompiLand` }] },
    { when: '2025', what: 'PluQ', how: 'An experiment that splits the Quake engine into a back end and a separate front end.', links: [{ label: 'Code', href: `${GH}/PluQ` }] }
];

// Everything, for the CV. Newest first.
export const history = [
    { when: '09/2026 – now', what: 'UAV training simulation and geodata processing (digital twin)', who: 'HENSOLDT / ESG', how: 'Simulation, geodata' },
    { when: '11/2024 – now', what: 'set.a.light 3D, version 3: rendering algorithms, optimisation, user interface, AI tools', who: 'elixxier Software GmbH', how: 'Global illumination, Unity' },
    { when: '08/2024 – 10/2024', what: 'Performance of a geometry streaming and import pipeline', who: 'RenderDreams GmbH', how: 'Computational geometry, mesh generation' },
    { when: '06/2024 – 07/2024', what: 'Lung viewer app: consulting on the display of medical 3D data', who: 'NEXT Munich', how: 'Unity, computer graphics' },
    { when: '04/2024 – 07/2024', what: 'Home automation in several buildings: heat pumps run on the solar and battery power at hand', who: 'Private clients', how: 'Building automation, IoT' },
    { when: '11/2023 – 05/2024', what: 'Vehicle positioning for robotic parking: sensor fusion for steering angle and tyre position', who: 'PALIS Projects & Engineering', how: 'C++, Qt, Linux, multithreading' },
    { when: '09/2023 – 11/2023', what: 'Photovoltaic systems with telemetry: a complete 25 kWp plant and a 1 kWp prototype for hardware as a service', who: 'Private installation', how: 'Photovoltaics, telemetry' },
    { when: '07/2020 – 09/2023', what: 'Coffee station, payment and fleet management software', who: 'iovent GmbH', how: 'C#, ASP.NET Core, MongoDB, Angular, embedded Linux' },
    { when: '03/2020 – 05/2020', what: 'Packet sniffer and SOME/IP dissector', who: 'Usaneers GmbH', how: 'Network analysis' },
    { when: '02/2020 – 05/2020', what: 'Bluetooth LE hardware control app, technical consulting', who: 'NEXT Munich', how: 'Mobile, Bluetooth LE' },
    { when: '10/2019 – 04/2020', what: 'SOME/IP native plugin for Unity', who: 'Usaneers GmbH', how: 'C++, C#' },
    { when: '11/2018 – 03/2020', what: 'Ramses renderer native plugin for Unity', who: 'Usaneers GmbH', how: 'C++, OpenGL, DirectX' },
    { when: '04/2019 – 01/2020', what: 'Open Simulation Interface plugins for Unity and Unreal Engine 4', who: 'Usaneers GmbH', how: 'C#, C++, protobuf, ZeroMQ' },
    { when: '11/2017 – 02/2018', what: 'OBJ loader, motion capture and multichannel audio plugins for Unity', who: 'Usaneers GmbH', how: 'C#, C++' },
    { when: '02/2017 – 03/2017', what: 'VR showroom with planar reflections', who: 'Augmented Minds GbR', how: 'Unity, VR' },
    { when: '10/2016 – 10/2017', what: 'Flux VR, automotive VR setup', who: 'Usaneers GmbH', how: 'Unity, Leap Motion' },
    { when: '07/2016 – 05/2017', what: 'Virtual screen plugin for Unreal Engine 4', who: 'Usaneers GmbH', how: 'C++, DirectShow, VR' },
    { when: '03/2015 – 11/2015', what: 'Das Tal (MMO, later The Exiled): wind effects and custom shadow mapping', who: 'The Fairytale Distillery', how: 'Shaders, real-time rendering' },
    { when: '11/2013 – 01/2016', what: 'tigerbooks and TigerCreate media platform', who: 'Tiger Media GmbH', how: 'Unity, C#, Python, iOS, Android' },
    { when: '10/2013 – 11/2013', what: 'Instrument cluster prototype', who: 'Usaneers GmbH', how: 'Unity, data binding' },
    { when: '11/2013 – 04/2014', what: '.NET software for Windows CE phones and barcode scanners', who: 'EKM EDV-Systeme GmbH', how: '.NET Compact Framework' },
    { when: '09/2013 – 10/2013', what: 'Der kleine Drache Kokosnuss – Lernspaß, learning games for tablets: framework, mini games, interface, persistence', who: 'NEXT Munich', how: 'Unity, C#, NGUI' },
    { when: '09/2013 – 10/2013', what: 'Interactive picture-book apps: Lesestart (for Oetinger), Yakari, Elefantenpups, Finn', who: 'NEXT Munich', how: 'Unity, mobile' },
    { when: '05/2013 – 05/2015', what: 'Sensor preprocessing system, extension', who: 'PALIS Projects & Engineering', how: 'C++, Qt, Linux' },
    { when: '12/2011 – 07/2013', what: 'set.a.light 3D, photo studio simulation: technical lead', who: 'elixxier Software GmbH', how: 'Unity, C#, physically based rendering' },
    { when: '06/2009 – 09/2011', what: 'Real-time MMOs and the ChBgLib framework: lead programmer', who: 'Chimera Entertainment GmbH', how: 'C#, Unity, Silverlight, networking' },
    { when: '06/2001 – 07/2009', what: 'Measuring and positioning system for automatic car parks, commissioning on site, design of a multi-agent route planner', who: 'Parking Technologies GmbH', how: 'C++, Linux' }
];

export const education = [
    { when: '2001 – 2007', what: 'Diplom in computer science (media informatics)', who: 'Ulm University' },
    { when: '02/2007 – 09/2007', what: 'Diploma thesis: Generative Pedestrian Shape-Texture Models for Matching and Synthesis, recommended for special distinction', who: 'DaimlerChrysler Research, Ulm' },
    { when: '04/2006 – 07/2006', what: 'Teaching assistant: Simulation Algorithms for Animation and Visual Effects', who: 'Ulm University' },
    { when: '11/2005 – 12/2006', what: 'Student research: Efficient Adaptive Global Illumination Algorithms', who: 'Ulm University' },
    { when: '01/2005 – 10/2005', what: 'Animal Race, 3D racing game: project lead and architect, team of 15', who: '' },
    { when: '10/2003 – 05/2004', what: 'High Speed Ray Tracer, a two-person student project', who: '' },
    { when: '1998 – 2000', what: 'Jugend forscht: a semi-autonomous probe steered by a neural net, simulated in the Quake engine', who: 'Bavarian state prize for mathematics and computer science, national special prize for aerospace' }
];

export const skills = [
    { area: 'Core', items: 'AI, graphics, simulation, algorithms, networks, VR' },
    { area: 'Languages', items: 'C++, C, C#, Python, TypeScript, JavaScript, SQL, HLSL, Cg' },
    { area: 'Graphics and simulation', items: 'Unity, Unreal Engine, OpenGL, DirectX, light transport, PBR, VR and AR' },
    { area: 'Applications', items: '.NET, ASP.NET Core, WPF, Qt, Angular, MongoDB' },
    { area: 'Machine learning', items: 'TensorFlow, computer vision, ONNX Runtime, AI agents and MCP' },
    { area: 'Platforms', items: 'Windows, Linux, macOS, Android, iOS, embedded Linux' },
    { area: 'Spoken', items: 'German (native), English (fluent), French, Italian and Spanish (basic)' }
];
