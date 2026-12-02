import * as THREE from 'three';
import { MaungaStarNode } from '../data/observatoryData';
import {
  geoToWorld,
  KERMADEC_TRENCH_LINE,
  KERMADEC_IMPACT_GEO,
  TAUPO_CALDERA_GEO,
  ULURU_ILURU_GEO,
} from './geoMapData';

export function createRadialGlowTexture(
  innerColor = 'rgba(255, 250, 236, 1)',
  midColor = 'rgba(103, 183, 201, 0.38)'
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.28, midColor);
  grad.addColorStop(0.7, 'rgba(10, 18, 34, 0.05)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWaterNormalTexture(maxAnisotropy = 4): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;

      const dx =
        Math.cos(u * 3 + v * 2) * 0.35 +
        Math.cos(u * 7 - v * 4) * 0.2 +
        Math.sin(u * 11 + v * 5) * 0.1;
      const dy =
        Math.sin(v * 4 + u * 1) * 0.35 +
        Math.cos(v * 9 + u * 3) * 0.2 +
        Math.cos(v * 13 - u * 2) * 0.1;

      const nx = Math.max(-1, Math.min(1, dx * 0.45));
      const ny = Math.max(-1, Math.min(1, dy * 0.45));
      const nz = Math.sqrt(Math.max(0.01, 1 - nx * nx - ny * ny));

      const idx = (y * size + x) * 4;
      data[idx] = Math.floor((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.floor((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.floor((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function hashAngle(a: number, seed: number): number {
  return (
    Math.sin(a * 3 + seed) * 0.5 +
    Math.cos(a * 7 - seed * 1.7) * 0.3 +
    Math.sin(a * 13 + seed * 0.5) * 0.2
  );
}

function getConeStyle(id: string): {
  baseRadius: number;
  height: number;
  craterRadius: number;
  ridgeAmp: number;
  capColor: number;
  capRoughness: number;
  craterColor: number;
  seed: number;
} {
  if (id.includes('ruapehu')) {
    return {
      baseRadius: 0.62,
      height: 1.85,
      craterRadius: 0.14,
      ridgeAmp: 0.055,
      capColor: 0xd9e4ec,
      capRoughness: 0.36,
      craterColor: 0x5ab8c9,
      seed: 1.2,
    };
  }
  if (id.includes('ngauruhoe')) {
    return {
      baseRadius: 0.38,
      height: 1.55,
      craterRadius: 0.08,
      ridgeAmp: 0.025,
      capColor: 0x9aa2ab,
      capRoughness: 0.58,
      craterColor: 0xd96b43,
      seed: 2.4,
    };
  }
  if (id.includes('tongariro')) {
    return {
      baseRadius: 0.54,
      height: 1.32,
      craterRadius: 0.16,
      ridgeAmp: 0.05,
      capColor: 0x8d9e9b,
      capRoughness: 0.52,
      craterColor: 0x45c4b0,
      seed: 3.7,
    };
  }
  if (id.includes('kakaramea')) {
    return {
      baseRadius: 0.44,
      height: 1.0,
      craterRadius: 0.1,
      ridgeAmp: 0.04,
      capColor: 0xb56947,
      capRoughness: 0.62,
      craterColor: 0xe29d54,
      seed: 4.9,
    };
  }
  if (id.includes('tauhara')) {
    return {
      baseRadius: 0.48,
      height: 1.12,
      craterRadius: 0.095,
      ridgeAmp: 0.038,
      capColor: 0x465b6e,
      capRoughness: 0.6,
      craterColor: 0xe9dfc8,
      seed: 6.1,
    };
  }
  if (id.includes('titiraupenga')) {
    return {
      baseRadius: 0.4,
      height: 0.96,
      craterRadius: 0.075,
      ridgeAmp: 0.042,
      capColor: 0x67758a,
      capRoughness: 0.56,
      craterColor: 0x67b7c9,
      seed: 7.3,
    };
  }
  return {
    baseRadius: 0.46,
    height: 1.08,
    craterRadius: 0.1,
    ridgeAmp: 0.04,
    capColor: 0x435763,
    capRoughness: 0.58,
    craterColor: 0x67b7c9,
    seed: 8.5,
  };
}

function buildSculptedConeGeometry(
  baseRadius: number,
  height: number,
  craterRadius: number,
  ridgeAmp: number,
  seed: number,
  heightStartRatio = 0,
  heightEndRatio = 1
): THREE.BufferGeometry {
  const radialSegs = 36;
  const heightSegs = 14;
  const geo = new THREE.CylinderGeometry(
    craterRadius,
    baseRadius,
    height * (heightEndRatio - heightStartRatio),
    radialSegs,
    heightSegs,
    false
  );

  const segH = height * (heightEndRatio - heightStartRatio);
  geo.translate(0, segH * 0.5 + height * heightStartRatio, 0);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const t = Math.max(0, Math.min(1, y / height));

    if (r > 0.001) {
      const angle = Math.atan2(z, x);
      const ridge = hashAngle(angle, seed) * ridgeAmp * (1 - t * 0.45);
      const slopeFactor = 1.0 - 0.18 * Math.sin(t * Math.PI);
      const scale = Math.max(0.25, slopeFactor + ridge / Math.max(0.12, r));
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
    }

    if (t > 0.96 && r < craterRadius * 0.92) {
      pos.setY(i, y - height * 0.065);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

export interface VolcanicConeParts {
  group: THREE.Group;
  hitTarget: THREE.Mesh;
  beaconRing: THREE.Mesh;
  craterDisk: THREE.Mesh;
  summitY: number;
}

export function createVolcanicConeGroup(
  node: MaungaStarNode,
  worldX: number,
  worldZ: number,
  groundY = 0.22,
  isMirror = false
): VolcanicConeParts {
  const style = getConeStyle(node.id);
  const group = new THREE.Group();
  group.position.set(worldX, isMirror ? -groundY : groundY, worldZ);

  // Part 1: Primary sculpted basalt volcanic cone
  const bodyGeo = buildSculptedConeGeometry(
    style.baseRadius,
    style.height,
    style.craterRadius,
    style.ridgeAmp,
    style.seed,
    0,
    1
  );
  const bodyMat = new THREE.MeshStandardMaterial({
    color: isMirror ? 0x182334 : 0x263143,
    roughness: 0.9,
    metalness: 0.06,
    flatShading: true,
    transparent: isMirror,
    opacity: isMirror ? 0.55 : 1,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = !isMirror;
  bodyMesh.receiveShadow = !isMirror;
  group.add(bodyMesh);

  // Part 2: Upper snow/mineral strata mantle collar
  const capGeo = buildSculptedConeGeometry(
    style.baseRadius * 0.48,
    style.height,
    style.craterRadius * 1.04,
    style.ridgeAmp * 0.7,
    style.seed + 0.3,
    0.58,
    1.004
  );
  const capMat = new THREE.MeshStandardMaterial({
    color: style.capColor,
    roughness: style.capRoughness,
    metalness: 0.08,
    flatShading: true,
    transparent: isMirror,
    opacity: isMirror ? 0.45 : 1,
  });
  const capMesh = new THREE.Mesh(capGeo, capMat);
  capMesh.scale.set(1.015, 1, 1.015);
  group.add(capMesh);

  // Part 3: Luminous crater lake / geothermal vent eye
  const craterGeo = new THREE.CircleGeometry(style.craterRadius * 0.88, 22);
  craterGeo.rotateX(-Math.PI / 2);
  const craterMat = new THREE.MeshStandardMaterial({
    color: style.craterColor,
    emissive: style.craterColor,
    emissiveIntensity: isMirror ? 0.45 : 0.95,
    roughness: 0.14,
    metalness: 0.25,
    transparent: isMirror,
    opacity: isMirror ? 0.55 : 0.96,
  });
  const craterDisk = new THREE.Mesh(craterGeo, craterMat);
  craterDisk.position.y = style.height * 0.945;
  group.add(craterDisk);

  // Part 4: Precision sighting rim ring around crater summit
  const rimGeo = new THREE.TorusGeometry(
    style.craterRadius * 1.04,
    0.018,
    8,
    24
  );
  rimGeo.rotateX(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe9dfc8,
    emissive: style.craterColor,
    emissiveIntensity: 0.28,
    roughness: 0.25,
    metalness: 0.85,
    transparent: isMirror,
    opacity: isMirror ? 0.4 : 0.9,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = style.height * 0.995;
  group.add(rimMesh);

  // Part 5: Grounded Maunga base halo ring
  const beaconGeo = new THREE.RingGeometry(
    style.baseRadius * 0.82,
    style.baseRadius * 0.96,
    28
  );
  beaconGeo.rotateX(-Math.PI / 2);
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x67b7c9,
    transparent: true,
    opacity: isMirror ? 0 : 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const beaconRing = new THREE.Mesh(beaconGeo, beaconMat);
  beaconRing.position.y = 0.02;
  group.add(beaconRing);

  // Generous invisible raycasting hit proxy for smooth picking
  const hitGeo = new THREE.CylinderGeometry(0.28, 0.56, style.height + 0.4, 10);
  hitGeo.translate(0, style.height * 0.5, 0);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitTarget = new THREE.Mesh(hitGeo, hitMat);
  hitTarget.userData = { kind: 'maunga', id: node.id };
  group.add(hitTarget);

  if (isMirror) {
    group.scale.y = -1;
  }

  return {
    group,
    hitTarget,
    beaconRing,
    craterDisk,
    summitY: (isMirror ? -groundY : groundY) + style.height,
  };
}

export function createCalderaConduitGroup(): {
  group: THREE.Group;
  conduitCurve: THREE.CatmullRomCurve3;
  conduitPulse: THREE.Mesh;
} {
  const group = new THREE.Group();

  const taupoPos = geoToWorld(TAUPO_CALDERA_GEO.lat, TAUPO_CALDERA_GEO.lon);
  const kermadecImpact = geoToWorld(
    KERMADEC_IMPACT_GEO.lat,
    KERMADEC_IMPACT_GEO.lon
  );

  // Taupō Caldera Aperture sitting inside Lake Taupō (0, 0)
  const rimGeo = new THREE.TorusGeometry(0.82, 0.055, 10, 40);
  rimGeo.rotateX(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd96b43,
    emissive: 0xd96b43,
    emissiveIntensity: 0.85,
    roughness: 0.3,
    metalness: 0.6,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.position.set(taupoPos.x, -0.06, taupoPos.z);
  group.add(rim);

  const lensGeo = new THREE.CircleGeometry(0.76, 32);
  lensGeo.rotateX(-Math.PI / 2);
  const lensMat = new THREE.MeshBasicMaterial({
    color: 0xe29d54,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.position.set(taupoPos.x, -0.08, taupoPos.z);
  group.add(lens);

  // Kermadec / Hikurangi Abyssal Trench Seafloor Track Groove extending from the east coast into Taupō
  const trenchPoints = KERMADEC_TRENCH_LINE.map(([lat, lon]) => {
    const p = geoToWorld(lat, lon);
    return new THREE.Vector3(p.x, -0.05, p.z);
  });
  trenchPoints.push(new THREE.Vector3(taupoPos.x, -0.05, taupoPos.z));
  const trenchCurve = new THREE.CatmullRomCurve3(trenchPoints);
  const trenchGeo = new THREE.TubeGeometry(trenchCurve, 48, 0.48, 8, false);
  const trenchMat = new THREE.MeshBasicMaterial({
    color: 0x1f5d75,
    transparent: true,
    opacity: 0.75,
  });
  group.add(new THREE.Mesh(trenchGeo, trenchMat));

  // Kermadec Impact Ring
  const impactRingGeo = new THREE.RingGeometry(1.4, 2.5, 32);
  impactRingGeo.rotateX(-Math.PI / 2);
  const impactRingMat = new THREE.MeshBasicMaterial({
    color: 0x89d6e6,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const impactRing = new THREE.Mesh(impactRingGeo, impactRingMat);
  impactRing.position.set(kermadecImpact.x, 0.04, kermadecImpact.z);
  group.add(impactRing);

  // Incoming Watery Body Sky Streak plunging into the trench from the east (off Napier / Hawke's Bay)
  const skyImpactCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(kermadecImpact.x + 24, 28, kermadecImpact.z + 4),
    new THREE.Vector3(kermadecImpact.x + 10, 10, kermadecImpact.z + 1.5),
    new THREE.Vector3(kermadecImpact.x, -0.2, kermadecImpact.z),
  ]);
  const skyImpactGeo = new THREE.TubeGeometry(skyImpactCurve, 28, 0.22, 8, false);
  const skyImpactMat = new THREE.MeshBasicMaterial({
    color: 0x89d6e6,
    transparent: true,
    opacity: 0.65,
  });
  group.add(new THREE.Mesh(skyImpactGeo, skyImpactMat));

  // Subterranean Trench -> Taupō Subduction Conduit (traveling westward from east coast to Taupō)
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(kermadecImpact.x, -0.4, kermadecImpact.z),
    new THREE.Vector3(kermadecImpact.x * 0.7 + taupoPos.x * 0.3, -9.5, kermadecImpact.z * 0.7 + taupoPos.z * 0.3),
    new THREE.Vector3(taupoPos.x * 0.6 + kermadecImpact.x * 0.4, -11.0, taupoPos.z * 0.6 + kermadecImpact.z * 0.4),
    new THREE.Vector3(taupoPos.x, -7.2, taupoPos.z),
    new THREE.Vector3(taupoPos.x, 0.0, taupoPos.z),
  ]);

  const tubeGeo = new THREE.TubeGeometry(conduitCurve, 56, 0.36, 10, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: 0x67b7c9,
    emissive: 0x3b8ea5,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.4,
    transparent: true,
    opacity: 0.72,
  });
  group.add(new THREE.Mesh(tubeGeo, tubeMat));

  // Kinetic shockwave pulse sphere traveling along conduit
  const pulseGeo = new THREE.SphereGeometry(0.65, 14, 14);
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0x9ef0ff,
  });
  const conduitPulse = new THREE.Mesh(pulseGeo, pulseMat);
  group.add(conduitPulse);

  return { group, conduitCurve, conduitPulse };
}

export function createIluruTrajectoryGroup(): {
  group: THREE.Group;
  monolith: THREE.Mesh;
  breachPlume: THREE.Mesh;
  breachRing: THREE.Mesh;
  groundExitCurve: THREE.LineCurve3;
  arcCurve: THREE.QuadraticBezierCurve3;
  uluruWorldPos: THREE.Vector3;
} {
  const group = new THREE.Group();

  const taupoPos = geoToWorld(TAUPO_CALDERA_GEO.lat, TAUPO_CALDERA_GEO.lon);
  const uluruGeo = geoToWorld(ULURU_ILURU_GEO.lat, ULURU_ILURU_GEO.lon);
  const uluruWorldPos = new THREE.Vector3(uluruGeo.x, 0.35, uluruGeo.z);

  // Phase 1: Vertical ground-breach shaft rising from deep inside the Taupō caldera (-7.0 up to +4.5)
  const groundExitCurve = new THREE.LineCurve3(
    new THREE.Vector3(taupoPos.x, -7.0, taupoPos.z),
    new THREE.Vector3(taupoPos.x, 4.5, taupoPos.z)
  );

  // Phase 2: Full to-scale Tasman Sea ballistic arc (~4,360 km WNW to Central Australia)
  const midX = (taupoPos.x + uluruGeo.x) * 0.5;
  const midZ = (taupoPos.z + uluruGeo.z) * 0.5;
  const arcCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(taupoPos.x, 4.5, taupoPos.z),
    new THREE.Vector3(midX, 74.0, midZ), // High orbital arc proportional to 4,360 km span
    uluruWorldPos
  );

  const arcGeo = new THREE.TubeGeometry(arcCurve, 84, 0.28, 8, false);
  const arcMat = new THREE.MeshBasicMaterial({
    color: 0xd96b43,
    transparent: true,
    opacity: 0.62,
  });
  group.add(new THREE.Mesh(arcGeo, arcMat));

  // Subterranean vertical magma-eruption column at Taupō ground exit
  const breachGeo = new THREE.CylinderGeometry(0.42, 0.95, 11.5, 20, 1, true);
  const breachMat = new THREE.MeshBasicMaterial({
    color: 0xe29d54,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const breachPlume = new THREE.Mesh(breachGeo, breachMat);
  breachPlume.position.set(taupoPos.x, -1.25, taupoPos.z);
  group.add(breachPlume);

  // Expanding ground-breach shockwave ring at Lake Taupō surface
  const breachRingGeo = new THREE.RingGeometry(0.65, 1.15, 32);
  breachRingGeo.rotateX(-Math.PI / 2);
  const breachRingMat = new THREE.MeshBasicMaterial({
    color: 0xe29d54,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const breachRing = new THREE.Mesh(breachRingGeo, breachRingMat);
  breachRing.position.set(taupoPos.x, 0.08, taupoPos.z);
  group.add(breachRing);

  // Australian Red Rock & Red Dust Dispersion Zone around Uluru (true continental scale!)
  const dustDiscGeo = new THREE.CircleGeometry(36, 48);
  dustDiscGeo.rotateX(-Math.PI / 2);
  const dustDiscMat = new THREE.MeshBasicMaterial({
    color: 0xb84c2b,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dustDisc = new THREE.Mesh(dustDiscGeo, dustDiscMat);
  dustDisc.position.set(uluruGeo.x, 0.24, uluruGeo.z);
  group.add(dustDisc);

  // Scattered red rock fragments & iron-oxide dust field across Central Australia
  const dustCount = 160;
  const dustPuffGeo = new THREE.DodecahedronGeometry(0.65, 0);
  const dustPuffMat = new THREE.MeshStandardMaterial({
    color: 0xc95432,
    emissive: 0x6e2410,
    emissiveIntensity: 0.4,
    roughness: 0.9,
    transparent: true,
    opacity: 0.78,
  });
  const dustInstanced = new THREE.InstancedMesh(dustPuffGeo, dustPuffMat, dustCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < dustCount; i++) {
    const angle = (i / dustCount) * Math.PI * 2 + (i % 9) * 0.43;
    const radius = 3.0 + ((i * 37) % 100) / 100 * 35.0;
    const elev = 0.32 + ((i * 19) % 100) / 100 * 2.4;
    dummy.position.set(
      uluruGeo.x + Math.cos(angle) * radius * 1.25,
      elev,
      uluruGeo.z + Math.sin(angle) * radius * 0.8
    );
    const s = 0.45 + ((i * 13) % 10) * 0.14;
    dummy.scale.set(s * 1.3, s * 0.6, s);
    dummy.rotation.set(i * 0.3, i * 0.7, 0);
    dummy.updateMatrix();
    dustInstanced.setMatrixAt(i, dummy.matrix);
  }
  dustInstanced.instanceMatrix.needsUpdate = true;
  dustInstanced.computeBoundingSphere();
  group.add(dustInstanced);

  // Stationary Resting Uluru (Iluru) Monolith landmark in Central Australia
  const rockGeo = new THREE.IcosahedronGeometry(1.65, 1);
  const pos = rockGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      pos.getX(i) * 1.65,
      pos.getY(i) * 0.62,
      pos.getZ(i) * 1.05
    );
  }
  rockGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xc8522d,
    emissive: 0x822a11,
    emissiveIntensity: 0.55,
    roughness: 0.82,
    metalness: 0.08,
    flatShading: true,
  });

  const restingUluru = new THREE.Mesh(rockGeo, rockMat);
  restingUluru.position.set(uluruGeo.x, 0.72, uluruGeo.z);
  group.add(restingUluru);

  // Animated Ejecting Iluru Monolith emerging from the ground & arcing across the Tasman
  const monolith = new THREE.Mesh(rockGeo, rockMat.clone());
  monolith.position.set(taupoPos.x, -4.0, taupoPos.z);
  group.add(monolith);

  return {
    group,
    monolith,
    breachPlume,
    breachRing,
    groundExitCurve,
    arcCurve,
    uluruWorldPos,
  };
}
