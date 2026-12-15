import { useMemo } from 'react';
import * as THREE from 'three';
import { BOTTLE_DIMS } from './bottleDimensions';

/**
 * Generates smooth LatheGeometry points for the outer PET bottle body & neck.
 * Includes the indented PET base, two lower structural grooves, cylindrical label zone,
 * shoulder groove, rounded dome shoulder, neck, and support flange.
 */
function createBottleProfile(): THREE.Vector2[] {
  const raw: [number, number][] = [
    // Indented PET base / punt
    [0.0, 0.048],
    [0.10, 0.042],
    [0.19, 0.018],
    [0.24, 0.0],
    [0.31, 0.014],
    [0.39, 0.048],
    [0.455, 0.092],
    [0.484, 0.145],
    [0.497, 0.205],

    // Lower heel & two structural grooves
    [0.499, 0.228],
    [0.487, 0.245],
    [0.499, 0.264],
    [0.499, 0.302],
    [0.481, 0.321],
    [0.499, 0.342],
    [0.501, 0.365],

    // Main cylindrical label zone (smooth & straight)
    [0.501, 0.75],
    [0.501, 1.15],
    [0.501, 1.55],
    [0.501, 1.868],

    // Shoulder structural groove
    [0.499, 1.905],
    [0.478, 1.943],
    [0.498, 1.982],
    [0.500, 2.020],

    // Rounded dome shoulder
    [0.495, 2.094],
    [0.478, 2.168],
    [0.450, 2.238],
    [0.412, 2.304],
    [0.364, 2.365],
    [0.308, 2.418],
    [0.246, 2.464],
    [0.196, 2.496],
    [0.183, 2.515],

    // Neck & prominent support flange
    [0.183, 2.565],
    [0.224, 2.578],
    [0.224, 2.592],
    [0.184, 2.602],
    [0.182, 2.748],
    [0.170, 2.756],
    [0.156, 2.750],
    [0.156, 2.680],
  ];

  const curve = new THREE.SplineCurve(raw.map(([x, y]) => new THREE.Vector2(x, y)));
  return curve.getPoints(160);
}

/**
 * Generates the internal water volume profile with a concave top meniscus.
 */
function createWaterProfile(): THREE.Vector2[] {
  const inset = BOTTLE_DIMS.wallThickness;
  const raw: [number, number][] = [
    [0.0, 0.062],
    [0.14, 0.052],
    [0.25, 0.025],
    [0.36, 0.055],
    [0.44, 0.105],
    [0.483, 0.205],
    [0.485, 0.365],
    [0.485, 1.15],
    [0.485, 1.868],
    [0.484, 2.020],
    [0.476, 2.100],
    [0.456, 2.180],
    [0.422, 2.255],
    [0.402, 2.290], // Slight meniscus climb at wall
    [0.380, 2.283],
    [0.200, 2.282],
    [0.0, 2.282],
  ];

  // Keep slight inset from inner PET wall
  const pts = raw.map(([x, y]) => new THREE.Vector2(Math.max(0, x > 0.01 ? x - inset * 0.15 : 0), y));
  const curve = new THREE.SplineCurve(pts);
  return curve.getPoints(96);
}

/**
 * Generates subtle helical neck threads visible when the cap is unscrewed.
 */
function createNeckThreadGeometry(): THREE.TubeGeometry {
  const points: THREE.Vector3[] = [];
  const turns = 2.1;
  const steps = 64;
  const r = 0.184;
  const yStart = 2.635;
  const yEnd = 2.725;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    const y = yStart + t * (yEnd - yStart);
    points.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }

  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, 64, 0.007, 6, false);
}

export function BottleBody() {
  const { bodyGeo, waterGeo, threadGeo } = useMemo(() => {
    const bodyProfile = createBottleProfile();
    const bGeo = new THREE.LatheGeometry(bodyProfile, 90);

    // Sculpt subtle 5-lobe petaloid PET base feet below y = 0.16 without altering upper geometry
    const pos = bGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (y < 0.16) {
        const r = Math.hypot(x, z);
        if (r > 0.08) {
          const theta = Math.atan2(z, x);
          const blend = Math.sin(((0.16 - y) / 0.16) * Math.PI); // 0 at y=0.16, peak at heel
          const lobe = Math.cos(5 * theta);
          // Push feet slightly down/out and valleys slightly inward
          const radialDelta = lobe * 0.016 * blend;
          const yDelta = -Math.max(0, lobe) * 0.010 * blend;
          const scale = (r + radialDelta) / r;
          pos.setXYZ(i, x * scale, Math.max(0, y + yDelta), z * scale);
        }
      }
    }
    bGeo.computeVertexNormals();

    const waterProfile = createWaterProfile();
    const wGeo = new THREE.LatheGeometry(waterProfile, 64);
    wGeo.computeVertexNormals();

    const tGeo = createNeckThreadGeometry();

    return { bodyGeo: bGeo, waterGeo: wGeo, threadGeo: tGeo };
  }, []);

  return (
    <group name="bottle-body-group">
      {/* Clear Transparent PET Plastic Body & Neck */}
      <mesh name="pet-bottle-body" geometry={bodyGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#ffffff"
          transmission={0.96}
          opacity={1}
          transparent
          ior={1.49}
          thickness={0.065}
          roughness={0.038}
          metalness={0.0}
          reflectivity={0.65}
          clearcoat={1.0}
          clearcoatRoughness={0.03}
          iridescence={0.06}
          iridescenceIOR={1.3}
          specularIntensity={1.0}
          specularColor="#ffffff"
          attenuationColor="#f2f9ff"
          attenuationDistance={18.0}
          envMapIntensity={1.25}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* Neck Helical Screw Threads (visible when cap unscrews) */}
      <mesh name="pet-neck-threads" geometry={threadGeo}>
        <meshPhysicalMaterial
          color="#f4faff"
          transparent
          opacity={0.44}
          ior={1.49}
          roughness={0.07}
          clearcoat={0.95}
          envMapIntensity={1.15}
          depthWrite={false}
        />
      </mesh>

      {/* Internal Purified Water Volume */}
      <mesh name="water-volume" geometry={waterGeo}>
        <meshPhysicalMaterial
          color="#dff3ff"
          transparent
          opacity={0.11}
          ior={1.333}
          roughness={0.015}
          metalness={0.0}
          reflectivity={0.85}
          clearcoat={0.95}
          clearcoatRoughness={0.02}
          envMapIntensity={1.2}
          depthWrite={false}
        />
      </mesh>

      {/* Water Meniscus Rim at Fill Line (primary + fine upper catchlight) */}
      <mesh position={[0, BOTTLE_DIMS.waterTopY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.398, 0.0052, 12, 64]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.58}
          roughness={0.03}
          clearcoat={1.0}
          envMapIntensity={1.4}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, BOTTLE_DIMS.waterTopY + 0.0045, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.399, 0.0022, 8, 64]} />
        <meshPhysicalMaterial
          color="#e6f6ff"
          transparent
          opacity={0.42}
          roughness={0.02}
          clearcoat={1.0}
          envMapIntensity={1.5}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
