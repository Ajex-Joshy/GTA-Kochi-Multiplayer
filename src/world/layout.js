// Compressed Kochi.
//
// Every position here is derived from the real OpenStreetMap coordinates listed in
// docs/RESEARCH.md and then squeezed: the real corridor is ~11 km x 4 km, the playable
// miniature is ~3.3 km x 1.9 km. Relative placement (what is north / west of what, which
// side of the highway a landmark stands on, where the metro leaves the road) is preserved.
//
// World axes: +X = east, -Z = north, +Y = up. Units are metres.
// Layout is authored as (east, north) and converted with P().

export const P = (east, north) => [east, -north];

export const WORLD = {
  minX: -2850, // extended west for Vallarpadam Island, ICTT port, Goshree 3rd bridge to Vypeen
  maxX: 1680,  // extended east for Kaniyampuzha river corridor & Kakkanad Chittethukara terminal
  minZ: -3550, // north edge (extended to cover Aster Medcity, Cheranalloor, Varapuzha & Kalamassery)
  maxZ: 1680,  // south edge
};

// The part of the world that is filled in densely. Beyond it only the road corridors that
// lead out of town are built, fading into the haze.
export const CORE = {
  minX: -2650,
  maxX: 1550,
  minZ: -3250,
  maxZ: 1410,
};

// The player is turned around this far before a road actually ends.
export const EXIT_BUFFER = 285;

export const ROAD_CLASSES = {
  // NH66 / NH544. The two inner lanes per direction climb on to the flyovers, the
  // two outer lanes stay on the ground and feed the junctions.
  highway: {
    lanes: 4,
    laneWidth: 3.3,
    median: 1.8,
    separatorAfter: 2, // painted / walled gap after the second lane
    separator: 1.0,
    shoulder: 0.4,
    sidewalk: 2.6,
    speed: 20,
  },
  arterial: {
    lanes: 2,
    laneWidth: 3.3,
    median: 1.8,
    separatorAfter: -1,
    separator: 0,
    shoulder: 0.4,
    sidewalk: 2.4,
    speed: 14.5,
  },
  street: {
    lanes: 1,
    laneWidth: 3.5,
    median: 0,
    separatorAfter: -1,
    separator: 0,
    shoulder: 0.3,
    sidewalk: 1.8,
    speed: 10,
  },
};

/** Lateral offset of the centre of lane `i` (0 = next to the median). */
export function laneOffset(cls, i) {
  const c = ROAD_CLASSES[cls];
  let o = c.median / 2 + (i + 0.5) * c.laneWidth;
  if (c.separatorAfter > 0 && i >= c.separatorAfter) o += c.separator;
  return o;
}

/** Half width of the asphalt (without sidewalks). */
export function carriageHalf(cls) {
  const c = ROAD_CLASSES[cls];
  return c.median / 2 + c.lanes * c.laneWidth + (c.separatorAfter > 0 ? c.separator : 0) + c.shoulder;
}

export const FLYOVER_DECK_HALF = 8.0; // inner lanes + parapets

export const NODES = {
  // --- NH66 bypass spine, south to north -------------------------------------------
  S_EDGE: { p: P(135, -1620), exit: true, toward: 'Aroor · Alappuzha' },
  K: { p: P(40, -850), name: 'Kundannoor Jn', signal: true },
  V: { p: P(0, 0), name: 'Vyttila Jn', signal: true },
  SLJ: { p: P(-85, 470), name: 'Chakkaraparambu', signal: true },
  PB: { p: P(-150, 850), name: 'Palarivattom Bypass Jn', signal: true },
  E: { p: P(-320, 1400), name: 'Edappally Jn', signal: true },
  NW_EDGE: { p: P(-845, 2200), exit: true, toward: 'Varapuzha · Guruvayur' },
  NE_EDGE: { p: P(280, 3250), exit: true, toward: 'Aluva · Thrissur' },
  KAL: { p: P(-30, 1960), name: 'Kalamassery Jn', signal: true },
  KSUM_GATE: { p: P(320, 2015), name: 'Technology Innovation Zone Gate' },
  KSUM_EAST: { p: P(485, 2020), name: 'Super Fab Lab Court' },
  KOMBARA: { p: P(640, 2260), name: 'Kombara Jn', signal: true },
  CHIKOOS: { p: P(685, 2380), name: 'Chikoos Hotel' },
  ALAMEEN_GATE: { p: P(730, 2470), name: 'Al-Ameen College Gate' },
  ALAMEEN_COURT: { p: P(780, 2470), name: 'Al-Ameen Campus' },
  E_EDGE_E: { p: P(840, 1900), exit: true, toward: 'Pookkattupadi · Perumbavoor' },
  NE_EDGE_A: { p: P(520, 3150), exit: true, toward: 'Aluva Town · Bank Jn' },
  // --- Old NH47 / Banerji Road (metro corridor) -----------------------------------------
  CP: { p: P(-505, 1125), name: 'Changampuzha Park' },
  P: { p: P(-445, 880), name: 'Palarivattom Jn', signal: true },
  S: { p: P(-680, 765), name: 'Stadium Jn', signal: true },
  KL: { p: P(-960, 620), name: 'Kaloor Jn', signal: true },
  W_EDGE_N: { p: P(-1540, 395), name: 'High Court Jn', signal: true },
  HC_TERM: { p: P(-1580, 410), name: 'High Court Terminal Gate' },
  W_EDGE_GOSHREE: { p: P(-1750, 480), name: 'Goshree 1st Bridge Mainland Ramp' },
  BOLGATTY_JN: { p: P(-1840, 500), name: 'Goshree Bolgatty Jn', signal: true },
  BOLGATTY_PALACE: { p: P(-1910, 390), name: 'Bolgatty Palace & Gardens' },
  BOLGATTY_JETTY: { p: P(-1870, 520), name: 'Bolgatty Water Metro Terminal' },
  BOLGATTY_NORTH: { p: P(-1900, 620), name: 'Bolgatty North Boulevard' },
  // --- Vallarpadam Island, Container Road (NH 966A) & Aster Medcity -------------------
  VALLARPADAM_JN: { p: P(-2150, 720), name: 'Goshree Vallarpadam Jn', signal: true },
  VALLARPADAM_BASILICA: { p: P(-2280, 760), name: 'Vallarpadam Basilica Gate' },
  VALLARPADAM_ICTT: { p: P(-2200, 1080), name: 'Vallarpadam ICTT Container Terminal' },
  VYPEEN_RAMP: { p: P(-2520, 750), exit: true, toward: 'Goshree 3rd Bridge · Vypeen Island · Cherai' },
  MULAVUKAD_JN: { p: P(-1820, 1420), name: 'Mulavukad Island Jn' },
  KOTHAD_JN: { p: P(-1480, 1750), name: 'Kothad Bridge Jn' },
  CHERANALLOOR_SOUTH: { p: P(-1180, 1980), name: 'South Chittoor Jn' },
  ASTER_GATE: { p: P(-1220, 2180), name: 'Aster Medcity Main Gate' },
  ASTER_HOSPITAL: { p: P(-1340, 2260), name: 'Aster Medcity Emergency & Waterfront' },
  CHERANALLOOR_JN: { p: P(-820, 2150), name: 'Cheranalloor Signal Jn', signal: true },
  NW_EDGE: { p: P(-820, 2150), name: 'Cheranalloor Signal Jn', signal: true },
  CONTAINER_RD_EAST: { p: P(-420, 2060), name: 'Eloor - Container Rd Jn' },
  VARAPUZHA_EDGE: { p: P(-1050, 2600), exit: true, toward: 'Varapuzha Bridge · North Paravur · Guruvayur' },
  // --- Kaloor - Kadavanthra / SA Road ---------------------------------------------------
  KD: { p: P(-840, -40), name: 'Kadavanthra Jn', signal: true },
  W_EDGE_S: { p: P(-1560, -127), exit: true, toward: 'Ernakulam South' },
  // --- other exits ------------------------------------------------------------------
  E_EDGE_C: { p: P(577, 948), name: 'Padamugal Jn' },
  KKD_SEAPORT: { p: P(1050, 930), name: 'Seaport-Airport Rd Jn', signal: true },
  KKD_TERM: { p: P(1380, 920), name: 'Kakkanad Chittethukara Terminal' },
  KKD_INFOPARK: { p: P(1520, 880), name: 'Infopark Expressway' },
  E_EDGE_KKD: { p: P(1630, 880), exit: true, toward: 'SmartCity · Infopark Phase II' },
  SE_EDGE: { p: P(820, -745), exit: true, toward: 'Thrippunithura' },
  W_EDGE_K: { p: P(-840, -1028), exit: true, toward: 'Thevara · W. Island' },
  E_EDGE_K: { p: P(880, -612), exit: true, toward: 'Maradu · Petta' },
};

export const EDGES = [
  { id: 'NH66_1', a: 'S_EDGE', b: 'K', cls: 'highway', name: 'NH 66 Bypass', via: [P(100, -1340), P(75, -1100)] },
  { id: 'NH66_2', a: 'K', b: 'V', cls: 'highway', name: 'NH 66 Bypass', via: [P(28, -560), P(14, -300)] },
  { id: 'NH66_3', a: 'V', b: 'SLJ', cls: 'highway', name: 'NH 66 Bypass', via: [P(-22, 220)] },
  { id: 'NH66_4', a: 'SLJ', b: 'PB', cls: 'highway', name: 'NH 66 Bypass', via: [P(-118, 660)] },
  { id: 'NH66_5', a: 'PB', b: 'E', cls: 'highway', name: 'NH 66 Bypass', via: [P(-205, 1080), P(-275, 1270)] },
  { id: 'NH66_6', a: 'E', b: 'NW_EDGE', cls: 'arterial', name: 'NH 66', via: [P(-455, 1560), P(-585, 1770), P(-700, 1960)] },
  { id: 'NH544_1', a: 'E', b: 'KAL', cls: 'highway', name: 'NH 544', via: [P(-225, 1570), P(-110, 1790)] },
  { id: 'NH544_2', a: 'KAL', b: 'NE_EDGE', cls: 'highway', name: 'NH 544', via: [P(40, 2180), P(115, 2430), P(185, 2720), P(240, 2980)] },
  {
    id: 'KINFRA_RD',
    a: 'KAL',
    b: 'KSUM_GATE',
    cls: 'arterial',
    name: 'KINFRA Hi-Tech Park Road',
    via: [P(70, 1970), P(180, 1990), P(270, 2010)],
  },
  {
    id: 'KSUM_DRIVE_N',
    a: 'KSUM_GATE',
    b: 'KSUM_EAST',
    cls: 'street',
    name: 'Startup Way',
    via: [P(360, 2085), P(455, 2085)],
  },
  {
    id: 'KSUM_DRIVE_S',
    a: 'KSUM_EAST',
    b: 'KSUM_GATE',
    cls: 'street',
    name: 'Innovation Blvd',
    via: [P(455, 1955), P(360, 1955)],
  },
  {
    id: 'EDATHALA_RD',
    a: 'KSUM_EAST',
    b: 'KOMBARA',
    cls: 'arterial',
    name: 'KINFRA - Edathala Road',
    via: [P(530, 2080), P(580, 2170)],
  },
  {
    id: 'POOK_RD',
    a: 'KOMBARA',
    b: 'E_EDGE_E',
    cls: 'arterial',
    name: 'Aluva - Pookkattupadi Road',
    via: [P(710, 2120), P(780, 2010)],
  },
  {
    id: 'ALUVA_E_RD',
    a: 'KOMBARA',
    b: 'NE_EDGE_A',
    cls: 'arterial',
    name: 'Aluva - Pookkattupadi Road',
    via: [P(600, 2420), P(540, 2680), P(525, 2920)],
  },
  {
    id: 'ALAMEEN_RD_1',
    a: 'KOMBARA',
    b: 'CHIKOOS',
    cls: 'street',
    name: 'Al-Ameen College Road',
    via: [P(660, 2320)],
  },
  {
    id: 'ALAMEEN_RD_2',
    a: 'CHIKOOS',
    b: 'ALAMEEN_GATE',
    cls: 'street',
    name: 'Al-Ameen College Road',
    via: [P(705, 2425)],
  },
  {
    id: 'ALAMEEN_DRIVE_N',
    a: 'ALAMEEN_GATE',
    b: 'ALAMEEN_COURT',
    cls: 'street',
    name: 'Campus Way',
    via: [P(755, 2505)],
  },
  {
    id: 'ALAMEEN_DRIVE_S',
    a: 'ALAMEEN_COURT',
    b: 'ALAMEEN_GATE',
    cls: 'street',
    name: 'Campus Way',
    via: [P(755, 2435)],
  },
  { id: 'ONH47', a: 'CP', b: 'E', cls: 'highway', name: 'Edappally - Palarivattom Rd', via: [P(-420, 1255)] },
  { id: 'BAN_1', a: 'P', b: 'CP', cls: 'arterial', name: 'Edappally - Palarivattom Rd', via: [P(-492, 1000)], metro: true },
  { id: 'BAN_2', a: 'S', b: 'P', cls: 'arterial', name: 'Banerji Road', via: [P(-560, 815)], metro: true },
  { id: 'BAN_3', a: 'KL', b: 'S', cls: 'arterial', name: 'Banerji Road', via: [P(-820, 695)], metro: true },
  { id: 'BAN_4', a: 'W_EDGE_N', b: 'KL', cls: 'arterial', name: 'Banerji Road', via: [P(-1280, 500), P(-1120, 565)], metro: true },
  { id: 'CIVIL_1', a: 'P', b: 'PB', cls: 'arterial', name: 'Civil Line Road', via: [P(-300, 858)] },
  { id: 'CIVIL_2', a: 'PB', b: 'E_EDGE_C', cls: 'arterial', name: 'Civil Line Road', via: [P(60, 868), P(300, 905)] },
  { id: 'KK', a: 'KL', b: 'KD', cls: 'street', name: 'Kaloor - Kadavanthra Rd', via: [P(-955, 420), P(-915, 180)] },
  { id: 'SA_1', a: 'W_EDGE_S', b: 'KD', cls: 'arterial', name: 'Sahodaran Ayyappan Road', via: [P(-1280, -95), P(-1060, -70)], metro: true },
  { id: 'SA_2', a: 'KD', b: 'V', cls: 'arterial', name: 'Sahodaran Ayyappan Road', via: [P(-620, -18), P(-400, -28), P(-190, -8)], metro: true },
  { id: 'TRP', a: 'V', b: 'SE_EDGE', cls: 'arterial', name: 'Ettumanoor - Ernakulam Road', via: [P(150, -30), P(300, -245), P(450, -420), P(610, -560)] },
  { id: 'KUN_W', a: 'W_EDGE_K', b: 'K', cls: 'arterial', name: 'Kundannoor Bridge Road', via: [P(-560, -985), P(-300, -945), P(-110, -890)] },
  { id: 'KUN_E', a: 'K', b: 'E_EDGE_K', cls: 'arterial', name: 'Kundannoor - Maradu Road', via: [P(215, -808), P(420, -745), P(610, -690)] },
  {
    id: 'STAD',
    a: 'S',
    b: 'SLJ',
    cls: 'arterial',
    name: 'Stadium Link Road',
    via: [P(-752, 680), P(-770, 560), P(-715, 455), P(-600, 418), P(-400, 438), P(-230, 462)],
  },
  { id: 'HC_RD', a: 'W_EDGE_N', b: 'HC_TERM', cls: 'street', name: 'Marine Drive Waterfront Way', via: [P(-1560, 405)] },
  { id: 'GOSHREE_RD', a: 'W_EDGE_N', b: 'W_EDGE_GOSHREE', cls: 'arterial', name: 'Goshree Bridge Road', via: [P(-1620, 430), P(-1680, 460)] },
  { id: 'GOSHREE_BRIDGE_1', a: 'W_EDGE_GOSHREE', b: 'BOLGATTY_JN', cls: 'highway', name: 'Goshree 1st Bridge', via: [P(-1795, 490)] },
  { id: 'BOLGATTY_JETTY_RD', a: 'BOLGATTY_JN', b: 'BOLGATTY_JETTY', cls: 'street', name: 'Water Metro Jetty Way' },
  { id: 'BOLGATTY_NORTH_RD', a: 'BOLGATTY_JETTY', b: 'BOLGATTY_NORTH', cls: 'street', name: 'Bolgatty North Loop', via: [P(-1880, 580)] },
  { id: 'BOLGATTY_PALACE_RD', a: 'BOLGATTY_NORTH', b: 'BOLGATTY_PALACE', cls: 'street', name: 'Bolgatty Heritage Drive', via: [P(-1930, 510)] },
  { id: 'BOLGATTY_LOOP_RD', a: 'BOLGATTY_PALACE', b: 'BOLGATTY_JN', cls: 'street', name: 'Palace Link Way', via: [P(-1875, 440)] },
  // --- Goshree Bridges 2 & 3, Vallarpadam, Container Road (NH 966A) & Aster Medcity ---
  { id: 'GOSHREE_BRIDGE_2', a: 'BOLGATTY_NORTH', b: 'VALLARPADAM_JN', cls: 'highway', name: 'Goshree 2nd Bridge', via: [P(-2020, 670)] },
  { id: 'BASILICA_WAY', a: 'VALLARPADAM_JN', b: 'VALLARPADAM_BASILICA', cls: 'street', name: 'Basilica Pilgrim Way', via: [P(-2210, 740)] },
  { id: 'GOSHREE_BRIDGE_3', a: 'VALLARPADAM_JN', b: 'VYPEEN_RAMP', cls: 'highway', name: 'Goshree 3rd Bridge', via: [P(-2340, 740)] },
  { id: 'ICTT_PORT_RD', a: 'VALLARPADAM_JN', b: 'VALLARPADAM_ICTT', cls: 'arterial', name: 'ICTT Port Road', via: [P(-2180, 900)] },
  { id: 'CONTAINER_RD_1', a: 'VALLARPADAM_ICTT', b: 'MULAVUKAD_JN', cls: 'highway', name: 'NH 966A Container Road', via: [P(-2010, 1250)] },
  { id: 'CONTAINER_RD_2', a: 'MULAVUKAD_JN', b: 'KOTHAD_JN', cls: 'highway', name: 'NH 966A Container Road (Kothad Bridge)', via: [P(-1650, 1580)] },
  { id: 'CONTAINER_RD_3', a: 'KOTHAD_JN', b: 'CHERANALLOOR_SOUTH', cls: 'highway', name: 'NH 966A Container Road (Chittoor Bridge)', via: [P(-1330, 1860)] },
  { id: 'CONTAINER_RD_4', a: 'CHERANALLOOR_SOUTH', b: 'CHERANALLOOR_JN', cls: 'highway', name: 'NH 966A Container Road', via: [P(-1000, 2060)] },
  { id: 'ASTER_MEDCITY_RD', a: 'CHERANALLOOR_SOUTH', b: 'ASTER_GATE', cls: 'arterial', name: 'Kuttisahib Road (Aster Way)', via: [P(-1200, 2080)] },
  { id: 'ASTER_CAMPUS_RD', a: 'ASTER_GATE', b: 'ASTER_HOSPITAL', cls: 'street', name: 'Aster Medcity Boulevard' },
  { id: 'ASTER_LINK_RD', a: 'CHERANALLOOR_JN', b: 'ASTER_GATE', cls: 'street', name: 'Aster Medcity North Link', via: [P(-1020, 2165)] },
  { id: 'CONTAINER_RD_EAST', a: 'CHERANALLOOR_JN', b: 'CONTAINER_RD_EAST', cls: 'highway', name: 'NH 966A Container Road', via: [P(-620, 2100)] },
  { id: 'CONTAINER_KAL_RD', a: 'CONTAINER_RD_EAST', b: 'KAL', cls: 'arterial', name: 'Eloor - Kalamassery Link', via: [P(-225, 2010)] },
  { id: 'NH66_VARAPUZHA', a: 'CHERANALLOOR_JN', b: 'VARAPUZHA_EDGE', cls: 'highway', name: 'NH 66 North', via: [P(-930, 2380)] },
  { id: 'CIVIL_3', a: 'E_EDGE_C', b: 'KKD_SEAPORT', cls: 'arterial', name: 'Civil Line Road', via: [P(780, 940), P(920, 935)] },
  { id: 'SEAPORT_RD', a: 'KKD_SEAPORT', b: 'KKD_TERM', cls: 'arterial', name: 'Seaport-Airport Road', via: [P(1180, 925), P(1290, 922)] },
  { id: 'INFOPARK_EXPR', a: 'KKD_TERM', b: 'KKD_INFOPARK', cls: 'arterial', name: 'Infopark Expressway', via: [P(1450, 900)] },
  { id: 'SMARTCITY_RD', a: 'KKD_INFOPARK', b: 'E_EDGE_KKD', cls: 'arterial', name: 'SmartCity Way', via: [P(1580, 880)] },
];

// Flyovers ride on the inner lanes of the two edges that meet at `node`.
export const FLYOVERS = [
  { id: 'F_K', name: 'Kundannoor Flyover', node: 'K', edges: ['NH66_1', 'NH66_2'], half: 150, flat: 42, height: 6.4 },
  { id: 'F_V', name: 'Vyttila Flyover', node: 'V', edges: ['NH66_2', 'NH66_3'], half: 150, flat: 42, height: 6.4 },
  { id: 'F_PB', name: 'Palarivattom Flyover', node: 'PB', edges: ['NH66_4', 'NH66_5'], half: 145, flat: 40, height: 6.2 },
  { id: 'F_E', name: 'Edappally Flyover', node: 'E', edges: ['ONH47', 'NH544_1'], half: 150, flat: 46, height: 6.4 },
];

export const METRO = {
  railHeight: 13.2,
  deckHalf: 4.6,
  pillarSpacing: 27,
  // Each line is a list of pieces: follow a road centreline (optionally offset sideways) or free points.
  lines: [
    {
      id: 'north',
      pieces: [
        { pts: [P(310, 3320), P(280, 3250)] },
        { edge: 'NH544_2', dir: -1, side: 1, offset: 22.5 },
        { edge: 'NH544_1', dir: -1, side: 1, offset: 22.5 },
        { edge: 'ONH47', dir: -1, side: 1, offset: 22.5, to: 235 },
        { pts: [P(-470, 1188)] },
        { edge: 'BAN_1', dir: -1, from: 55 },
        { edge: 'BAN_2', dir: -1 },
        { edge: 'BAN_3', dir: -1 },
        { edge: 'BAN_4', dir: -1 },
        { pts: [P(-1700, 330)] },
      ],
      stations: [
        { name: 'Kalamassery', ml: 'കളമശ്ശേരി', near: P(-20, 1960) },
        { name: 'CUSAT', ml: 'കുസാറ്റ്', near: P(-110, 1780) },
        { name: 'Edappally', ml: 'ഇടപ്പള്ളി', near: P(-300, 1455) },
        { name: 'Changampuzha Park', ml: 'ചങ്ങമ്പുഴ പാർക്ക്', near: P(-498, 1060) },
        { name: 'Palarivattom', ml: 'പാലാരിവട്ടം', near: P(-520, 845) },
        { name: 'JLN Stadium', ml: 'ജെ.എൽ.എൻ. സ്റ്റേഡിയം', near: P(-745, 732) },
        { name: 'Kaloor', ml: 'കലൂർ', near: P(-1040, 592) },
      ],
    },
    {
      id: 'south',
      pieces: [
        { pts: [P(-1720, -146)] },
        { edge: 'SA_1', dir: 1 },
        { edge: 'SA_2', dir: 1 },
        { pts: [P(60, 12), P(135, 30), P(215, 8), P(268, -70), P(298, -170)] },
        { edge: 'TRP', dir: 1, from: 345 },
        { pts: [P(960, -870)] },
      ],
      stations: [
        { name: 'Kadavanthra', ml: 'കടവന്ത്ര', near: P(-760, -32) },
        { name: 'Elamkulam', ml: 'ഇളംകുളം', near: P(-400, -28) },
        { name: 'Vyttila', ml: 'വൈറ്റില', near: P(140, 30) },
        { name: 'Thykoodam', ml: 'തൈക്കൂടം', near: P(405, -365) },
      ],
    },
  ],
};

// Water. Polygons are filled, channels are polylines with a width.
export const WATER = {
  level: -0.9,
  polygons: [
    // Backwaters west / south-west of Kundannoor (towards Thevara and Willingdon Island).
    [P(-1800, -600), P(-700, -640), P(-420, -700), P(-250, -760), P(-170, -930), P(-150, -1060), P(-60, -1130), P(-40, -1900), P(-1800, -1900)],
    // Western harbour & backwater basin (Marine Drive, High Court, Bolgatty, Vallarpadam, Mulavukad, Aster Medcity waterfront).
    [P(-2750, 120), P(-1600, 120), P(-1590, 320), P(-1600, 450), P(-1610, 780), P(-1400, 1200), P(-1150, 1900), P(-1100, 2400), P(-2750, 2400)],
    // Kaniyampuzha beside the Mobility Hub.
    [P(392, 330), P(440, 250), P(414, 185), P(412, 125), P(452, 90), P(430, -40), P(470, -150), P(560, -215), P(1100, -270), P(1100, -120), P(560, -95), P(520, 40), P(540, 250), P(500, 360)],
    // Kakkanad Chittethukara Water Metro terminal basin.
    [P(1360, 850), P(1520, 850), P(1520, 990), P(1360, 990)],
  ],
  islands: [
    // Bolgatty Island in the Cochin Backwaters (dry ground surrounded by water)
    [
      P(-1920, 310), // South tip (near Bolgatty Palace)
      P(-1860, 340), // South-east shore
      P(-1835, 450), // East shore (Goshree Bridge touchdown)
      P(-1850, 490), // East shore (Bolgatty Jn)
      P(-1876, 520), // East quayside (Water Metro Gangway root)
      P(-1870, 600), // North-east shore
      P(-1890, 720), // North tip
      P(-1950, 710), // North-west shore
      P(-1965, 580), // West shore (facing Vallarpadam fairway)
      P(-1960, 420), // South-west shore
      P(-1940, 340), // South-west tip
    ],
    // Vallarpadam Island (Basilica, ICTT Container Port, Goshree 2nd & 3rd bridge heads)
    [
      P(-2040, 640),
      P(-2120, 680),
      P(-2220, 710),
      P(-2380, 710),
      P(-2460, 780),
      P(-2420, 920),
      P(-2340, 1140),
      P(-2160, 1200),
      P(-2050, 1050),
      P(-2020, 850),
      P(-2010, 700),
    ],
    // Mulavukad & Kothad Island backwater chain along Container Road
    [
      P(-1920, 1320),
      P(-1840, 1360),
      P(-1740, 1460),
      P(-1620, 1580),
      P(-1540, 1660),
      P(-1420, 1750),
      P(-1340, 1840),
      P(-1420, 1880),
      P(-1550, 1780),
      P(-1720, 1620),
      P(-1880, 1450),
    ],
  ],
  channels: [
    // Channel under the NH66 bridge south of Kundannoor (Nettoor side).
    { pts: [P(-60, -1180), P(90, -1165), P(260, -1200), P(1100, -1290)], width: 95 },
    // Champakkara canal connecting Western Backwaters to Vyttila Hub.
    { pts: [P(-450, -720), P(-330, -700), P(-160, -470), P(20, -425), P(200, -440), P(360, -330), P(470, -170)], width: 42 },
    // Edappally canal north of Palarivattom.
    { pts: [P(-1800, 1100), P(-900, 1060), P(-640, 1010), P(-330, 1090), P(-120, 1060), P(140, 1120), P(1100, 1080)], width: 17 },
    // Continuous Western harbour & Backwaters deep channel (Bolgatty -> High Court -> Marine Drive -> Thevara -> Kundannoor -> Champakkara Canal mouth).
    {
      pts: [
        P(-1840, 680),
        P(-1770, 520),
        P(-1680, 400),
        P(-1690, 240),
        P(-1710, 80),
        P(-1730, -100),
        P(-1720, -300),
        P(-1600, -460),
        P(-1350, -580),
        P(-950, -640),
        P(-650, -680),
        P(-450, -720),
      ],
      width: 120,
    },
    // Kaniyampuzha / Kadambrayar river waterway (Champakkara Canal junction -> Vyttila Hub -> Kakkanad Chittethukara terminal).
    {
      pts: [
        P(470, -170),
        P(440, 0),
        P(424, 156),
        P(480, 200),
        P(640, 340),
        P(820, 480),
        P(1020, 620),
        P(1220, 760),
        P(1380, 890),
        P(1440, 920),
      ],
      width: 85,
    },
    // Vallarpadam, Mulavukad, Kothad & Aster Medcity deep backwaters channel
    {
      pts: [
        P(-1840, 680),
        P(-2050, 750),
        P(-2180, 860),
        P(-2260, 1020),
        P(-2100, 1250),
        P(-1900, 1500),
        P(-1650, 1750),
        P(-1450, 1950),
        P(-1380, 2240),
      ],
      width: 95,
    },
  ],
};

// Landmark anchor points. `rot` is the heading of the building front (radians, 0 = facing +X / east).
export const LANDMARKS = {
  lulu: { p: P(-338, 1662), rot: 0, name: 'LuLu Mall' },
  forum: { p: P(-78, -652), rot: 0, name: 'Forum Kochi' },
  stadium: { p: P(-612, 582), rot: 0, name: 'JLN Stadium' },
  hub: { p: P(250, 150), rot: -Math.PI / 2, name: 'Vyttila Mobility Hub' },
  vyttila_terminal: { p: P(420, 156), rot: 0, name: 'Vyttila Water Metro' },
  brototype: { p: P(212, -768), rot: -Math.PI / 2, name: 'Brototype' },
  crowne: { p: P(150, -945), rot: Math.PI, name: 'Crowne Plaza' },
  oberon: { p: P(-142, 1118), rot: 0, name: 'Oberon Mall' },
  north_station: { p: P(-1240, 520), rot: 0.35, name: 'Ernakulam North Station' },
  marine_drive: { p: P(-1580, 370), rot: 0.1, name: 'Marine Drive & Rainbow Bridge' },
  high_court_terminal: { p: P(-1620, 390), rot: 0, name: 'High Court Water Metro' },
  kakkanad_terminal: { p: P(1440, 920), rot: Math.PI, name: 'Kakkanad Water Metro' },
  bolgatty_terminal: { p: P(-1880, 520), rot: 0, name: 'Bolgatty Island Jetty' },
  bolgatty_palace: { p: P(-1910, 390), rot: 0, name: 'Bolgatty Palace Resort' },
  vallarpadam_basilica: { p: P(-2280, 760), rot: 0, name: 'National Shrine Basilica of Our Lady of Ransom, Vallarpadam' },
  vallarpadam_ictt: { p: P(-2200, 1080), rot: Math.PI / 2, name: 'Vallarpadam ICTT Container Terminal' },
  aster_medcity: { p: P(-1340, 2260), rot: 0, name: 'Aster Medcity Multi-Specialty Hospital' },
  mulavukad: { p: P(-1820, 1420), rot: 0, name: 'Mulavukad Island' },
  kothad: { p: P(-1480, 1750), rot: 0, name: 'Kothad Island Promenade' },
  cheranalloor: { p: P(-820, 2150), rot: 0, name: 'Cheranalloor Signal Junction' },
  infopark: { p: P(1480, 840), rot: 0, name: 'Infopark Kochi' },
  kalamassery: { p: P(-30, 1960), rot: 0, name: 'Kalamassery Town & Metro' },
  ksum: { p: P(410, 2020), rot: 0, name: 'Kerala Startup Mission' },
  alameen: { p: P(740, 2480), rot: 0, name: 'Al-Ameen College' },
  ais_space: { p: P(780, 2470), rot: 0, name: 'AIS Space (AI Hub)' },
  chikoos: { p: P(685, 2380), rot: -0.35, name: 'Chikoos Hotel' },
};

// Areas where the procedural city must not build (landmark plots, parking, plazas).
// Rectangles: centre, half extents, rotation.
export const RESERVED = [
  { c: P(-338, 1662), hx: 78, hz: 125, rot: 0, tag: 'lulu' },
  { c: P(-345, 1840), hx: 45, hz: 45, rot: 0, tag: 'marriott' },
  { c: P(-78, -652), hx: 78, hz: 62, rot: 0, tag: 'forum' },
  { c: P(250, 150), hx: 118, hz: 135, rot: 0, tag: 'hub' },
  { c: P(420, 156), hx: 45, hz: 40, rot: 0, tag: 'vyttila_terminal' },
  { c: P(212, -768), hx: 26, hz: 22, rot: 0.26, tag: 'brototype' },
  { c: P(150, -945), hx: 55, hz: 55, rot: 0, tag: 'crowne' },
  { c: P(-142, 1118), hx: 45, hz: 36, rot: 0, tag: 'oberon' },
  { c: P(-1240, 520), hx: 80, hz: 42, rot: 0.35, tag: 'north_station' },
  { c: P(-1580, 370), hx: 65, hz: 50, rot: 0.1, tag: 'marine_drive' },
  { c: P(-1620, 390), hx: 45, hz: 40, rot: 0, tag: 'hc_terminal' },
  { c: P(1440, 920), hx: 60, hz: 50, rot: 0, tag: 'kakkanad_terminal' },
  { c: P(-1880, 520), hx: 45, hz: 40, rot: 0, tag: 'bolgatty' },
  { c: P(-1910, 390), hx: 45, hz: 45, rot: 0, tag: 'bolgatty_palace' },
  { c: P(-2280, 760), hx: 55, hz: 65, rot: 0, tag: 'vallarpadam_basilica' },
  { c: P(-2200, 1080), hx: 65, hz: 65, rot: 0, tag: 'vallarpadam_ictt' },
  { c: P(-1340, 2260), hx: 75, hz: 65, rot: 0, tag: 'aster_medcity' },
  { c: P(-1820, 1420), hx: 40, hz: 35, rot: 0, tag: 'mulavukad' },
  { c: P(-1480, 1750), hx: 40, hz: 35, rot: 0, tag: 'kothad' },
  { c: P(1480, 840), hx: 65, hz: 55, rot: 0, tag: 'infopark' },
  { c: P(-30, 1960), hx: 45, hz: 40, rot: 0, tag: 'kalamassery' },
  { c: P(410, 2020), hx: 75, hz: 65, rot: 0, tag: 'ksum' },
  { c: P(750, 2480), hx: 65, hz: 60, rot: 0, tag: 'alameen' },
  { c: P(685, 2380), hx: 24, hz: 20, rot: -0.35, tag: 'chikoos' },
];
export const RESERVED_CIRCLES = [{ c: P(-612, 582), r: 128, tag: 'stadium' }];

// Open ground that stays unbuilt so landmarks can be seen from the road (trees allowed).
export const OPEN_AREAS = [
  // Wedge between LuLu's forecourt and NH 544 / the metro.
  [P(-262, 1540), P(-236, 1548), P(-132, 1752), P(-150, 1800), P(-262, 1800)],
  // Lawn between the mall and the Marriott.
  [P(-420, 1752), P(-262, 1752), P(-262, 1800), P(-420, 1800)],
  // Forum frontage.
  [P(-2, -720), P(14, -720), P(10, -590), P(-2, -590)],
  // Ground in front of the Mobility Hub gateway.
  [P(132, 0), P(250, -12), P(250, 20), P(132, 22)],
  // KSUM Innovation Plaza lawn and forecourt.
  [P(335, 1970), P(485, 1970), P(485, 2070), P(335, 2070)],
  // Al-Ameen campus sports ground and courtyard.
  [P(710, 2430), P(810, 2430), P(810, 2515), P(710, 2515)],
];

// Named districts for the HUD banner.
export const ZONES = [
  { name: 'KUNDANNOOR', ml: 'കുണ്ടന്നൂർ', p: P(40, -850), r: 260 },
  { name: 'MARADU', ml: 'മരട്', p: P(400, -760), r: 240 },
  { name: 'NETTOOR', ml: 'നെട്ടൂർ', p: P(90, -1260), r: 200 },
  { name: 'THYKOODAM', ml: 'തൈക്കൂടം', p: P(200, -400), r: 260 },
  { name: 'VYTTILA', ml: 'വൈറ്റില', p: P(40, 30), r: 300 },
  { name: 'ELAMKULAM', ml: 'ഇളംകുളം', p: P(-420, -30), r: 230 },
  { name: 'KADAVANTHRA', ml: 'കടവന്ത്ര', p: P(-860, -40), r: 280 },
  { name: 'CHAKKARAPARAMBU', ml: 'ചക്കരപ്പറമ്പ്', p: P(-85, 470), r: 210 },
  { name: 'PALARIVATTOM', ml: 'പാലാരിവട്ടം', p: P(-300, 870), r: 300 },
  { name: 'KALOOR', ml: 'കലൂർ', p: P(-800, 640), r: 330 },
  { name: 'NORTH RAILWAY', ml: 'നോർത്ത് റെയിൽവേ', p: P(-1240, 520), r: 220 },
  { name: 'MARINE DRIVE', ml: 'മറൈൻ ഡ്രൈവ്', p: P(-1580, 370), r: 260 },
  { name: 'HIGH COURT TERMINAL', ml: 'ഹൈക്കോടതി ടെർമിനൽ', p: P(-1620, 390), r: 240 },
  { name: 'KAKKANAD & INFOPARK', ml: 'കാക്കനാട് ഇൻഫോപാർക്ക്', p: P(1440, 920), r: 300 },
  { name: 'BOLGATTY HARBOUR', ml: 'ബോൾഗാട്ടി ദ്വീപ്', p: P(-1880, 520), r: 260 },
  { name: 'VALLARPADAM', ml: 'വല്ലാർപാടം', p: P(-2200, 800), r: 280 },
  { name: 'MULAVUKAD', ml: 'മുളവുകാട്', p: P(-1820, 1420), r: 240 },
  { name: 'KOTHAD', ml: 'കോതാട്', p: P(-1480, 1750), r: 240 },
  { name: 'CHERANALLOOR', ml: 'ചേരാനല്ലൂർ', p: P(-900, 2120), r: 280 },
  { name: 'ASTER MEDCITY', ml: 'ആസ്റ്റർ മെഡ്സിറ്റി', p: P(-1340, 2260), r: 240 },
  { name: 'CHANGAMPUZHA PARK', ml: 'ചങ്ങമ്പുഴ പാർക്ക്', p: P(-500, 1130), r: 170 },
  { name: 'EDAPPALLY', ml: 'ഇടപ്പള്ളി', p: P(-330, 1450), r: 240 },
  { name: 'KALAMASSERY', ml: 'കളമശ്ശേരി', p: P(-30, 1960), r: 360 },
  { name: 'STARTUP MISSION', ml: 'സ്റ്റാർട്ടപ്പ് മിഷൻ', p: P(410, 2020), r: 260 },
  { name: 'KOMBARA', ml: 'കൊമ്പാറ', p: P(640, 2260), r: 240 },
  { name: 'EDATHALA', ml: 'എടത്തല', p: P(720, 2440), r: 300 },
];

export const SPAWN = { p: P(209, -787), heading: 0.22 };

// Trilingual names used on the green NHAI place boards.
export const PLACE_NAMES = {
  K: { en: 'KUNDANNOOR', ml: 'കുണ്ടന്നൂർ', hi: 'कुण्डन्नूर' },
  V: { en: 'VYTTILA', ml: 'വൈറ്റില', hi: 'वैटिला' },
  PB: { en: 'PALARIVATTOM', ml: 'പാലാരിവട്ടം', hi: 'पालारिवट्टम' },
  P: { en: 'PALARIVATTOM', ml: 'പാലാരിവട്ടം', hi: 'पालारिवट्टम' },
  E: { en: 'EDAPPALLY', ml: 'ഇടപ്പള്ളി', hi: 'इडप्पल्ली' },
  KL: { en: 'KALOOR', ml: 'കലൂർ', hi: 'कलूर' },
  S: { en: 'KALOOR', ml: 'കലൂർ', hi: 'कलूर' },
  KD: { en: 'KADAVANTHRA', ml: 'കടവന്ത്ര', hi: 'कडवन्त्रा' },
  SLJ: { en: 'CHAKKARAPARAMBU', ml: 'ചക്കരപ്പറമ്പ്', hi: 'चक्करपरम्बु' },
  CP: { en: 'CHANGAMPUZHA PARK', ml: 'ചങ്ങമ്പുഴ പാർക്ക്', hi: 'चंगम्पुषा पार्क' },
  KAL: { en: 'KALAMASSERY', ml: 'കളമശ്ശേരി', hi: 'कलमश्शेरी' },
  KSUM_GATE: { en: 'STARTUP MISSION', ml: 'സ്റ്റാർട്ടപ്പ് മിഷൻ', hi: 'स्टार्टअप मिशन' },
  KOMBARA: { en: 'KOMBARA', ml: 'കൊമ്പാറ', hi: 'कोम्बारा' },
  ALAMEEN_GATE: { en: 'AL-AMEEN COLLEGE', ml: 'അൽ-അമീൻ കോളേജ്', hi: 'अल-अमीन कॉलेज' },
  CHIKOOS: { en: 'CHIKOOS HOTEL', ml: 'ചിക്കൂസ് ഹോട്ടൽ', hi: 'चिकूस होटल' },
  W_EDGE_N: { en: 'HIGH COURT', ml: 'ഹൈക്കോടതി', hi: 'हाई कोर्ट' },
  KKD_SEAPORT: { en: 'SEAPORT-AIRPORT RD', ml: 'സീപോർട്ട് എയർപോർട്ട് റോഡ്', hi: 'सीपोर्ट एयरपोर्ट रोड' },
  KKD_TERM: { en: 'KAKKANAD', ml: 'കാക്കനാട്', hi: 'काक्कनाड' },
  BOLGATTY_JN: { en: 'BOLGATTY ISLAND', ml: 'ബോൾഗാട്ടി ദ്വീപ്', hi: 'बोलगाट्टी द्वीप' },
  VALLARPADAM_JN: { en: 'VALLARPADAM', ml: 'വല്ലാർപാടം', hi: 'वल्लारपाडम' },
  VALLARPADAM_BASILICA: { en: 'VALLARPADAM BASILICA', ml: 'വല്ലാർപാടം ബസിലിക്ക', hi: 'वल्लारपाडम बेसिलिका' },
  VALLARPADAM_ICTT: { en: 'ICTT VALLARPADAM', ml: 'കണ്ടെയ്നർ ടെർമിനൽ', hi: 'कंटेनर टर्मिनल' },
  MULAVUKAD_JN: { en: 'MULAVUKAD', ml: 'മുളവുകാട്', hi: 'मुलवुकाड' },
  KOTHAD_JN: { en: 'KOTHAD', ml: 'കോതാട്', hi: 'कोथाड' },
  ASTER_GATE: { en: 'ASTER MEDCITY', ml: 'ആസ്റ്റർ മെഡ്സിറ്റി', hi: 'एस्टेर मेडसिटी' },
  CHERANALLOOR_JN: { en: 'CHERANALLOOR', ml: 'ചേരാനല്ലൂർ', hi: 'चेरानल्लूर' },
};

export function getLocationName(x, z) {
  if (typeof x !== 'number' || typeof z !== 'number') return 'Kochi City';

  // Check landmarks within 120m for high specificity (e.g. Jetty, Mall, Terminal)
  let nearLandmark = null;
  let minLmDist = Infinity;
  for (const lm of Object.values(LANDMARKS)) {
    const d = Math.hypot(x - lm.p[0], z - lm.p[1]);
    if (d < 120 && d < minLmDist) {
      minLmDist = d;
      nearLandmark = lm.name;
    }
  }

  // Find best district zone
  let bestZone = null;
  let bestRatio = Infinity;
  let nearestZone = null;
  let minZoneDist = Infinity;

  for (const zItem of ZONES) {
    const dist = Math.hypot(x - zItem.p[0], z - zItem.p[1]);
    const ratio = dist / zItem.r;
    if (ratio < 1 && ratio < bestRatio) {
      bestRatio = ratio;
      bestZone = zItem;
    }
    if (dist < minZoneDist) {
      minZoneDist = dist;
      nearestZone = zItem;
    }
  }

  if (nearLandmark && bestZone) {
    return `${bestZone.name} (${nearLandmark})`;
  }
  if (bestZone) return bestZone.name;
  if (nearLandmark) return nearLandmark;
  if (nearestZone) return nearestZone.name;
  return 'Kochi Waterfront';
}
