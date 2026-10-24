// Assembles the static world in stages so the loading screen can report progress.

import { Terrain } from './Terrain.js';
import { SurfaceMap, SURF } from './SurfaceMap.js';
import { RoadNetwork } from './RoadNetwork.js';
import { RoadMeshBuilder } from './RoadMeshBuilder.js';
import { Ground } from './Ground.js';
import { Land } from './Land.js';
import { Environment } from './Environment.js';
import { Metro } from './Metro.js';
import { CityBuilder } from './CityBuilder.js';
import { Vegetation } from './Vegetation.js';
import { Culler } from './Culler.js';
import { CollisionWorld } from '../core/Collision.js';
import { TilesManager } from './TilesManager.js';
import { RESERVED, RESERVED_CIRCLES, OPEN_AREAS } from './layout.js';

export class World {
  constructor(scene, renderer, assets, quality, game) {
    this.game = game;
    this.scene = scene;
    this.renderer = renderer;
    this.assets = assets;
    this.quality = quality;
    this.updaters = [];
  }

  /** Yields [label, fn] build steps. */
  *steps() {
    yield ['Surveying the backwaters', () => {
      this.terrain = new Terrain();
      this.surface = new SurfaceMap(this.terrain);
      this.colliders = new CollisionWorld();
      for (const r of RESERVED) this.surface.rect(r.c[0], r.c[1], r.hx, r.hz, r.rot, SURF.RESERVED);
      for (const c of RESERVED_CIRCLES) this.surface.circle(c.c[0], c.c[1], c.r, SURF.RESERVED);
      for (const poly of OPEN_AREAS) {
        for (let i = 1; i < poly.length - 1; i++) this.surface.tri(poly[0][0], poly[0][1], poly[i][0], poly[i][1], poly[i + 1][0], poly[i + 1][1], SURF.OPEN, [SURF.RESERVED]);
      }
    }];
    yield ['Laying out NH 66', () => {
      this.roads = new RoadNetwork();
      this.ground = new Ground(this.surface, this.roads, this.terrain);
      this.metro = new Metro(this);
    }];
    yield ['Painting facades and signboards', () => {
      this.city = new CityBuilder(this);
      this.city.prepare();
    }];
    yield ['Pouring asphalt and flyovers', () => {
      this.roadBuilder = new RoadMeshBuilder(this);
      this.scene.add(this.roadBuilder.build());
    }];
    yield ['Lighting a Kochi afternoon', () => {
      this.environment = new Environment(this.scene, this.renderer, this.assets, this.quality);
      this.land = new Land(this.scene, this.assets, this.terrain);
      this.updaters.push((dt) => this.land.update(dt));
    }];
    yield ['Raising the metro viaduct', () => {
      this.metro.reserve();
      this.scene.add(this.metro.build());
      this.updaters.push((dt, focus) => this.metro.update(dt, focus));
    }];
    yield ['Building landmarks', () => {
      this.city.landmarks.build();
    }];
    yield ['Building the city', () => {
      this.city._frontages();
      this.city._interior();
      this.city.props.build();
      this.scene.add(this.city.finish());
      this.time = 0;
      this.updaters.push((dt) => {
        this.time += dt;
        this.city.props.update(this.time);
      });
    }];
    yield ['Planting coconut palms', () => {
      this.vegetation = new Vegetation(this);
      this.scene.add(this.vegetation.build());
      this.updaters.push((dt) => this.vegetation.update(dt));
    }];
    yield ['Tidying up', () => {
      this.culler = new Culler(this);
      this.updaters.push((dt, focus, camera) => this.culler.update(dt, camera));
      this.tiles = new TilesManager(this.scene, this.game.camera, this.renderer);
      this.updaters.push(() => this.tiles.update());
    }];
  }

  /** Extra setback for lots on a side of the road where the viaduct runs beside it. */
  metroClearance(edge, side, s) {
    const f = edge.at(s);
    const lat = side * (edge.half + edge.walk + 5);
    const t = this.surface.typeAt(f.x + f.nx * lat, f.z + f.nz * lat);
    return t === SURF.RESERVED ? 13.5 : 0;
  }

  /** Called once the vehicle systems exist: parked vehicles, traffic, pedestrians. */
  async populate(game) {
    const vm = game.vehicleManager;
    const lm = this.city.landmarks;

    const placeOn = (fr, type, lx, lz, turn, colour, variant = -1) => {
      if (!fr) return null;
      const p = fr.P(lx, 0, lz);
      const v = vm.spawn(type, p[0], p[2], Math.atan2(fr.fx, fr.fz) + turn, colour, variant);
      if (v) {
        v.permanent = true;
        v.stray = false;
      }
      return v;
    };

    // Showcase fleet: All 5 authentic Land Rover Defender 110 variants lined up at Brototype forecourt!
    // 1. Variant 0: Carpathian Grey (Urban Spec with Santorini Black roof)
    placeOn(lm.brototypeFrame, 'defender', -12, 21, 0, 0x42464b, 0);
    // 2. Variant 1: Fuji White (Explorer Pack with side gear carrier & roof platform)
    placeOn(lm.brototypeFrame, 'defender', -8, 21, 0, 0xf2f2f4, 1);
    // 3. Variant 2: Pangea Green (Heritage Spec with white contrast roof & snorkel)
    placeOn(lm.brototypeFrame, 'defender', -4, 21, 0, 0x4e5d4d, 2);
    // 4. Variant 3: Santorini Black (Stealth V8 Spec with bull bar & quad exhausts)
    placeOn(lm.brototypeFrame, 'defender', 0, 21, 0, 0x111215, 3);
    // 5. Variant 4: Gondwana Stone (Safari Adventure Spec with side ladder & recovery loops)
    placeOn(lm.brototypeFrame, 'defender', 7, 21, 0, 0x8a7a67, 4);

    // Latest Red Porsche 911 (992) Hero fleet:
    // 1. Flagship Guards Red Porsche 911 Turbo S facing the player at Brototype VIP bay!
    placeOn(lm.brototypeFrame, 'porsche', 3.5, 21.5, Math.PI, 0xdc141a, 1);
    // 2. Guards Red Porsche 911 GT3 track weapon angled at the forecourt entrance
    placeOn(lm.brototypeFrame, 'porsche', 8.5, 24.0, -Math.PI * 0.72, 0xdc141a, 2);
    // 3. Guards Red Porsche 911 Carrera GTS ducktail
    placeOn(lm.brototypeFrame, 'porsche', -15.5, 21, 0, 0xdc141a, 0);

    // Other vehicles in the side lot
    placeOn(lm.brototypeFrame, 'hatchback', -19, 21, 0, 0x9a1414);
    placeOn(lm.brototypeFrame, 'motorcycle', 12.5, 21, 0, 0x16171a);
    placeOn(lm.brototypeFrame, 'auto', 15.5, 21, 0);

    // Kerala's Legendary Komban Tourist Buses:
    // 1. Komban "Dawood" (Variant 0 - Rise of a Don / Neon Red illumination) in left coach bay
    placeOn(lm.brototypeFrame, 'komban', -24, 23, 0, 0x0c0e12, 0);
    // 2. Komban "Bombay" (Variant 1 - History of Darkness / Neon Amber illumination) in right coach bay
    placeOn(lm.brototypeFrame, 'komban', 20, 23, 0, 0x0c0e12, 1);

    // Also place Komban buses at Vyttila Mobility Hub, Marine Drive, and Crowne Plaza
    if (lm.hubFrame) {
      placeOn(lm.hubFrame, 'komban', -18, 28, 0, 0x0c0e12, 0); // Dawood at departure bay
      placeOn(lm.hubFrame, 'komban', 18, 28, 0, 0x0c0e12, 1);  // Bombay at tour bay
    }
    placeOn(lm.marineDriveFrame, 'komban', 14, 25, Math.PI, 0x0c0e12, 0); // Dawood at Marine Drive
    placeOn(lm.crowneFrame, 'komban', -12, 40, 0, 0x0c0e12, 1);          // Bombay at Crowne Plaza

    // Also place Defender and Porsche models at landmark destinations across Kochi
    placeOn(lm.oberonFrame, 'defender', -14, 32, 0, 0xf2f2f4, 1);
    placeOn(lm.oberonFrame, 'porsche', -8, 32, 0, 0xdc141a, 0);
    placeOn(lm.marineDriveFrame, 'defender', -8, 22, Math.PI, 0x4e5d4d, 2);
    placeOn(lm.marineDriveFrame, 'porsche', 0, 22, Math.PI, 0xdc141a, 1);
    placeOn(lm.crowneFrame, 'bugatti', 0, 20, Math.PI, 0x1a75eb, 0);      // Blue Bugatti Chiron under portico
    placeOn(lm.crowneFrame, 'defender', 0, 42, 0, 0x111215, 3);
    placeOn(lm.crowneFrame, 'porsche', 8, 42, 0, 0xdc141a, 2);
    placeOn(lm.northStationFrame, 'defender', 12, 34, Math.PI, 0x8a7a67, 4);
    placeOn(lm.northStationFrame, 'porsche', 6, 34, Math.PI, 0xdc141a, 1);

    // Kochi Water Metro Catamarans & Speedboats berthed at Waterfront Terminals
    if (lm.vyttilaWaterFrame) {
      // Vyttila Mobility Hub river pontoon on the Kaniyampuzha
      placeOn(lm.vyttilaWaterFrame, 'water_metro', -8, 6.9, Math.PI / 2, 0x00a399, 0); // Catamaran at North Berth facing upriver
      placeOn(lm.vyttilaWaterFrame, 'speedboat', 8, 5.7, Math.PI / 2, 0x0077b6, 0);   // Speedboat at South Berth facing upriver
    }
    if (lm.highCourtWaterFrame) {
      placeOn(lm.highCourtWaterFrame, 'water_metro', 3.0, 6.45, 0, 0x00a399, 0); // Water Metro at High Court Berth 1
      placeOn(lm.highCourtWaterFrame, 'speedboat', 21.0, 5.6, 0, 0xdc141a, 0);   // Speedboat at High Court Berth 2
    }
    if (lm.kakkanadFrame) {
      placeOn(lm.kakkanadFrame, 'water_metro', 12.0, 6.3, 0, 0x00a399, 0);      // Water Metro at Kakkanad Chittethukara berth
      placeOn(lm.kakkanadFrame, 'speedboat', 28.0, 5.5, 0, 0xf5c312, 0);        // Speedboat at Kakkanad Chittethukara berth
    }
    if (lm.bolgattyFrame) {
      placeOn(lm.bolgattyFrame, 'water_metro', 11.0, 5.95, 0, 0x00a399, 0);      // Water Metro at Bolgatty Island berth
      placeOn(lm.bolgattyFrame, 'speedboat', 25.0, 5.2, 0, 0xdc141a, 0);        // Speedboat at Bolgatty Island berth
    }
    if (lm.bolgattyPalaceFrame) {
      placeOn(lm.bolgattyPalaceFrame, 'porsche', 12.0, 18.0, 0, 0x1e3a8a, 2);   // Royal Porsche at Bolgatty Palace
      placeOn(lm.bolgattyPalaceFrame, 'defender', 16.0, 18.0, 0, 0x374151, 1);  // Luxury Defender at Bolgatty Palace
    }
    if (lm.vallarpadamFrame) {
      placeOn(lm.vallarpadamFrame, 'suv', 8.0, 28.0, 0, 0xf2f2ee, 0);           // Pilgrim White SUV at Vallarpadam Basilica
      placeOn(lm.vallarpadamFrame, 'sedan', 14.0, 28.0, 0, 0x9a1414, 0);         // Red Sedan at Vallarpadam
      placeOn(lm.vallarpadamFrame, 'auto', 20.0, 28.0, 0, 0xf5c312, 0);          // Auto rickshaw at Vallarpadam
    }
    if (lm.icttFrame) {
      placeOn(lm.icttFrame, 'defender', -32.0, 26.0, Math.PI / 2, 0x111215, 0); // Port Security Defender at ICTT
      placeOn(lm.icttFrame, 'suv', -32.0, 34.0, Math.PI / 2, 0x6d7075, 0);      // Port Operations SUV at ICTT
    }
    if (lm.asterFrame) {
      placeOn(lm.asterFrame, 'suv', 22.0, -22.0, 0, 0xf2f2ee, 0);               // Aster Hospital Medical Response SUV
      placeOn(lm.asterFrame, 'porsche', 28.0, -22.0, 0, 0x1f3f78, 1);           // Doctor's Blue Porsche 911
      placeOn(lm.asterFrame, 'speedboat', -46.0, 0.0, Math.PI / 2, 0x00a399, 0); // Aster Waterfront Private Speedboat
    }
    if (lm.racewayFrame) {
      // 1. Flagship French Racing Blue Bugatti Chiron on Pole Position on the Starting Grid!
      placeOn(lm.racewayFrame, 'bugatti', 0.0, 6.0, 0, 0x1a75eb, 0);
      // 2. Nocturne Deep Atlantic Blue Bugatti Chiron inside Pit Garage #1!
      placeOn(lm.racewayFrame, 'bugatti', 18.0, -10.0, -Math.PI / 2, 0x0a1628, 1);
      // 3. Track-spec Guards Red Porsche 911 GT3 inside Pit Garage #2!
      placeOn(lm.racewayFrame, 'porsche', 18.0, 15.0, -Math.PI / 2, 0xdc141a, 2);
      // 4. Safety Car Land Rover Defender 110 at Paddock
      placeOn(lm.racewayFrame, 'defender', 12.0, -25.0, 0, 0x42464b, 0);
    }

    vm.setParking(this.city.parking, 0.42 * (this.quality.parked ?? 1));
  }

  roadNameAt(x, z) {
    const hit = this.roads.nearestEdge(x, z, 30);
    if (!hit) return '';
    if (Math.abs(hit.lateral) > hit.edge.half + hit.edge.walk + 4) return '';
    return hit.edge.name;
  }

  update(dt, focus, camera) {
    for (const u of this.updaters) u(dt, focus, camera);
    this.environment.update(focus);
  }
}
