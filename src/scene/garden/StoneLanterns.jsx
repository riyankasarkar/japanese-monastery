import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { LANTERN_POSITIONS, LANDMARKS, NIGHT_THEME } from '../../config/sceneConfig.js';
import { getTerrainHeight } from '../../utils/terrainMath.js';
import { useSanctuaryMaterials } from '../architecture/useSanctuaryMaterials.js';

// Multi-part carved granite Japanese stone lanterns (tachidōrō & yukimi-dōrō)
// with gentle warm flickering amber candle cores.
export default function StoneLanterns({ castShadow = true, enableSecondaryLights = true }) {
  const m = useSanctuaryMaterials();
  const flameRefs = useRef([]);

  const lanterns = useMemo(
    () =>
      LANTERN_POSITIONS.map((item) => {
        const groundY = getTerrainHeight(item.x, item.z);
        const y = item.type === 'yukimi' ? Math.max(groundY, LANDMARKS.pondWaterY - 0.18) : groundY;
        return { ...item, y };
      }),
    []
  );

  // Subtle organic candle flicker on the inner lantern glow (zero allocations).
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < lanterns.length; i += 1) {
      const ref = flameRefs.current[i];
      if (!ref) continue;
      const pulse = 0.94 + 0.06 * Math.sin(t * 3.1 + lanterns[i].seed) + 0.03 * Math.cos(t * 5.7 + i);
      ref.scale.setScalar(pulse);
    }
  });

  return (
    <group name="japanese-stone-lanterns">
      {lanterns.map((l, idx) => {
        const isYukimi = l.type === 'yukimi';
        return (
          <group
            key={`lantern-${idx}`}
            position={[l.x, l.y - 0.04, l.z]}
            scale={[l.scale, l.scale, l.scale]}
          >
            {isYukimi ? (
              // Wide-legged snow-viewing lantern (yukimi-dōrō) perched at the pond edge.
              <>
                {[0, 2.09, 4.19].map((ang, li) => (
                  <mesh
                    key={`leg-${li}`}
                    position={[Math.cos(ang) * 0.28, 0.34, Math.sin(ang) * 0.28]}
                    rotation={[Math.sin(ang) * 0.25, 0, -Math.cos(ang) * 0.25]}
                    material={m.graniteDark}
                    castShadow={castShadow}
                  >
                    <cylinderGeometry args={[0.07, 0.09, 0.72, 6]} />
                  </mesh>
                ))}
                {/* Platform */}
                <mesh position={[0, 0.72, 0]} material={m.granite} castShadow={castShadow}>
                  <cylinderGeometry args={[0.36, 0.28, 0.14, 6]} />
                </mesh>
                {/* Glowing firebox */}
                <mesh
                  ref={(el) => {
                    flameRefs.current[idx] = el;
                  }}
                  position={[0, 0.96, 0]}
                  material={m.lanternCore}
                >
                  <cylinderGeometry args={[0.2, 0.2, 0.34, 6]} />
                </mesh>
                {/* Corner firebox stone ribs */}
                {[0, 1.05, 2.09, 3.14, 4.19, 5.24].map((ang, ri) => (
                  <mesh
                    key={`rib-${ri}`}
                    position={[Math.cos(ang) * 0.22, 0.96, Math.sin(ang) * 0.22]}
                    material={m.graniteDark}
                  >
                    <boxGeometry args={[0.055, 0.38, 0.055]} />
                  </mesh>
                ))}
                {/* Wide umbrella pagoda roof (kasa) */}
                <mesh position={[0, 1.24, 0]} material={m.graniteLight} castShadow={castShadow}>
                  <coneGeometry args={[0.78, 0.34, 6]} />
                </mesh>
                <mesh position={[0, 1.44, 0]} material={m.graniteLight}>
                  <sphereGeometry args={[0.09, 8, 8]} />
                </mesh>
              </>
            ) : (
              // Tall pedestal stone lantern (tachidōrō).
              <>
                <mesh position={[0, 0.11, 0]} material={m.graniteDark} castShadow={castShadow}>
                  <cylinderGeometry args={[0.32, 0.4, 0.22, 6]} />
                </mesh>
                <mesh position={[0, 0.72, 0]} material={m.granite} castShadow={castShadow}>
                  <cylinderGeometry args={[0.13, 0.17, 1.05, 8]} />
                </mesh>
                <mesh position={[0, 1.32, 0]} material={m.graniteLight}>
                  <cylinderGeometry args={[0.3, 0.2, 0.18, 6]} />
                </mesh>
                {/* Hollowed firebox amber core */}
                <mesh
                  ref={(el) => {
                    flameRefs.current[idx] = el;
                  }}
                  position={[0, 1.58, 0]}
                  material={m.lanternCore}
                >
                  <cylinderGeometry args={[0.17, 0.17, 0.34, 6]} />
                </mesh>
                {[0, 1.57, 3.14, 4.71].map((ang, ri) => (
                  <mesh
                    key={`trib-${ri}`}
                    position={[Math.cos(ang) * 0.2, 1.58, Math.sin(ang) * 0.2]}
                    material={m.graniteDark}
                  >
                    <boxGeometry args={[0.06, 0.38, 0.06]} />
                  </mesh>
                ))}
                {/* Curved cap roof */}
                <mesh position={[0, 1.88, 0]} material={m.graniteLight} castShadow={castShadow}>
                  <coneGeometry args={[0.48, 0.3, 6]} />
                </mesh>
                <mesh position={[0, 2.08, 0]} material={m.graniteLight}>
                  <sphereGeometry args={[0.08, 8, 8]} />
                </mesh>
              </>
            )}
          </group>
        );
      })}

      {/* Strategic warm amber pointLights pooled at key lantern zones (lean count for GPU speed) */}
      <pointLight
        color={NIGHT_THEME.lanternGlow}
        intensity={11.5}
        distance={14}
        decay={1.8}
        position={[0.8, 3.3, -2.9]}
      />
      {enableSecondaryLights && (
        <>
          <pointLight
            color={NIGHT_THEME.lanternGlow}
            intensity={8.5}
            distance={12}
            decay={1.8}
            position={[6.2, 1.35, 3.6]}
          />
          <pointLight
            color={NIGHT_THEME.lanternGlow}
            intensity={8.0}
            distance={12}
            decay={1.8}
            position={[-2.15, 1.9, 6.8]}
          />
        </>
      )}
    </group>
  );
}
