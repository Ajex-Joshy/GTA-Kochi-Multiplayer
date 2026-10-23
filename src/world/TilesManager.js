// Manages Google Photorealistic 3D Tiles & Cesium OGC 3D Tiles streaming into Three.js
// Handles WGS84 ECEF -> Local ENU (East-North-Up) georeference matrix transforms.

import * as THREE from 'three';
import { TilesRenderer } from '3d-tiles-renderer';

// Kochi Reference Origin: Vyttila Junction (Lat 9.9685° N, Lon 76.3182° E, Ellipsoid Alt 8m)
const KOCHI_LAT = 9.9685;
const KOCHI_LON = 76.3182;
const KOCHI_ALT = 8.0;

// WGS84 Ellipsoid constants
const WGS84_A = 6378137.0; // semi-major axis (metres)
const WGS84_B = 6356752.314245; // semi-minor axis
const WGS84_E2 = (WGS84_A * WGS84_A - WGS84_B * WGS84_B) / (WGS84_A * WGS84_A);

/**
 * Converts Geodetic coordinates (Lat, Lon, Alt) to ECEF (Earth-Centered, Earth-Fixed) in metres.
 */
function geodeticToEcef(latDeg, lonDeg, altM) {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const sinLat = Math.sin(lat);
  const cosLat = Math.cos(lat);
  const sinLon = Math.sin(lon);
  const cosLon = Math.cos(lon);

  const N = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinLat * sinLat);
  const x = (N + altM) * cosLat * cosLon;
  const y = (N + altM) * cosLat * sinLon;
  const z = (N * (1 - WGS84_E2) + altM) * sinLat;
  return new THREE.Vector3(x, y, z);
}

/**
 * Computes the 4x4 matrix that transforms ECEF coordinates into local ENU (East, North, Up) coordinates,
 * matching Three.js (+X = East, +Y = Up, -Z = North).
 */
function computeEcefToEnuMatrix(latDeg, lonDeg, altM) {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const sinLat = Math.sin(lat);
  const cosLat = Math.cos(lat);
  const sinLon = Math.sin(lon);
  const cosLon = Math.cos(lon);

  // Unit vectors in ECEF
  const up = new THREE.Vector3(cosLat * cosLon, cosLat * sinLon, sinLat);
  const east = new THREE.Vector3(-sinLon, cosLon, 0);
  const north = new THREE.Vector3(-sinLat * cosLon, -sinLat * sinLon, cosLat);

  // Three.js convention: X = East, Y = Up, Z = -North
  const rotMatrix = new THREE.Matrix4().set(
    east.x, east.y, east.z, 0,
    up.x, up.y, up.z, 0,
    -north.x, -north.y, -north.z, 0,
    0, 0, 0, 1
  );

  const originEcef = geodeticToEcef(latDeg, lonDeg, altM);
  const transMatrix = new THREE.Matrix4().makeTranslation(-originEcef.x, -originEcef.y, -originEcef.z);

  return new THREE.Matrix4().multiplyMatrices(rotMatrix, transMatrix);
}

export class TilesManager {
  constructor(scene, camera, renderer) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.tilesRenderer = null;
    this.active = false;

    // Check for Google 3D Tiles API key in URL params or localStorage
    const params = new URLSearchParams(window.location.search);
    const key = params.get('tilesKey') || params.get('googleKey') || localStorage.getItem('google_3d_tiles_key');

    if (key) {
      this.initGoogleTiles(key);
    }
  }

  initGoogleTiles(apiKey) {
    try {
      const url = `https://tile.googleapis.com/v1/3dtiles/root.json?key=${apiKey}`;
      this.tilesRenderer = new TilesRenderer(url);
      this.tilesRenderer.setCamera(this.camera);
      this.tilesRenderer.setResolutionFromRenderer(this.camera, this.renderer);

      // Memory & geometric error tuning for smooth 60fps gameplay
      this.tilesRenderer.errorTarget = 12.0;
      this.tilesRenderer.maxDepth = 24;
      this.tilesRenderer.autoDisableRendererCulling = true;

      // Georeference ECEF -> Local Kochi ENU
      const ecefToEnu = computeEcefToEnuMatrix(KOCHI_LAT, KOCHI_LON, KOCHI_ALT);
      // Invert because tiles are in ECEF and we want to place them into local Three.js coordinates
      const enuToEcef = ecefToEnu.clone().invert();
      this.tilesRenderer.group.matrix.copy(enuToEcef);
      this.tilesRenderer.group.matrixAutoUpdate = false;

      this.scene.add(this.tilesRenderer.group);
      this.active = true;
      console.log('[3D Tiles] Google Photorealistic 3D Tiles initialized at Kochi (Vyttila)');
    } catch (err) {
      console.warn('[3D Tiles] Failed to load 3D Tiles:', err);
      this.active = false;
    }
  }

  update() {
    if (!this.active || !this.tilesRenderer) return;
    this.camera.updateMatrixWorld();
    this.tilesRenderer.update();
  }

  setKey(key) {
    localStorage.setItem('google_3d_tiles_key', key);
    if (this.tilesRenderer) {
      this.scene.remove(this.tilesRenderer.group);
      this.tilesRenderer.dispose();
    }
    this.initGoogleTiles(key);
  }
}
