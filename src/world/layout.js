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
  minX: -3050, // extended west for Vallarpadam Marine International Raceway
  maxX: 1750,  // extended east for Thrippunithura terminal, Hill Palace & Kakkanad Chittethukara terminal
  minZ: -3950, // north edge (extended to cover Aluva Metro Terminal, Periyar River & Marthanda Varma Bridge)
  maxZ: 1750,  // south edge (extended for Thrippunithura, Hill Palace & Maradu south)
};

// The part of the world that is filled in densely. Beyond it only the road corridors that
// lead out of town are built, fading into the haze.
export const CORE = {
  minX: -2850,
  maxX: 1650,
  minZ: -3750,
  maxZ: 1600,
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
  raceway: {
    lanes: 2,
    laneWidth: 4.8,
    median: 0,
    separatorAfter: -1,
    separator: 0,
    shoulder: 1.2,
    sidewalk: 0,
    speed: 120,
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
  NW_EDGE: { p: P(-820, 2150), name: 'Cheranalloor Signal Jn', signal: true },
  VARAPUZHA_EDGE: { p: P(-1050, 2600), exit: true, toward: 'Varapuzha Bridge · North Paravur · Guruvayur' },

  // --- NH544 Corridor: Edappally -> Kalamassery -> Aluva ---------------------------
  PATHADIPALAM_JN: { p: P(-150, 1630), name: 'Pathadipalam Jn', signal: true },
  CUSAT_JN: { p: P(-90, 1810), name: 'CUSAT Jn', signal: true },
  KAL: { p: P(-30, 1960), name: 'Kalamassery Premier Jn', signal: true },
  MUTTOM_JN: { p: P(130, 2560), name: 'Muttom Jn & Metro Depot', signal: true },
  MUTTOM_DEPOT: { p: P(290, 2580), name: 'Kochi Metro Muttom Yard' },
  AMBATTUKAVU_JN: { p: P(180, 2780), name: 'Ambattukavu Jn', signal: true },
  COMPANYPADY_JN: { p: P(230, 2980), name: 'Companypady Jn', signal: true },
  PULINCHODU_JN: { p: P(270, 3180), name: 'Pulinchodu Jn', signal: true },
  ALUVA_JN: { p: P(310, 3400), name: 'Aluva Flyover & Bypass Jn', signal: true },
  ALUVA_TERM: { p: P(310, 3440), name: 'Aluva Metro Terminal & KSRTC Stand' },
  ALUVA_BRIDGE: { p: P(340, 3550), name: 'Marthanda Varma Bridge' },
  NE_EDGE_ALUVA: { p: P(370, 3700), exit: true, toward: 'Angamaly · CIAL Airport · Thrissur' },

  // --- KINFRA / KSUM / Edathala Corridor (proportional distance & authentic 2-lane street) ---
  KSUM_GATE: { p: P(720, 2180), name: 'Technology Innovation Zone Gate' },
  KSUM_EAST: { p: P(885, 2185), name: 'Super Fab Lab Court' },
  KOMBARA: { p: P(1040, 2360), name: 'Kombara Jn', signal: true },
  CHIKOOS: { p: P(1085, 2480), name: 'Chikoos Hotel' },
  ALAMEEN_GATE: { p: P(1130, 2570), name: 'Al-Ameen College Gate' },
  ALAMEEN_COURT: { p: P(1180, 2570), name: 'Al-Ameen Campus' },
  E_EDGE_E: { p: P(1240, 2200), exit: true, toward: 'Pookkattupadi · Perumbavoor' },

  // --- Banerji Road & Downtown MG Road (Lissie to Ernakulam South) ----------------
  CP: { p: P(-505, 1125), name: 'Changampuzha Park' },
  P: { p: P(-445, 880), name: 'Palarivattom Jn', signal: true },
  S: { p: P(-680, 765), name: 'Stadium Jn', signal: true },
  KL: { p: P(-960, 620), name: 'Kaloor Jn', signal: true },
  LISSIE_JN: { p: P(-1240, 520), name: 'Lissie Jn / Ernakulam North', signal: true },
  W_EDGE_N: { p: P(-1540, 395), name: 'High Court Jn', signal: true },
  HC_TERM: { p: P(-1580, 410), name: 'High Court Terminal Gate' },
  W_EDGE_GOSHREE: { p: P(-1750, 480), name: 'Goshree 1st Bridge Mainland Ramp' },
  MG_ROAD_JN: { p: P(-1420, 310), name: 'MG Road Jn / Shenoys', signal: true },
  MAHARAJAS_JN: { p: P(-1480, 110), name: "Maharaja's College Jn", signal: true },
  W_EDGE_S: { p: P(-1560, -127), name: 'Ernakulam South Station', signal: true },
  THEVARA_EDGE: { p: P(-1780, -220), exit: true, toward: 'Cochin Shipyard · Thevara' },

  // --- Goshree, Bolgatty & Vallarpadam Island --------------------------------------
  BOLGATTY_JN: { p: P(-1840, 500), name: 'Goshree Bolgatty Jn', signal: true },
  BOLGATTY_PALACE: { p: P(-1910, 390), name: 'Bolgatty Palace & Gardens' },
  BOLGATTY_JETTY: { p: P(-1870, 520), name: 'Bolgatty Water Metro Terminal' },
  BOLGATTY_NORTH: { p: P(-1900, 620), name: 'Bolgatty North Boulevard' },
  VALLARPADAM_JN: { p: P(-2150, 720), name: 'Goshree Vallarpadam Jn', signal: true },
  VALLARPADAM_BASILICA: { p: P(-2280, 760), name: 'Vallarpadam Basilica Gate' },
  VALLARPADAM_ICTT: { p: P(-2200, 1080), name: 'Vallarpadam ICTT Container Terminal' },
  // --- Vallarpadam Marine International Raceway (Bugatti Proving Ground & Circuit) ---
  TRACK_START: { p: P(-2260, 1140), name: 'Vallarpadam Raceway · Start / Finish Grid' },
  TRACK_HAIRPIN: { p: P(-2350, 1920), name: 'Vallarpadam Raceway · Turn 1 Hairpin' },
  TRACK_SEAWALL: { p: P(-2600, 1680), name: 'Vallarpadam Raceway · Arabian Sea Parabolica' },
  TRACK_CHICANE: { p: P(-2480, 1260), name: 'Vallarpadam Raceway · Infield Chicane' },
  VYPEEN_RAMP: { p: P(-2520, 750), exit: true, toward: 'Goshree 3rd Bridge · Vypeen Island · Cherai' },
  MULAVUKAD_JN: { p: P(-1820, 1420), name: 'Mulavukad Island Jn' },
  KOTHAD_JN: { p: P(-1480, 1750), name: 'Kothad Bridge Jn' },
  CHERANALLOOR_SOUTH: { p: P(-1180, 1980), name: 'South Chittoor Jn' },
  ASTER_GATE: { p: P(-1220, 2180), name: 'Aster Medcity Main Gate' },
  ASTER_HOSPITAL: { p: P(-1340, 2260), name: 'Aster Medcity Emergency & Waterfront' },
  CHERANALLOOR_JN: { p: P(-820, 2150), name: 'Cheranalloor Signal Jn', signal: true },
  CONTAINER_RD_EAST: { p: P(-420, 2060), name: 'Eloor - Container Rd Jn' },

  // --- SA Road: Ernakulam South -> Kadavanthra -> Elamkulam -> Vyttila -------------
  KD: { p: P(-840, -40), name: 'Kadavanthra Jn', signal: true },

  // --- Vyttila -> Thrippunithura Corridor & Maradu Link ----------------------------
  THYKOODAM_JN: { p: P(360, -320), name: 'Thykoodam Jn', signal: true },
  PETTA_BRIDGE: { p: P(460, -440), name: 'Petta Bridge' },
  PETTA_JN: { p: P(550, -540), name: 'Petta Jn', signal: true },
  MARADU_JN: { p: P(400, -760), name: 'Maradu Jn', signal: true },
  MARADU_SOUTH_EDGE: { p: P(440, -1020), name: 'Nettoor Palli Jn', signal: true, toward: 'Nettoor · Kumbalam' },
  VADAKKEKOTTA_JN: { p: P(740, -650), name: 'Vadakkekotta Jn', signal: true },
  SN_JN: { p: P(910, -750), name: 'SN Junction', signal: true },
  THRI_TERMINAL: { p: P(1080, -840), name: 'Thrippunithura Metro Terminal', signal: true },
  THRI_TOWN: { p: P(1220, -900), name: 'Thrippunithura Statue Jn', signal: true },
  HILL_PALACE_JN: { p: P(1320, -1120), name: 'Hill Palace Museum' },
  SE_EDGE: { p: P(1360, -960), exit: true, toward: 'Karingachira · Chottanikkara' },
  W_EDGE_K: { p: P(-840, -1028), exit: true, toward: 'Thevara · W. Island' },

  // --- Kakkanad & Infopark Corridor ------------------------------------------------
  E_EDGE_C: { p: P(577, 948), name: 'Padamugal Jn' },
  KKD_SEAPORT: { p: P(1050, 930), name: 'Seaport-Airport Rd Jn', signal: true },
  KKD_TERM: { p: P(1380, 920), name: 'Kakkanad Chittethukara Terminal' },
  KKD_INFOPARK: { p: P(1520, 880), name: 'Infopark Expressway' },
  E_EDGE_KKD: { p: P(1630, 880), exit: true, toward: 'SmartCity · Infopark Phase II' },
};

export const EDGES = [
  { id: 'NH66_1', a: 'S_EDGE', b: 'K', cls: 'highway', name: 'NH 66 Bypass', via: [P(100, -1340), P(75, -1100)] },
  { id: 'NH66_2', a: 'K', b: 'V', cls: 'highway', name: 'NH 66 Bypass', via: [P(28, -560), P(14, -300)] },
  { id: 'NH66_3', a: 'V', b: 'SLJ', cls: 'highway', name: 'NH 66 Bypass', via: [P(-22, 220)] },
  { id: 'NH66_4', a: 'SLJ', b: 'PB', cls: 'highway', name: 'NH 66 Bypass', via: [P(-118, 660)] },
  { id: 'NH66_5', a: 'PB', b: 'E', cls: 'highway', name: 'NH 66 Bypass', via: [P(-205, 1080), P(-275, 1270)] },
  { id: 'NH66_6', a: 'E', b: 'NW_EDGE', cls: 'arterial', name: 'NH 66', via: [P(-455, 1560), P(-585, 1770), P(-700, 1960)] },

  // --- NH544: Edappally -> Pathadipalam -> CUSAT -> Kalamassery -> Muttom -> Aluva ---
  { id: 'NH544_1', a: 'E', b: 'PATHADIPALAM_JN', cls: 'highway', name: 'NH 544', via: [P(-250, 1520)] },
  { id: 'NH544_2', a: 'PATHADIPALAM_JN', b: 'CUSAT_JN', cls: 'highway', name: 'NH 544', via: [P(-120, 1720)] },
  { id: 'NH544_3', a: 'CUSAT_JN', b: 'KAL', cls: 'highway', name: 'NH 544', via: [P(-60, 1890)] },
  { id: 'NH544_4', a: 'KAL', b: 'MUTTOM_JN', cls: 'highway', name: 'NH 544', via: [P(40, 2240), P(90, 2420)] },
  { id: 'NH544_5', a: 'MUTTOM_JN', b: 'AMBATTUKAVU_JN', cls: 'highway', name: 'NH 544', via: [P(155, 2670)] },
  { id: 'NH544_6', a: 'AMBATTUKAVU_JN', b: 'COMPANYPADY_JN', cls: 'highway', name: 'NH 544', via: [P(205, 2880)] },
  { id: 'NH544_7', a: 'COMPANYPADY_JN', b: 'PULINCHODU_JN', cls: 'highway', name: 'NH 544', via: [P(250, 3080)] },
  { id: 'NH544_8', a: 'PULINCHODU_JN', b: 'ALUVA_JN', cls: 'highway', name: 'NH 544', via: [P(290, 3290)] },
  { id: 'NH544_ALUVA_BRIDGE', a: 'ALUVA_JN', b: 'NE_EDGE_ALUVA', cls: 'highway', name: 'NH 544 Marthanda Varma Bridge', via: [P(330, 3480), P(350, 3590)] },
  { id: 'ALUVA_TERMINAL_RD', a: 'ALUVA_JN', b: 'ALUVA_TERM', cls: 'street', name: 'Aluva Metro Station Road' },
  { id: 'MUTTOM_DEPOT_RD', a: 'MUTTOM_JN', b: 'MUTTOM_DEPOT', cls: 'street', name: 'Metro Depot Access Road', via: [P(210, 2570)] },

  // --- KINFRA Hi-Tech Park Road (authentic 2-lane street, proportional distance) ---
  {
    id: 'KINFRA_RD',
    a: 'KAL',
    b: 'KSUM_GATE',
    cls: 'street',
    name: 'KINFRA Hi-Tech Park Road',
    via: [P(120, 1990), P(280, 2050), P(440, 2020), P(590, 2120)],
  },
  {
    id: 'KSUM_DRIVE_N',
    a: 'KSUM_GATE',
    b: 'KSUM_EAST',
    cls: 'street',
    name: 'Startup Way',
    via: [P(760, 2250), P(855, 2250)],
  },
  {
    id: 'KSUM_DRIVE_S',
    a: 'KSUM_EAST',
    b: 'KSUM_GATE',
    cls: 'street',
    name: 'Innovation Blvd',
    via: [P(855, 2120), P(760, 2120)],
  },
  {
    id: 'EDATHALA_RD',
    a: 'KSUM_EAST',
    b: 'KOMBARA',
    cls: 'street',
    name: 'KINFRA - Edathala Road',
    via: [P(930, 2240), P(980, 2300)],
  },
  {
    id: 'POOK_RD',
    a: 'KOMBARA',
    b: 'E_EDGE_E',
    cls: 'arterial',
    name: 'Aluva - Pookkattupadi Road',
    via: [P(1110, 2280), P(1180, 2230)],
  },
  {
    id: 'ALAMEEN_RD_1',
    a: 'KOMBARA',
    b: 'CHIKOOS',
    cls: 'street',
    name: 'Al-Ameen College Road',
    via: [P(1060, 2420)],
  },
  {
    id: 'ALAMEEN_RD_2',
    a: 'CHIKOOS',
    b: 'ALAMEEN_GATE',
    cls: 'street',
    name: 'Al-Ameen College Road',
    via: [P(1105, 2525)],
  },
  {
    id: 'ALAMEEN_DRIVE_N',
    a: 'ALAMEEN_GATE',
    b: 'ALAMEEN_COURT',
    cls: 'street',
    name: 'Campus Way',
    via: [P(1155, 2605)],
  },
  {
    id: 'ALAMEEN_DRIVE_S',
    a: 'ALAMEEN_COURT',
    b: 'ALAMEEN_GATE',
    cls: 'street',
    name: 'Campus Way',
    via: [P(1155, 2535)],
  },

  // --- Banerji Road & Downtown MG Road Corridor -----------------------------------
  { id: 'ONH47', a: 'CP', b: 'E', cls: 'highway', name: 'Edappally - Palarivattom Rd', via: [P(-420, 1255)] },
  { id: 'BAN_1', a: 'P', b: 'CP', cls: 'arterial', name: 'Edappally - Palarivattom Rd', via: [P(-492, 1000)], metro: true },
  { id: 'BAN_2', a: 'S', b: 'P', cls: 'arterial', name: 'Banerji Road', via: [P(-560, 815)], metro: true },
  { id: 'BAN_3', a: 'KL', b: 'S', cls: 'arterial', name: 'Banerji Road', via: [P(-820, 695)], metro: true },
  { id: 'BAN_3B', a: 'KL', b: 'LISSIE_JN', cls: 'arterial', name: 'Banerji Road', via: [P(-1100, 570)], metro: true },
  { id: 'BAN_4', a: 'LISSIE_JN', b: 'W_EDGE_N', cls: 'arterial', name: 'Banerji Road', via: [P(-1390, 460)] },
  { id: 'MG_ROAD_1', a: 'LISSIE_JN', b: 'MG_ROAD_JN', cls: 'arterial', name: 'Mahatma Gandhi Road', via: [P(-1330, 415)], metro: true },
  { id: 'MG_ROAD_2', a: 'MG_ROAD_JN', b: 'MAHARAJAS_JN', cls: 'arterial', name: 'Mahatma Gandhi Road', via: [P(-1450, 210)], metro: true },
  { id: 'MG_ROAD_3', a: 'MAHARAJAS_JN', b: 'W_EDGE_S', cls: 'arterial', name: 'Mahatma Gandhi Road', via: [P(-1520, -10)], metro: true },
  { id: 'SHIPYARD_RD', a: 'W_EDGE_S', b: 'THEVARA_EDGE', cls: 'arterial', name: 'South Overbridge - Thevara Road' },
  { id: 'CIVIL_1', a: 'P', b: 'PB', cls: 'arterial', name: 'Civil Line Road', via: [P(-300, 858)] },
  { id: 'CIVIL_2', a: 'PB', b: 'E_EDGE_C', cls: 'arterial', name: 'Civil Line Road', via: [P(60, 868), P(300, 905)] },
  { id: 'KK', a: 'KL', b: 'KD', cls: 'street', name: 'Kaloor - Kadavanthra Rd', via: [P(-955, 420), P(-915, 180)] },
  { id: 'SA_1', a: 'W_EDGE_S', b: 'KD', cls: 'arterial', name: 'Sahodaran Ayyappan Road', via: [P(-1280, -95), P(-1060, -70)], metro: true },
  { id: 'SA_2', a: 'KD', b: 'V', cls: 'arterial', name: 'Sahodaran Ayyappan Road', via: [P(-620, -18), P(-400, -28), P(-190, -8)], metro: true },

  // --- Vyttila -> Thrippunithura Corridor & Maradu Link Roads ---------------------
  { id: 'TRP_1', a: 'V', b: 'THYKOODAM_JN', cls: 'arterial', name: 'Kochi - Thrippunithura Road', via: [P(180, -160)], metro: true },
  { id: 'TRP_2', a: 'THYKOODAM_JN', b: 'PETTA_JN', cls: 'arterial', name: 'Petta Bridge Road', via: [P(460, -440)], metro: true },
  { id: 'TRP_3', a: 'PETTA_JN', b: 'VADAKKEKOTTA_JN', cls: 'arterial', name: 'Petta - Vadakkekotta Road', via: [P(645, -595)], metro: true },
  { id: 'TRP_4', a: 'VADAKKEKOTTA_JN', b: 'SN_JN', cls: 'arterial', name: 'Thrippunithura Road', via: [P(825, -700)], metro: true },
  { id: 'TRP_5', a: 'SN_JN', b: 'THRI_TERMINAL', cls: 'arterial', name: 'Thrippunithura Terminal Way', via: [P(995, -795)], metro: true },
  { id: 'TRP_6', a: 'THRI_TERMINAL', b: 'THRI_TOWN', cls: 'arterial', name: 'Statue Junction Road', via: [P(1150, -870)] },
  { id: 'TRP_7', a: 'THRI_TOWN', b: 'SE_EDGE', cls: 'arterial', name: 'Karingachira Road', via: [P(1290, -930)] },
  { id: 'HILL_PALACE_RD', a: 'THRI_TOWN', b: 'HILL_PALACE_JN', cls: 'street', name: 'Hill Palace Road', via: [P(1270, -1010)] },
  { id: 'HILL_PALACE_LOOP', a: 'HILL_PALACE_JN', b: 'SE_EDGE', cls: 'arterial', name: 'Hill Palace - Karingachira Road', via: [P(1370, -1045)] },

  // --- Maradu, Petta & Thrippunithura Direct Connections ---
  { id: 'MARADU_SN_RD', a: 'MARADU_JN', b: 'SN_JN', cls: 'arterial', name: 'Maradu - Thrippunithura Road (Mini Bypass)', via: [P(570, -765), P(750, -755)] },
  { id: 'NETTOOR_KUNDANNOOR', a: 'MARADU_SOUTH_EDGE', b: 'K', cls: 'arterial', name: 'Nettoor - Kundannoor Road', via: [P(250, -960), P(130, -890)] },

  // --- Maradu to Petta Link Road & Kundannoor-Maradu Road ------------------------
  { id: 'KUN_W', a: 'W_EDGE_K', b: 'K', cls: 'arterial', name: 'Kundannoor Bridge Road', via: [P(-560, -985), P(-300, -945), P(-110, -890)] },
  { id: 'KUN_E', a: 'K', b: 'MARADU_JN', cls: 'arterial', name: 'Kundannoor - Maradu Road', via: [P(215, -808)] },
  { id: 'MARADU_PETTA_RD', a: 'MARADU_JN', b: 'PETTA_JN', cls: 'street', name: 'Maradu - Petta Link Road', via: [P(430, -690), P(485, -615)] },
  { id: 'MARADU_SOUTH', a: 'MARADU_JN', b: 'MARADU_SOUTH_EDGE', cls: 'arterial', name: 'Maradu - Nettoor Road', via: [P(420, -890)] },

  // --- Marine Drive, Goshree, Vallarpadam, Container Road & Aster Medcity ---------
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

  // --- Vallarpadam Marine International Raceway Circuit ---
  {
    id: 'TRACK_STRAIGHT',
    a: 'TRACK_START',
    b: 'TRACK_HAIRPIN',
    cls: 'raceway',
    name: 'Vallarpadam Raceway · Ehra Straight',
    noTraffic: true,
    via: [P(-2280, 1380), P(-2310, 1660)],
  },
  {
    id: 'TRACK_HAIRPIN_ARC',
    a: 'TRACK_HAIRPIN',
    b: 'TRACK_SEAWALL',
    cls: 'raceway',
    name: 'Vallarpadam Raceway · Airbrake Hairpin',
    noTraffic: true,
    via: [P(-2370, 1990), P(-2440, 2030), P(-2530, 1990), P(-2580, 1860)],
  },
  {
    id: 'TRACK_PARABOLICA',
    a: 'TRACK_SEAWALL',
    b: 'TRACK_CHICANE',
    cls: 'raceway',
    name: 'Vallarpadam Raceway · Seawall Parabolica',
    noTraffic: true,
    via: [P(-2640, 1480), P(-2610, 1340), P(-2550, 1260)],
  },
  {
    id: 'TRACK_INFIELD',
    a: 'TRACK_CHICANE',
    b: 'TRACK_START',
    cls: 'raceway',
    name: 'Vallarpadam Raceway · Infield Esses',
    noTraffic: true,
    via: [P(-2430, 1340), P(-2370, 1310), P(-2310, 1220)],
  },
  {
    id: 'TRACK_LINK',
    a: 'VALLARPADAM_ICTT',
    b: 'TRACK_START',
    cls: 'street',
    name: 'Raceway Paddock Boulevard',
    noTraffic: true,
    via: [P(-2220, 1100)],
  },

  // --- Kakkanad & Infopark Corridor ------------------------------------------------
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
  { id: 'F_ALUVA', name: 'Aluva Flyover', node: 'ALUVA_JN', edges: ['NH544_8', 'NH544_ALUVA_BRIDGE'], half: 130, flat: 40, height: 6.4 },
];

export const METRO = {
  railHeight: 13.2,
  deckHalf: 4.6,
  pillarSpacing: 27,
  // Single continuous master line: Aluva Terminal -> Central Ernakulam -> Thrippunithura Terminal
  lines: [
    {
      id: 'line1',
      pieces: [
        { pts: [P(360, 3620), P(330, 3490), P(310, 3400)] },
        { edge: 'NH544_8', dir: -1 },
        { edge: 'NH544_7', dir: -1 },
        { edge: 'NH544_6', dir: -1 },
        { edge: 'NH544_5', dir: -1 },
        { edge: 'NH544_4', dir: -1 },
        { edge: 'NH544_3', dir: -1 },
        { edge: 'NH544_2', dir: -1 },
        { edge: 'NH544_1', dir: -1 },
        { edge: 'ONH47', dir: -1, to: 235 },
        { pts: [P(-470, 1188)] },
        { edge: 'BAN_1', dir: -1, from: 55 },
        { edge: 'BAN_2', dir: -1 },
        { edge: 'BAN_3', dir: -1 },
        { edge: 'BAN_3B', dir: 1 },
        { edge: 'MG_ROAD_1', dir: 1 },
        { edge: 'MG_ROAD_2', dir: 1 },
        { edge: 'MG_ROAD_3', dir: 1 },
        { edge: 'SA_1', dir: 1 },
        { edge: 'SA_2', dir: 1 },
        { pts: [P(60, 12), P(135, 30), P(215, 8), P(268, -70), P(315, -200), P(360, -320)] },
        { edge: 'TRP_2', dir: 1 },
        { edge: 'TRP_3', dir: 1 },
        { edge: 'TRP_4', dir: 1 },
        { edge: 'TRP_5', dir: 1 },
        { pts: [P(1120, -860), P(1160, -880)] },
      ],
      stations: [
        { name: 'Aluva', ml: 'ആലുവ', near: P(310, 3400) },
        { name: 'Pulinchodu', ml: 'പുളിഞ്ചോട്', near: P(270, 3180) },
        { name: 'Companypady', ml: 'കമ്പനിപ്പടി', near: P(230, 2980) },
        { name: 'Ambattukavu', ml: 'അമ്പാട്ടുകാവ്', near: P(180, 2780) },
        { name: 'Muttom', ml: 'മുട്ടം', near: P(130, 2560) },
        { name: 'Kalamassery', ml: 'കളമശ്ശേരി', near: P(-30, 1960) },
        { name: 'CUSAT', ml: 'കുസാറ്റ്', near: P(-90, 1810) },
        { name: 'Pathadipalam', ml: 'പത്തടിപ്പാലം', near: P(-150, 1630) },
        { name: 'Edappally', ml: 'ഇടപ്പള്ളി', near: P(-300, 1455) },
        { name: 'Changampuzha Park', ml: 'ചങ്ങമ്പുഴ പാർക്ക്', near: P(-498, 1060) },
        { name: 'Palarivattom', ml: 'പാലാരിവട്ടം', near: P(-520, 845) },
        { name: 'JLN Stadium', ml: 'ജെ.എൽ.എൻ. സ്റ്റേഡിയം', near: P(-745, 732) },
        { name: 'Kaloor', ml: 'കലൂർ', near: P(-1040, 592) },
        { name: 'Lissie', ml: 'ലിസ്സി', near: P(-1240, 520) },
        { name: 'M.G. Road', ml: 'എം.ജി. റോഡ്', near: P(-1420, 310) },
        { name: "Maharaja's College", ml: 'മഹാരാജാസ് കോളേജ്', near: P(-1480, 110) },
        { name: 'Ernakulam South', ml: 'എറണാകുളം സൗത്ത്', near: P(-1540, -110) },
        { name: 'Kadavanthra', ml: 'കടവന്ത്ര', near: P(-760, -32) },
        { name: 'Elamkulam', ml: 'ഇളംകുളം', near: P(-400, -28) },
        { name: 'Vyttila', ml: 'വൈറ്റില', near: P(140, 30) },
        { name: 'Thykoodam', ml: 'തൈക്കൂടം', near: P(360, -320) },
        { name: 'Petta', ml: 'പേട്ട', near: P(550, -540) },
        { name: 'Vadakkekotta', ml: 'വടക്കേക്കോട്ട', near: P(740, -650) },
        { name: 'SN Junction', ml: 'എസ്.എൻ. ജംഗ്ഷൻ', near: P(910, -750) },
        { name: 'Thrippunithura', ml: 'തൃപ്പൂണിത്തുറ', near: P(1080, -840) },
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
    // Vallarpadam Island (Basilica, ICTT Container Port, and Marine International Raceway)
    [
      P(-2040, 640),
      P(-2120, 680),
      P(-2220, 710),
      P(-2380, 710),
      P(-2460, 780),
      P(-2420, 920),
      P(-2450, 1080),
      // --- Vallarpadam Marine International Raceway Peninsula ---
      P(-2660, 1200),
      P(-2720, 1450),
      P(-2720, 1720),
      P(-2660, 1940),
      P(-2520, 2080),
      P(-2360, 2100),
      P(-2250, 1980),
      P(-2180, 1750),
      P(-2160, 1420),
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
    // Champakkara canal connecting Western Backwaters through Petta Bridge to Kaniyampuzha.
    {
      pts: [
        P(-450, -720),
        P(-330, -700),
        P(-160, -470),
        P(20, -425),
        P(200, -440),
        P(360, -360),
        P(460, -440),
        P(600, -490),
        P(750, -470),
        P(900, -420),
      ],
      width: 44,
    },
    // Edappally canal north of Palarivattom.
    { pts: [P(-1800, 1100), P(-900, 1060), P(-640, 1010), P(-330, 1090), P(-120, 1060), P(140, 1120), P(1100, 1080)], width: 17 },
    // Periyar River at Aluva (under Marthanda Varma Bridge).
    {
      pts: [
        P(-600, 3550),
        P(-200, 3540),
        P(100, 3530),
        P(340, 3550),
        P(600, 3570),
        P(1200, 3600),
      ],
      width: 140,
    },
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
  aluva_terminal: { p: P(310, 3440), rot: 0, name: 'Aluva Metro Terminal & KSRTC Stand' },
  muttom_depot: { p: P(290, 2580), rot: 0, name: 'Kochi Metro Muttom Yard' },
  petta_bridge: { p: P(460, -440), rot: 0, name: 'Petta Bridge & Market' },
  vadakkekotta: { p: P(740, -650), rot: 0, name: 'Vadakkekotta Metro' },
  sn_junction: { p: P(910, -750), rot: 0, name: 'SN Junction Metro' },
  thrippunithura_terminal: { p: P(1080, -840), rot: 0, name: 'Thrippunithura Metro Terminal & Railway Station' },
  hill_palace: { p: P(1320, -1120), rot: 0, name: 'Hill Palace Museum, Thrippunithura' },
  ksum: { p: P(810, 2185), rot: 0, name: 'Kerala Startup Mission' },
  alameen: { p: P(1140, 2580), rot: 0, name: 'Al-Ameen College' },
  ais_space: { p: P(1180, 2570), rot: 0, name: 'AIS Space (AI Hub)' },
  chikoos: { p: P(1085, 2480), rot: -0.35, name: 'Chikoos Hotel' },
  vallarpadam_raceway: { p: P(-2260, 1140), rot: 0, name: 'Vallarpadam Marine International Raceway' },
};

// Areas where the procedural city must not build (landmark plots, parking, plazas).
// Rectangles: centre, half extents, rotation.
export const RESERVED = [
  { c: P(-2450, 1580), hx: 280, hz: 460, rot: 0, tag: 'vallarpadam_raceway' },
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
  { c: P(310, 3440), hx: 65, hz: 60, rot: 0, tag: 'aluva_terminal' },
  { c: P(290, 2580), hx: 75, hz: 65, rot: 0, tag: 'muttom_depot' },
  { c: P(550, -540), hx: 40, hz: 40, rot: 0, tag: 'petta' },
  { c: P(740, -650), hx: 40, hz: 40, rot: 0, tag: 'vadakkekotta' },
  { c: P(910, -750), hx: 40, hz: 40, rot: 0, tag: 'sn_junction' },
  { c: P(1080, -840), hx: 70, hz: 60, rot: 0, tag: 'thrippunithura_terminal' },
  { c: P(1320, -1120), hx: 65, hz: 65, rot: 0, tag: 'hill_palace' },
  { c: P(810, 2185), hx: 75, hz: 65, rot: 0, tag: 'ksum' },
  { c: P(1140, 2580), hx: 65, hz: 60, rot: 0, tag: 'alameen' },
  { c: P(1085, 2480), hx: 24, hz: 20, rot: -0.35, tag: 'chikoos' },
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
  [P(735, 2135), P(885, 2135), P(885, 2235), P(735, 2235)],
  // Al-Ameen campus sports ground and courtyard.
  [P(1110, 2530), P(1210, 2530), P(1210, 2615), P(1110, 2615)],
  // Aluva Periyar riverfront promenade.
  [P(220, 3500), P(380, 3500), P(380, 3560), P(220, 3560)],
  // Hill Palace Royal Gardens.
  [P(1270, -1160), P(1370, -1160), P(1370, -1080), P(1270, -1080)],
];

// Named districts for the HUD banner.
export const ZONES = [
  { name: 'KUNDANNOOR', ml: 'കുണ്ടന്നൂർ', p: P(40, -850), r: 260 },
  { name: 'MARADU', ml: 'മരട്', p: P(400, -760), r: 240 },
  { name: 'NETTOOR', ml: 'നെട്ടൂർ', p: P(90, -1260), r: 200 },
  { name: 'THYKOODAM', ml: 'തൈക്കൂടം', p: P(360, -320), r: 240 },
  { name: 'PETTA', ml: 'പേട്ട', p: P(550, -540), r: 220 },
  { name: 'VADAKKEKOTTA', ml: 'വടക്കേക്കോട്ട', p: P(740, -650), r: 200 },
  { name: 'SN JUNCTION', ml: 'എസ്.എൻ. ജംഗ്ഷൻ', p: P(910, -750), r: 200 },
  { name: 'THRIPUNITHURA', ml: 'തൃപ്പൂണിത്തുറ', p: P(1120, -870), r: 320 },
  { name: 'HILL PALACE', ml: 'ഹിൽ പാലസ്', p: P(1320, -1120), r: 240 },
  { name: 'VYTTILA', ml: 'വൈറ്റില', p: P(40, 30), r: 300 },
  { name: 'ELAMKULAM', ml: 'ഇളംകുളം', p: P(-420, -30), r: 230 },
  { name: 'KADAVANTHRA', ml: 'കടവന്ത്ര', p: P(-860, -40), r: 280 },
  { name: 'MG ROAD', ml: 'എം.ജി. റോഡ്', p: P(-1440, 260), r: 260 },
  { name: 'CHAKKARAPARAMBU', ml: 'ചക്കരപ്പറമ്പ്', p: P(-85, 470), r: 210 },
  { name: 'PALARIVATTOM', ml: 'പാലാരിവട്ടം', p: P(-300, 870), r: 300 },
  { name: 'KALOOR', ml: 'കലൂർ', p: P(-800, 640), r: 330 },
  { name: 'NORTH RAILWAY', ml: 'നോർത്ത് റെയിൽവേ', p: P(-1240, 520), r: 220 },
  { name: 'MARINE DRIVE', ml: 'മറൈൻ ഡ്രൈവ്', p: P(-1580, 370), r: 260 },
  { name: 'HIGH COURT TERMINAL', ml: 'ഹൈക്കോടതി ടെർമിനൽ', p: P(-1620, 390), r: 240 },
  { name: 'KAKKANAD & INFOPARK', ml: 'കാക്കനാട് ഇൻഫോപാർക്ക്', p: P(1440, 920), r: 300 },
  { name: 'BOLGATTY HARBOUR', ml: 'ബോൾഗാട്ടി ദ്വീപ്', p: P(-1880, 520), r: 260 },
  { name: 'VALLARPADAM', ml: 'വല്ലാർപാടം', p: P(-2200, 800), r: 280 },
  { name: 'VALLARPADAM RACEWAY', ml: 'റേസ്‌വേ', p: P(-2350, 1550), r: 420 },
  { name: 'MULAVUKAD', ml: 'മുളവുകാട്', p: P(-1820, 1420), r: 240 },
  { name: 'KOTHAD', ml: 'കോതാട്', p: P(-1480, 1750), r: 240 },
  { name: 'CHERANALLOOR', ml: 'ചേരാനല്ലൂർ', p: P(-900, 2120), r: 280 },
  { name: 'ASTER MEDCITY', ml: 'ആസ്റ്റർ മെഡ്സിറ്റി', p: P(-1340, 2260), r: 240 },
  { name: 'CHANGAMPUZHA PARK', ml: 'ചങ്ങമ്പുഴ പാർക്ക്', p: P(-500, 1130), r: 170 },
  { name: 'EDAPPALLY', ml: 'ഇടപ്പള്ളി', p: P(-330, 1450), r: 240 },
  { name: 'PATHADIPALAM', ml: 'പത്തടിപ്പാലം', p: P(-150, 1630), r: 200 },
  { name: 'CUSAT', ml: 'കുസാറ്റ്', p: P(-90, 1810), r: 220 },
  { name: 'KALAMASSERY', ml: 'കളമശ്ശേരി', p: P(-30, 1960), r: 360 },
  { name: 'MUTTOM', ml: 'മുട്ടം', p: P(130, 2560), r: 240 },
  { name: 'COMPANYPADY', ml: 'കമ്പനിപ്പടി', p: P(230, 2980), r: 220 },
  { name: 'ALUVA', ml: 'ആലുവ', p: P(310, 3400), r: 350 },
  { name: 'STARTUP MISSION', ml: 'സ്റ്റാർട്ടപ്പ് മിഷൻ', p: P(810, 2185), r: 260 },
  { name: 'KOMBARA', ml: 'കൊമ്പാറ', p: P(1040, 2360), r: 240 },
  { name: 'EDATHALA', ml: 'എടത്തല', p: P(1120, 2540), r: 300 },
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
  PATHADIPALAM_JN: { en: 'PATHADIPALAM', ml: 'പത്തടിപ്പാലം', hi: 'पत्तडिक्पालम' },
  CUSAT_JN: { en: 'CUSAT JN', ml: 'കുസാറ്റ് ജംഗ്ഷൻ', hi: 'कुसाट जंक्शन' },
  KAL: { en: 'KALAMASSERY', ml: 'കളമശ്ശേരി', hi: 'कलमश्शेरी' },
  MUTTOM_JN: { en: 'MUTTOM', ml: 'മുട്ടം', hi: 'मुट्टम' },
  COMPANYPADY_JN: { en: 'COMPANYPADY', ml: 'കമ്പനിപ്പടി', hi: 'कंपनीपडी' },
  ALUVA_JN: { en: 'ALUVA', ml: 'ആലുവ', hi: 'अलुवा' },
  PETTA_JN: { en: 'PETTA', ml: 'പേട്ട', hi: 'पेट्टा' },
  MARADU_JN: { en: 'MARADU', ml: 'മരട്', hi: 'मरड' },
  VADAKKEKOTTA_JN: { en: 'VADAKKEKOTTA', ml: 'വടക്കേക്കോട്ട', hi: 'वडक्केकोट्टा' },
  SN_JN: { en: 'SN JUNCTION', ml: 'എസ്.എൻ. ജംഗ്ഷൻ', hi: 'एस.एन. जंक्शन' },
  THRI_TERMINAL: { en: 'THRIPUNITHURA', ml: 'തൃപ്പൂണിത്തുറ', hi: 'त्रिप्पुणिथुरा' },
  LISSIE_JN: { en: 'LISSIE / NORTH', ml: 'ലിസ്സി / നോർത്ത്', hi: 'लिस्सी / उत्तर' },
  MG_ROAD_JN: { en: 'M.G. ROAD', ml: 'എം.ജി. റോഡ്', hi: 'एम.जी. रोड' },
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
  TRACK_START: { en: 'VALLARPADAM RACEWAY', ml: 'വല്ലാർപാടം റേസ്‌വേ', hi: 'वल्लारपाडम रेसवे' },
  MULAVUKAD_JN: { en: 'MULAVUKAD', ml: 'മുളവുകാട്', hi: 'मुलवुकाड' },
  KOTHAD_JN: { en: 'KOTHAD', ml: 'കോതാട്', hi: 'कोथाड' },
  ASTER_GATE: { en: 'ASTER MEDCITY', ml: 'ആസ്റ്റർ മെഡ്സിറ്റി', hi: 'एस्टेर मेडसिटी' },
  CHERANALLOOR_JN: { en: 'CHERANALLOOR', ml: 'ചേരാനല്ലൂർ', hi: 'चेरानल्लूर' },
  MARADU_SOUTH_EDGE: { en: 'NETTOOR', ml: 'നെട്ടൂർ', hi: 'नेट्टूर' },
  HILL_PALACE_JN: { en: 'HILL PALACE', ml: 'ഹിൽ പാലസ്', hi: 'हिल पैलेस' },
  SE_EDGE: { en: 'KARINGACHIRA', ml: 'കരിങ്ങാച്ചിറ', hi: 'करिङ्गाच्चिरा' },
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
