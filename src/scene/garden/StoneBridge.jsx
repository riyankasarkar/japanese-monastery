import { useMemo } from 'react';
import { LANDMARKS } from '../../config/sceneConfig.js';
import { getBridgeDeckY } from '../../utils/architectureGeometry.js';
import { useSanctuaryMaterials } from '../architecture/useSanctuaryMaterials.js';

// Elegant low-arched carved granite Japanese stone bridge (taiko-bashi) crossing the koi pond
// straight toward the monastery's entrance stairs.
export default function StoneBridge({ castShadow = true }) {
  const { position, rotationY, spanLength, width, archHeight } = LANDMARKS.bridge;
  const m = useSanctuaryMaterials();

  const segments = 15;
  const planks = useMemo(() => {
    const arr = [];
    for (let i = 0; i < segments; i += 1) {
      const f = i / (segments - 1);
      const localZ = (f - 0.5) * spanLength;
      const y = getBridgeDeckY(localZ, spanLength, archHeight);
      const dy =
        getBridgeDeckY(localZ + 0.15, spanLength, archHeight) -
        getBridgeDeckY(localZ - 0.15, spanLength, archHeight);
      const pitch = Math.atan2(dy, 0.3);
      arr.push({ z: localZ, y, pitch });
    }
    return arr;
  }, [spanLength, archHeight]);

  // Vertical posts supporting the curved stone bridge railings.
  const posts = useMemo(() => {
    const pts = [];
    for (let i = 0; i < 6; i += 1) {
      const f = i / 5;
      const z = (f - 0.5) * (spanLength - 0.5);
      const y = getBridgeDeckY(z, spanLength, archHeight);
      pts.push({ z, y, isEnd: i === 0 || i === 5 });
    }
    return pts;
  }, [spanLength, archHeight]);

  return (
    <group
      name="stone-arch-bridge"
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
    >
      {/* Stone deck slabs curving gracefully across the pond */}
      {planks.map((p, idx) => (
        <group key={`plank-${idx}`} position={[0, p.y, p.z]} rotation={[-p.pitch, 0, 0]}>
          <mesh
            material={idx % 2 === 0 ? m.graniteLight : m.granite}
            receiveShadow
            castShadow={castShadow}
          >
            <boxGeometry args={[width, 0.24, spanLength / segments + 0.08]} />
          </mesh>
          {/* Side curb stone ribs */}
          {[-width * 0.48, width * 0.48].map((sx) => (
            <mesh
              key={`rib-${sx}`}
              position={[sx, -0.06, 0]}
              material={m.graniteDark}
              castShadow={castShadow}
            >
              <boxGeometry args={[0.24, 0.36, spanLength / segments + 0.08]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Graceful stone bridge balustrades and bronze-capped giboshi posts */}
      {[-width * 0.47, width * 0.47].map((sideX) => (
        <group key={`side-${sideX}`}>
          {posts.map((pt, idx) => (
            <group key={`bpost-${idx}`} position={[sideX, pt.y + 0.12, pt.z]}>
              <mesh
                position={[0, pt.isEnd ? 0.42 : 0.34, 0]}
                material={m.granite}
                castShadow={castShadow}
              >
                <boxGeometry args={[pt.isEnd ? 0.26 : 0.18, pt.isEnd ? 0.84 : 0.68, pt.isEnd ? 0.26 : 0.18]} />
              </mesh>
              {pt.isEnd && (
                <>
                  <mesh position={[0, 0.88, 0]} material={m.bronze}>
                    <cylinderGeometry args={[0.1, 0.12, 0.14, 10]} />
                  </mesh>
                  <mesh position={[0, 0.99, 0]} material={m.goldAccent}>
                    <sphereGeometry args={[0.1, 10, 8]} />
                  </mesh>
                </>
              )}
            </group>
          ))}

          {/* Connecting stone top rails between adjacent posts */}
          {posts.slice(0, -1).map((pt, idx) => {
            const next = posts[idx + 1];
            const midY = (pt.y + next.y) * 0.5 + 0.72;
            const midZ = (pt.z + next.z) * 0.5;
            const len = Math.hypot(next.z - pt.z, next.y - pt.y);
            const pitch = Math.atan2(next.y - pt.y, next.z - pt.z);
            return (
              <mesh
                key={`brail-${idx}`}
                position={[sideX, midY, midZ]}
                rotation={[-pitch, 0, 0]}
                material={m.graniteLight}
                castShadow={castShadow}
              >
                <boxGeometry args={[0.18, 0.13, len + 0.08]} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}
