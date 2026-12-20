import JapaneseRoof from './JapaneseRoof.jsx';
import { useSanctuaryMaterials } from './useSanctuaryMaterials.js';

// Traditional three-story Japanese pagoda (Sanjū-no-tō) flanking the main hall on the left ridge.
// Provides the iconic mountain monastery silhouette with ascending curved roofs,
// balconies, glowing shoji cores, and a bronze sōrin finial spire.
export default function Pagoda({ position = [-14.0, 1.9, -11.6], rotationY = 0.28, castShadow = true }) {
  const m = useSanctuaryMaterials();

  const tiers = [
    { y: 1.0, coreW: 4.1, roofW: 7.4, roofH: 1.65, wallH: 2.55, cornerLift: 0.48 },
    { y: 3.95, coreW: 3.35, roofW: 6.3, roofH: 1.5, wallH: 2.2, cornerLift: 0.44 },
    { y: 6.55, coreW: 2.65, roofW: 5.3, roofH: 1.48, wallH: 1.95, cornerLift: 0.42 },
  ];

  return (
    <group name="sanju-no-to-pagoda" position={position} rotation={[0, rotationY, 0]}>
      {/* Granite foundation plinth */}
      <mesh position={[0, 0.35, 0]} material={m.graniteDark} receiveShadow castShadow={castShadow}>
        <boxGeometry args={[6.1, 0.72, 6.1]} />
      </mesh>
      <mesh position={[0, 0.85, 0]} material={m.granite} receiveShadow castShadow={castShadow}>
        <boxGeometry args={[5.4, 0.42, 5.4]} />
      </mesh>

      {/* Stacked pagoda stories */}
      {tiers.map((t, idx) => (
        <group key={`tier-${idx}`} position={[0, t.y, 0]}>
          {/* Balcony floor plate */}
          <mesh position={[0, 0.08, 0]} material={m.cedarTrim} castShadow={castShadow}>
            <boxGeometry args={[t.coreW + 1.05, 0.16, t.coreW + 1.05]} />
          </mesh>

          {/* Compact perimeter balcony railings */}
          {[
            { pos: [0, 0.44, (t.coreW + 0.95) * 0.5], size: [t.coreW + 1.05, 0.08, 0.09] },
            { pos: [0, 0.44, -(t.coreW + 0.95) * 0.5], size: [t.coreW + 1.05, 0.08, 0.09] },
            { pos: [(t.coreW + 0.95) * 0.5, 0.44, 0], size: [0.09, 0.08, t.coreW + 1.05] },
            { pos: [-(t.coreW + 0.95) * 0.5, 0.44, 0], size: [0.09, 0.08, t.coreW + 1.05] },
          ].map((rail, rIdx) => (
            <mesh key={`prail-${rIdx}`} position={rail.pos} material={m.lacquerRed}>
              <boxGeometry args={rail.size} />
            </mesh>
          ))}

          {/* Timber core walls */}
          <mesh position={[0, t.wallH * 0.5 + 0.12, 0]} material={m.cedarDark} castShadow={castShadow}>
            <boxGeometry args={[t.coreW, t.wallH, t.coreW]} />
          </mesh>

          {/* Warm glowing shoji doors centered on all 4 facades */}
          {[
            { pos: [0, t.wallH * 0.5 + 0.1, t.coreW * 0.5 + 0.03], rot: [0, 0, 0] },
            { pos: [0, t.wallH * 0.5 + 0.1, -t.coreW * 0.5 - 0.03], rot: [0, Math.PI, 0] },
            { pos: [t.coreW * 0.5 + 0.03, t.wallH * 0.5 + 0.1, 0], rot: [0, Math.PI * 0.5, 0] },
            { pos: [-t.coreW * 0.5 - 0.03, t.wallH * 0.5 + 0.1, 0], rot: [0, -Math.PI * 0.5, 0] },
          ].map((face, fIdx) => (
            <mesh
              key={`pshoji-${fIdx}`}
              position={face.pos}
              rotation={face.rot}
              material={idx === 0 ? m.shojiMain : m.shojiUpper}
            >
              <planeGeometry args={[t.coreW * 0.52, t.wallH * 0.68]} />
            </mesh>
          ))}

          {/* Corner structural columns */}
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <mesh
                key={`pcol-${sx}-${sz}`}
                position={[sx * t.coreW * 0.5, t.wallH * 0.5 + 0.12, sz * t.coreW * 0.5]}
                material={m.lacquerRed}
              >
                <cylinderGeometry args={[0.14, 0.16, t.wallH, 8]} />
              </mesh>
            ))
          )}

          {/* Curved tiled tier roof (pyramid hipped hōgyō shape with ridgeLength = 0) */}
          <JapaneseRoof
            position={[0, t.wallH + 0.1, 0]}
            width={t.roofW}
            depth={t.roofW}
            ridgeLength={0}
            height={t.roofH}
            thickness={0.16}
            cornerLift={t.cornerLift}
            eaveSag={0.12}
            curvePower={1.9}
            rafterCountX={10}
            rafterCountZ={10}
            useSmallTiles
            showRidgeFinials={false}
            showRafters={false}
            castShadow={castShadow}
          />
        </group>
      ))}

      {/* Ornate bronze spire finial (sōrin) crowning the pagoda */}
      <group position={[0, 10.05, 0]}>
        {/* Dew basin base (roban) */}
        <mesh position={[0, 0.15, 0]} material={m.bronze}>
          <boxGeometry args={[0.78, 0.3, 0.78]} />
        </mesh>
        {/* Central bronze mast */}
        <mesh position={[0, 2.05, 0]} material={m.bronze}>
          <cylinderGeometry args={[0.045, 0.11, 3.8, 10]} />
        </mesh>
        {/* Nine sacred bronze rings (kurin) */}
        {Array.from({ length: 7 }).map((_, i) => (
          <mesh key={`ring-${i}`} position={[0, 0.85 + i * 0.28, 0]} rotation={[Math.PI * 0.5, 0, 0]} material={m.goldAccent}>
            <torusGeometry args={[0.2 - i * 0.012, 0.028, 6, 14]} />
          </mesh>
        ))}
        {/* Sacred jewel tip (hōju) */}
        <mesh position={[0, 3.92, 0]} material={m.goldAccent}>
          <sphereGeometry args={[0.12, 10, 8]} />
        </mesh>
      </group>
    </group>
  );
}
