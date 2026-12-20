import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import JapaneseRoof from './JapaneseRoof.jsx';
import MonasteryInterior from './MonasteryInterior.jsx';
import { useSanctuaryMaterials } from './useSanctuaryMaterials.js';
import { playShojiSlide } from '../../utils/sanctuaryAudio.js';

// Smoothstep helper for bidirectional sliding shoji door animation.
function smoothRange(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Reusable traditional cedar railing (kōran) section with turned balusters and rail caps.
function RailingRun({ position = [0, 0, 0], rotationY = 0, length = 4, height = 0.88 }) {
  const m = useSanctuaryMaterials();
  const postCount = Math.max(2, Math.round(length / 1.35) + 1);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Top rounded handrail */}
      <mesh position={[0, height, 0]} material={m.lacquerRed} castShadow>
        <boxGeometry args={[length + 0.18, 0.1, 0.14]} />
      </mesh>
      {/* Mid tie rail */}
      <mesh position={[0, height * 0.56, 0]} material={m.cedarDark}>
        <boxGeometry args={[length, 0.075, 0.09]} />
      </mesh>
      {/* Base curb rail */}
      <mesh position={[0, 0.1, 0]} material={m.cedarTrim}>
        <boxGeometry args={[length, 0.12, 0.12]} />
      </mesh>
      {/* Vertical posts */}
      {Array.from({ length: postCount }).map((_, i) => {
        const x = -length * 0.5 + (length / (postCount - 1)) * i;
        return (
          <mesh key={`post-${i}`} position={[x, height * 0.5, 0]} material={m.cedarDark}>
            <boxGeometry args={[0.095, height, 0.095]} />
          </mesh>
        );
      })}
    </group>
  );
}

// Layered traditional bracket cluster (tokyō / dougong) under the eaves.
function BracketCluster({ position, rotationY = 0 }) {
  const m = useSanctuaryMaterials();
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, 0]} material={m.cedarWarm}>
        <boxGeometry args={[0.38, 0.16, 0.38]} />
      </mesh>
      <mesh position={[0, 0.18, 0.14]} material={m.cedarDark}>
        <boxGeometry args={[0.72, 0.14, 0.52]} />
      </mesh>
      <mesh position={[0, 0.34, 0.24]} material={m.lacquerRed}>
        <boxGeometry args={[0.96, 0.14, 0.72]} />
      </mesh>
    </group>
  );
}

// Monumental two-story Japanese monastery main hall (Kondō) built with curved tiled roofs,
// granite ishigaki plinth, wide front entrance stairs, wrap-around engawa veranda,
// cedar pillars, dougong brackets, glowing shoji screens, and warm amber interior light.
export default function MonasteryHall({
  position = [0, 1.5, -10.8],
  rotationY = 0,
  castShadow = true,
  scrollProgressRef = null,
  muted = false,
  onInteractHover = null,
}) {
  const m = useSanctuaryMaterials();
  const door1LeftRef = useRef(null);
  const door1RightRef = useRef(null);
  const door2LeftRef = useRef(null);
  const door2RightRef = useRef(null);

  // Manual override refs (null = scroll-driven automatic mode; boolean = manually toggled).
  // Automatically yields back to scroll control if visitor scrolls > 0.06 from toggle point.
  const manual1 = useRef({ override: null, atProgress: 0, currentOpen: 0 });
  const manual2 = useRef({ override: null, atProgress: 0, currentOpen: 0 });
  const touchHintTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(touchHintTimerRef.current), []);

  const isTouchPointer = (event) =>
    (event.pointerType || event.nativeEvent?.pointerType) === 'touch';

  const toggleDoor = (doorRef, event, labelId) => {
    event.stopPropagation();
    const p = scrollProgressRef?.current ?? 0;
    const isCurrentlyOpen = doorRef.current.currentOpen > 0.5;
    const nextOpen = !isCurrentlyOpen;
    doorRef.current.override = nextOpen;
    doorRef.current.atProgress = p;
    playShojiSlide(muted);
    onInteractHover?.(labelId, nextOpen ? 'Close Shoji Doors' : 'Open Shoji Doors');

    if (isTouchPointer(event)) {
      clearTimeout(touchHintTimerRef.current);
      touchHintTimerRef.current = setTimeout(() => onInteractHover?.(null, null), 2200);
    }
  };

  const handleDoorPointerOver = (doorRef, event, labelId) => {
    event.stopPropagation();
    if (isTouchPointer(event)) return;
    onInteractHover?.(
      labelId,
      doorRef.current.currentOpen > 0.5 ? 'Close Shoji Doors' : 'Open Shoji Doors'
    );
  };

  const handleDoorPointerOut = (event) => {
    event.stopPropagation();
    if (isTouchPointer(event)) return;
    onInteractHover?.(null, null);
  };

  // Blend scroll-driven automatic door opening smoothly with optional manual clicks.
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = scrollProgressRef?.current ?? 0;

    // Reset manual override cleanly when visitor scrolls back into the guided tour.
    if (manual1.current.override !== null && Math.abs(p - manual1.current.atProgress) > 0.06) {
      manual1.current.override = null;
    }
    if (manual2.current.override !== null && Math.abs(p - manual2.current.atProgress) > 0.06) {
      manual2.current.override = null;
    }

    const autoOpen1 =
      p < 0.56 ? smoothRange(0.14, 0.27, p) : 1 - smoothRange(0.56, 0.7, p);
    const targetOpen1 = manual1.current.override !== null ? (manual1.current.override ? 1 : 0) : autoOpen1;
    manual1.current.currentOpen = THREE.MathUtils.lerp(manual1.current.currentOpen, targetOpen1, dt * 6);
    const slide1 = manual1.current.currentOpen * 1.12;
    if (door1LeftRef.current) door1LeftRef.current.position.x = -0.53 - slide1;
    if (door1RightRef.current) door1RightRef.current.position.x = 0.53 + slide1;

    const autoOpen2 = smoothRange(0.72, 0.85, p);
    const targetOpen2 = manual2.current.override !== null ? (manual2.current.override ? 1 : 0) : autoOpen2;
    manual2.current.currentOpen = THREE.MathUtils.lerp(manual2.current.currentOpen, targetOpen2, dt * 6);
    const slide2 = manual2.current.currentOpen * 0.92;
    if (door2LeftRef.current) door2LeftRef.current.position.x = -0.43 - slide2;
    if (door2RightRef.current) door2RightRef.current.position.x = 0.43 + slide2;
  });

  // Symmetric traditional bay spacing leaves the central grand entrance doorway completely open.
  const lowerPillars = useMemo(() => {
    const xs = [-5.4, -2.75, 2.75, 5.4];
    const zs = [-3.4, 3.4];
    const pts = [];
    xs.forEach((x) => zs.forEach((z) => pts.push([x, z])));
    [-5.4, 5.4].forEach((x) => pts.push([x, 0]));
    return pts;
  }, []);

  // Exterior veranda outer columns supporting the sweeping lower eave overhang.
  const verandaPosts = useMemo(() => {
    const pts = [];
    [-6.6, -2.75, 2.75, 6.6].forEach((x) => pts.push([x, 4.45]));
    [-6.6, -3.3, 3.3, 6.6].forEach((x) => pts.push([x, -4.45]));
    [-6.6, 6.6].forEach((x) => pts.push([x, 1.5], [x, -1.5]));
    return pts;
  }, []);

  const stairCount = 8;
  const plinthH = 1.65;

  return (
    <group name="hero-monastery-hall" position={position} rotation={[0, rotationY, 0]}>
      {/* ========== 1. MASSIVE GRANITE FOUNDATION PLINTH (ISHIGAKI) ========== */}
      <group name="stone-plinth">
        {/* Lower battered footing */}
        <mesh position={[0, 0.35, 0]} material={m.graniteDark} receiveShadow castShadow={castShadow}>
          <boxGeometry args={[15.8, 0.72, 11.4]} />
        </mesh>
        {/* Main dressed granite stone platform */}
        <mesh position={[0, 1.02, 0]} material={m.granite} receiveShadow castShadow={castShadow}>
          <boxGeometry args={[15.0, 0.96, 10.6]} />
        </mesh>
        {/* Projecting granite coping lip */}
        <mesh position={[0, 1.56, 0]} material={m.graniteLight} receiveShadow>
          <boxGeometry args={[15.36, 0.18, 10.96]} />
        </mesh>

        {/* Grand Front Entrance Stairs (Kizahashi) descending toward the pond */}
        <group name="entrance-stairs" position={[0, 0, 5.45]}>
          {Array.from({ length: stairCount }).map((_, idx) => {
            const stepH = plinthH / stairCount;
            const stepD = 0.42;
            const y = (stairCount - idx - 0.5) * stepH;
            const z = idx * stepD;
            return (
              <mesh
                key={`step-${idx}`}
                position={[0, y, z]}
                material={idx % 2 === 0 ? m.graniteLight : m.granite}
                receiveShadow
                castShadow={castShadow}
              >
                <boxGeometry args={[3.9, stepH * 1.04, stepD + 0.08]} />
              </mesh>
            );
          })}

          {/* Flanked stone cheek walls with bronze giboshi finial posts */}
          {[-2.18, 2.18].map((sx) => (
            <group key={`cheek-${sx}`} position={[sx, 0, 0]}>
              <mesh position={[0, 0.68, 1.45]} rotation={[0.45, 0, 0]} material={m.graniteDark} castShadow={castShadow}>
                <boxGeometry args={[0.48, 0.62, 3.85]} />
              </mesh>
              <mesh position={[0, 0.42, 3.15]} material={m.granite} castShadow={castShadow}>
                <boxGeometry args={[0.56, 0.88, 0.56]} />
              </mesh>
              <mesh position={[0, 0.96, 3.15]} material={m.bronze}>
                <cylinderGeometry args={[0.14, 0.18, 0.24, 10]} />
              </mesh>
              <mesh position={[0, 1.14, 3.15]} material={m.goldAccent}>
                <sphereGeometry args={[0.14, 10, 8]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* ========== 2. FIRST FLOOR: ENGAWA VERANDA, PILLARS & GLOWING SHOJI ========== */}
      <group position={[0, plinthH, 0]}>
        {/* Wide aged cedar veranda deck */}
        <mesh position={[0, 0.14, 0]} material={m.cedarTrim} receiveShadow castShadow={castShadow}>
          <boxGeometry args={[14.0, 0.28, 9.6]} />
        </mesh>

        {/* Veranda wrap-around railings (leaving central grand doorway clear) */}
        <RailingRun position={[-4.45, 0.28, 4.62]} length={4.55} />
        <RailingRun position={[4.45, 0.28, 4.62]} length={4.55} />
        <RailingRun position={[0, 0.28, -4.62]} length={13.5} />
        <RailingRun position={[-6.82, 0.28, 0]} rotationY={Math.PI * 0.5} length={9.1} />
        <RailingRun position={[6.82, 0.28, 0]} rotationY={Math.PI * 0.5} length={9.1} />

        {/* Corner bronze giboshi finial posts on veranda */}
        {[
          [-6.82, 4.62],
          [6.82, 4.62],
          [-6.82, -4.62],
          [6.82, -4.62],
          [-2.18, 4.62],
          [2.18, 4.62],
        ].map(([gx, gz], idx) => (
          <group key={`vgib-${idx}`} position={[gx, 1.24, gz]}>
            <mesh material={m.bronze}>
              <cylinderGeometry args={[0.095, 0.115, 0.18, 10]} />
            </mesh>
            <mesh position={[0, 0.13, 0]} material={m.goldAccent}>
              <sphereGeometry args={[0.095, 10, 8]} />
            </mesh>
          </group>
        ))}

        {/* ===== HOLLOW 1F TIMBER EXTERIOR WALLS (real open doorway at x ∈ [-1.05, +1.05], z = +3.4) ===== */}
        {/* Front left wall flanking doorway */}
        <mesh position={[-3.22, 2.02, 3.4]} material={m.cedarDark} castShadow={castShadow}>
          <boxGeometry args={[4.35, 3.56, 0.18]} />
        </mesh>
        {/* Front right wall flanking doorway */}
        <mesh position={[3.22, 2.02, 3.4]} material={m.cedarDark} castShadow={castShadow}>
          <boxGeometry args={[4.35, 3.56, 0.18]} />
        </mesh>
        {/* Front transom lintel above open central entrance */}
        <mesh position={[0, 3.48, 3.4]} material={m.cedarDark}>
          <boxGeometry args={[2.2, 0.64, 0.2]} />
        </mesh>
        {/* Warm earthen interior plaster rear & side walls */}
        <mesh position={[0, 2.02, -3.4]} material={m.plasterInterior} castShadow={castShadow}>
          <boxGeometry args={[10.8, 3.56, 0.18]} />
        </mesh>
        <mesh position={[-5.4, 2.02, 0]} material={m.plasterInterior} castShadow={castShadow}>
          <boxGeometry args={[0.18, 3.56, 6.8]} />
        </mesh>
        <mesh position={[5.4, 2.02, 0]} material={m.plasterInterior} castShadow={castShadow}>
          <boxGeometry args={[0.18, 3.56, 6.8]} />
        </mesh>

        {/* Interactive double sliding shoji entrance doors (scroll-driven + click to toggle!) */}
        <group
          ref={door1LeftRef}
          position={[-0.53, 1.72, 3.45]}
          onClick={(e) => toggleDoor(manual1, e, 'door-1f')}
          onPointerOver={(e) => handleDoorPointerOver(manual1, e, 'door-1f')}
          onPointerOut={handleDoorPointerOut}
        >
          <mesh material={m.shojiDoor}>
            <planeGeometry args={[1.08, 2.86]} />
          </mesh>
          <mesh>
            <boxGeometry args={[1.24, 3.0, 0.12]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
        <group
          ref={door1RightRef}
          position={[0.53, 1.72, 3.45]}
          onClick={(e) => toggleDoor(manual1, e, 'door-1f')}
          onPointerOver={(e) => handleDoorPointerOver(manual1, e, 'door-1f')}
          onPointerOut={handleDoorPointerOut}
        >
          <mesh material={m.shojiDoor}>
            <planeGeometry args={[1.08, 2.86]} />
          </mesh>
          <mesh>
            <boxGeometry args={[1.24, 3.0, 0.12]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
        <mesh position={[0, 3.22, 3.49]} material={m.cedarTrim}>
          <boxGeometry args={[2.2, 0.12, 0.12]} />
        </mesh>

        {/* Flanking luminous front shoji bays (exterior + subtle interior glow) */}
        {[-4.05, -2.02, 2.02, 4.05].map((bx, idx) => (
          <group key={`front-bay-${idx}`} position={[bx, 2.0, 3.49]}>
            <mesh material={m.shojiDoor}>
              <planeGeometry args={[1.72, 2.86]} />
            </mesh>
            <mesh position={[0, 1.48, 0.04]} material={m.cedarTrim}>
              <boxGeometry args={[1.95, 0.12, 0.12]} />
            </mesh>
          </group>
        ))}

        {/* Luminous side shoji bays (double-sided) */}
        {[-1.75, 1.75].map((bz, idx) => (
          <group key={`side-bay-${idx}`}>
            <mesh position={[-5.5, 2.0, bz]} rotation={[0, -Math.PI * 0.5, 0]} material={m.shojiDoor}>
              <planeGeometry args={[2.15, 2.65]} />
            </mesh>
            <mesh position={[5.5, 2.0, bz]} rotation={[0, Math.PI * 0.5, 0]} material={m.shojiDoor}>
              <planeGeometry args={[2.15, 2.65]} />
            </mesh>
          </group>
        ))}

        {/* Warm rear shoji bays */}
        {[-3.2, 0, 3.2].map((bx, idx) => (
          <mesh key={`back-bay-${idx}`} position={[bx, 2.0, -3.5]} rotation={[0, Math.PI, 0]} material={m.shojiDoor}>
            <planeGeometry args={[1.9, 2.55]} />
          </mesh>
        ))}

        {/* Massive structural cylindrical cedar pillars on granite base stones */}
        {lowerPillars.map(([px, pz], idx) => (
          <group key={`lpillar-${idx}`} position={[px, 0.28, pz]}>
            <mesh position={[0, 0.08, 0]} material={m.graniteLight}>
              <cylinderGeometry args={[0.28, 0.34, 0.16, 10]} />
            </mesh>
            <mesh position={[0, 1.88, 0]} material={m.cedarDark} castShadow={castShadow}>
              <cylinderGeometry args={[0.21, 0.24, 3.6, 12]} />
            </mesh>
          </group>
        ))}

        {/* Outer veranda eave pillars */}
        {verandaPosts.map(([px, pz], idx) => (
          <group key={`epillar-${idx}`} position={[px, 0.28, pz]}>
            <mesh position={[0, 1.76, 0]} material={m.cedarDark} castShadow={castShadow}>
              <cylinderGeometry args={[0.16, 0.19, 3.52, 10]} />
            </mesh>
            {/* Tie beam collar */}
            <mesh position={[0, 3.3, 0]} material={m.lacquerRed}>
              <boxGeometry args={[0.42, 0.14, 0.42]} />
            </mesh>
          </group>
        ))}

        {/* Horizontal lintel & architrave beams tying all lower columns */}
        <mesh position={[0, 3.45, 4.45]} material={m.cedarTrim}>
          <boxGeometry args={[13.6, 0.24, 0.28]} />
        </mesh>
        <mesh position={[0, 3.45, -4.45]} material={m.cedarTrim}>
          <boxGeometry args={[13.6, 0.24, 0.28]} />
        </mesh>
        <mesh position={[-6.6, 3.45, 0]} material={m.cedarTrim}>
          <boxGeometry args={[0.28, 0.24, 9.2]} />
        </mesh>
        <mesh position={[6.6, 3.45, 0]} material={m.cedarTrim}>
          <boxGeometry args={[0.28, 0.24, 9.2]} />
        </mesh>

        {/* Brushed gold calligraphy sanctuary name tablet (hengaku: 静寂) */}
        <group position={[0, 3.12, 4.58]}>
          <mesh material={m.cedarTrim}>
            <boxGeometry args={[1.56, 0.96, 0.14]} />
          </mesh>
          <mesh position={[0, 0, 0.08]} material={m.plaqueMaterial}>
            <planeGeometry args={[1.42, 0.84]} />
          </mesh>
        </group>

        {/* Layered dougong bracket clusters along front & side eaves */}
        {[-6.6, -2.75, 2.75, 6.6].map((bx, idx) => (
          <BracketCluster key={`fbrk-${idx}`} position={[bx, 3.52, 4.45]} />
        ))}
        {[-6.6, -3.3, 3.3, 6.6].map((bx, idx) => (
          <BracketCluster key={`bbrk-${idx}`} position={[bx, 3.52, -4.45]} rotationY={Math.PI} />
        ))}

        {/* Cleanly tucked curved entrance canopy (kōhai) above the grand front stairs */}
        <JapaneseRoof
          position={[0, 3.36, 5.45]}
          width={5.6}
          depth={2.45}
          ridgeLength={2.4}
          height={0.78}
          thickness={0.14}
          cornerLift={0.28}
          rafterCountX={8}
          rafterCountZ={4}
          useSmallTiles
          showRidgeFinials={false}
          showRafters={false}
          castShadow={castShadow}
        />

        {/* Cleanly lowered first-tier curved roof: ridge peak (3.68 + 2.12 = 5.80) stays STRICTLY BELOW 2F slab (5.85)! */}
        <JapaneseRoof
          position={[0, 3.68, 0]}
          width={18.2}
          depth={13.2}
          ridgeLength={8.4}
          height={2.12}
          thickness={0.22}
          cornerLift={0.76}
          eaveSag={0.18}
          rafterCountX={20}
          rafterCountZ={14}
          showRidgeFinials={false}
          castShadow={castShadow}
        />

        {/* Hanging bronze wind lanterns under front eave corners */}
        {[-7.2, -3.2, 3.2, 7.2].map((lx, idx) => (
          <group key={`eave-lantern-${idx}`} position={[lx, 3.2, 5.15]}>
            <mesh position={[0, 0.35, 0]} material={m.bronze}>
              <cylinderGeometry args={[0.025, 0.025, 0.7, 6]} />
            </mesh>
            <mesh material={m.bronze}>
              <cylinderGeometry args={[0.22, 0.16, 0.08, 6]} />
            </mesh>
            <mesh position={[0, -0.22, 0]} material={m.lanternCore}>
              <cylinderGeometry args={[0.14, 0.12, 0.36, 6]} />
            </mesh>
            <mesh position={[0, -0.44, 0]} material={m.bronze}>
              <cylinderGeometry args={[0.16, 0.2, 0.08, 6]} />
            </mesh>
          </group>
        ))}

        {/* ========== 2.5 EXPLORABLE TWO-STOREY INTERIOR & L-SHAPED STAIRCASE ========== */}
        <MonasteryInterior
          floor2Y={5.85}
          floor2SlabH={0.32}
          muted={muted}
          onInteractHover={onInteractHover}
        />

        {/* ========== 3. SECOND FLOOR GALLERY & UPPER IRIMOYA ROOF ========== */}
        <group position={[0, 5.85, 0]}>
          {/* Modular 2F balcony slab segments leaving a REAL stairwell cutout hole at x ∈ [-1.15, +3.0], z ∈ [-2.45, -1.25] */}
          {/* Front balcony + main upper floor slab (z ∈ [-1.25, +3.45]) */}
          <mesh position={[0, 0.16, 1.1]} material={m.cedarTrim} castShadow={castShadow} receiveShadow>
            <boxGeometry args={[9.9, 0.32, 4.7]} />
          </mesh>
          {/* Rear outer balcony strip behind north wall (z ∈ [-3.45, -2.45]) */}
          <mesh position={[0, 0.16, -2.95]} material={m.cedarTrim} castShadow={castShadow}>
            <boxGeometry args={[9.9, 0.32, 1.0]} />
          </mesh>
          {/* West slab flanking stairwell opening (x ∈ [-4.95, -1.15], z ∈ [-2.45, -1.25]) */}
          <mesh position={[-3.05, 0.16, -1.85]} material={m.cedarTrim} castShadow={castShadow}>
            <boxGeometry args={[3.8, 0.32, 1.2]} />
          </mesh>
          {/* East slab flanking stairwell opening (x ∈ [+3.0, +4.95], z ∈ [-2.45, -1.25]) */}
          <mesh position={[3.975, 0.16, -1.85]} material={m.cedarTrim} castShadow={castShadow}>
            <boxGeometry args={[1.95, 0.32, 1.2]} />
          </mesh>

          {/* Upper balcony railings */}
          <RailingRun position={[0, 0.32, 3.28]} length={9.4} height={0.76} />
          <RailingRun position={[0, 0.32, -3.28]} length={9.4} height={0.76} />
          <RailingRun position={[-4.78, 0.32, 0]} rotationY={Math.PI * 0.5} length={6.4} height={0.76} />
          <RailingRun position={[4.78, 0.32, 0]} rotationY={Math.PI * 0.5} length={6.4} height={0.76} />

          {/* Hollow 2F upper chamber walls leaving real front balcony doorway open (x ∈ [-0.85, +0.85], z = +2.45) */}
          <mesh position={[-2.42, 1.82, 2.45]} material={m.cedarDark} castShadow={castShadow}>
            <boxGeometry args={[3.16, 3.0, 0.16]} />
          </mesh>
          <mesh position={[2.42, 1.82, 2.45]} material={m.cedarDark} castShadow={castShadow}>
            <boxGeometry args={[3.16, 3.0, 0.16]} />
          </mesh>
          <mesh position={[0, 2.86, 2.45]} material={m.cedarDark}>
            <boxGeometry args={[1.76, 0.92, 0.16]} />
          </mesh>
          <mesh position={[0, 1.82, -2.45]} material={m.plasterInterior} castShadow={castShadow}>
            <boxGeometry args={[8.0, 3.0, 0.16]} />
          </mesh>
          <mesh position={[-4.0, 1.82, 0]} material={m.plasterInterior} castShadow={castShadow}>
            <boxGeometry args={[0.16, 3.0, 4.9]} />
          </mesh>
          <mesh position={[4.0, 1.82, 0]} material={m.plasterInterior} castShadow={castShadow}>
            <boxGeometry args={[0.16, 3.0, 4.9]} />
          </mesh>
          {/* Upper interior ceiling board under crown roof */}
          <mesh position={[0, 3.3, 0]} material={m.cedarDark}>
            <boxGeometry args={[8.0, 0.12, 4.9]} />
          </mesh>

          {/* Interactive double sliding shoji balcony doors (scroll-driven + click to toggle!) */}
          <group
            ref={door2LeftRef}
            position={[-0.43, 1.38, 2.5]}
            onClick={(e) => toggleDoor(manual2, e, 'door-2f')}
            onPointerOver={(e) => handleDoorPointerOver(manual2, e, 'door-2f')}
            onPointerOut={handleDoorPointerOut}
          >
            <mesh material={m.shojiDoor}>
              <planeGeometry args={[0.88, 2.08]} />
            </mesh>
            <mesh>
              <boxGeometry args={[1.04, 2.24, 0.12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
          </group>
          <group
            ref={door2RightRef}
            position={[0.43, 1.38, 2.5]}
            onClick={(e) => toggleDoor(manual2, e, 'door-2f')}
            onPointerOver={(e) => handleDoorPointerOver(manual2, e, 'door-2f')}
            onPointerOut={handleDoorPointerOut}
          >
            <mesh material={m.shojiDoor}>
              <planeGeometry args={[0.88, 2.08]} />
            </mesh>
            <mesh>
              <boxGeometry args={[1.04, 2.24, 0.12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
          </group>

          {/* Warm glowing upper gallery side/flanking shoji windows */}
          {[-2.4, 2.4].map((bx, idx) => (
            <group key={`up-front-${idx}`}>
              <mesh position={[bx, 1.78, 2.54]} material={m.shojiDoor}>
                <planeGeometry args={[1.65, 2.08]} />
              </mesh>
            </group>
          ))}
          {[-2.4, 0, 2.4].map((bx, idx) => (
            <mesh key={`up-back-${idx}`} position={[bx, 1.78, -2.54]} rotation={[0, Math.PI, 0]} material={m.shojiDoor}>
              <planeGeometry args={[1.65, 2.08]} />
            </mesh>
          ))}
          {[-1.1, 1.1].map((bz, idx) => (
            <group key={`up-side-${idx}`}>
              <mesh position={[-4.09, 1.78, bz]} rotation={[0, -Math.PI * 0.5, 0]} material={m.shojiDoor}>
                <planeGeometry args={[1.55, 1.98]} />
              </mesh>
              <mesh position={[4.09, 1.78, bz]} rotation={[0, Math.PI * 0.5, 0]} material={m.shojiDoor}>
                <planeGeometry args={[1.55, 1.98]} />
              </mesh>
            </group>
          ))}

          {/* Upper chamber corner & mid cedar pillars */}
          {[-4.05, -1.35, 1.35, 4.05].map((px) =>
            [-2.5, 2.5].map((pz) => (
              <mesh
                key={`upil-${px}-${pz}`}
                position={[px, 1.78, pz]}
                material={m.cedarDark}
                castShadow={castShadow}
              >
                <cylinderGeometry args={[0.17, 0.2, 3.05, 10]} />
              </mesh>
            ))
          )}

          {/* Upper cornice beam & bracket ring */}
          <mesh position={[0, 3.22, 0]} material={m.lacquerRed}>
            <boxGeometry args={[8.5, 0.2, 5.4]} />
          </mesh>
          {[-3.9, -1.95, 0, 1.95, 3.9].map((bx, idx) => (
            <BracketCluster key={`ubrk-f-${idx}`} position={[bx, 3.06, 2.52]} />
          ))}
          {[-3.9, -1.95, 0, 1.95, 3.9].map((bx, idx) => (
            <BracketCluster key={`ubrk-b-${idx}`} position={[bx, 3.06, -2.52]} rotationY={Math.PI} />
          ))}

          {/* Monumental Upper Crown Roof with ornate ridge finials */}
          <JapaneseRoof
            position={[0, 3.38, 0]}
            width={13.6}
            depth={9.8}
            ridgeLength={6.2}
            height={3.55}
            thickness={0.22}
            cornerLift={0.86}
            eaveSag={0.18}
            curvePower={1.82}
            rafterCountX={16}
            rafterCountZ={11}
            showRidgeFinials
            castShadow={castShadow}
          />
        </group>
      </group>
    </group>
  );
}
