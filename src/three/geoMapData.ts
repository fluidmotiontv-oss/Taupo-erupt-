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
  [-35.85, 174.55], // Whangārei Heads
  [-36.55, 174.82], // Whangaparāoa / North Shore
  [-36.84, 174.78], // Waitematā Harbour / Auckland East
  [-37.02, 175.32], // Clevedon / Firth of Thames W
  [-37.18, 175.52], // Thames
  [-36.50, 175.36], // Cape Colville (Coromandel tip)
  [-36.82, 175.81], // Cathedral Cove / Mercury Bay
  [-36.90, 175.84], // Hot Water Beach
  [-37.22, 175.89], // Whangamatā
  [-37.65, 176.18], // Tauranga / Mount Maunganui
  [-37.96, 177.00], // Whakatāne
  [-37.56, 177.96], // Hicks Bay
  [-37.68, 178.55], // East Cape
  [-38.66, 178.02], // Gisborne
  [-39.25, 177.88], // Māhia Peninsula
  [-39.49, 176.92], // Napier / Hawke Bay
  [-40.40, 176.65], // Pōrangahau
  [-41.45, 175.60], // Cape Palliser
  [-41.32, 174.78], // Wellington
  [-40.85, 175.02], // Kāpiti Coast
  [-39.96, 175.02], // Whanganui
  [-39.56, 174.26], // Hāwera
  [-39.28, 173.74], // Cape Egmont / Taranaki
  [-39.04, 174.06], // New Plymouth
  [-38.65, 174.62], // Mōkau
  [-37.82, 174.80], // Raglan / Whāingaroa
  [-37.05, 174.50], // Manukau Heads
  [-36.88, 174.42], // Muriwai / West Auckland
  [-36.42, 174.08], // Kaipara Heads
  [-35.53, 173.37], // Waipoua
  [-35.25, 173.15], // Hokianga
  [-34.55, 172.65], // Ninety Mile Beach
];

export interface NorthIslandMountainSpec {
  id: string;
  name: string;
  region: string;
  elevationMeters: number;
  lat: number;
  lon: number;
  baseRadius: number;
  height: number;
  capColor: number;
  craterColor: number;
  isVolcanicActive?: boolean;
  isOffshoreIsland?: boolean;
}

export const NORTH_ISLAND_MOUNTAINS: NorthIslandMountainSpec[] = [
  {
    id: 'ni-taranaki',
    name: 'Maunga Taranaki',
    region: 'Taranaki Peninsula',
    elevationMeters: 2518,
    lat: -39.296,
    lon: 174.064,
    baseRadius: 0.78,
    height: 1.72,
    capColor: 0xe3edf4,
    craterColor: 0x89d6e6,
    isVolcanicActive: true,
  },
  {
    id: 'ni-rangitoto',
    name: 'Rangitoto · Auckland Volcanic Field',
    region: 'Hauraki Gulf / Tāmaki Makaurau',
    elevationMeters: 259,
    lat: -36.787,
    lon: 174.86,
    baseRadius: 0.36,
    height: 0.56,
    capColor: 0x3b4856,
    craterColor: 0xd96b43,
    isVolcanicActive: true,
    isOffshoreIsland: true,
  },
  {
    id: 'ni-pirongia',
    name: 'Maunga Pirongia',
    region: 'Waikato',
    elevationMeters: 959,
    lat: -37.992,
    lon: 175.098,
    baseRadius: 0.52,
    height: 0.88,
    capColor: 0x3a5258,
    craterColor: 0x67b7c9,
  },
  {
    id: 'ni-karioi',
    name: 'Maunga Karioi',
    region: 'Whāingaroa / Raglan',
    elevationMeters: 756,
    lat: -37.873,
    lon: 174.803,
    baseRadius: 0.4,
    height: 0.72,
    capColor: 0x3d515e,
    craterColor: 0x67b7c9,
  },
  {
    id: 'ni-maungatautari',
    name: 'Maungatautari',
    region: 'Central Waikato',
    elevationMeters: 797,
    lat: -38.03,
    lon: 175.569,
    baseRadius: 0.38,
    height: 0.7,
    capColor: 0x3b5856,
    craterColor: 0x67b7c9,
  },
  {
    id: 'ni-te-aroha',
    name: 'Te Aroha · Kaimai Range',
    region: 'Kaimai / Hauraki',
    elevationMeters: 952,
    lat: -37.535,
    lon: 175.743,
    baseRadius: 0.46,
    height: 0.84,
    capColor: 0x455a66,
    craterColor: 0x89d6e6,
  },
  {
    id: 'ni-tarawera',
    name: 'Maunga Tarawera',
    region: 'Rotorua Volcanic Zone',
    elevationMeters: 1111,
    lat: -38.227,
    lon: 176.506,
    baseRadius: 0.52,
    height: 0.98,
    capColor: 0x8a5846,
    craterColor: 0xe2693b,
    isVolcanicActive: true,
  },
  {
    id: 'ni-putauaki',
    name: 'Pūtauaki (Mt Edgecumbe)',
    region: 'Eastern Bay of Plenty',
    elevationMeters: 821,
    lat: -38.106,
    lon: 176.742,
    baseRadius: 0.4,
    height: 0.78,
    capColor: 0x4a5e6b,
    craterColor: 0xd96b43,
    isVolcanicActive: true,
  },
  {
    id: 'ni-whakaari',
    name: 'Whakaari (White Island)',
    region: 'Bay of Plenty Offshore Arc',
    elevationMeters: 321,
    lat: -37.521,
    lon: 177.184,
    baseRadius: 0.34,
    height: 0.58,
    capColor: 0x9b7e54,
    craterColor: 0xff7b3b,
    isVolcanicActive: true,
    isOffshoreIsland: true,
  },
  {
    id: 'ni-tuhua',
    name: 'Tūhua (Mayor Island)',
    region: 'Western Bay of Plenty',
    elevationMeters: 355,
    lat: -37.288,
    lon: 176.256,
    baseRadius: 0.28,
    height: 0.48,
    capColor: 0x3b4956,
    craterColor: 0x67b7c9,
    isOffshoreIsland: true,
  },
  {
    id: 'ni-hikurangi',
    name: 'Maunga Hikurangi',
    region: 'Raukūmara · East Cape Uplift',
    elevationMeters: 1752,
    lat: -37.921,
    lon: 178.062,
    baseRadius: 0.64,
    height: 1.26,
    capColor: 0x9aaec2,
    craterColor: 0xe9dfc8,
  },
  {
    id: 'ni-ruahine-north',
    name: 'Ruahine Range · Te Atuaoparapara',
    region: 'Central Eastern Spine',
    elevationMeters: 1687,
    lat: -39.88,
    lon: 176.12,
    baseRadius: 0.62,
    height: 1.12,
    capColor: 0x6d8296,
    craterColor: 0x89d6e6,
  },
  {
    id: 'ni-tararua',
    name: 'Tararua Range · Mitre Peak',
    region: 'Southern Axial Spine',
    elevationMeters: 1571,
    lat: -40.82,
    lon: 175.46,
    baseRadius: 0.58,
    height: 1.04,
    capColor: 0x61768a,
    craterColor: 0x89d6e6,
  },
  {
    id: 'ni-manaia',
    name: 'Maunga Manaia',
    region: 'Whangārei Heads · Northland',
    elevationMeters: 420,
    lat: -35.818,
    lon: 174.517,
    baseRadius: 0.36,
    height: 0.64,
    capColor: 0x455866,
    craterColor: 0x67b7c9,
  },
  {
    id: 'ni-maungataniwha',
    name: 'Maungataniwha',
    region: 'Far Northland',
    elevationMeters: 744,
    lat: -35.18,
    lon: 173.45,
    baseRadius: 0.48,
    height: 0.78,
    capColor: 0x3b525a,
    craterColor: 0x67b7c9,
  },
];

export interface ThermalCoastalSite {
  id: string;
  name: string;
  region: string;
  detail: string;
  lat: number;
  lon: number;
  color: number;
}

export const THERMAL_COASTAL_SITES: ThermalCoastalSite[] = [
  {
    id: 'thermal-parakai',
    name: 'Parakai Geothermal Springs',
    region: 'Kaipara South · Auckland North-West',
    detail: 'Coastal geothermal aquifer heated beneath the Northland shelf',
    lat: -36.655,
    lon: 174.432,
    color: 0x67d4c8,
  },
  {
    id: 'thermal-hot-water-beach',
    name: 'Hot Water Beach',
    region: 'Coromandel East Coast',
    detail: 'Subterranean 64°C geothermal fissures bubbling through coastal sand',
    lat: -36.883,
    lon: 175.81,
    color: 0xf08c4f,
  },
  {
    id: 'thermal-cathedral-cove',
    name: 'Te Whanganui-A-Hei · Cathedral Cove',
    region: 'Mercury Bay · Coromandel',
    detail: 'Sculpted ignimbrite sea arch from Coromandel volcanic uplift',
    lat: -36.827,
    lon: 175.79,
    color: 0xe9dfc8,
  },
];

// 70 Auckland Volcanic Field scoria cones & tuff rings across Tāmaki Makaurau isthmus
export const AUCKLAND_VOLCANIC_CONES: { lat: number; lon: number; scale: number }[] =
  Array.from({ length: 70 }, (_, idx) => {
    if (idx === 0) return { lat: -36.877, lon: 174.764, scale: 1.45 }; // Maungawhau / Mt Eden
    if (idx === 1) return { lat: -36.9, lon: 174.773, scale: 1.4 }; // Maungakiekie / One Tree Hill
    if (idx === 2) return { lat: -36.905, lon: 174.81, scale: 1.25 }; // Maungarei / Mt Wellington
    if (idx === 3) return { lat: -36.949, lon: 174.783, scale: 1.2 }; // Te Pane o Mataaho / Mangere Mt
    if (idx === 4) return { lat: -36.845, lon: 174.765, scale: 1.1 }; // Takarunga / Waitematā
    // Deterministic spread across the Auckland isthmus (-36.84..-36.99, 174.63..174.81)
    const a = ((idx * 37) % 100) / 100;
    const b = ((idx * 61 + 17) % 100) / 100;
    return {
      lat: -36.845 - a * 0.145,
      lon: 174.62 + b * 0.19,
      scale: 0.65 + ((idx * 29) % 10) * 0.06,
    };
  });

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
