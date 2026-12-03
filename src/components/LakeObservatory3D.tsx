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
  Mountain,
} from 'lucide-react';
import {
  MAUNGA_STAR_NODES,
  PLANETARY_REFLECTIONS,
  CELESTIAL_FEATURES,
  NORTH_ISLAND_UPLIFT_SYNTHESIS,
  MaungaStarNode,
  PlanetaryReflection,
  CelestialFeature,
} from '../data/observatoryData';
import { NarrationStatus } from '../utils/audioEngine';
import {
  geoToWorld,
  NORTH_ISLAND_COAST,
  LAKE_TAUPO_RING,
  SOUTH_ISLAND_COAST,
  AUSTRALIA_COAST,
  TASMANIA_COAST,
  NORTH_ISLAND_MOUNTAINS,
  buildGeoPolygonMesh,
} from '../three/geoMapData';
import {
  createVolcanicConeGroup,
  createCalderaConduitGroup,
  createIluruTrajectoryGroup,
  createNorthIslandMountainGroup,
  createAucklandVolcanicFieldGroup,
  createThermalCoastalSitesGroup,
  createRadialGlowTexture,
  createWaterNormalTexture,
  createScintillatingStarMaterial,
  VolcanicConeParts,
  NorthIslandMountainRig,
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
    position: [0.6, 3.6, 11.4],
    target: [-1.0, 1.4, 0.4],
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
    position: [20.0, 31.0, 26.0],
    target: [-2.5, 1.0, -5.5],
  },
  {
    id: 'celestial',
    label: 'NZ Sky & Tautoru',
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
  narrationStatus: NarrationStatus;
  narrationProgress: number;
  upliftActive: boolean;
  onToggleUplift: () => void;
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
  narrationStatus,
  narrationProgress,
  upliftActive,
  onToggleUplift,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [upliftHud, setUpliftHud] = useState<{
    stageNum: string;
    label: string;
    percent: number;
  } | null>(null);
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
    narrationStatus,
    narrationProgress,
    upliftActive,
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
    narrationStatus,
    narrationProgress,
    upliftActive,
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
    if (!upliftActive) {
      setUpliftHud(null);
    }
  }, [upliftActive]);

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
          : selected.item.id === 'tautoru-orions-belt'
            ? -11.5
            : -10.0;
      const rz =
        selected.item.id === 'southern-cross-te-punga'
          ? 21.0
          : selected.item.id === 'tautoru-orions-belt'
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

    const northIslandCrustGroup = new THREE.Group();
    landGroup.add(northIslandCrustGroup);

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
    northIslandCrustGroup.add(nzNorthMesh);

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
    northIslandCrustGroup.add(
      createCoastOutlineLoop(NORTH_ISLAND_COAST, 0.25, 0x67b7c9, 0.55)
    );
    northIslandCrustGroup.add(
      createCoastOutlineLoop(LAKE_TAUPO_RING, 0.25, 0xe9dfc8, 0.65)
    );
    landGroup.add(createCoastOutlineLoop(SOUTH_ISLAND_COAST, 0.25, 0x67b7c9, 0.45));
    landGroup.add(createCoastOutlineLoop(AUSTRALIA_COAST, 0.29, 0xd96b43, 0.55));
    landGroup.add(createCoastOutlineLoop(TASMANIA_COAST, 0.27, 0xd96b43, 0.45));

    // 3. Multi-Layer Parallax Starfield & Cosmic Nebula Backdrop
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const starPalette = [
      new THREE.Color(0xf7f2e6),
      new THREE.Color(0x9dd8ea),
      new THREE.Color(0xe6c99b),
      new THREE.Color(0xc7d9f8),
      new THREE.Color(0xdfe6f2),
    ];

    // Layer 3 (Farthest Infinity Shell): 540 crisp distant stars at r = 390..540 with GPU scintillation
    const deepSkyParallaxGroup = new THREE.Group();
    const deepStarCount = 540;
    const deepStarGeo = new THREE.SphereGeometry(0.25, 6, 6);
    const deepStarMat = createScintillatingStarMaterial(0xffffff, 0.95, 0.44, 0.18);
    const deepStars = new THREE.InstancedMesh(
      deepStarGeo,
      deepStarMat,
      deepStarCount
    );
    deepStars.frustumCulled = false;

    const deepColors = new Float32Array(deepStarCount * 3);
    const deepTwinkle = new Float32Array(deepStarCount * 2);

    for (let i = 0; i < deepStarCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = rand() * Math.PI * 0.54;
      const r = 390 + rand() * 150;
      _dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) + 8,
        r * Math.sin(phi) * Math.sin(theta)
      );
      _dummy.scale.setScalar(0.55 + rand() * 1.45);
      _dummy.updateMatrix();
      deepStars.setMatrixAt(i, _dummy.matrix);

      const col = starPalette[i % starPalette.length];
      deepColors[i * 3] = col.r;
      deepColors[i * 3 + 1] = col.g;
      deepColors[i * 3 + 2] = col.b;
      deepTwinkle[i * 2] = rand() * Math.PI * 2;
      deepTwinkle[i * 2 + 1] = 0.65 + rand() * 2.15;
    }
    deepStarGeo.setAttribute(
      'aStarColor',
      new THREE.InstancedBufferAttribute(deepColors, 3)
    );
    deepStarGeo.setAttribute(
      'aTwinkle',
      new THREE.InstancedBufferAttribute(deepTwinkle, 2)
    );
    deepStars.instanceMatrix.needsUpdate = true;
    deepStars.computeBoundingSphere();
    deepSkyParallaxGroup.add(deepStars);
    scene.add(deepSkyParallaxGroup);

    // Layer 2 (Mid-Depth Celestial Shell): 280 brighter parallax stars + 18 faint nebula wisps at r = 165..265
    const midSkyParallaxGroup = new THREE.Group();
    const midStarCount = 280;
    const midStarGeo = new THREE.SphereGeometry(0.23, 6, 6);
    const midStarMat = createScintillatingStarMaterial(0xffffff, 0.92, 0.38, 0.15);
    const midStars = new THREE.InstancedMesh(
      midStarGeo,
      midStarMat,
      midStarCount
    );
    midStars.frustumCulled = false;

    const midColors = new Float32Array(midStarCount * 3);
    const midTwinkle = new Float32Array(midStarCount * 2);

    for (let i = 0; i < midStarCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = 0.04 + rand() * Math.PI * 0.48;
      const r = 165 + rand() * 100;
      _dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) + 10,
        r * Math.sin(phi) * Math.sin(theta)
      );
      _dummy.scale.setScalar(0.5 + rand() * 1.35);
      _dummy.updateMatrix();
      midStars.setMatrixAt(i, _dummy.matrix);

      const col = starPalette[Math.floor(rand() * starPalette.length)];
      midColors[i * 3] = col.r;
      midColors[i * 3 + 1] = col.g;
      midColors[i * 3 + 2] = col.b;
      midTwinkle[i * 2] = rand() * Math.PI * 2;
      midTwinkle[i * 2 + 1] = 0.8 + rand() * 1.9;
    }
    midStarGeo.setAttribute(
      'aStarColor',
      new THREE.InstancedBufferAttribute(midColors, 3)
    );
    midStarGeo.setAttribute(
      'aTwinkle',
      new THREE.InstancedBufferAttribute(midTwinkle, 2)
    );
    midStars.instanceMatrix.needsUpdate = true;
    midStars.computeBoundingSphere();
    midSkyParallaxGroup.add(midStars);

    for (let i = 0; i < 18; i++) {
      const theta = (i / 18) * Math.PI * 2 + rand() * 0.25;
      const phi = 0.16 + rand() * 0.34;
      const r = 190 + rand() * 65;
      const wispMat = new THREE.SpriteMaterial({
        map: starGlowTex,
        color: i % 3 === 0 ? 0xe6c99b : 0x67b7c9,
        transparent: true,
        opacity: 0.075 + rand() * 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      const wisp = new THREE.Sprite(wispMat);
      wisp.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) + 14,
        r * Math.sin(phi) * Math.sin(theta)
      );
      wisp.scale.setScalar(26 + rand() * 24);
      midSkyParallaxGroup.add(wisp);
    }
    scene.add(midSkyParallaxGroup);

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
    const beamShaderMaterials: THREE.ShaderMaterial[] = [deepStarMat, midStarMat];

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
      northIslandCrustGroup.add(upright.group);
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

    // 5a. Wider North Island Mountains, 70 Auckland Volcanic Cones & Coastal Hot Water Beaches
    const niMountainRigs: {
      rig: NorthIslandMountainRig;
      isOffshore: boolean;
      orderRatio: number;
    }[] = [];

    NORTH_ISLAND_MOUNTAINS.forEach((spec, idx) => {
      const rig = createNorthIslandMountainGroup(spec, 0.22);
      if (spec.isOffshoreIsland) {
        worldGroup.add(rig.group);
      } else {
        northIslandCrustGroup.add(rig.group);
      }
      clickableMeshes.push(rig.hitTarget);
      niMountainRigs.push({
        rig,
        isOffshore: Boolean(spec.isOffshoreIsland),
        orderRatio: idx / Math.max(1, NORTH_ISLAND_MOUNTAINS.length - 1),
      });
    });

    const aucklandFieldRig = createAucklandVolcanicFieldGroup(0.22);
    northIslandCrustGroup.add(aucklandFieldRig.group);
    clickableMeshes.push(aucklandFieldRig.hitTarget);

    const thermalSitesRig = createThermalCoastalSitesGroup(0.22);
    northIslandCrustGroup.add(thermalSitesRig.group);
    clickableMeshes.push(...thermalSitesRig.hitTargets);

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

    // 5b. Combined Overhead Milky Way, Southern Cross (Te Punga) & Tautoru (The Pot / Orion's Belt)
    const matarikiNode = MAUNGA_STAR_NODES[3];
    const matarikiXZ = geoToWorld(matarikiNode.lat, matarikiNode.lon);
    const matarikiCenter = new THREE.Vector3(
      matarikiXZ.x,
      8.5 + (1 - matarikiNode.starYRatio) * 5.0,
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

    const getHitTarget = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length === 0) return null;
      const data = hits[0].object.userData as {
        kind?: 'maunga' | 'planet' | 'celestial' | 'ni-landmark';
        id?: string;
        title?: string;
        detail?: string;
        worldX?: number;
        worldZ?: number;
      };
      if (!data.kind || !data.id) return null;

      if (data.kind === 'ni-landmark') {
        return {
          kind: 'ni-landmark' as const,
          title: data.title ?? 'North Island Mountain',
          detail: data.detail ?? '',
          worldX: data.worldX ?? 0,
          worldZ: data.worldZ ?? 0,
        };
      }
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

      const hit = getHitTarget(e.clientX, e.clientY);
      if (hit && hit.kind === 'ni-landmark') {
        spawnRippleAt(hit.worldX, hit.worldZ, 0xe29d54, 3.6);
        setHoveredInfo({ title: hit.title, detail: hit.detail });
      } else if (hit) {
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

      const hit = getHitTarget(e.clientX, e.clientY);
      if (hit) {
        renderer.domElement.style.cursor = 'pointer';
        if (hit.kind === 'ni-landmark') {
          setHoveredInfo({
            title: hit.title,
            detail: hit.detail,
          });
        } else if (hit.kind === 'maunga') {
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
    let wasUpliftOn = false;
    let upliftPhase = 0;
    let standaloneSweep = 0;
    let lastHudStage = '';
    let lastHudPct = -1;

    // Precompute key coastal surge positions (zero per-frame allocation)
    const eastCapeWorld = geoToWorld(-37.68, 178.55);
    const hawkesBayWorld = geoToWorld(-39.49, 176.92);
    const taranakiCoastWorld = geoToWorld(-39.28, 173.74);
    const rangitotoWorld = geoToWorld(-36.787, 174.86);
    const whakaariWorld = geoToWorld(-37.521, 177.184);

    let firedEastSurge = false;
    let firedWestSurge = false;
    let firedAucklandBurst = false;
    let firedThermal0 = false;
    let firedThermal1 = false;
    let firedThermal2 = false;

    const resetUpliftMilestones = () => {
      firedEastSurge = false;
      firedWestSurge = false;
      firedAucklandBurst = false;
      firedThermal0 = false;
      firedThermal1 = false;
      firedThermal2 = false;
    };

    // Continuous orbital parallax state (no atan2 wraparound jumps across +/-PI)
    const initOrbitDx = initialPreset.position[0] - initialPreset.target[0];
    const initOrbitDz = initialPreset.position[2] - initialPreset.target[2];
    const initOrbitLen = Math.hypot(initOrbitDx, initOrbitDz) || 1;
    let prevOrbitDirX = initOrbitDx / initOrbitLen;
    let prevOrbitDirZ = initOrbitDz / initOrbitLen;
    let continuousOrbitAzimuth = 0;
    let parallaxPitch = 0;
    let mwParallaxX = 0;
    let mwParallaxY = 0;
    let mwParallaxZ = 0;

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
        narrationStatus: narStatus,
        narrationProgress: narProgress,
        upliftActive: upliftOn,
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

      // Multi-layer Celestial Parallax Scrolling on Orbit & Pan (zero allocations)
      _vec3A.subVectors(camera.position, controls.target);
      const horizLen = Math.hypot(_vec3A.x, _vec3A.z);
      if (horizLen > 0.05) {
        const curDirX = _vec3A.x / horizLen;
        const curDirZ = _vec3A.z / horizLen;
        const cross = prevOrbitDirX * curDirZ - prevOrbitDirZ * curDirX;
        const dot = THREE.MathUtils.clamp(
          prevOrbitDirX * curDirX + prevOrbitDirZ * curDirZ,
          -1,
          1
        );
        continuousOrbitAzimuth -= Math.atan2(cross, dot);
        prevOrbitDirX = curDirX;
        prevOrbitDirZ = curDirZ;
      }

      const orbitDist = Math.max(8, _vec3A.length());
      const targetPitch = THREE.MathUtils.clamp(_vec3A.y / orbitDist, -1, 1);
      parallaxPitch = THREE.MathUtils.damp(parallaxPitch, targetPitch, 5.0, dt);

      // Layer 3 (Deep Infinity Stars): 0.88x camera follow + 0.42x azimuthal lag
      deepSkyParallaxGroup.position.set(
        camera.position.x * 0.88,
        Math.max(0, camera.position.y * 0.42),
        camera.position.z * 0.88
      );
      deepSkyParallaxGroup.rotation.y = continuousOrbitAzimuth * 0.42;
      deepSkyParallaxGroup.rotation.x = parallaxPitch * 0.05;

      // Layer 2 (Mid-Depth Stars & Nebula Wisps): 0.52x camera follow + 0.22x azimuthal lag
      midSkyParallaxGroup.position.set(
        camera.position.x * 0.52,
        Math.max(0, camera.position.y * 0.24),
        camera.position.z * 0.52
      );
      midSkyParallaxGroup.rotation.y = continuousOrbitAzimuth * 0.22;
      midSkyParallaxGroup.rotation.x = parallaxPitch * 0.09;

      // Layer 1 (Milky Way Galactic River & Mirror): subtle bounded parallax behind NZ constellations
      const goalMwX = THREE.MathUtils.clamp(_vec3A.x * 0.14, -7.5, 7.5);
      const goalMwZ = THREE.MathUtils.clamp(_vec3A.z * 0.14, -7.5, 7.5);
      const goalMwY = THREE.MathUtils.clamp((_vec3A.y - 10) * 0.07, -1.8, 2.4);
      mwParallaxX = THREE.MathUtils.damp(mwParallaxX, goalMwX, 5.5, dt);
      mwParallaxY = THREE.MathUtils.damp(mwParallaxY, goalMwY, 5.5, dt);
      mwParallaxZ = THREE.MathUtils.damp(mwParallaxZ, goalMwZ, 5.5, dt);
      celestialSkyRig.milkyWayParallaxGroup.position.set(
        mwParallaxX,
        mwParallaxY,
        mwParallaxZ
      );
      celestialSkyRig.milkyWayMirrorParallaxGroup.position.set(
        mwParallaxX,
        -mwParallaxY,
        mwParallaxZ
      );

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

      // North Island 4-Stage Seafloor Crustal Uplift, 70 Auckland Cones & Thermal Coast Choreography
      if (upliftOn) {
        if (!wasUpliftOn) {
          wasUpliftOn = true;
          upliftPhase = 0;
          standaloneSweep = 0;
          lastHudStage = '';
          lastHudPct = -1;
          resetUpliftMilestones();
        }

        const syncedToAudio = speakId === NORTH_ISLAND_UPLIFT_SYNTHESIS.id;
        if (syncedToAudio) {
          if (narStatus === 'loading') {
            upliftPhase = THREE.MathUtils.damp(upliftPhase, 0.06, 5.0, dt);
          } else if (narStatus === 'playing') {
            const target = Math.max(0.06, narProgress);
            if (target < upliftPhase - 0.15) {
              resetUpliftMilestones();
            }
            upliftPhase = THREE.MathUtils.damp(upliftPhase, target, 4.5, dt);
          } else if (narStatus === 'paused') {
            // Hold current stage frozen while narration is paused
          } else if (narStatus === 'idle' && narProgress >= 0.96) {
            upliftPhase = THREE.MathUtils.damp(upliftPhase, 1.0, 4.0, dt);
          } else {
            // Audio error or interrupted: continue smoothly on timed sweep
            standaloneSweep += dt / 22;
            if (standaloneSweep >= 1) {
              standaloneSweep = 0;
              resetUpliftMilestones();
            }
            upliftPhase = standaloneSweep;
          }
        } else {
          standaloneSweep += dt / 22;
          if (standaloneSweep >= 1) {
            standaloneSweep = 0;
            resetUpliftMilestones();
          }
          upliftPhase = standaloneSweep;
        }

        // Stage 1 (0.00 - 0.22): Submerged seafloor shelf
        // Stage 2 (0.22 - 0.56): East Cape crustal uplift & primary Maunga emergence
        // Stage 3 (0.56 - 0.80): 70 Auckland volcanic cones & offshore/central volcanic arc
        // Stage 4 (0.80 - 1.00): Geothermal veins & coastal hot water sites (Parakai, Hot Water Beach, Cathedral Cove)
        const stage2T = THREE.MathUtils.clamp((upliftPhase - 0.22) / 0.26, 0, 1);
        const crustEase = 1 - Math.pow(1 - stage2T, 3);
        northIslandCrustGroup.position.y = -1.65 * (1 - crustEase);
        // Subtle East Cape uplift surge tilt leading the tectonic rise (+x, -z)
        const surgeArc = Math.sin(stage2T * Math.PI);
        northIslandCrustGroup.rotation.z = surgeArc * 0.036;
        northIslandCrustGroup.rotation.x = surgeArc * 0.018;

        // Subtle underwater mineral glow while crust rests beneath or breaks the surface
        if (upliftPhase < 0.56) {
          nzLandMat.emissive.setHex(0x0b293b);
          nzLandMat.emissiveIntensity =
            upliftPhase < 0.22
              ? 0.32 + Math.sin(elapsed * 2.2) * 0.1
              : 0.35 * (1 - stage2T);
        } else {
          nzLandMat.emissive.setHex(0x000000);
          nzLandMat.emissiveIntensity = 0;
        }

        // Stage 2 coastal surge ripples
        if (upliftPhase >= 0.30 && !firedEastSurge) {
          firedEastSurge = true;
          spawnRippleAt(eastCapeWorld.x, eastCapeWorld.z, 0x89d6e6, 7.5);
          spawnRippleAt(hawkesBayWorld.x, hawkesBayWorld.z, 0x67b7c9, 6.2);
        }
        if (upliftPhase >= 0.40 && !firedWestSurge) {
          firedWestSurge = true;
          spawnRippleAt(taranakiCoastWorld.x, taranakiCoastWorld.z, 0xe9dfc8, 5.4);
        }

        // Central 9 Matariki Maunga emerge sequentially after crust rises (0.34 -> 0.56)
        let mIdx = 0;
        maungaConesMap.forEach((entry) => {
          const delay = 0.33 + mIdx * 0.016;
          const localT = THREE.MathUtils.clamp(
            (upliftPhase - delay) / 0.14,
            0,
            1
          );
          const pop =
            localT <= 0
              ? 0.02
              : 1 - Math.pow(1 - localT, 3) * Math.cos(localT * Math.PI * 0.5);
          entry.upright.group.scale.y = Math.max(0.02, pop);
          mIdx++;
        });

        // North Island peaks (mainland axial/shield peaks in Stage 2; volcanic arc & offshore islands in Stage 3)
        niMountainRigs.forEach((item) => {
          if (item.isOffshore) {
            const islandRise = THREE.MathUtils.clamp(
              (upliftPhase - 0.54) / 0.16,
              0,
              1
            );
            const islandEase = 1 - Math.pow(1 - islandRise, 3);
            item.rig.group.position.y =
              -1.15 * (1 - islandEase) + item.rig.baseElevation * islandEase;
            const popT = THREE.MathUtils.clamp(
              (upliftPhase - 0.58 - item.orderRatio * 0.08) / 0.14,
              0,
              1
            );
            item.rig.group.scale.y =
              popT <= 0 ? 0.02 : 1 - Math.pow(1 - popT, 3);
          } else {
            const startPhase = item.rig.isVolcanicActive
              ? 0.56 + item.orderRatio * 0.1
              : 0.34 + item.orderRatio * 0.14;
            const localT = THREE.MathUtils.clamp(
              (upliftPhase - startPhase) / 0.14,
              0,
              1
            );
            item.rig.group.scale.y =
              localT <= 0 ? 0.02 : 1 - Math.pow(1 - localT, 3);
          }
        });

        // Stage 3 (0.56 - 0.80): 70 Auckland Volcanic Cones pop up with magma flare
        aucklandFieldRig.baseTransforms.forEach((bt, idx) => {
          const delay = 0.56 + (idx / 70) * 0.18;
          const localT = THREE.MathUtils.clamp(
            (upliftPhase - delay) / 0.09,
            0,
            1
          );
          const pop = localT <= 0 ? 0.02 : 1 - Math.pow(1 - localT, 3);
          _dummy.position.set(bt.x, 0.22, bt.z);
          _dummy.rotation.set(0, bt.rotY, 0);
          _dummy.scale.set(
            bt.scale,
            bt.scale * Math.max(0.02, pop),
            bt.scale
          );
          _dummy.updateMatrix();
          aucklandFieldRig.conesInstanced.setMatrixAt(idx, _dummy.matrix);
        });
        aucklandFieldRig.conesInstanced.instanceMatrix.needsUpdate = true;

        const aucklandMat = aucklandFieldRig.conesInstanced
          .material as THREE.MeshStandardMaterial;
        if (upliftPhase >= 0.55 && upliftPhase <= 0.82) {
          const flare = Math.sin(
            THREE.MathUtils.clamp((upliftPhase - 0.55) / 0.27, 0, 1) * Math.PI
          );
          aucklandMat.emissiveIntensity = 0.45 + flare * 1.45;
        } else {
          aucklandMat.emissiveIntensity = 0.45;
        }

        if (upliftPhase >= 0.62 && !firedAucklandBurst) {
          firedAucklandBurst = true;
          spawnRippleAt(rangitotoWorld.x, rangitotoWorld.z, 0xd96b43, 5.2);
          spawnRippleAt(whakaariWorld.x, whakaariWorld.z, 0xff7b3b, 4.6);
        }

        // Stage 4 (0.80 - 1.00): Subterranean thermal veins & coastal hot springs awaken
        const stage4T = THREE.MathUtils.clamp((upliftPhase - 0.8) / 0.18, 0, 1);
        thermalSitesRig.veinMat.opacity =
          upliftPhase < 0.78
            ? 0.06
            : 0.48 + Math.sin(stage4T * Math.PI) * 0.47;

        thermalSitesRig.sites.forEach((site, sIdx) => {
          const localT = THREE.MathUtils.clamp(
            (upliftPhase - (0.8 + sIdx * 0.045)) / 0.1,
            0,
            1
          );
          const s = localT <= 0 ? 0.02 : 1 - Math.pow(1 - localT, 3);
          site.pool.scale.setScalar(s);
          site.ring.scale.setScalar(
            s * (1 + Math.sin(elapsed * 3.0 + sIdx) * 0.08 * localT)
          );
        });

        if (upliftPhase >= 0.82 && !firedThermal0 && thermalSitesRig.sites[0]) {
          firedThermal0 = true;
          const st = thermalSitesRig.sites[0];
          spawnRippleAt(st.worldX, st.worldZ, st.color, 4.2);
        }
        if (upliftPhase >= 0.87 && !firedThermal1 && thermalSitesRig.sites[1]) {
          firedThermal1 = true;
          const st = thermalSitesRig.sites[1];
          spawnRippleAt(st.worldX, st.worldZ, st.color, 4.6);
        }
        if (upliftPhase >= 0.92 && !firedThermal2 && thermalSitesRig.sites[2]) {
          firedThermal2 = true;
          const st = thermalSitesRig.sites[2];
          spawnRippleAt(st.worldX, st.worldZ, st.color, 4.6);
        }

        // Update HUD state only when stage label or integer % changes meaningfully
        const stageNum =
          upliftPhase < 0.22
            ? '01/04'
            : upliftPhase < 0.56
              ? '02/04'
              : upliftPhase < 0.8
                ? '03/04'
                : '04/04';
        const stageLabel =
          upliftPhase < 0.22
            ? 'Submerged Seafloor Shelf'
            : upliftPhase < 0.56
              ? 'East Cape Crustal Uplift'
              : upliftPhase < 0.8
                ? '70 Auckland Cones & Volcanic Arc'
                : 'Thermal Veins & Hot Water Beaches';
        const pct = Math.round(upliftPhase * 100);
        if (stageNum !== lastHudStage || Math.abs(pct - lastHudPct) >= 2) {
          lastHudStage = stageNum;
          lastHudPct = pct;
          setUpliftHud({ stageNum, label: stageLabel, percent: pct });
        }
      } else if (wasUpliftOn) {
        wasUpliftOn = false;
        upliftPhase = 0;
        standaloneSweep = 0;
        resetUpliftMilestones();
        northIslandCrustGroup.position.y = 0;
        northIslandCrustGroup.rotation.set(0, 0, 0);
        nzLandMat.emissive.setHex(0x000000);
        nzLandMat.emissiveIntensity = 0;
        maungaConesMap.forEach((entry) => {
          entry.upright.group.scale.y = 1;
        });
        niMountainRigs.forEach((item) => {
          item.rig.group.position.y = item.rig.baseElevation;
          item.rig.group.scale.y = 1;
        });
        aucklandFieldRig.baseTransforms.forEach((bt, idx) => {
          _dummy.position.set(bt.x, 0.22, bt.z);
          _dummy.rotation.set(0, bt.rotY, 0);
          _dummy.scale.set(bt.scale, bt.scale, bt.scale);
          _dummy.updateMatrix();
          aucklandFieldRig.conesInstanced.setMatrixAt(idx, _dummy.matrix);
        });
        aucklandFieldRig.conesInstanced.instanceMatrix.needsUpdate = true;
        (
          aucklandFieldRig.conesInstanced
            .material as THREE.MeshStandardMaterial
        ).emissiveIntensity = 0.45;
        thermalSitesRig.veinMat.opacity = 0.48;
        thermalSitesRig.sites.forEach((site) => {
          site.pool.scale.setScalar(1);
          site.ring.scale.setScalar(1);
        });
      }

      if (skyVis) {
        for (let i = 0; i < celestialSkyRig.twinkleSprites.length; i++) {
          const ts = celestialSkyRig.twinkleSprites[i];
          const wave =
            0.6 * Math.sin(elapsed * ts.speed + ts.phase) +
            0.4 * Math.cos(elapsed * ts.speed * 2.13 + ts.phase * 1.7);
          ts.sprite.scale.setScalar(ts.baseScale * (1 + wave * 0.09));
          (ts.sprite.material as THREE.SpriteMaterial).opacity =
            THREE.MathUtils.clamp(ts.baseOpacity + wave * 0.14, 0.2, 1.0);
        }
      }

      let mStarIdx = 0;
      maungaConesMap.forEach((entry, id) => {
        const isSel = sel.kind === 'maunga' && sel.item.id === id;
        const isSpeakingThis = speaking && speakId === id;
        const ringMat = entry.upright.beaconRing
          .material as THREE.MeshBasicMaterial;
        ringMat.opacity = isSel ? 0.85 : 0.18;
        ringMat.color.setHex(
          isSpeakingThis ? 0xe29d54 : isSel ? 0xe9dfc8 : 0x67b7c9
        );

        const twinkleWave =
          0.6 * Math.sin(elapsed * (1.25 + mStarIdx * 0.23) + mStarIdx * 1.7) +
          0.4 * Math.cos(elapsed * (2.6 + mStarIdx * 0.31) + mStarIdx * 0.9);
        const baseStarScale = isSel
          ? 1.9 + Math.sin(elapsed * 2.5) * 0.2
          : id === 'matariki-tongariro'
            ? 1.45
            : 0.95;
        const starScale = baseStarScale * (1 + twinkleWave * 0.085);
        entry.starSprite.scale.setScalar(starScale);
        (entry.starSprite.material as THREE.SpriteMaterial).opacity = isSel
          ? 0.98
          : 0.84 + twinkleWave * 0.12;
        entry.mirrorStarSprite.scale.setScalar(starScale * 0.85);
        (entry.mirrorStarSprite.material as THREE.SpriteMaterial).opacity =
          0.7 + twinkleWave * 0.12;
        mStarIdx++;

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
            Milky Way, Te Punga (Crux), Tautoru & Matariki over NZ
          </span>
        </div>

        {upliftActive && upliftHud && (
          <div className="rounded-lg border border-[#4D2E20] bg-[#120D0A]/92 px-3.5 py-2 text-xs min-w-[260px]">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono uppercase tracking-wider text-[#D96B43]">
                Stage {upliftHud.stageNum}
              </span>
              <span className="font-mono tabular-nums text-[#E29D54]">
                {upliftHud.percent}%
              </span>
            </div>
            <div className="mt-0.5 font-medium text-[#F4EFE4]">
              {upliftHud.label}
            </div>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#241610]">
              <div
                className="h-full bg-[#D96B43] transition-[width] duration-150"
                style={{ width: `${upliftHud.percent}%` }}
              />
            </div>
          </div>
        )}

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
                onClick={onToggleUplift}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  upliftActive
                    ? 'border-[#D96B43]/80 bg-[#241310] text-[#F4B8A2]'
                    : 'border-[#1E2C45] bg-[#0B111E] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Mountain className="h-3.5 w-3.5" />
                <span>Seafloor Uplift</span>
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
