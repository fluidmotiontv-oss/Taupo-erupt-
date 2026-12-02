import * as THREE from 'three';

export function createVolumetricBeamMaterial(
  colorHex: string | number,
  opacity = 0.28
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTime: { value: 0 },
      uOpacity: { value: opacity },
      uPulseSpeed: { value: 1.4 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uPulseSpeed;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(abs(dot(vNormal, viewDir)), 1.55);
        float endFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
        float shimmer = 0.78 + 0.22 * sin(vUv.y * 14.0 - uTime * uPulseSpeed);
        float alpha = fresnel * endFade * shimmer * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

export interface BeamSegmentResult {
  group: THREE.Group;
  materials: THREE.ShaderMaterial[];
}

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _quat = new THREE.Quaternion();

export function createOrientedVolumetricBeam(
  start: THREE.Vector3,
  end: THREE.Vector3,
  topRadius: number,
  bottomRadius: number,
  colorHex: string | number,
  opacity: number
): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  _dir.subVectors(end, start);
  const length = _dir.length();
  _dir.normalize();

  const geo = new THREE.CylinderGeometry(
    topRadius,
    bottomRadius,
    length,
    18,
    1,
    true
  );
  const mat = createVolumetricBeamMaterial(colorHex, opacity);
  const mesh = new THREE.Mesh(geo, mat);

  _mid.addVectors(start, end).multiplyScalar(0.5);
  mesh.position.copy(_mid);
  _quat.setFromUnitVectors(_up, _dir);
  mesh.quaternion.copy(_quat);

  return { mesh, material: mat };
}

export function createThinRayLine(
  start: THREE.Vector3,
  end: THREE.Vector3,
  colorHex: string | number,
  opacity = 0.42
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Line(geo, mat);
}
