import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NIGHT_THEME } from '../../config/sceneConfig.js';
import { useSanctuaryMaterials } from './useSanctuaryMaterials.js';
import { playCandleToggle, playSingingBowl } from '../../utils/sanctuaryAudio.js';

// Reusable traditional standing wooden paper lantern (andon) for warm interior pools.
function AndonLantern({ position = [0, 0, 0], scale = 1 }) {
  const m = useSanctuaryMaterials();
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.04, 0]} material={m.cedarTrim}>
        <boxGeometry args={[0.34, 0.08, 0.34]} />
      </mesh>
      <mesh position={[0, 0.42, 0]} material={m.lanternCore}>
        <boxGeometry args={[0.24, 0.56, 0.24]} />
      </mesh>
      {[
        [-0.13, -0.13],
        [0.13, -0.13],
        [-0.13, 0.13],
        [0.13, 0.13],
      ].map(([cx, cz], idx) => (
        <mesh key={`af-${idx}`} position={[cx, 0.42, cz]} material={m.cedarDark}>
          <boxGeometry args={[0.032, 0.72, 0.032]} />
        </mesh>
      ))}
      <mesh position={[0, 0.74, 0]} material={m.cedarTrim}>
        <boxGeometry args={[0.3, 0.05, 0.3]} />
      </mesh>
    </group>
  );
}

// Low silk prayer cushion (zabuton).
function Zabuton({ position = [0, 0, 0], rotationY = 0, red = true }) {
  const m = useSanctuaryMaterials();
  return (
    <mesh
      position={[position[0], position[1] + 0.045, position[2]]}
      rotation={[0, rotationY, 0]}
      material={red ? m.cushionRed : m.cushionIndigo}
      receiveShadow
    >
      <boxGeometry args={[0.72, 0.09, 0.72]} />
    </mesh>
  );
}

// Complete, physically coherent two-storey Japanese monastery interior:
// - Ground Floor (1F, y_rel 0.28..5.85): polished cedar floorboards, central tatami spiritual hall,
//   pillars, overhead beams, altar sanctuary (shumidan), incense burner, candlesticks, hanging scroll,
//   low prayer cushions, and warm andon lanterns.
// - L-Shaped Wooden Staircase (1F 0.28 -> Mid-landing 3.22 -> 2F 6.17) climbing through a REAL stairwell cutout!
// - First Floor (2F, y_rel 6.17..9.35): wooden corridor, stairwell safety railing, west tatami meditation room
//   with writing desk & scroll, and open doorway leading directly onto the upper balcony!
// Coordinates are relative to the plinth top group inside MonasteryHall (floor 1F top = 0.28, floor 2F top = 6.17).
export default function MonasteryInterior({
  floor2Y = 5.85,
  floor2SlabH = 0.32,
  muted = false,
  onInteractHover = null,
}) {
  const m = useSanctuaryMaterials();
  const y1 = 0.28; // 1F finished floor surface
  const y2 = floor2Y + floor2SlabH; // 2F finished floor surface = 6.17
  const midY = (y1 + y2) * 0.5; // 3.225 mid-landing height

  // Interactive sanctuary states: candles toggle independently; singing bowl resonates with visual pulse.
  const [candlesLit, setCandlesLit] = useState([true, true]);
  const flameRefs = useRef([null, null]);
  const sanctuaryLightRef = useRef(null);
  const bowlRef = useRef(null);
  const bowlWaveRef = useRef(null);
  const bowlState = useRef({ active: false, elapsed: 0, lastStrikeMs: 0 });
  const flameScales = useRef([1, 1]);
  const touchHintTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(touchHintTimerRef.current), []);

  const isTouchPointer = (event) =>
    (event.pointerType || event.nativeEvent?.pointerType) === 'touch';

  const litCount = (candlesLit[0] ? 1 : 0) + (candlesLit[1] ? 1 : 0);

  const handleToggleCandle = (idx, event) => {
    event.stopPropagation();
    const nextLit = !candlesLit[idx];
    setCandlesLit((prev) => {
      const next = [...prev];
      next[idx] = nextLit;
      return next;
    });
    playCandleToggle(nextLit, muted);
    onInteractHover?.(
      `candle-${idx}`,
      nextLit ? 'Extinguish Candle' : 'Light the Candle'
    );
    if (isTouchPointer(event)) {
      clearTimeout(touchHintTimerRef.current);
      touchHintTimerRef.current = setTimeout(() => onInteractHover?.(null, null), 2200);
    }
  };

  const handleBowlClick = (event) => {
    event.stopPropagation();
    const now = performance.now();
    if (now - bowlState.current.lastStrikeMs < 1400) return;
    bowlState.current.lastStrikeMs = now;
    bowlState.current.active = true;
    bowlState.current.elapsed = 0;
    playSingingBowl(muted);
    onInteractHover?.('bowl', 'Resonating…');
    if (isTouchPointer(event)) {
      clearTimeout(touchHintTimerRef.current);
      touchHintTimerRef.current = setTimeout(() => onInteractHover?.(null, null), 2200);
    }
  };

  // Smooth flame flicker, smooth candle light modulation (reusing ONE light!), and singing bowl shimmer.
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    for (let i = 0; i < 2; i += 1) {
      const target = candlesLit[i] ? 1 : 0;
      flameScales.current[i] = THREE.MathUtils.lerp(flameScales.current[i], target, dt * 8);
      const mesh = flameRefs.current[i];
      if (mesh) {
        const s = flameScales.current[i];
        const flicker = 0.92 + Math.sin(t * 7.2 + i * 2.1) * 0.08 + Math.cos(t * 11.4 + i) * 0.05;
        mesh.scale.set(s * flicker, s * (0.94 + Math.sin(t * 9.5 + i) * 0.1), s * flicker);
        mesh.visible = s > 0.03;
      }
    }

    // Smoothly modulate the existing single 1F sanctuary light (zero extra real-time lights!).
    if (sanctuaryLightRef.current) {
      const targetIntensity = 14 + litCount * 4;
      const flickerBoost = litCount > 0 ? Math.sin(t * 6.4) * 0.45 * litCount : 0;
      sanctuaryLightRef.current.intensity = THREE.MathUtils.lerp(
        sanctuaryLightRef.current.intensity,
        targetIntensity + flickerBoost,
        dt * 5
      );
    }

    // Subtle singing bowl resonance vibration & expanding golden halo ring.
    const bs = bowlState.current;
    if (bs.active) {
      bs.elapsed += dt;
      const bt = bs.elapsed;
      if (bowlRef.current) {
        const decay = Math.exp(-bt * 1.1);
        bowlRef.current.scale.set(
          1 + Math.sin(bt * 26) * 0.035 * decay,
          1 - Math.sin(bt * 26) * 0.018 * decay,
          1 + Math.sin(bt * 26) * 0.035 * decay
        );
      }
      if (bowlWaveRef.current) {
        const p = Math.min(1, bt / 1.8);
        const ws = 0.9 + p * 3.8;
        bowlWaveRef.current.scale.set(ws, ws, ws);
        bowlWaveRef.current.material.opacity = Math.max(0, (1 - p) * 0.55);
        bowlWaveRef.current.visible = p < 1;
      }
      if (bt > 2.8) {
        bs.active = false;
        if (bowlRef.current) bowlRef.current.scale.set(1, 1, 1);
        if (bowlWaveRef.current) bowlWaveRef.current.visible = false;
      }
    }
  });

  // Flight 1: East side climbing North (-Z) from z = +2.35 to z = -1.55 at x = +3.65 (width 1.32)
  const f1Steps = useMemo(() => {
    const count = 12;
    const zStart = 2.35;
    const zEnd = -1.55;
    const stepD = Math.abs(zEnd - zStart) / count;
    const stepH = (midY - y1) / count;
    return Array.from({ length: count }, (_, i) => ({
      z: zStart - (i + 0.5) * stepD,
      y: y1 + (i + 1) * stepH,
      stepH,
      stepD,
    }));
  }, [y1, midY]);

  // Flight 2: North gallery climbing West (-X) from x = +2.85 to x = -1.15 at z = -1.86 (width 1.12)
  const f2Steps = useMemo(() => {
    const count = 12;
    const xStart = 2.85;
    const xEnd = -1.15;
    const stepD = Math.abs(xEnd - xStart) / count;
    const stepH = (y2 - midY) / count;
    return Array.from({ length: count }, (_, i) => ({
      x: xStart - (i + 0.5) * stepD,
      y: midY + (i + 1) * stepH,
      stepH,
      stepD,
    }));
  }, [midY, y2]);

  return (
    <group name="monastery-two-storey-interior">
      {/* ================================================================
          1. GROUND FLOOR (1F) SPIRITUAL HALL — y = 0.28
          ================================================================ */}
      <group name="ground-floor-interior">
        {/* Polished cedar interior floorboards */}
        <mesh position={[0, y1 + 0.015, 0]} rotation={[-Math.PI * 0.5, 0, 0]} material={m.floorboardMaterial} receiveShadow>
          <planeGeometry args={[10.7, 6.7]} />
        </mesh>

        {/* Central 6-tatami spiritual mat court */}
        {[
          [-2.05, 0.95],
          [-2.05, -0.32],
          [-0.2, 0.95],
          [-0.2, -0.32],
          [1.65, 0.95],
          [1.65, -0.32],
        ].map(([tx, tz], idx) => (
          <mesh
            key={`tatami-1f-${idx}`}
            position={[tx, y1 + 0.04, tz]}
            material={m.tatamiMaterial}
            receiveShadow
          >
            <boxGeometry args={[1.8, 0.05, 1.22]} />
          </mesh>
        ))}

        {/* Raised dark-wood timber sanctuary dais (naijin) centered on the north wall */}
        <group name="spiritual-altar-dais" position={[-0.95, y1, -2.5]}>
          <mesh position={[0, 0.14, 0]} material={m.cedarTrim} receiveShadow castShadow>
            <boxGeometry args={[4.2, 0.28, 1.55]} />
          </mesh>
          <mesh position={[0, 0.3, 0.04]} material={m.lacquerRed}>
            <boxGeometry args={[4.28, 0.06, 1.62]} />
          </mesh>

          {/* Ornate altar table (shumidan) */}
          <mesh position={[0, 0.72, -0.18]} material={m.cedarDark} castShadow>
            <boxGeometry args={[2.35, 0.78, 0.74]} />
          </mesh>
          <mesh position={[0, 1.13, -0.18]} material={m.lacquerRed}>
            <boxGeometry args={[2.56, 0.08, 0.88]} />
          </mesh>
          <mesh position={[0, 0.72, 0.2]} material={m.goldAccent}>
            <boxGeometry args={[1.95, 0.56, 0.03]} />
          </mesh>

          {/* Center bronze incense burner (kōro) & glowing amber ember */}
          <group position={[0, 1.18, -0.05]}>
            <mesh position={[0, 0.12, 0]} material={m.bronze}>
              <cylinderGeometry args={[0.19, 0.15, 0.22, 12]} />
            </mesh>
            <mesh position={[0, 0.24, 0]} material={m.lanternCore}>
              <cylinderGeometry args={[0.11, 0.11, 0.04, 10]} />
            </mesh>
          </group>

          {/* Flanking interactive brass altar candlesticks (click to light/extinguish!) */}
          {[-0.86, 0.86].map((cx, idx) => (
            <group
              key={`candle-${cx}`}
              position={[cx, 1.18, -0.12]}
              onClick={(e) => handleToggleCandle(idx, e)}
              onPointerOver={(e) => {
                e.stopPropagation();
                if (isTouchPointer(e)) return;
                onInteractHover?.(
                  `candle-${idx}`,
                  candlesLit[idx] ? 'Extinguish Candle' : 'Light the Candle'
                );
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                if (isTouchPointer(e)) return;
                onInteractHover?.(null, null);
              }}
            >
              <mesh position={[0, 0.22, 0]} material={m.goldAccent}>
                <cylinderGeometry args={[0.04, 0.1, 0.44, 8]} />
              </mesh>
              <mesh position={[0, 0.5, 0]} material={m.plasterWall}>
                <cylinderGeometry args={[0.025, 0.028, 0.14, 8]} />
              </mesh>
              <mesh
                ref={(el) => {
                  flameRefs.current[idx] = el;
                }}
                position={[0, 0.6, 0]}
                material={m.lanternCore}
              >
                <coneGeometry args={[0.036, 0.095, 8]} />
              </mesh>
              {/* Invisible non-overlapping expanded touch hit cylinder (visible candle unchanged) */}
              <mesh position={[0, 0.32, -0.02]}>
                <cylinderGeometry args={[idx === 1 ? 0.21 : 0.24, idx === 1 ? 0.21 : 0.24, 0.86, 8]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
              </mesh>
            </group>
          ))}

          {/* Interactive sacred bronze singing bowl (rin) with visual soundwave ring */}
          <group
            position={[0.45, 1.24, 0.08]}
            onClick={handleBowlClick}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (isTouchPointer(e)) return;
              const cooling = performance.now() - bowlState.current.lastStrikeMs < 1400;
              onInteractHover?.('bowl', cooling ? 'Resonating…' : 'Ring Singing Bowl');
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              if (isTouchPointer(e)) return;
              onInteractHover?.(null, null);
            }}
          >
            <mesh ref={bowlRef} material={m.goldAccent}>
              <cylinderGeometry args={[0.11, 0.075, 0.12, 14]} />
            </mesh>
            {/* Invisible expanded touch hit sphere separated cleanly from the right candlestick */}
            <mesh position={[0, 0.06, 0.05]}>
              <sphereGeometry args={[0.19, 10, 8]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
            <mesh
              ref={bowlWaveRef}
              position={[0, 0.04, 0]}
              rotation={[-Math.PI * 0.5, 0, 0]}
              visible={false}
            >
              <ringGeometry args={[0.11, 0.135, 24]} />
              <meshBasicMaterial
                color="#ffd282"
                transparent
                opacity={0}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>

          {/* Framed sumi-e hanging scroll (kakejiku) behind the altar */}
          <group position={[0, 2.55, -0.78]}>
            <mesh material={m.cedarDark}>
              <boxGeometry args={[1.18, 2.08, 0.06]} />
            </mesh>
            <mesh position={[0, 0, 0.04]} material={m.scrollMaterial}>
              <planeGeometry args={[1.04, 1.94]} />
            </mesh>
            {/* Wooden scroll roller bars */}
            <mesh position={[0, 1.0, 0.05]} rotation={[0, 0, Math.PI * 0.5]} material={m.goldAccent}>
              <cylinderGeometry args={[0.035, 0.035, 1.24, 8]} />
            </mesh>
            <mesh position={[0, -1.0, 0.05]} rotation={[0, 0, Math.PI * 0.5]} material={m.goldAccent}>
              <cylinderGeometry args={[0.035, 0.035, 1.24, 8]} />
            </mesh>
          </group>

          {/* Flanking altar standing lamps */}
          <AndonLantern position={[-1.78, 0.28, 0.22]} scale={0.95} />
          <AndonLantern position={[1.78, 0.28, 0.22]} scale={0.95} />
        </group>

        {/* Prayer cushions arranged calmly facing the central altar */}
        <Zabuton position={[-1.65, y1 + 0.05, 0.25]} red />
        <Zabuton position={[-0.25, y1 + 0.05, 0.25]} red={false} />
        <Zabuton position={[1.15, y1 + 0.05, 0.25]} red />
        <Zabuton position={[-0.95, y1 + 0.05, -0.72]} red={false} />

        {/* West meditation side tea/sutra table */}
        <group position={[-3.75, y1, -0.6]}>
          <mesh position={[0, 0.34, 0]} material={m.cedarWarm} castShadow>
            <boxGeometry args={[1.35, 0.08, 0.88]} />
          </mesh>
          {[
            [-0.56, -0.34],
            [0.56, -0.34],
            [-0.56, 0.34],
            [0.56, 0.34],
          ].map(([lx, lz], idx) => (
            <mesh key={`tl-${idx}`} position={[lx, 0.16, lz]} material={m.cedarDark}>
              <boxGeometry args={[0.08, 0.32, 0.08]} />
            </mesh>
          ))}
          <AndonLantern position={[-0.4, 0.38, -0.18]} scale={0.62} />
          <Zabuton position={[0, 0.02, 0.86]} red={false} />
        </group>

        {/* Interior warm standing lanterns framing entry and stair foot */}
        <AndonLantern position={[-2.15, y1, 2.35]} scale={1.0} />
        <AndonLantern position={[2.25, y1, 2.45]} scale={1.0} />

        {/* Exposed structural interior cedar pillars (kept clear of staircase handrails!) */}
        {[
          [-2.6, 0.55],
          [-2.6, -1.65],
          [2.35, 1.45],
          [2.35, -0.7],
        ].map(([px, pz], idx) => (
          <mesh key={`ipil-${idx}`} position={[px, y1 + 2.65, pz]} material={m.cedarDark} castShadow>
            <cylinderGeometry args={[0.145, 0.165, 5.3, 10]} />
          </mesh>
        ))}

        {/* Coffered timber ceiling beams over West & Central hall (East/NE kept OPEN for staircase!) */}
        {[-2.2, -0.6, 1.0, 2.4].map((bz, idx) => (
          <mesh key={`beam-${idx}`} position={[-1.4, floor2Y - 0.18, bz]} material={m.cedarTrim}>
            <boxGeometry args={[7.8, 0.24, 0.26]} />
          </mesh>
        ))}
        {/* Interior wood soffit ceiling over West/South-West side below 2F floor */}
        <mesh position={[-1.95, floor2Y - 0.04, 0.1]} material={m.cedarDark}>
          <boxGeometry args={[6.9, 0.08, 6.6]} />
        </mesh>

        {/* Subtle decorative timber wainscot paneling along the right/east interior wall */}
        <mesh position={[4.85, y1 + 1.5, -2.5]} material={m.cedarTrim}>
          <boxGeometry args={[1.0, 2.8, 0.08]} />
        </mesh>
        <mesh position={[2.25, y1 + 1.65, -3.28]} material={m.cedarTrim}>
          <boxGeometry args={[0.14, 3.2, 0.12]} />
        </mesh>

        {/* Soft warm interior sanctuary point light (modulated smoothly by candle states!) */}
        <pointLight
          ref={sanctuaryLightRef}
          color={NIGHT_THEME.amberMain}
          intensity={22}
          distance={13}
          decay={1.7}
          position={[-0.6, y1 + 2.85, 0.1]}
        />
      </group>

      {/* ================================================================
          2. PHYSICALLY COHERENT L-SHAPED TIMBER STAIRCASE (1F -> 2F)
          ================================================================ */}
      <group name="interior-grand-staircase">
        {/* Flight 1: East wall ascending North (-Z) from 1F floor (0.28) to mid-landing (3.225) */}
        {f1Steps.map((s, idx) => (
          <group key={`f1-step-${idx}`}>
            {/* Solid cedar tread */}
            <mesh position={[3.65, s.y - 0.04, s.z]} material={m.cedarWarm} receiveShadow castShadow>
              <boxGeometry args={[1.38, 0.08, s.stepD + 0.06]} />
            </mesh>
            {/* Dark recessed riser */}
            <mesh position={[3.65, s.y - s.stepH * 0.55, s.z + s.stepD * 0.48]} material={m.cedarDark}>
              <boxGeometry args={[1.32, s.stepH, 0.04]} />
            </mesh>
          </group>
        ))}
        {/* Angled wooden stringer beams & inner handrail for Flight 1 */}
        <mesh
          position={[2.95, (y1 + midY) * 0.5 + 0.04, 0.4]}
          rotation={[Math.atan2(midY - y1, 3.9), 0, 0]}
          material={m.cedarDark}
        >
          <boxGeometry args={[0.1, 0.24, Math.hypot(3.9, midY - y1) + 0.1]} />
        </mesh>
        <mesh
          position={[2.95, (y1 + midY) * 0.5 + 0.88, 0.4]}
          rotation={[Math.atan2(midY - y1, 3.9), 0, 0]}
          material={m.lacquerRed}
        >
          <boxGeometry args={[0.09, 0.08, Math.hypot(3.9, midY - y1) + 0.2]} />
        </mesh>

        {/* Mid-landing deck in the North-East corner */}
        <mesh position={[3.65, midY - 0.08, -2.35]} material={m.floorboardMaterial} receiveShadow castShadow>
          <boxGeometry args={[1.68, 0.16, 1.68]} />
        </mesh>
        {/* Timber support columns down to 1F floor under the mid-landing */}
        {[
          [2.9, -1.6],
          [4.35, -1.6],
          [2.9, -3.0],
        ].map(([lx, lz], idx) => (
          <mesh key={`lp-${idx}`} position={[lx, (y1 + midY) * 0.5, lz]} material={m.cedarDark}>
            <boxGeometry args={[0.16, midY - y1, 0.16]} />
          </mesh>
        ))}
        {/* Warm landing andon lantern guiding the ascent turn */}
        <AndonLantern position={[4.12, midY, -2.8]} scale={0.88} />
        <pointLight
          color={NIGHT_THEME.amberSoft}
          intensity={10}
          distance={9}
          decay={1.8}
          position={[3.2, midY + 1.4, -2.2]}
        />

        {/* Flight 2: North gallery ascending West (-X) from mid-landing (3.225) to 2F floor (6.17) */}
        {f2Steps.map((s, idx) => (
          <group key={`f2-step-${idx}`}>
            <mesh position={[s.x, s.y - 0.04, -1.86]} material={m.cedarWarm} receiveShadow castShadow>
              <boxGeometry args={[s.stepD + 0.06, 0.08, 1.12]} />
            </mesh>
            <mesh position={[s.x + s.stepD * 0.48, s.y - s.stepH * 0.55, -1.86]} material={m.cedarDark}>
              <boxGeometry args={[0.04, s.stepH, 1.06]} />
            </mesh>
          </group>
        ))}
        {/* Handrail on the south edge of Flight 2 */}
        <mesh
          position={[0.85, (midY + y2) * 0.5 + 0.88, -1.32]}
          rotation={[0, 0, -Math.atan2(y2 - midY, 4.0)]}
          material={m.lacquerRed}
        >
          <boxGeometry args={[Math.hypot(4.0, y2 - midY) + 0.15, 0.08, 0.09]} />
        </mesh>
      </group>

      {/* ================================================================
          3. FIRST FLOOR (2F) CORRIDOR, MEDITATION ROOM & BALCONY ACCESS
             (y = 6.17, modular floor leaves real stairwell opening!)
          ================================================================ */}
      <group name="first-floor-interior">
        {/* Floor slab sections leaving an open stairwell hole at x ∈ [-1.15, +3.0], z ∈ [-2.45, -1.25] */}
        {/* Main front & central corridor floor (z ∈ [-1.25, +2.45]) */}
        <mesh position={[0, y2 - 0.02, 0.6]} rotation={[-Math.PI * 0.5, 0, 0]} material={m.floorboardMaterial} receiveShadow>
          <planeGeometry args={[7.96, 3.7]} />
        </mesh>
        {/* West tatami room rear floor extension (x ∈ [-4.0, -1.15], z ∈ [-2.45, -1.25]) */}
        <mesh position={[-2.58, y2 - 0.02, -1.85]} rotation={[-Math.PI * 0.5, 0, 0]} material={m.floorboardMaterial} receiveShadow>
          <planeGeometry args={[2.86, 1.24]} />
        </mesh>
        {/* East corner floor landing cap (x ∈ [+3.0, +4.0], z ∈ [-2.45, -1.25]) */}
        <mesh position={[3.5, y2 - 0.02, -1.85]} rotation={[-Math.PI * 0.5, 0, 0]} material={m.floorboardMaterial} receiveShadow>
          <planeGeometry args={[1.0, 1.24]} />
        </mesh>

        {/* Safety cedar balustrade along the south edge of the 2F stairwell opening */}
        <group position={[0.92, y2, -1.24]}>
          <mesh position={[0, 0.82, 0]} material={m.lacquerRed}>
            <boxGeometry args={[4.15, 0.08, 0.1]} />
          </mesh>
          <mesh position={[0, 0.44, 0]} material={m.cedarDark}>
            <boxGeometry args={[4.1, 0.06, 0.07]} />
          </mesh>
          {[-2.0, -1.0, 0, 1.0, 2.0].map((bx, idx) => (
            <mesh key={`sb-${idx}`} position={[bx, 0.41, 0]} material={m.cedarDark}>
              <boxGeometry args={[0.08, 0.82, 0.08]} />
            </mesh>
          ))}
        </group>

        {/* West Upper Tatami Meditation Room (Shoin) */}
        {[
          [-2.65, 0.85],
          [-2.65, -0.4],
          [-2.65, -1.65],
        ].map(([tx, tz], idx) => (
          <mesh key={`tatami-2f-${idx}`} position={[tx, y2 + 0.02, tz]} material={m.tatamiMaterial} receiveShadow>
            <boxGeometry args={[2.15, 0.045, 1.18]} />
          </mesh>
        ))}

        {/* Low calligraphy writing desk (fuzukue) inside the upper room */}
        <group position={[-2.65, y2 + 0.04, -0.15]}>
          <mesh position={[0, 0.34, 0]} material={m.cedarWarm} castShadow>
            <boxGeometry args={[1.38, 0.07, 0.72]} />
          </mesh>
          {[
            [-0.58, -0.26],
            [0.58, -0.26],
            [-0.58, 0.26],
            [0.58, 0.26],
          ].map(([lx, lz], idx) => (
            <mesh key={`fl-${idx}`} position={[lx, 0.17, lz]} material={m.cedarDark}>
              <boxGeometry args={[0.07, 0.34, 0.07]} />
            </mesh>
          ))}
          <AndonLantern position={[0.42, 0.38, -0.1]} scale={0.55} />
          <Zabuton position={[-0.1, 0.01, 0.72]} red={false} />
        </group>

        {/* Upper room hanging scroll on the west inner wall */}
        <group position={[-3.92, y2 + 1.55, -0.45]} rotation={[0, Math.PI * 0.5, 0]}>
          <mesh material={m.cedarDark}>
            <boxGeometry args={[0.92, 1.58, 0.05]} />
          </mesh>
          <mesh position={[0, 0, 0.035]} material={m.scrollMaterial}>
            <planeGeometry args={[0.8, 1.44]} />
          </mesh>
        </group>

        {/* East wooden gallery standing lanterns & subtle interior post divider */}
        <AndonLantern position={[2.85, y2, 0.6]} scale={0.85} />
        <AndonLantern position={[-1.25, y2, 1.65]} scale={0.78} />

        {/* Subtle overhead timber ceiling rafters framing the upper floor hall */}
        {[-2.4, -0.8, 0.8, 2.4].map((bx, idx) => (
          <mesh key={`uraf-${idx}`} position={[bx, floor2Y + 3.16, 0]} material={m.cedarTrim}>
            <boxGeometry args={[0.22, 0.2, 4.9]} />
          </mesh>
        ))}

        {/* Soft warm upper chamber illumination */}
        <pointLight
          color={NIGHT_THEME.amberSoft}
          intensity={12}
          distance={10}
          decay={1.8}
          position={[0.2, y2 + 2.1, 0.4]}
        />
      </group>
    </group>
  );
}
