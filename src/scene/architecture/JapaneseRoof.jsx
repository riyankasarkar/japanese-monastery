import { useEffect, useMemo } from 'react';
import {
  createCurvedRoofGeometry,
  createHipRibGeometries,
  evaluateJapaneseRoofPoint,
} from '../../utils/architectureGeometry.js';
import { useSanctuaryMaterials } from './useSanctuaryMaterials.js';

// Reusable authentic curved Japanese tiled roof with thick soffit fascia, raised ridge beam,
// diagonal hip ribs, ornamental upturned onigawara finials, and radiating under-eave rafters.
export default function JapaneseRoof({
  position = [0, 0, 0],
  width = 14,
  depth = 10,
  ridgeLength = 5.4,
  height = 3.1,
  thickness = 0.22,
  cornerLift = 0.64,
  eaveSag = 0.14,
  curvePower = 1.95,
  rafterCountX = 16,
  rafterCountZ = 11,
  useSmallTiles = false,
  showRidgeFinials = true,
  showRafters = true,
  castShadow = true,
}) {
  const m = useSanctuaryMaterials();

  const { roofGeo, hipGeos, cornerEnds } = useMemo(() => {
    const opts = {
      width,
      depth,
      ridgeLength,
      height,
      thickness,
      segmentsX: useSmallTiles ? 24 : 34,
      segmentsZ: useSmallTiles ? 20 : 26,
      curvePower,
      cornerLift,
      eaveSag,
    };
    const rGeo = createCurvedRoofGeometry(opts);
    const hGeos = createHipRibGeometries({
      ...opts,
      tubeRadius: useSmallTiles ? 0.085 : 0.115,
    });
    const ends = [
      evaluateJapaneseRoofPoint(0, 0, opts),
      evaluateJapaneseRoofPoint(1, 0, opts),
      evaluateJapaneseRoofPoint(0, 1, opts),
      evaluateJapaneseRoofPoint(1, 1, opts),
    ];
    return { roofGeo: rGeo, hipGeos: hGeos, cornerEnds: ends };
  }, [width, depth, ridgeLength, height, thickness, curvePower, cornerLift, eaveSag, useSmallTiles]);

  useEffect(() => {
    return () => {
      roofGeo.dispose();
      hipGeos.forEach((g) => g.dispose());
    };
  }, [roofGeo, hipGeos]);

  // Exposed underside cedar rafters (taruki) tucked strictly inside the curved roof footprint
  // so zero rafters overshoot corners or create floating X-lattices above the walls.
  const rafters = useMemo(() => {
    if (!showRafters) return [];
    const list = [];
    const innerSpanW = width * 0.72;
    const innerSpanD = depth * 0.72;
    const rafterLenZ = depth * 0.16;
    const rafterLenX = width * 0.16;
    for (let i = 0; i < rafterCountX; i += 1) {
      const fx = rafterCountX > 1 ? i / (rafterCountX - 1) : 0.5;
      const x = (fx - 0.5) * innerSpanW;
      list.push({ pos: [x, -0.06, depth * 0.35], rot: [0.18, 0, 0], len: rafterLenZ });
      list.push({ pos: [x, -0.06, -depth * 0.35], rot: [-0.18, 0, 0], len: rafterLenZ });
    }
    for (let j = 0; j < rafterCountZ; j += 1) {
      const fz = rafterCountZ > 1 ? j / (rafterCountZ - 1) : 0.5;
      const z = (fz - 0.5) * innerSpanD;
      list.push({ pos: [width * 0.35, -0.06, z], rot: [0, 0, -0.18], len: rafterLenX });
      list.push({ pos: [-width * 0.35, -0.06, z], rot: [0, 0, 0.18], len: rafterLenX });
    }
    return list;
  }, [showRafters, width, depth, rafterCountX, rafterCountZ]);

  const ridgeBeamLen = Math.max(0.6, ridgeLength + 0.36);

  return (
    <group position={position}>
      {/* Main curved glazed ceramic tile roof shell */}
      <mesh
        geometry={roofGeo}
        material={useSmallTiles ? m.roofMaterialSmall : m.roofMaterial}
        castShadow={castShadow}
        receiveShadow
      />

      {/* Four curved diagonal hip ridge tiles (kudari-mune) */}
      {hipGeos.map((geo, idx) => (
        <mesh key={`hip-${idx}`} geometry={geo} material={m.ridgeMaterial} castShadow={castShadow} />
      ))}

      {/* Ornamental bronze-tipped ridge corner end caps */}
      {cornerEnds.map(([cx, cy, cz], idx) => (
        <mesh
          key={`corner-cap-${idx}`}
          position={[cx, cy + 0.1, cz]}
          material={m.goldAccent}
        >
          <boxGeometry args={[0.14, 0.16, 0.14]} />
        </mesh>
      ))}

      {/* Main horizontal ridge beam (ōmune) when ridgeLength > 0 */}
      {ridgeLength > 0.2 && (
        <group position={[0, height + 0.1, 0]}>
          <mesh material={m.ridgeMaterial} castShadow={castShadow}>
            <boxGeometry args={[ridgeBeamLen, 0.28, 0.34]} />
          </mesh>
          <mesh position={[0, 0.18, 0]} material={m.ridgeMaterial}>
            <boxGeometry args={[ridgeBeamLen + 0.12, 0.11, 0.4]} />
          </mesh>

          {/* Ornamental onigawara / gold-rimmed end finials */}
          {showRidgeFinials &&
            [-1, 1].map((side) => (
              <group key={`finial-${side}`} position={[side * (ridgeBeamLen * 0.5 + 0.08), 0.18, 0]}>
                <mesh material={m.ridgeMaterial}>
                  <boxGeometry args={[0.24, 0.46, 0.36]} />
                </mesh>
                <mesh position={[side * 0.04, 0.3, 0]} rotation={[0, 0, side * -0.26]} material={m.goldAccent}>
                  <coneGeometry args={[0.13, 0.34, 6]} />
                </mesh>
              </group>
            ))}
        </group>
      )}

      {/* Underside radiating cedar rafters (taruki) */}
      {rafters.map((r, idx) => (
        <mesh
          key={`rafter-${idx}`}
          position={r.pos}
          rotation={r.rot}
          material={m.cedarTrim}
        >
          <boxGeometry
            args={[
              Math.abs(r.rot[2]) > 0.01 ? r.len : 0.1,
              0.11,
              Math.abs(r.rot[0]) > 0.01 ? r.len : 0.1,
            ]}
          />
        </mesh>
      ))}
    </group>
  );
}
