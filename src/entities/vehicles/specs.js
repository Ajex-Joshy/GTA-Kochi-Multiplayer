// Handling and presentation data per vehicle type. Speeds in m/s, accelerations in m/s^2.

export const PAINTS = [
  [0xf2f2ee, 30], // white - by far the most common colour on Kerala roads
  [0xc3c6c9, 16], // silver
  [0x6d7075, 10], // grey
  [0x16171a, 8], // black
  [0x9a1414, 9], // red
  [0x1f3f78, 7], // blue
  [0x5a3a26, 4], // brown
  [0x2f6f78, 3], // teal
  [0xb9752b, 3], // orange bronze
];

export const BIKE_PAINTS = [
  [0x16171a, 10],
  [0x9a1414, 8],
  [0x1f3f78, 6],
  [0xf2f2ee, 4],
  [0x6d7075, 5],
  [0xc8a21a, 2],
];

export const BUS_PAINTS = [
  [0x2a63b8, 8],
  [0x2e8a4f, 6],
  [0xd9d9d4, 5],
  [0x8d2230, 5],
  [0xd88418, 3],
];

export const DEFENDER_PAINTS = [
  [0x42464b, 30], // Carpathian Grey - metallic dark gunmetal
  [0xf2f2f4, 25], // Fuji White - clean alpine white with black pack
  [0x4e5d4d, 20], // Pangea Green - heritage sage expedition
  [0x111215, 15], // Santorini Black - stealth metallic V8
  [0x8a7a67, 10], // Gondwana Stone - safari desert bronze
];

export const PORSCHE_PAINTS = [
  [0xdc141a, 70], // Guards Red - iconic hero Porsche red
  [0x9e121a, 15], // Carmine Red - deep sports metallic red
  [0xf2f2f4, 5],  // Carrara White Metallic
  [0x121214, 5],  // Jet Black Metallic
  [0xf5c312, 5],  // Racing Yellow
];

export const BUGATTI_PAINTS = [
  [0x1a6cd4, 85], // French Racing Blue & Atlantic Blue - Iconic Two-Tone Presentation Livery
  [0x0a1628, 10], // Nocturne Deep Atlantic Blue
  [0x141416, 5],  // Visible Carbon Black & French Blue
];

export const WATER_METRO_PAINTS = [
  [0x00a399, 90], // KWML Turquoise & White livery
  [0x0077b6, 10], // Deep Blue Special
];

export const SPEEDBOAT_PAINTS = [
  [0xdc141a, 40], // Racing Red & White
  [0x0077b6, 30], // Marine Blue & White
  [0xf5c312, 30], // Racing Yellow
];

export const SHIRTS = [0xf2f2ee, 0x9db7d6, 0x2f4f7a, 0xb84a3a, 0x4d7a4d, 0xd9c27a, 0x222326, 0x7a4d8a];

export const VEHICLES = {
  hatchback: {
    label: 'Hatchback',
    accel: 6.4,
    top: 41,
    brake: 15,
    reverse: 9,
    steer: 0.6,
    wheelbase: 2.45,
    grip: 10.5,
    radius: 0.86,
    camera: { dist: 6.4, height: 2.35 },
    paints: PAINTS,
    engine: { base: 62, range: 170 },
    traffic: 1.0,
  },
  sedan: {
    label: 'Sedan',
    accel: 6.0,
    top: 45,
    brake: 15,
    reverse: 9,
    steer: 0.56,
    wheelbase: 2.68,
    grip: 10.5,
    radius: 0.87,
    camera: { dist: 6.9, height: 2.35 },
    paints: PAINTS,
    engine: { base: 56, range: 160 },
    traffic: 0.98,
  },
  suv: {
    label: 'SUV',
    accel: 5.6,
    top: 43,
    brake: 14,
    reverse: 8.5,
    steer: 0.55,
    wheelbase: 2.7,
    grip: 9.5,
    radius: 0.92,
    camera: { dist: 7.2, height: 2.7 },
    paints: PAINTS,
    engine: { base: 48, range: 140 },
    traffic: 0.98,
  },
  defender: {
    label: 'Defender 110',
    accel: 7.2, // P400 3.0L i6 (400 PS, 550 Nm, 0-100 in 6.1s)
    top: 53, // 191 km/h top speed
    brake: 16.5, // 6-piston 380mm high-performance brakes
    reverse: 10,
    steer: 0.52,
    wheelbase: 3.02, // 3,022 mm exact Defender 110 wheelbase
    grip: 11.5, // Intelligent AWD (iAWD) + Terrain Response 2
    radius: 1.05,
    camera: { dist: 8.6, height: 3.2 },
    paints: DEFENDER_PAINTS,
    engine: { base: 46, range: 165 }, // throaty 3.0L inline-6 / 5.0L V8 rumble
    traffic: 0.96,
  },
  porsche: {
    label: 'Porsche 911',
    accel: 11.2, // Twin-Turbo Boxer-6 (541+ PS, 0-100 in 3.0s)
    top: 76, // 312 km/h top speed
    brake: 19.0, // Porsche Ceramic Composite Brakes (PCCB)
    reverse: 12,
    steer: 0.65, // razor-sharp rear-engine steering
    wheelbase: 2.45, // exact 2,450 mm 911 wheelbase
    grip: 13.8, // high downforce & rear-engine mechanical grip
    radius: 0.88,
    camera: { dist: 6.2, height: 1.95 },
    paints: PORSCHE_PAINTS,
    engine: { base: 74, range: 250 }, // high-revving flat-six howl
    traffic: 0.98,
  },
  bugatti: {
    label: 'Bugatti Chiron',
    accel: 15.5, // 8.0L Quad-Turbo W16 (1,500 PS, 1,600 Nm, 0-100 in 2.4s) - Catapult Launch Power!
    top: 117, // 421 km/h top speed!
    brake: 26.0, // Carbon-ceramic discs + active aerodynamic rear airbrake
    reverse: 14,
    steer: 0.62, // Hypercar high-speed all-wheel-drive rack
    wheelbase: 2.71, // Exact 2,711 mm Chiron wheelbase
    grip: 17.5, // Michelin Pilot Sport Cup 2 AWD mechanical downforce
    radius: 0.98,
    camera: { dist: 7.2, height: 1.85 },
    paints: BUGATTI_PAINTS,
    engine: { base: 48, range: 300, quadTurbo: true }, // Deep 16-cylinder rumble + quad-turbo spool
    traffic: 0.05,
    dragCoeff: 0.00032, // Low-drag Top Speed Mode active aerodynamics allowing 420+ km/h
    gears: 7, // 7-speed dual-clutch transmission
  },
  auto: {
    label: 'Auto Rickshaw',
    accel: 3.0,
    top: 17.5,
    brake: 9,
    reverse: 4,
    steer: 0.7,
    wheelbase: 1.85,
    grip: 8,
    radius: 0.68,
    camera: { dist: 5.2, height: 2.3 },
    paints: [[0x141414, 1]],
    engine: { base: 85, range: 210, rough: true },
    traffic: 0.72,
  },
  ksrtc: {
    label: 'KSRTC Bus',
    accel: 2.6,
    top: 25,
    brake: 9,
    reverse: 4,
    steer: 0.52,
    wheelbase: 5.7,
    grip: 8,
    radius: 1.28,
    camera: { dist: 12.5, height: 4.6 },
    paints: [[0xffffff, 1]],
    engine: { base: 34, range: 90, rough: true },
    traffic: 0.8,
    heavy: true,
  },
  bus: {
    label: 'Private Bus',
    accel: 2.9,
    top: 27,
    brake: 9,
    reverse: 4,
    steer: 0.52,
    wheelbase: 5.7,
    grip: 8,
    radius: 1.28,
    camera: { dist: 12.5, height: 4.6 },
    paints: BUS_PAINTS,
    engine: { base: 36, range: 95, rough: true },
    traffic: 0.88,
    heavy: true,
  },
  komban: {
    label: 'Komban Tourist Bus',
    accel: 3.9,
    top: 36,
    brake: 12,
    reverse: 5,
    steer: 0.54,
    wheelbase: 6.8,
    grip: 9.6,
    radius: 1.35,
    camera: { dist: 13.8, height: 4.8 },
    paints: [[0x0c0e12, 1]],
    engine: { base: 38, range: 110, rough: true },
    traffic: 0.88,
    heavy: true,
  },
  motorcycle: {
    label: 'Motorcycle',
    accel: 7.4,
    top: 38,
    brake: 13,
    reverse: 2,
    steer: 0.55,
    wheelbase: 1.36,
    grip: 9,
    radius: 0.42,
    camera: { dist: 5.0, height: 2.0 },
    paints: BIKE_PAINTS,
    engine: { base: 95, range: 260 },
    traffic: 1.02,
    lean: 0.62,
  },
  scooter: {
    label: 'Scooter',
    accel: 4.6,
    top: 25,
    brake: 11,
    reverse: 2,
    steer: 0.6,
    wheelbase: 1.22,
    grip: 8.5,
    radius: 0.4,
    camera: { dist: 4.8, height: 2.0 },
    paints: BIKE_PAINTS,
    engine: { base: 105, range: 230 },
    traffic: 0.85,
    lean: 0.5,
  },
  water_metro: {
    label: 'Kochi Water Metro',
    isBoat: true,
    accel: 2.8, // Twin electric pod thrusters
    top: 11.5, // 12 knots (~22.5 km/h)
    brake: 5.5, // Electric reverse thrust
    reverse: 4.5,
    steer: 0.48, // Azimuthing pod propulsion turning
    wheelbase: 8.5,
    grip: 6.0,
    radius: 2.3,
    camera: { dist: 19.0, height: 7.2 },
    paints: WATER_METRO_PAINTS,
    engine: { base: 45, range: 110, electric: true },
    traffic: 0,
    hydroDrag: 0.0035,
  },
  speedboat: {
    label: 'Kerala Speedboat',
    isBoat: true,
    accel: 14.5, // Dual 450R Supercharged Racing Outboards (matching Porsche holeshot!)
    top: 76.0, // Matching Porsche 911 top speed (~274 km/h / 148 knots on water!)
    brake: 20.0, // Hydrodynamic water scoop & reverse bucket brake
    reverse: 14.0,
    steer: 0.85, // Razor-sharp banked water carving
    wheelbase: 3.2,
    grip: 12.0, // Deep-V twin stepped-hull lateral stability
    radius: 1.25,
    camera: { dist: 8.6, height: 2.8 },
    paints: SPEEDBOAT_PAINTS,
    engine: { base: 95, range: 280, outboard: true },
    traffic: 0,
    hydroDrag: 0.00035, // Stepped hull ventilation reducing planing drag
  },
};

// What the traffic system spawns and how often.
export const TRAFFIC_MIX = [
  ['hatchback', 19],
  ['sedan', 11],
  ['suv', 9],
  ['defender', 5],
  ['porsche', 4],
  ['auto', 15],
  ['scooter_r', 15],
  ['motorcycle_r', 13],
  ['bus', 5],
  ['komban', 3],
  ['ksrtc', 4],
];

export const baseType = (t) => t.replace(/_r$/, '');
