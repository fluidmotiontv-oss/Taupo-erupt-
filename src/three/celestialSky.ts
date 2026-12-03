import * as THREE from 'three';
import { createScintillatingStarMaterial } from './proceduralGeometries';

export interface TwinkleSpriteEntry {
  sprite: THREE.Sprite;
  baseScale: number;
  baseOpacity: number;
  phase: number;
  speed: number;
}

export interface CelestialSkyRig {
  group: THREE.Group;
  reflectionGroup: THREE.Group;
  milkyWayParallaxGroup: THREE.Group;
  milkyWayMirrorParallaxGroup: THREE.Group;
  clickableMeshes: THREE.Object3D[];
  shimmerMaterials: THREE.ShaderMaterial[];
  featureFocusRings: Map<string, THREE.Mesh>;
  twinkleSprites: TwinkleSpriteEntry[];
}

function createStarSprite(
  tex: THREE.Texture,
  pos: THREE.Vector3,
  colorHex: number,
  scale: number,
  opacity = 0.92
): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: tex,
    color: colorHex,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.position.copy(pos);
  sprite.scale.setScalar(scale);
  return sprite;
}

function createStarDot(
  pos: THREE.Vector3,
  radius: number,
  colorHex: number,
  opacity = 1
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 12, 12);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: opacity < 1,
    opacity,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pos);
  return mesh;
}

function createConstellationLine(
  a: THREE.Vector3,
  b: THREE.Vector3,
  colorHex: number,
  opacity: number
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
  });
  return new THREE.Line(geo, mat);
}

function createMilkyWayRibbonMaterial(
  colorHex: number,
  baseOpacity: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: baseOpacity },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        float endFade = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
        float facing = abs(dot(normalize(vNormalDir), normalize(vViewDir)));
        float coreBand = pow(facing, 1.85);
        float cloudDrift = 0.85 + 0.15 * sin(vUv.x * 26.0 - uTime * 0.25) * cos(vUv.y * 12.0 + uTime * 0.15);
        float alpha = endFade * coreBand * uOpacity * cloudDrift;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

export function createCelestialSkyRig(
  starGlowTex: THREE.Texture,
  matarikiCenter: THREE.Vector3
): CelestialSkyRig {
  const group = new THREE.Group();
  const reflectionGroup = new THREE.Group();
  const milkyWayParallaxGroup = new THREE.Group();
  const milkyWayMirrorParallaxGroup = new THREE.Group();
  group.add(milkyWayParallaxGroup);
  reflectionGroup.add(milkyWayMirrorParallaxGroup);

  const clickableMeshes: THREE.Object3D[] = [];
  const shimmerMaterials: THREE.ShaderMaterial[] = [];
  const featureFocusRings = new Map<string, THREE.Mesh>();
  const twinkleSprites: TwinkleSpriteEntry[] = [];

  // =========================================================================
  // 1. MILKY WAY ARCH OVER NEW ZEALAND (Te Ika-roa / Te Mangōroa)
  // Spans high from South Island / Fiordland sky over Cook Strait & Central Plateau to Northland sky
  // =========================================================================
  const milkyWayCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-46, 8.5, 58),
    new THREE.Vector3(-28, 16.5, 34),
    new THREE.Vector3(-15, 21.5, 11),
    new THREE.Vector3(-4, 22.8, -8),
    new THREE.Vector3(8, 19.5, -26),
    new THREE.Vector3(24, 11.5, -48),
  ]);

  const mirrorMilkyWayCurve = new THREE.CatmullRomCurve3(
    milkyWayCurve.points.map((p) => new THREE.Vector3(p.x, -p.y, p.z))
  );

  // Outer luminous galactic band
  const mwOuterMat = createMilkyWayRibbonMaterial(0x74b7d6, 0.17);
  shimmerMaterials.push(mwOuterMat);
  const mwOuterGeo = new THREE.TubeGeometry(milkyWayCurve, 96, 4.4, 16, false);
  const mwOuterMesh = new THREE.Mesh(mwOuterGeo, mwOuterMat);
  mwOuterMesh.scale.set(1.35, 0.55, 1.0);
  milkyWayParallaxGroup.add(mwOuterMesh);

  // Inner warm starlight spine
  const mwInnerMat = createMilkyWayRibbonMaterial(0xe9dfc8, 0.14);
  shimmerMaterials.push(mwInnerMat);
  const mwInnerGeo = new THREE.TubeGeometry(milkyWayCurve, 96, 2.1, 14, false);
  const mwInnerMesh = new THREE.Mesh(mwInnerGeo, mwInnerMat);
  mwInnerMesh.scale.set(1.2, 0.48, 1.0);
  milkyWayParallaxGroup.add(mwInnerMesh);

  // Mirrored Milky Way glow below the water surface
  const mwMirrorMat = createMilkyWayRibbonMaterial(0x5da9c4, 0.1);
  shimmerMaterials.push(mwMirrorMat);
  const mwMirrorGeo = new THREE.TubeGeometry(
    mirrorMilkyWayCurve,
    72,
    3.6,
    12,
    false
  );
  const mwMirrorMesh = new THREE.Mesh(mwMirrorGeo, mwMirrorMat);
  mwMirrorMesh.scale.set(1.3, 0.5, 1.0);
  milkyWayMirrorParallaxGroup.add(mwMirrorMesh);

  // Dense InstancedMesh of 850 Galactic stars clustered along the Milky Way river with independent scintillation
  const mwStarCount = 850;
  const mwStarGeo = new THREE.SphereGeometry(0.115, 6, 6);
  const mwMirrorStarGeo = mwStarGeo.clone();
  const mwStarMat = createScintillatingStarMaterial(0xffffff, 0.9, 0.36, 0.14);
  const mwMirrorStarMat = createScintillatingStarMaterial(
    0x89d6e6,
    0.44,
    0.42,
    0.16
  );
  shimmerMaterials.push(mwStarMat, mwMirrorStarMat);

  const mwStars = new THREE.InstancedMesh(mwStarGeo, mwStarMat, mwStarCount);
  const mwMirrorStars = new THREE.InstancedMesh(
    mwMirrorStarGeo,
    mwMirrorStarMat,
    mwStarCount
  );

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const gaussian = () => (rand() + rand() + rand()) / 3 - 0.5;

  const dummy = new THREE.Object3D();
  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const palette = [
    new THREE.Color(0xf6efe0),
    new THREE.Color(0x9dd8ea),
    new THREE.Color(0xe6c99b),
    new THREE.Color(0xc5d6f5),
    new THREE.Color(0xf9f7f2),
  ];

  const mwColors = new Float32Array(mwStarCount * 3);
  const mwTwinkle = new Float32Array(mwStarCount * 2);
  const mwMirrorTwinkle = new Float32Array(mwStarCount * 2);

  for (let i = 0; i < mwStarCount; i++) {
    const t = 0.03 + rand() * 0.94;
    milkyWayCurve.getPointAt(t, pt);
    milkyWayCurve.getTangentAt(t, tangent);
    side.crossVectors(tangent, up).normalize();

    // Bell-curve cross scatter to mimic the Galactic band + faint dark dust lane
    let lateral = gaussian() * 11.5;
    if (Math.abs(lateral) < 0.35 && rand() < 0.58) {
      lateral += (lateral >= 0 ? 1 : -1) * (0.9 + rand() * 2.2);
    }
    const vert = gaussian() * 3.4;

    const sx = pt.x + side.x * lateral;
    const sy = pt.y + vert;
    const sz = pt.z + side.z * lateral;

    dummy.position.set(sx, sy, sz);
    const s = 0.42 + rand() * 1.15;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    mwStars.setMatrixAt(i, dummy.matrix);

    const col = palette[Math.floor(rand() * palette.length)];
    mwColors[i * 3] = col.r;
    mwColors[i * 3 + 1] = col.g;
    mwColors[i * 3 + 2] = col.b;

    const phase = rand() * Math.PI * 2;
    const speed = 0.75 + rand() * 1.95;
    mwTwinkle[i * 2] = phase;
    mwTwinkle[i * 2 + 1] = speed;
    mwMirrorTwinkle[i * 2] = phase + 0.8;
    mwMirrorTwinkle[i * 2 + 1] = speed * 1.25;

    // Water reflection star
    dummy.position.set(sx, -sy, sz);
    dummy.scale.setScalar(s * 0.84);
    dummy.updateMatrix();
    mwMirrorStars.setMatrixAt(i, dummy.matrix);
  }
  mwStarGeo.setAttribute(
    'aStarColor',
    new THREE.InstancedBufferAttribute(mwColors, 3)
  );
  mwStarGeo.setAttribute(
    'aTwinkle',
    new THREE.InstancedBufferAttribute(mwTwinkle, 2)
  );
  mwMirrorStarGeo.setAttribute(
    'aStarColor',
    new THREE.InstancedBufferAttribute(mwColors, 3)
  );
  mwMirrorStarGeo.setAttribute(
    'aTwinkle',
    new THREE.InstancedBufferAttribute(mwMirrorTwinkle, 2)
  );

  mwStars.instanceMatrix.needsUpdate = true;
  mwStars.computeBoundingSphere();
  milkyWayParallaxGroup.add(mwStars);

  mwMirrorStars.instanceMatrix.needsUpdate = true;
  mwMirrorStars.computeBoundingSphere();
  milkyWayMirrorParallaxGroup.add(mwMirrorStars);

  // Invisible interactive hit tube for clicking/hovering the Milky Way
  const mwHitGeo = new THREE.TubeGeometry(milkyWayCurve, 32, 3.2, 8, false);
  const mwHitMat = new THREE.MeshBasicMaterial({ visible: false });
  const mwHitMesh = new THREE.Mesh(mwHitGeo, mwHitMat);
  mwHitMesh.userData = { kind: 'celestial', id: 'milky-way-te-ikaroa' };
  milkyWayParallaxGroup.add(mwHitMesh);
  clickableMeshes.push(mwHitMesh);

  // =========================================================================
  // 2. SOUTHERN CROSS (Te Punga / Crux) + POINTERS IN THE SOUTHERN MILKY WAY
  // Anchored above South Island / Cook Strait inside the Milky Way river
  // =========================================================================
  const cruxGroup = new THREE.Group();
  const cruxMirrorGroup = new THREE.Group();
  group.add(cruxGroup);
  reflectionGroup.add(cruxMirrorGroup);

  const cruxCenter = new THREE.Vector3(-21.5, 17.0, 21.0);
  const cruxLocalStars = [
    {
      name: 'Gacrux',
      offset: new THREE.Vector3(-0.35, 2.35, -0.5),
      color: 0xf4a86a, // Warm orange-gold red giant at top of Cross
      size: 0.22,
      glow: 1.9,
    },
    {
      name: 'Acrux',
      offset: new THREE.Vector3(0.45, -2.55, 0.65),
      color: 0xbfe6ff, // Brilliant blue-white foot of Cross
      size: 0.25,
      glow: 2.35,
    },
    {
      name: 'Mimosa',
      offset: new THREE.Vector3(2.1, 0.55, -0.35),
      color: 0xcbeaff, // Bright eastern arm
      size: 0.23,
      glow: 2.1,
    },
    {
      name: 'Imai',
      offset: new THREE.Vector3(-1.7, 0.65, 0.55),
      color: 0x9cd2ff, // Western arm
      size: 0.18,
      glow: 1.55,
    },
    {
      name: 'Ginan',
      offset: new THREE.Vector3(-0.78, -0.62, 0.35),
      color: 0xf5d69b, // Inner 5th star of the Southern Cross
      size: 0.14,
      glow: 1.2,
    },
  ];

  const cruxWorldPos = cruxLocalStars.map((s) =>
    cruxCenter.clone().add(s.offset)
  );
  const cruxMirrorPos = cruxWorldPos.map(
    (p) => new THREE.Vector3(p.x, -p.y, p.z)
  );

  cruxLocalStars.forEach((star, i) => {
    const p = cruxWorldPos[i];
    const mp = cruxMirrorPos[i];
    cruxGroup.add(createStarDot(p, star.size, star.color));
    const sp = createStarSprite(starGlowTex, p, star.color, star.glow, 0.95);
    cruxGroup.add(sp);
    twinkleSprites.push({
      sprite: sp,
      baseScale: star.glow,
      baseOpacity: 0.92,
      phase: i * 1.37,
      speed: 1.15 + i * 0.24,
    });

    cruxMirrorGroup.add(createStarDot(mp, star.size * 0.85, star.color, 0.65));
    const msp = createStarSprite(
      starGlowTex,
      mp,
      0x7fd2e6,
      star.glow * 0.78,
      0.6
    );
    cruxMirrorGroup.add(msp);
    twinkleSprites.push({
      sprite: msp,
      baseScale: star.glow * 0.78,
      baseOpacity: 0.58,
      phase: i * 1.37 + 0.9,
      speed: 1.45 + i * 0.24,
    });
  });

  // Cross axes: Gacrux (0) <-> Acrux (1) and Mimosa (2) <-> Imai (3)
  cruxGroup.add(
    createConstellationLine(cruxWorldPos[0], cruxWorldPos[1], 0xe9dfc8, 0.62)
  );
  cruxGroup.add(
    createConstellationLine(cruxWorldPos[2], cruxWorldPos[3], 0xe9dfc8, 0.62)
  );
  cruxMirrorGroup.add(
    createConstellationLine(cruxMirrorPos[0], cruxMirrorPos[1], 0x67b7c9, 0.36)
  );
  cruxMirrorGroup.add(
    createConstellationLine(cruxMirrorPos[2], cruxMirrorPos[3], 0x67b7c9, 0.36)
  );

  // Vertical reflection beam linking Te Punga center straight down to its lake/ocean mirror
  const cruxMirrorPoint = new THREE.Vector3(cruxCenter.x, 0.02, cruxCenter.z);
  cruxGroup.add(
    createConstellationLine(cruxCenter, cruxMirrorPoint, 0x67b7c9, 0.22)
  );
  cruxMirrorGroup.add(
    createConstellationLine(
      cruxMirrorPoint,
      new THREE.Vector3(cruxCenter.x, -cruxCenter.y, cruxCenter.z),
      0x67b7c9,
      0.22
    )
  );

  // The Two Pointer Stars (Hadar / Beta Centauri & Rigil Kentaurus / Alpha Centauri)
  const hadarPos = new THREE.Vector3(-15.8, 17.8, 15.8);
  const alphaCenPos = new THREE.Vector3(-12.6, 18.5, 13.4);
  [
    { pos: hadarPos, color: 0xbde4ff, size: 0.22, glow: 1.95 },
    { pos: alphaCenPos, color: 0xffe8b8, size: 0.25, glow: 2.35 },
  ].forEach((ptr, pIdx) => {
    const mp = new THREE.Vector3(ptr.pos.x, -ptr.pos.y, ptr.pos.z);
    cruxGroup.add(createStarDot(ptr.pos, ptr.size, ptr.color));
    const sp = createStarSprite(
      starGlowTex,
      ptr.pos,
      ptr.color,
      ptr.glow,
      0.92
    );
    cruxGroup.add(sp);
    twinkleSprites.push({
      sprite: sp,
      baseScale: ptr.glow,
      baseOpacity: 0.9,
      phase: 3.1 + pIdx * 1.8,
      speed: 1.2 + pIdx * 0.35,
    });
    cruxMirrorGroup.add(createStarDot(mp, ptr.size * 0.85, ptr.color, 0.6));
    const msp = createStarSprite(
      starGlowTex,
      mp,
      0x7fd2e6,
      ptr.glow * 0.72,
      0.55
    );
    cruxMirrorGroup.add(msp);
    twinkleSprites.push({
      sprite: msp,
      baseScale: ptr.glow * 0.72,
      baseOpacity: 0.55,
      phase: 3.9 + pIdx * 1.8,
      speed: 1.5 + pIdx * 0.35,
    });
  });
  cruxGroup.add(createConstellationLine(hadarPos, alphaCenPos, 0x9ec9dc, 0.36));
  cruxMirrorGroup.add(
    createConstellationLine(
      new THREE.Vector3(hadarPos.x, -hadarPos.y, hadarPos.z),
      new THREE.Vector3(alphaCenPos.x, -alphaCenPos.y, alphaCenPos.z),
      0x67b7c9,
      0.24
    )
  );

  // Selection halo & hit sphere for Southern Cross
  const cruxHaloGeo = new THREE.RingGeometry(3.2, 3.45, 48);
  const cruxHaloMat = new THREE.MeshBasicMaterial({
    color: 0xe9dfc8,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cruxHalo = new THREE.Mesh(cruxHaloGeo, cruxHaloMat);
  cruxHalo.position.copy(cruxCenter);
  cruxHalo.lookAt(0, 4, 24);
  cruxGroup.add(cruxHalo);
  featureFocusRings.set('southern-cross-te-punga', cruxHalo);

  const cruxHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(3.6, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  cruxHitMesh.position.copy(cruxCenter);
  cruxHitMesh.userData = { kind: 'celestial', id: 'southern-cross-te-punga' };
  cruxGroup.add(cruxHitMesh);
  clickableMeshes.push(cruxHitMesh);

  // =========================================================================
  // 3. TE TAUTORU · TAUTORU (THE ROW OF THREE · THE POT / ORION'S BELT)
  // Positioned in the northern sky above North Island, pointing directly to Matariki!
  // Southern Hemisphere "The Pot" orientation: 3-star Belt = base, curving Sword + M42 = handle upward
  // =========================================================================
  const potGroup = new THREE.Group();
  const potMirrorGroup = new THREE.Group();
  group.add(potGroup);
  reflectionGroup.add(potMirrorGroup);

  const beltCenter = new THREE.Vector3(-11.5, 13.8, -14.5);

  // The Path of Three (Orion's Belt): Mintaka, Alnilam, Alnitak
  const alnitakPos = beltCenter.clone().add(new THREE.Vector3(1.65, -0.58, 0.35));
  const alnilamPos = beltCenter.clone();
  const mintakaPos = beltCenter.clone().add(new THREE.Vector3(-1.65, 0.58, -0.35));

  // The Pot Handle (Orion's Sword curving UPWARD from Alnilam in Southern Hemisphere view)
  const sword42Pos = beltCenter.clone().add(new THREE.Vector3(0.15, 1.45, 0.15));
  const orionNebulaPos = beltCenter.clone().add(new THREE.Vector3(-0.3, 2.55, 0.2));
  const hatysaPos = beltCenter.clone().add(new THREE.Vector3(-0.85, 3.45, 0.05));

  // Framing corners of Orion / The Pot: Puanga (Rigel) above-left, Betelgeuse below-right, Bellatrix & Saiph
  const rigelPuangaPos = beltCenter.clone().add(new THREE.Vector3(-3.3, 3.9, -0.8));
  const saiphPos = beltCenter.clone().add(new THREE.Vector3(2.9, 3.3, 0.7));
  const betelgeusePos = beltCenter.clone().add(new THREE.Vector3(3.1, -4.1, 0.9));
  const bellatrixPos = beltCenter.clone().add(new THREE.Vector3(-2.6, -3.5, -0.6));

  const potStars = [
    // Path of Three (brightest golden-sapphire core)
    { pos: alnitakPos, color: 0xe6f4ff, size: 0.23, glow: 2.2 },
    { pos: alnilamPos, color: 0xf4f8ff, size: 0.25, glow: 2.4 },
    { pos: mintakaPos, color: 0xdff1ff, size: 0.22, glow: 2.1 },
    // Pot Handle & M42 Nebula
    { pos: sword42Pos, color: 0xcbe2f8, size: 0.14, glow: 1.15 },
    { pos: orionNebulaPos, color: 0xf49bb8, size: 0.2, glow: 2.3 },
    { pos: hatysaPos, color: 0xd5ecff, size: 0.15, glow: 1.25 },
    // Orion / Puanga frame
    { pos: rigelPuangaPos, color: 0xaad8ff, size: 0.24, glow: 2.15 },
    { pos: saiphPos, color: 0xc4e0f9, size: 0.17, glow: 1.4 },
    { pos: betelgeusePos, color: 0xf2935c, size: 0.24, glow: 2.1 },
    { pos: bellatrixPos, color: 0xcfe8ff, size: 0.18, glow: 1.5 },
  ];

  potStars.forEach((s, idx) => {
    const mp = new THREE.Vector3(s.pos.x, -s.pos.y, s.pos.z);
    potGroup.add(createStarDot(s.pos, s.size, s.color));
    const sp = createStarSprite(starGlowTex, s.pos, s.color, s.glow, 0.95);
    potGroup.add(sp);
    twinkleSprites.push({
      sprite: sp,
      baseScale: s.glow,
      baseOpacity: 0.92,
      phase: 0.5 + idx * 1.13,
      speed: 1.05 + (idx % 4) * 0.32,
    });

    potMirrorGroup.add(createStarDot(mp, s.size * 0.82, s.color, 0.62));
    const msp = createStarSprite(
      starGlowTex,
      mp,
      0x89d6e6,
      s.glow * 0.72,
      0.56
    );
    potMirrorGroup.add(msp);
    twinkleSprites.push({
      sprite: msp,
      baseScale: s.glow * 0.72,
      baseOpacity: 0.55,
      phase: 1.4 + idx * 1.13,
      speed: 1.35 + (idx % 4) * 0.32,
    });
  });

  // Bright Path of Three line (Alnitak -> Alnilam -> Mintaka)
  potGroup.add(createConstellationLine(alnitakPos, mintakaPos, 0xf3dfb6, 0.85));
  potMirrorGroup.add(
    createConstellationLine(
      new THREE.Vector3(alnitakPos.x, -alnitakPos.y, alnitakPos.z),
      new THREE.Vector3(mintakaPos.x, -mintakaPos.y, mintakaPos.z),
      0x89d6e6,
      0.48
    )
  );

  // Curved Pot Handle (Belt -> Sword42 -> M42 Nebula -> Hatysa)
  const potHandlePairs: [THREE.Vector3, THREE.Vector3][] = [
    [alnilamPos, sword42Pos],
    [sword42Pos, orionNebulaPos],
    [orionNebulaPos, hatysaPos],
    // Subtle Pot / Orion body outline
    [mintakaPos, rigelPuangaPos],
    [alnitakPos, saiphPos],
    [rigelPuangaPos, saiphPos],
    [mintakaPos, bellatrixPos],
    [alnitakPos, betelgeusePos],
    [bellatrixPos, betelgeusePos],
  ];
  potHandlePairs.forEach(([a, b], idx) => {
    const isHandle = idx < 3;
    potGroup.add(
      createConstellationLine(
        a,
        b,
        isHandle ? 0xe29d54 : 0x67b7c9,
        isHandle ? 0.68 : 0.24
      )
    );
    potMirrorGroup.add(
      createConstellationLine(
        new THREE.Vector3(a.x, -a.y, a.z),
        new THREE.Vector3(b.x, -b.y, b.z),
        0x67b7c9,
        isHandle ? 0.36 : 0.14
      )
    );
  });

  // Guiding Sky Sightline: "Te Tautoru (Orion's Belt)" pointing directly across to Matariki!
  potGroup.add(
    createConstellationLine(alnitakPos, matarikiCenter, 0xf3dfb6, 0.42)
  );
  potMirrorGroup.add(
    createConstellationLine(
      new THREE.Vector3(alnitakPos.x, -alnitakPos.y, alnitakPos.z),
      new THREE.Vector3(matarikiCenter.x, -matarikiCenter.y, matarikiCenter.z),
      0x67b7c9,
      0.24
    )
  );

  // Vertical reflection tether down to the water mirror
  const potMirrorAnchor = new THREE.Vector3(beltCenter.x, 0.02, beltCenter.z);
  potGroup.add(createConstellationLine(beltCenter, potMirrorAnchor, 0x67b7c9, 0.2));
  potMirrorGroup.add(
    createConstellationLine(
      potMirrorAnchor,
      new THREE.Vector3(beltCenter.x, -beltCenter.y, beltCenter.z),
      0x67b7c9,
      0.2
    )
  );

  // Selection halo & hit sphere for Tautoru / The Pot
  const potHaloGeo = new THREE.RingGeometry(2.7, 2.95, 48);
  const potHaloMat = new THREE.MeshBasicMaterial({
    color: 0xf3dfb6,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const potHalo = new THREE.Mesh(potHaloGeo, potHaloMat);
  potHalo.position.copy(beltCenter);
  potHalo.lookAt(0, 3, 12);
  potGroup.add(potHalo);
  featureFocusRings.set('tautoru-orions-belt', potHalo);

  const potHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  potHitMesh.position.copy(beltCenter);
  potHitMesh.userData = { kind: 'celestial', id: 'tautoru-orions-belt' };
  potGroup.add(potHitMesh);
  clickableMeshes.push(potHitMesh);

  return {
    group,
    reflectionGroup,
    milkyWayParallaxGroup,
    milkyWayMirrorParallaxGroup,
    clickableMeshes,
    shimmerMaterials,
    featureFocusRings,
    twinkleSprites,
  };
}
