import * as THREE from 'three';

// True geographic projection centered on Lake Taupō (38.80° S, 175.90° E)
// Scale: 1 Three.js world unit = 14 km (identical horizontal scale across NZ, Tasman Sea, and Australia)
export const ORIGIN_LAT = -38.80;
export const ORIGIN_LON = 175.90;
export const KM_PER_UNIT = 14.0;
const KM_PER_DEG_LAT = 111.32;
const KM_PER_DEG_LON = 111.32 * Math.cos(THREE.MathUtils.degToRad(-33.0));

export function geoToWorld(lat: number, lon: number): { x: number; z: number } {
  const x = ((lon - ORIGIN_LON) * KM_PER_DEG_LON) / KM_PER_UNIT;
  const z = -((lat - ORIGIN_LAT) * KM_PER_DEG_LAT) / KM_PER_UNIT;
  return { x, z };
}

export const KERMADEC_TRENCH_LINE: [number, number][] = [
  [-37.2, 179.5],
  [-38.0, 179.0],
  [-38.8, 178.6],
  [-39.5, 178.2],
  [-40.2, 177.8],
];

export const KERMADEC_IMPACT_GEO = { lat: -39.0, lon: 178.4 }; // East of Napier / Hawke's Bay
export const TAUPO_CALDERA_GEO = { lat: -38.8, lon: 175.9 };
export const ULURU_ILURU_GEO = { lat: -25.344, lon: 131.036 };

// North Island, Aotearoa New Zealand coastline [lat, lon]
export const NORTH_ISLAND_COAST: [number, number][] = [
  [-34.43, 172.68], // Cape Reinga
  [-34.95, 173.50], // Doubtless Bay
  [-35.25, 174.15], // Bay of Islands
  [-35.85, 174.55], // Whangarei
  [-36.60, 174.85], // Hauraki Gulf
  [-36.75, 175.50], // Coromandel north
  [-37.50, 175.95], // Tauranga
  [-37.95, 177.00], // Whakatane
  [-37.68, 178.55], // East Cape
  [-38.66, 178.02], // Gisborne
  [-39.25, 177.88], // Mahia
  [-39.49, 176.92], // Napier / Hawke Bay
  [-40.40, 176.65], // Porangahau
  [-41.45, 175.60], // Cape Palliser
  [-41.32, 174.78], // Wellington
  [-40.85, 175.02], // Kapiti
  [-40.00, 175.05], // Whanganui
  [-39.30, 173.75], // Cape Egmont / Taranaki
  [-38.65, 174.60], // Mokau
  [-37.80, 174.82], // Raglan
  [-37.05, 174.50], // Manukau Heads
  [-36.15, 173.85], // Kaipara
  [-35.25, 173.15], // Hokianga
  [-34.55, 172.65], // Ninety Mile Beach
];

// Lake Taupō water basin cutout inside North Island
export const LAKE_TAUPO_RING: [number, number][] = [
  [-38.67, 176.06], // Taupō township NE
  [-38.81, 176.08], // Waitahanui East
  [-38.97, 175.95], // Motuoapa SE
  [-38.98, 175.77], // Tokaanu SW
  [-38.84, 175.73], // Waihi / Western Bay
  [-38.71, 175.78], // Whanganui Bay NW
  [-38.66, 175.92], // Acacia Bay N
];

// South Island, Aotearoa New Zealand coastline [lat, lon]
export const SOUTH_ISLAND_COAST: [number, number][] = [
  [-40.52, 172.70], // Farewell Spit
  [-41.25, 173.28], // Nelson
  [-41.15, 174.35], // Marlborough Sounds
  [-42.40, 173.68], // Kaikoura
  [-43.55, 172.75], // Christchurch
  [-43.82, 173.12], // Banks Peninsula
  [-44.40, 171.25], // Timaru
  [-45.88, 170.72], // Otago Peninsula
  [-46.60, 169.40], // Catlins
  [-46.60, 168.34], // Bluff
  [-46.20, 166.65], // Puysegur Point
  [-45.10, 167.05], // Milford / Fiordland
  [-43.85, 168.90], // Haast
  [-42.45, 171.20], // Greymouth
  [-41.75, 171.60], // Westport
  [-40.80, 172.10], // Kahurangi
];

// Australia mainland coastline [lat, lon] (true scale across Tasman Sea)
export const AUSTRALIA_COAST: [number, number][] = [
  [-10.70, 142.53], // Cape York
  [-14.50, 145.00], // Cooktown
  [-19.25, 146.82], // Townsville
  [-23.85, 151.25], // Gladstone
  [-27.47, 153.55], // Brisbane / Stradbroke
  [-31.43, 152.92], // Port Macquarie
  [-33.86, 151.28], // Sydney
  [-37.50, 149.98], // Cape Howe
  [-38.80, 146.30], // Wilsons Promontory
  [-38.10, 144.70], // Port Phillip / Melbourne
  [-38.35, 141.60], // Portland
  [-35.00, 138.50], // Adelaide
  [-34.72, 135.85], // Port Lincoln
  [-31.60, 131.10], // Nullarbor East
  [-32.20, 126.00], // Great Australian Bight
  [-33.86, 121.89], // Esperance
  [-35.03, 117.88], // Albany
  [-34.37, 115.13], // Cape Leeuwin
  [-31.95, 115.75], // Perth
  [-27.70, 114.16], // Kalbarri
  [-22.00, 113.95], // Exmouth
  [-20.30, 118.60], // Port Hedland
  [-17.96, 122.24], // Broome
  [-14.10, 126.10], // Kimberley North
  [-12.46, 130.84], // Darwin
  [-12.18, 136.78], // Arnhem Land / Gove
  [-15.60, 136.70], // Gulf of Carpentaria West
  [-17.50, 140.80], // Karumba
  [-12.60, 141.88], // Weipa
];

export const TASMANIA_COAST: [number, number][] = [
  [-40.70, 144.70],
  [-41.00, 148.25],
  [-43.15, 147.95],
  [-43.55, 146.60],
  [-42.10, 145.20],
];

export function buildGeoPolygonMesh(
  coords: [number, number][],
  holeCoords: [number, number][] | null,
  extrudeDepth: number,
  material: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  coords.forEach(([lat, lon], i) => {
    const { x, z } = geoToWorld(lat, lon);
    // Shape is defined in XY, then rotated -PI/2 around X so shape.y maps to -z!
    // Therefore pass -z as shape Y so world Z equals z.
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  if (holeCoords && holeCoords.length >= 3) {
    const hole = new THREE.Path();
    holeCoords.forEach(([lat, lon], i) => {
      const { x, z } = geoToWorld(lat, lon);
      if (i === 0) hole.moveTo(x, -z);
      else hole.lineTo(x, -z);
    });
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.05,
    bevelSegments: 1,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = -0.02;
  return mesh;
}
