import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Compass,
  Orbit,
  Eye,
  CloudRain,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import {
  MAUNGA_STAR_NODES,
  PLANETARY_REFLECTIONS,
  CELESTIAL_FEATURES,
  MaungaStarNode,
  PlanetaryReflection,
  CelestialFeature,
} from '../data/observatoryData';
import {
  geoToWorld,
  NORTH_ISLAND_COAST,
  LAKE_TAUPO_RING,
  SOUTH_ISLAND_COAST,
  AUSTRALIA_COAST,
  TASMANIA_COAST,
  buildGeoPolygonMesh,
} from '../three/geoMapData';
import {
  createVolcanicConeGroup,
  createCalderaConduitGroup,
  createIluruTrajectoryGroup,
  createRadialGlowTexture,
  createWaterNormalTexture,
  VolcanicConeParts,
} from '../three/proceduralGeometries';
import {
  createOrientedVolumetricBeam,
  createThinRayLine,
} from '../three/volumetricBeams';
import { createCelestialSkyRig } from '../three/celestialSky';

export type SelectedEntity =
  | { kind: 'maunga'; item: MaungaStarNode }
  | { kind: 'planet'; item: PlanetaryReflection }
  | { kind: 'celestial'; item: CelestialFeature };

export type CameraPresetId =
  | 'mirror'
  | 'beams'
  | 'cones'
  | 'celestial'
  | 'trajectory';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'mirror',
    label: 'Shoreline Mirror',
    position: [0.6, 3.2, 10.6],
    target: [-0.9, 1.5, 0.2],
  },
  {
    id: 'beams',
    label: 'Light Beams',
    position: [-9.2, 6.2, 12.8],
    target: [-0.6, 2.6, 0.3],
  },
  {
    id: 'cones',
    label: 'NZ Map & Matariki',
    position: [4.0, 12.2, 9.8],
    target: [-1.0, 0.5, 0.6],
  },
  {
    id: 'celestial',
    label: 'NZ Sky & Abu Toru',
    position: [34.0, 14.5, 42.0],
    target: [-10.0, 12.5, 0.0],
  },
  {
    id: 'trajectory',
    label: 'Tasman Scale · Iluru',
    position: [-142, 142, 185],
    target: [-135, 0, -45],
  },
];

interface Props {
  selected: SelectedEntity;
  onSelect: (entity: SelectedEntity, triggerAudio?: boolean) => void;
  showSightlines: boolean;
  onToggleSightlines: () => void;
  showPlanets: boolean;
  onTogglePlanets: () => void;
  showCelestialSky: boolean;
  onToggleCelestialSky: () => void;
  redRainActive: boolean;
  onToggleRedRain: () => void;
  showTrajectoryArc: boolean;
  onToggleTrajectoryArc: () => void;
  activePreset: CameraPresetId;
  onChangePreset: (preset: CameraPresetId) => void;
  isNarrating: boolean;
  activeNarrationId: string | null;
}

// Pre-allocated math helpers outside animation loop (zero per-frame GC)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _dummy = new THREE.Object3D();

interface ActiveRipple3D {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxScale: number;
}

function createCoastOutlineLoop(
  coords: [number, number][],
  y: number,
  colorHex: number,
  opacity = 0.5
): THREE.LineLoop {
  const pts = coords.map(([lat, lon]) => {
    const { x, z } = geoToWorld(lat, lon);
    return new THREE.Vector3(x, y, z);
  });
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
  });
  return new THREE.LineLoop(geo, mat);
}

export const LakeObservatory3D: React.FC<Props> = ({
  selected,
  onSelect,
  showSightlines,
  onToggleSightlines,
  showPlanets,
  onTogglePlanets,
  showCelestialSky,
  onToggleCelestialSky,
  redRainActive,
  onToggleRedRain,
  showTrajectoryArc,
  onToggleTrajectoryArc,
  activePreset,
  onChangePreset,
  isNarrating,
  activeNarrationId,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [hoveredInfo, setHoveredInfo] = useState<{
    title: string;
    detail: string;
  } | null>(null);

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const propsRef = useRef({
    selected,
    showSightlines,
    showPlanets,
    showCelestialSky,
    redRainActive,
    showTrajectoryArc,
    activePreset,
    isNarrating,
    activeNarrationId,
  });
  propsRef.current = {
    selected,
    showSightlines,
    showPlanets,
    showCelestialSky,
    redRainActive,
    showTrajectoryArc,
    activePreset,
    isNarrating,
    activeNarrationId,
  };

  const triggerPresetTransitionRef = useRef<(presetId: CameraPresetId) => void>(
    () => {}
  );
  const spawnRippleAtRef = useRef<
    (x: number, z: number, color: number, maxScale?: number) => void
  >(() => {});

  useEffect(() => {
    triggerPresetTransitionRef.current(activePreset);
  }, [activePreset]);

  useEffect(() => {
    if (selected.kind === 'maunga') {
      const { x, z } = geoToWorld(selected.item.lat, selected.item.lon);
      spawnRippleAtRef.current(x, z, 0xe9dfc8, 3.2);
    } else if (selected.kind === 'planet') {
      const x = (selected.item.xRatio - 0.5) * 14;
      const z = 1.6 + (selected.item.waterDepthRatio - 0.45) * 10;
      spawnRippleAtRef.current(
        x,
        z,
        new THREE.Color(selected.item.hue).getHex(),
        3.2
      );
    } else {
      const rx =
        selected.item.id === 'southern-cross-te-punga'
          ? -21.5
          : selected.item.id === 'abu-toru-orions-belt'
            ? -11.5
            : -10.0;
      const rz =
        selected.item.id === 'southern-cross-te-punga'
          ? 21.0
          : selected.item.id === 'abu-toru-orions-belt'
            ? -14.5
            : 4.0;
      spawnRippleAtRef.current(rx, rz, 0xf3dfb6, 5.5);
    }
  }, [selected]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = mount.clientWidth || 1000;
    const initH = mount.clientHeight || 600;
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mount.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored
    );

    // Scene, Environment & Gentle Horizon Fog (keeps full Tasman + Australia clear)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050811);
    scene.fog = new THREE.FogExp2(0x050811, 0.00075);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmrem.dispose();

    // Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.15, 1400);
    const initialPreset = CAMERA_PRESETS[0];
    camera.position.set(...initialPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.5;
    controls.maxDistance = 420;
    controls.minPolarAngle = 0.15;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.update();

    let transitionActive = false;
    _camGoalPos.set(...initialPreset.position);
    _camGoalTarget.set(...initialPreset.target);

    triggerPresetTransitionRef.current = (presetId: CameraPresetId) => {
      const found =
        CAMERA_PRESETS.find((p) => p.id === presetId) ?? CAMERA_PRESETS[0];
      _camGoalPos.set(...found.position);
      _camGoalTarget.set(...found.target);
      transitionActive = true;
    };

    controls.addEventListener('start', () => {
      transitionActive = false;
    });

    // Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x7499cc, 0x161218, 0.8);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe9c7, 1.4);
    keyLight.position.set(18, 28, 16);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -22;
      keyLight.shadow.camera.right = 22;
      keyLight.shadow.camera.top = 22;
      keyLight.shadow.camera.bottom = -22;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 80;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x67b7c9, 0.85);
    rimLight.position.set(-22, 16, -24);
    scene.add(rimLight);

    const calderaGlowLight = new THREE.PointLight(0xd96b43, 3.0, 18, 1.3);
    calderaGlowLight.position.set(0, 0.8, 0);
    scene.add(calderaGlowLight);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const waterNormalTex = createWaterNormalTexture(maxAniso);
    const starGlowTex = createRadialGlowTexture(
      'rgba(255, 250, 236, 1)',
      'rgba(103, 183, 201, 0.36)'
    );
    const planetGlowTex = createRadialGlowTexture(
      'rgba(255, 240, 210, 1)',
      'rgba(217, 107, 67, 0.35)'
    );

    // 1. Ocean & Lake Taupō Mirror Plane (Covers Kermadec -> NZ -> Tasman Sea -> Australia)
    const waterGeo = new THREE.PlaneGeometry(920, 720, 1, 1);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x071121,
      roughness: 0.09,
      metalness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      normalMap: waterNormalTex,
      normalScale: new THREE.Vector2(0.14, 0.14),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      envMapIntensity: 1.35,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(-145, 0, -45);
    waterMesh.renderOrder = 2;
    waterMesh.receiveShadow = !isSoftwareGl;
    scene.add(waterMesh);

    // 2. Real-World Geographic Landmasses (New Zealand & Australia to Scale!)
    const landGroup = new THREE.Group();
    scene.add(landGroup);

    const nzLandMat = new THREE.MeshStandardMaterial({
      color: 0x182534,
      roughness: 0.88,
      metalness: 0.06,
    });
    const nzNorthMesh = buildGeoPolygonMesh(
      NORTH_ISLAND_COAST,
      LAKE_TAUPO_RING,
      0.22,
      nzLandMat
    );
    nzNorthMesh.receiveShadow = !isSoftwareGl;
    landGroup.add(nzNorthMesh);

    const nzSouthMesh = buildGeoPolygonMesh(
      SOUTH_ISLAND_COAST,
      null,
      0.22,
      nzLandMat
    );
    nzSouthMesh.receiveShadow = !isSoftwareGl;
    landGroup.add(nzSouthMesh);

    const ausLandMat = new THREE.MeshStandardMaterial({
      color: 0x381d18,
      emissive: 0x1a0a07,
      emissiveIntensity: 0.45,
      roughness: 0.92,
      metalness: 0.04,
    });
    const ausMainMesh = buildGeoPolygonMesh(
      AUSTRALIA_COAST,
      null,
      0.26,
      ausLandMat
    );
    landGroup.add(ausMainMesh);

    const tasmaniaMesh = buildGeoPolygonMesh(
      TASMANIA_COAST,
      null,
      0.24,
      ausLandMat
    );
    landGroup.add(tasmaniaMesh);

    // Crisp luminous coastline outlines
    landGroup.add(createCoastOutlineLoop(NORTH_ISLAND_COAST, 0.25, 0x67b7c9, 0.55));
    landGroup.add(createCoastOutlineLoop(LAKE_TAUPO_RING, 0.25, 0xe9dfc8, 0.65));
    landGroup.add(createCoastOutlineLoop(SOUTH_ISLAND_COAST, 0.25, 0x67b7c9, 0.45));
    landGroup.add(createCoastOutlineLoop(AUSTRALIA_COAST, 0.29, 0xd96b43, 0.55));
    landGroup.add(createCoastOutlineLoop(TASMANIA_COAST, 0.27, 0xd96b43, 0.45));

    // 3. Background Celestial Starfield (InstancedMesh)
    const starCount = 420;
    const bgStarGeo = new THREE.SphereGeometry(0.18, 6, 6);
    const bgStarMat = new THREE.MeshBasicMaterial({ color: 0xdfe6f2 });
    const bgStars = new THREE.InstancedMesh(bgStarGeo, bgStarMat, starCount);
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = rand() * Math.PI * 0.45;
      const r = 340 + rand() * 140;
      _dummy.position.set(
        -120 + r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) + 12,
        -40 + r * Math.sin(phi) * Math.sin(theta)
      );
      _dummy.scale.setScalar(0.5 + rand() * 1.4);
      _dummy.updateMatrix();
      bgStars.setMatrixAt(i, _dummy.matrix);
    }
    bgStars.instanceMatrix.needsUpdate = true;
    bgStars.computeBoundingSphere();
    scene.add(bgStars);

    // 4. World, Mirror Reflection, Beams, Planets, Trajectory & Ripples Groups
    const worldGroup = new THREE.Group();
    const reflectionGroup = new THREE.Group();
    const beamsGroup = new THREE.Group();
    const planetsGroup = new THREE.Group();
    const trajectoryGroup = new THREE.Group();
    const ripplesGroup = new THREE.Group();

    scene.add(worldGroup);
    scene.add(reflectionGroup);
    scene.add(beamsGroup);
    scene.add(planetsGroup);
    scene.add(trajectoryGroup);
    scene.add(ripplesGroup);

    const clickableMeshes: THREE.Object3D[] = [];
    const beamShaderMaterials: THREE.ShaderMaterial[] = [];

    const maungaConesMap = new Map<
      string,
      {
        upright: VolcanicConeParts;
        mirror: VolcanicConeParts;
        starSprite: THREE.Sprite;
        mirrorStarSprite: THREE.Sprite;
        beamMats: THREE.ShaderMaterial[];
      }
    >();

    // 5. Place all 9 Maunga at their EXACT NZ Map Coordinates + Superimpose Matariki Stars Directly Overhead!
    const starPositions3D: THREE.Vector3[] = [];
    const mirrorStarPositions3D: THREE.Vector3[] = [];

    MAUNGA_STAR_NODES.forEach((node) => {
      const { x, z } = geoToWorld(node.lat, node.lon);

      const upright = createVolcanicConeGroup(node, x, z, 0.22, false);
      const mirror = createVolcanicConeGroup(node, x, z, 0.22, true);
      worldGroup.add(upright.group);
      reflectionGroup.add(mirror.group);
      clickableMeshes.push(upright.hitTarget);

      // Superimpose Matariki Star directly above its volcano's exact NZ position, spread higher in the atmosphere
      const starY = 8.5 + (1 - node.starYRatio) * 5.0;
      const starPos = new THREE.Vector3(x, starY, z);
      const mirrorStarPos = new THREE.Vector3(x, -starY, z);
      starPositions3D.push(starPos);
      mirrorStarPositions3D.push(mirrorStarPos);

      const starCoreGeo = new THREE.SphereGeometry(
        node.id === 'matariki-tongariro' ? 0.14 : 0.1,
        12,
        12
      );
      const starCoreMat = new THREE.MeshBasicMaterial({ color: 0xf9f4e8 });
      const starCore = new THREE.Mesh(starCoreGeo, starCoreMat);
      starCore.position.copy(starPos);
      starCore.userData = { kind: 'maunga', id: node.id };
      worldGroup.add(starCore);
      clickableMeshes.push(starCore);

      const starSpriteMat = new THREE.SpriteMaterial({
        map: starGlowTex,
        color: 0xf4ead2,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const starSprite = new THREE.Sprite(starSpriteMat);
      starSprite.position.copy(starPos);
      starSprite.scale.setScalar(node.id === 'matariki-tongariro' ? 1.5 : 1.0);
      worldGroup.add(starSprite);

      // Inverted reflection beneath water surface
      const mirrorStarSpriteMat = new THREE.SpriteMaterial({
        map: starGlowTex,
        color: 0x89d6e6,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mirrorStarSprite = new THREE.Sprite(mirrorStarSpriteMat);
      mirrorStarSprite.position.copy(mirrorStarPos);
      mirrorStarSprite.scale.setScalar(1.1);
      mirrorStarSprite.userData = { kind: 'maunga', id: node.id };
      reflectionGroup.add(mirrorStarSprite);
      clickableMeshes.push(mirrorStarSprite);

      // Vertical Volumetric Light Beams linking superimposed star -> volcano crater -> lake reflection
      const summitPos = new THREE.Vector3(x, upright.summitY, z);
      const lakeMirrorPoint = new THREE.Vector3(x, 0.02, z);

      const skyToCone = createOrientedVolumetricBeam(
        starPos,
        summitPos,
        0.04,
        0.2,
        0xe9dfc8,
        0.26
      );
      beamsGroup.add(skyToCone.mesh);
      beamsGroup.add(createThinRayLine(starPos, summitPos, 0xf7f0df, 0.42));

      const coneToMirror = createOrientedVolumetricBeam(
        lakeMirrorPoint,
        mirrorStarPos,
        0.16,
        0.04,
        0x67b7c9,
        0.22
      );
      beamsGroup.add(coneToMirror.mesh);
      beamsGroup.add(
        createThinRayLine(lakeMirrorPoint, mirrorStarPos, 0x67b7c9, 0.28)
      );

      // Reflected sightline beam bouncing from Lake Taupō basin toward southern observer
      const taupoBounce = new THREE.Vector3(x * 0.45, 0.02, z * 0.35 + 1.2);
      const summitToLake = createOrientedVolumetricBeam(
        summitPos,
        taupoBounce,
        0.07,
        0.16,
        0x67b7c9,
        0.18
      );
      beamsGroup.add(summitToLake.mesh);
      beamsGroup.add(createThinRayLine(summitPos, taupoBounce, 0x67b7c9, 0.25));

      const nodeBeamMats = [
        skyToCone.material,
        coneToMirror.material,
        summitToLake.material,
      ];
      beamShaderMaterials.push(...nodeBeamMats);

      maungaConesMap.set(node.id, {
        upright,
        mirror,
        starSprite,
        mirrorStarSprite,
        beamMats: nodeBeamMats,
      });
    });

    // Constellation Threads connecting the 9 superimposed Matariki stars over NZ
    const constellationEdges = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [3, 5],
      [4, 8],
    ];
    constellationEdges.forEach(([a, b]) => {
      beamsGroup.add(
        createThinRayLine(
          starPositions3D[a],
          starPositions3D[b],
          0xe9dfc8,
          0.32
        )
      );
      beamsGroup.add(
        createThinRayLine(
          mirrorStarPositions3D[a],
          mirrorStarPositions3D[b],
          0x67b7c9,
          0.2
        )
      );
    });

    // 5b. Combined Overhead Milky Way, Southern Cross (Te Punga) & Abu Toru (The Pot / Orion's Belt)
    const matarikiNode = MAUNGA_STAR_NODES[3];
    const matarikiXZ = geoToWorld(matarikiNode.lat, matarikiNode.lon);
    const matarikiCenter = new THREE.Vector3(
      matarikiXZ.x,
      5.4 + (1 - matarikiNode.starYRatio) * 2.4,
      matarikiXZ.z
    );
    const celestialSkyRig = createCelestialSkyRig(starGlowTex, matarikiCenter);
    scene.add(celestialSkyRig.group);
    scene.add(celestialSkyRig.reflectionGroup);
    clickableMeshes.push(...celestialSkyRig.clickableMeshes);
    beamShaderMaterials.push(...celestialSkyRig.shimmerMaterials);

    // 6. Planetary Near-Reflections & Returning Light-Memory Beams (Closer to Shore than Matariki!)
    const taupoOrigin = new THREE.Vector3(0, 0.15, 0);
    const planetaryPulseData: {
      curveOut: THREE.LineCurve3;
      curveBack: THREE.LineCurve3;
      bead: THREE.Mesh;
      speed: number;
      phase: number;
    }[] = [];

    const planetNodesMap = new Map<
      string,
      {
        beamMats: THREE.ShaderMaterial[];
      }
    >();

    PLANETARY_REFLECTIONS.forEach((planet, idx) => {
      const px = (planet.xRatio - 0.5) * 14;
      const pz = 1.6 + (planet.waterDepthRatio - 0.45) * 10;
      const py = 2.8 + (1 - planet.waterDepthRatio) * 3.4;

      const planetPos = new THREE.Vector3(px, py, pz);
      const mirrorPlanetPos = new THREE.Vector3(px, -py, pz);
      const lakeBouncePos = new THREE.Vector3(px * 0.9, 0.02, pz + 1.4);

      const orbRadius =
        planet.id.includes('jupiter')
          ? 0.28
          : planet.id.includes('saturn')
            ? 0.24
            : 0.18;
      const orbGeo = new THREE.SphereGeometry(orbRadius, 20, 20);
      const orbMat = new THREE.MeshStandardMaterial({
        color: planet.hue,
        emissive: planet.hue,
        emissiveIntensity: 0.52,
        roughness: 0.35,
        metalness: 0.25,
      });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.copy(planetPos);
      orb.userData = { kind: 'planet', id: planet.id };
      planetsGroup.add(orb);
      clickableMeshes.push(orb);

      const pSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: planetGlowTex,
          color: planet.hue,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      pSprite.position.copy(planetPos);
      pSprite.scale.setScalar(orbRadius * 5.0);
      planetsGroup.add(pSprite);

      if (planet.id === 'whakau-saturn') {
        const satRingGeo = new THREE.RingGeometry(0.32, 0.54, 28);
        satRingGeo.rotateX(Math.PI * 0.38);
        const satRingMat = new THREE.MeshStandardMaterial({
          color: 0xd8c79e,
          side: THREE.DoubleSide,
          roughness: 0.5,
          transparent: true,
          opacity: 0.85,
        });
        const ringMesh = new THREE.Mesh(satRingGeo, satRingMat);
        ringMesh.position.copy(planetPos);
        planetsGroup.add(ringMesh);
      }

      const mirrorOrb = new THREE.Mesh(
        orbGeo,
        new THREE.MeshBasicMaterial({
          color: planet.hue,
          transparent: true,
          opacity: 0.72,
        })
      );
      mirrorOrb.position.copy(mirrorPlanetPos);
      mirrorOrb.userData = { kind: 'planet', id: planet.id };
      planetsGroup.add(mirrorOrb);
      clickableMeshes.push(mirrorOrb);

      const outBeam = createOrientedVolumetricBeam(
        taupoOrigin,
        planetPos,
        0.1,
        0.04,
        planet.hue,
        0.2
      );
      planetsGroup.add(outBeam.mesh);
      planetsGroup.add(createThinRayLine(taupoOrigin, planetPos, planet.hue, 0.35));

      const returnBeam = createOrientedVolumetricBeam(
        planetPos,
        lakeBouncePos,
        0.06,
        0.2,
        planet.hue,
        0.28
      );
      planetsGroup.add(returnBeam.mesh);
      planetsGroup.add(
        createThinRayLine(planetPos, lakeBouncePos, planet.hue, 0.45)
      );

      const mirrorBounce = createOrientedVolumetricBeam(
        lakeBouncePos,
        mirrorPlanetPos,
        0.15,
        0.05,
        planet.hue,
        0.16
      );
      planetsGroup.add(mirrorBounce.mesh);

      const pBeamMats = [
        outBeam.material,
        returnBeam.material,
        mirrorBounce.material,
      ];
      beamShaderMaterials.push(...pBeamMats);

      const beadGeo = new THREE.SphereGeometry(0.075, 10, 10);
      const beadMat = new THREE.MeshBasicMaterial({ color: planet.hue });
      const bead = new THREE.Mesh(beadGeo, beadMat);
      planetsGroup.add(bead);

      planetaryPulseData.push({
        curveOut: new THREE.LineCurve3(taupoOrigin, planetPos),
        curveBack: new THREE.LineCurve3(planetPos, lakeBouncePos),
        bead,
        speed: Math.max(0.22, 0.7 - idx * 0.08),
        phase: idx * 0.21,
      });

      planetNodesMap.set(planet.id, { beamMats: pBeamMats });
    });

    // 7. Kermadec Trench Subduction Conduit & Ground-Emerging Iluru Trajectory (To Scale!)
    const conduitRig = createCalderaConduitGroup();
    trajectoryGroup.add(conduitRig.group);

    const iluruRig = createIluruTrajectoryGroup();
    trajectoryGroup.add(iluruRig.group);

    // 8. Red Rain 3D Particle System (InstancedMesh)
    const rainCount = 240;
    const rainGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.65, 5);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xd96b43,
      transparent: true,
      opacity: 0.74,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rainInstanced = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
    rainInstanced.frustumCulled = false;

    const rainParticles = Array.from({ length: rainCount }, () => ({
      x: (Math.random() - 0.5) * 32,
      y: Math.random() * 14,
      z: (Math.random() - 0.5) * 24,
      vy: 8.5 + Math.random() * 4.5,
    }));
    scene.add(rainInstanced);

    // 9. Dynamic 3D Lake Ripple Pool
    const activeRipples: ActiveRipple3D[] = [];
    const rippleRingGeo = new THREE.RingGeometry(0.32, 0.42, 32);
    rippleRingGeo.rotateX(-Math.PI / 2);

    const spawnRippleAt = (
      x: number,
      z: number,
      colorHex: number,
      maxScale = 4.2
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(rippleRingGeo, mat);
      mesh.position.set(x, 0.05, z);
      ripplesGroup.add(mesh);
      activeRipples.push({
        mesh,
        mat,
        age: 0,
        maxAge: 2.2,
        maxScale,
      });
      if (activeRipples.length > 26) {
        const old = activeRipples.shift()!;
        ripplesGroup.remove(old.mesh);
        old.mat.dispose();
      }
    };
    spawnRippleAtRef.current = spawnRippleAt;

    // 10. Raycaster Interaction (Hover + Click)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const getHitEntity = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length === 0) return null;
      const data = hits[0].object.userData as {
        kind?: 'maunga' | 'planet' | 'celestial';
        id?: string;
      };
      if (!data.kind || !data.id) return null;

      if (data.kind === 'maunga') {
        const node = MAUNGA_STAR_NODES.find((m) => m.id === data.id);
        return node ? ({ kind: 'maunga', item: node } as SelectedEntity) : null;
      }
      if (data.kind === 'planet') {
        const planet = PLANETARY_REFLECTIONS.find((p) => p.id === data.id);
        return planet
          ? ({ kind: 'planet', item: planet } as SelectedEntity)
          : null;
      }
      const celestial = CELESTIAL_FEATURES.find((c) => c.id === data.id);
      return celestial
        ? ({ kind: 'celestial', item: celestial } as SelectedEntity)
        : null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moveDist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      if (moveDist > 7) return;

      const hit = getHitEntity(e.clientX, e.clientY);
      if (hit) {
        onSelectRef.current(hit, true);
      } else {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const waterHits = raycaster.intersectObject(waterMesh, false);
        if (waterHits.length > 0) {
          const pt = waterHits[0].point;
          spawnRippleAt(
            pt.x,
            pt.z,
            propsRef.current.redRainActive ? 0xd96b43 : 0x67b7c9,
            3.5
          );
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 60) return;
      lastHoverTime = now;

      const hit = getHitEntity(e.clientX, e.clientY);
      if (hit) {
        renderer.domElement.style.cursor = 'pointer';
        if (hit.kind === 'maunga') {
          setHoveredInfo({
            title: `${hit.item.maungaName} · ${hit.item.starName}`,
            detail: `${hit.item.elevationMeters.toLocaleString()} m · ${hit.item.coordinates}`,
          });
        } else if (hit.kind === 'planet') {
          setHoveredInfo({
            title: `${hit.item.teReoName} (${hit.item.planetName})`,
            detail: `Return ${hit.item.roundTripMinutes} min · ${hit.item.distanceAu} AU`,
          });
        } else {
          setHoveredInfo({
            title: `${hit.item.teReoName} · ${hit.item.englishName}`,
            detail: hit.item.keyStars,
          });
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredInfo(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || 1000;
      const h = mount.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const {
        selected: sel,
        showSightlines: sight,
        showPlanets: planetsVis,
        showCelestialSky: skyVis,
        redRainActive: rainOn,
        showTrajectoryArc: trajOn,
        isNarrating: speaking,
        activeNarrationId: speakId,
      } = propsRef.current;

      if (transitionActive) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          _camGoalPos.x,
          3.4,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          _camGoalPos.y,
          3.4,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          _camGoalPos.z,
          3.4,
          dt
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          _camGoalTarget.x,
          3.8,
          dt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          _camGoalTarget.y,
          3.8,
          dt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          _camGoalTarget.z,
          3.8,
          dt
        );
        if (
          camera.position.distanceTo(_camGoalPos) < 0.12 &&
          controls.target.distanceTo(_camGoalTarget) < 0.12
        ) {
          transitionActive = false;
        }
      }

      controls.update();

      waterNormalTex.offset.x = (elapsed * 0.014) % 1;
      waterNormalTex.offset.y = (elapsed * 0.01) % 1;

      beamsGroup.visible = sight;
      planetsGroup.visible = planetsVis;
      celestialSkyRig.group.visible = skyVis;
      celestialSkyRig.reflectionGroup.visible = skyVis;
      trajectoryGroup.visible = trajOn;
      rainInstanced.visible = rainOn;

      celestialSkyRig.featureFocusRings.forEach((ring, id) => {
        const isSel = sel.kind === 'celestial' && sel.item.id === id;
        const rMat = ring.material as THREE.MeshBasicMaterial;
        rMat.opacity = isSel ? 0.72 + Math.sin(elapsed * 2.5) * 0.18 : 0.16;
        ring.scale.setScalar(isSel ? 1.12 : 1.0);
      });

      beamShaderMaterials.forEach((m) => {
        m.uniforms.uTime.value = elapsed;
      });

      maungaConesMap.forEach((entry, id) => {
        const isSel = sel.kind === 'maunga' && sel.item.id === id;
        const isSpeakingThis = speaking && speakId === id;
        const ringMat = entry.upright.beaconRing
          .material as THREE.MeshBasicMaterial;
        ringMat.opacity = isSel ? 0.85 : 0.18;
        ringMat.color.setHex(
          isSpeakingThis ? 0xe29d54 : isSel ? 0xe9dfc8 : 0x67b7c9
        );

        const starScale = isSel
          ? 1.9 + Math.sin(elapsed * 2.5) * 0.2
          : id === 'matariki-tongariro'
            ? 1.45
            : 0.95;
        entry.starSprite.scale.setScalar(starScale);
        entry.mirrorStarSprite.scale.setScalar(starScale * 0.85);

        entry.beamMats.forEach((bm, idx) => {
          const baseOp = idx === 0 ? 0.22 : idx === 1 ? 0.18 : 0.14;
          bm.uniforms.uOpacity.value = isSel ? baseOp * 2.2 : baseOp;
        });
      });

      planetNodesMap.forEach((entry, id) => {
        const isSel = sel.kind === 'planet' && sel.item.id === id;
        entry.beamMats.forEach((bm) => {
          bm.uniforms.uOpacity.value = isSel ? 0.44 : 0.2;
        });
      });

      if (planetsVis) {
        planetaryPulseData.forEach((p) => {
          const cycle = (elapsed * p.speed + p.phase) % 2;
          if (cycle < 1) {
            p.curveOut.getPoint(cycle, _vec3A);
          } else {
            p.curveBack.getPoint(cycle - 1, _vec3A);
          }
          p.bead.position.copy(_vec3A);
        });
      }

      // Continuous Kermadec Trench Pulse -> Ground-Emerging Iluru Rock -> Full Tasman Crossing!
      if (trajOn) {
        const cycle = (elapsed * 0.068) % 1; // ~14.7s full story cycle

        if (cycle < 0.2) {
          // Phase A (0.00 -> 0.20): Shockwave races from Kermadec Trench down subduction conduit into Taupō
          const tSub = cycle / 0.2;
          conduitRig.conduitCurve.getPoint(tSub, _vec3B);
          conduitRig.conduitPulse.position.copy(_vec3B);
          conduitRig.conduitPulse.visible = true;

          // Iluru rests deep underground preparing to breach
          iluruRig.monolith.position.set(0, -6.8, 0);
          iluruRig.monolith.scale.setScalar(0.75);
          (iluruRig.breachPlume.material as THREE.MeshBasicMaterial).opacity =
            0.15 + tSub * 0.25;
          iluruRig.breachRing.scale.setScalar(1);
          (iluruRig.breachRing.material as THREE.MeshBasicMaterial).opacity = 0.2;
        } else if (cycle < 0.4) {
          // Phase B (0.20 -> 0.40): Iluru rock bursts UPWARD out of the subterranean ground at Taupō!
          conduitRig.conduitPulse.visible = false;
          const tRise = (cycle - 0.2) / 0.2;
          const easedRise = tRise * tRise * (3 - 2 * tRise);
          iluruRig.groundExitCurve.getPoint(easedRise, _vec3B);
          iluruRig.monolith.position.copy(_vec3B);

          // Grow visibly as it breaches the ground and clears the caldera
          const scaleFactor = 0.75 + easedRise * 0.85;
          iluruRig.monolith.scale.setScalar(scaleFactor);
          iluruRig.monolith.rotation.y += dt * 1.4;
          iluruRig.monolith.rotation.x += dt * 0.6;

          (iluruRig.breachPlume.material as THREE.MeshBasicMaterial).opacity =
            0.65 * (1 - Math.abs(tRise - 0.5));
          iluruRig.breachRing.scale.setScalar(1 + tRise * 4.5);
          (iluruRig.breachRing.material as THREE.MeshBasicMaterial).opacity =
            0.8 * (1 - tRise);
        } else {
          // Phase C (0.40 -> 1.00): Ballistic arc across the to-scale Tasman Sea to Uluru in Central Australia
          conduitRig.conduitPulse.visible = false;
          const tArc = (cycle - 0.4) / 0.6;
          iluruRig.arcCurve.getPoint(tArc, _vec3B);
          iluruRig.monolith.position.copy(_vec3B);
          // Scale up gracefully across high Tasman Sea flight so it remains legible at continental zoom
          const flightScale = 1.6 + Math.sin(tArc * Math.PI) * 1.1;
          iluruRig.monolith.scale.setScalar(flightScale);
          iluruRig.monolith.rotation.y += dt * 0.7;
          iluruRig.monolith.rotation.x += dt * 0.3;

          (iluruRig.breachPlume.material as THREE.MeshBasicMaterial).opacity = 0.14;
          (iluruRig.breachRing.material as THREE.MeshBasicMaterial).opacity = 0.0;
        }
      }

      if (rainOn) {
        for (let i = 0; i < rainCount; i++) {
          const rp = rainParticles[i];
          rp.y -= rp.vy * dt;
          rp.x -= 1.1 * dt;
          if (rp.y <= 0) {
            if (Math.random() < 0.07) {
              spawnRippleAt(rp.x, rp.z, 0xd96b43, 2.2);
            }
            rp.y = 11 + Math.random() * 5;
            rp.x = (Math.random() - 0.5) * 32;
            rp.z = (Math.random() - 0.5) * 24;
          }
          _dummy.position.set(rp.x, rp.y, rp.z);
          _dummy.rotation.set(0, 0, -0.12);
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          rainInstanced.setMatrixAt(i, _dummy.matrix);
        }
        rainInstanced.instanceMatrix.needsUpdate = true;
      }

      for (let i = activeRipples.length - 1; i >= 0; i--) {
        const rip = activeRipples[i];
        rip.age += dt;
        const p = rip.age / rip.maxAge;
        if (p >= 1) {
          ripplesGroup.remove(rip.mesh);
          rip.mat.dispose();
          activeRipples.splice(i, 1);
          continue;
        }
        const s = 1 + p * rip.maxScale;
        rip.mesh.scale.set(s, 1, s);
        rip.mat.opacity = (1 - p) * 0.65;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored
      );
      controls.dispose();
      envTex.dispose();
      waterNormalTex.dispose();
      starGlowTex.dispose();
      planetGlowTex.dispose();

      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Line ||
          obj instanceof THREE.Sprite ||
          obj instanceof THREE.InstancedMesh
        ) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[540px] sm:h-[600px] lg:h-[650px] overflow-hidden rounded-xl border border-[#1B263B] bg-[#050811]">
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#060911] p-6 text-center">
          <Sparkles className="h-6 w-6 text-[#67B7C9]" />
          <p className="mt-3 font-serif text-2xl text-[#F4EFE4]">
            3D Observatory Renderer Unavailable
          </p>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            WebGL context could not be initialized on this display. All Maunga
            stories and planetary light-return data remain accessible below.
          </p>
        </div>
      )}

      {/* Top-Left Geographic & Interactive Status */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-1.5">
        <div className="rounded-lg border border-[#1D2B44] bg-[#070C17]/90 px-3.5 py-2 text-xs text-slate-300">
          <span className="font-mono uppercase tracking-wider text-[#E9DFC8]">
            True Scale · 1 unit = 14 km
          </span>
          <span className="mx-2 text-slate-500" aria-hidden="true">
            ·
          </span>
          <span>
            Milky Way, Te Punga (Crux), Abu Toru & Matariki over NZ
          </span>
        </div>

        {hoveredInfo && (
          <div className="rounded-lg border border-[#273B5E] bg-[#091121]/95 px-3.5 py-2 text-xs">
            <div className="font-medium text-[#F4EFE4]">{hoveredInfo.title}</div>
            <div className="font-mono text-[11px] tabular-nums text-[#67B7C9]">
              {hoveredInfo.detail}
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2 w-[min(980px,95%)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#22314D] bg-[#080E1B]/95 px-3 py-1 text-[11px] font-mono text-slate-300 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3 w-3" />
              <span>Show 3D Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-xl border border-[#22314D] bg-[#080E1B]/95 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div
              role="group"
              aria-label="3D camera viewpoints"
              className="flex flex-wrap items-center gap-1.5"
            >
              {CAMERA_PRESETS.map((preset) => {
                const isAct = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangePreset(preset.id)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isAct
                        ? 'bg-[#E9DFC8] text-[#060911]'
                        : 'bg-[#0F1729] text-slate-300 hover:bg-[#16223A] hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="3D spatial layers"
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                onClick={onToggleCelestialSky}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showCelestialSky
                    ? 'border-[#89D6E6]/70 bg-[#0F202E] text-[#CFF0F7]'
                    : 'border-[#1E2C45] bg-[#0B111E] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Milky Way & Sky</span>
              </button>

              <button
                type="button"
                onClick={onToggleSightlines}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showSightlines
                    ? 'border-[#67B7C9]/70 bg-[#0E1E2C] text-[#BEE8F2]'
                    : 'border-[#1E2C45] bg-[#0B111E] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Light Beams</span>
              </button>

              <button
                type="button"
                onClick={onTogglePlanets}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showPlanets
                    ? 'border-[#E29D54]/70 bg-[#1B1715] text-[#F3D8B6]'
                    : 'border-[#1E2C45] bg-[#0B111E] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Orbit className="h-3.5 w-3.5" />
                <span>Planetary Mirrors</span>
              </button>

              <button
                type="button"
                onClick={onToggleTrajectoryArc}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showTrajectoryArc
                    ? 'border-[#E29D54]/70 bg-[#1B1715] text-[#F3D8B6]'
                    : 'border-[#1E2C45] bg-[#0B111E] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Conduit & Iluru</span>
              </button>

              <button
                type="button"
                onClick={onToggleRedRain}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  redRainActive
                    ? 'border-[#D96B43]/80 bg-[#241310] text-[#F4B8A2]'
                    : 'border-[#1E2C45] bg-[#0B111E] text-slate-400 hover:text-slate-200'
                }`}
              >
                <CloudRain className="h-3.5 w-3.5" />
                <span>Red Rain</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
