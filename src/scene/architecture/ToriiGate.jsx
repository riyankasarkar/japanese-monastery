import { useSanctuaryMaterials } from './useSanctuaryMaterials.js';
import { getTerrainHeight } from '../../utils/terrainMath.js';

// Traditional sacred Japanese torii gate framing the foreground garden approach.
// Rendered in weathered muted vermilion and dark slate roof capping so it harmonizes with twilight indigo.
export default function ToriiGate({ position = [-4.2, 0, 10.6], rotationY = 0.34, castShadow = true }) {
  const m = useSanctuaryMaterials();
  const baseY = getTerrainHeight(position[0], position[2]);

  return (
    <group name="torii-gate" position={[position[0], baseY - 0.15, position[2]]} rotation={[0, rotationY, 0]}>
      {/* Twin granite column bases (nemaki) and pillars (hashira) */}
      {[-1.85, 1.85].map((x) => (
        <group key={`tpillar-${x}`} position={[x, 0, 0]}>
          <mesh position={[0, 0.35, 0]} material={m.graniteDark} castShadow={castShadow}>
            <cylinderGeometry args={[0.25, 0.31, 0.72, 12]} />
          </mesh>
          <mesh position={[0, 2.45, 0]} rotation={[0, 0, x < 0 ? -0.035 : 0.035]} material={m.lacquerRed} castShadow={castShadow}>
            <cylinderGeometry args={[0.175, 0.215, 4.4, 12]} />
          </mesh>
        </group>
      ))}

      {/* Lower tie beam (nuki) */}
      <mesh position={[0, 3.65, 0]} material={m.lacquerRed} castShadow={castShadow}>
        <boxGeometry args={[4.95, 0.24, 0.18]} />
      </mesh>

      {/* Center calligraphy plaque (gakuzuka: 静寂) */}
      <mesh position={[0, 4.12, 0]} material={m.cedarTrim}>
        <boxGeometry args={[0.56, 0.84, 0.16]} />
      </mesh>
      <mesh position={[0, 4.12, 0.09]} material={m.plaqueMaterial}>
        <planeGeometry args={[0.48, 0.72]} />
      </mesh>
      <mesh position={[0, 4.12, -0.09]} rotation={[0, Math.PI, 0]} material={m.plaqueMaterial}>
        <planeGeometry args={[0.48, 0.72]} />
      </mesh>

      {/* Upper crossbeam (shimaki) */}
      <mesh position={[0, 4.52, 0]} material={m.lacquerRed} castShadow={castShadow}>
        <boxGeometry args={[5.45, 0.26, 0.36]} />
      </mesh>

      {/* Curved dark slate top cap (kasagi) with gentle upward ends */}
      <mesh position={[0, 4.76, 0]} material={m.ridgeMaterial} castShadow={castShadow}>
        <boxGeometry args={[5.75, 0.2, 0.52]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`tip-${side}`}
          position={[side * 3.05, 4.86, 0]}
          rotation={[0, 0, side * 0.24]}
          material={m.ridgeMaterial}
          castShadow={castShadow}
        >
          <boxGeometry args={[0.82, 0.2, 0.52]} />
        </mesh>
      ))}
    </group>
  );
}
