import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import JapaneseRoof from './JapaneseRoof.jsx';
import { useSanctuaryMaterials } from './useSanctuaryMaterials.js';
import { playTempleBell } from '../../utils/sanctuaryAudio.js';

const BELL_COOLDOWN_MS = 3500;

// Intimate Japanese temple bell pavilion (Shōrō) flanking the right side of the sanctuary terrace.
// Houses a clickable suspended bronze bonshō bell with realistic damped pendulum swing and audio resonance.
export default function BellPavilion({
  position = [11.6, 1.5, -8.2],
  rotationY = -0.32,
  castShadow = true,
  muted = false,
  onInteractHover = null,
}) {
  const m = useSanctuaryMaterials();
  const bellPivotRef = useRef(null);
  const pulseRingRef = useRef(null);
  const swingState = useRef({ active: false, elapsed: 0, lastStrikeMs: 0 });

  const handleBellClick = (event) => {
    event.stopPropagation();
    const now = performance.now();
    if (now - swingState.current.lastStrikeMs < BELL_COOLDOWN_MS) return;

    swingState.current.lastStrikeMs = now;
    swingState.current.active = true;
    swingState.current.elapsed = 0;
    playTempleBell(muted);
    onInteractHover?.('bell', 'Resonating…');
  };

  const handlePointerOver = (event) => {
    event.stopPropagation();
    const pointerType = event.pointerType || event.nativeEvent?.pointerType;
    if (pointerType === 'touch') return;
    const cooling = performance.now() - swingState.current.lastStrikeMs < BELL_COOLDOWN_MS;
    onInteractHover?.('bell', cooling ? 'Resonating…' : 'Ring the Bell');
  };

  const handlePointerOut = (event) => {
    event.stopPropagation();
    onInteractHover?.(null, null);
  };

  // Realistic damped pendulum swing + subtle golden acoustic ripple expanding outward from the rim.
  useFrame((_, delta) => {
    const s = swingState.current;
    if (!s.active) return;

    s.elapsed += Math.min(delta, 0.05);
    const t = s.elapsed;

    if (bellPivotRef.current) {
      const damping = Math.exp(-t * 0.62);
      const angle = Math.sin(t * 4.4) * 0.24 * damping;
      bellPivotRef.current.rotation.z = angle;
      bellPivotRef.current.rotation.x = Math.sin(t * 2.1) * 0.04 * damping;
    }

    if (pulseRingRef.current) {
      const ringProgress = Math.min(1, t / 2.2);
      const scale = 0.65 + ringProgress * 2.6;
      pulseRingRef.current.scale.set(scale, scale, scale);
      pulseRingRef.current.material.opacity = Math.max(0, (1 - ringProgress) * 0.45);
      pulseRingRef.current.visible = ringProgress < 1;
    }

    if (t > 8.5) {
      s.active = false;
      if (bellPivotRef.current) {
        bellPivotRef.current.rotation.set(0, 0, 0);
      }
      if (pulseRingRef.current) {
        pulseRingRef.current.visible = false;
      }
    }
  });

  return (
    <group name="shoro-bell-pavilion" position={position} rotation={[0, rotationY, 0]}>
      {/* Granite base platform */}
      <mesh position={[0, 0.34, 0]} material={m.graniteDark} receiveShadow castShadow={castShadow}>
        <boxGeometry args={[4.4, 0.68, 4.4]} />
      </mesh>
      <mesh position={[0, 0.78, 0]} material={m.granite} receiveShadow>
        <boxGeometry args={[3.8, 0.24, 3.8]} />
      </mesh>

      {/* Four slightly inward-battered timber corner posts */}
      {[
        [-1.32, -1.32, 0.08, 0.08],
        [1.32, -1.32, -0.08, 0.08],
        [-1.32, 1.32, 0.08, -0.08],
        [1.32, 1.32, -0.08, -0.08],
      ].map(([px, pz, rx, rz], idx) => (
        <mesh
          key={`bpost-${idx}`}
          position={[px, 2.38, pz]}
          rotation={[rz, 0, rx]}
          material={m.cedarDark}
          castShadow={castShadow}
        >
          <cylinderGeometry args={[0.13, 0.16, 3.1, 10]} />
        </mesh>
      ))}

      {/* Upper timber collar frame */}
      <mesh position={[0, 3.82, 1.2]} material={m.cedarTrim}>
        <boxGeometry args={[2.8, 0.22, 0.22]} />
      </mesh>
      <mesh position={[0, 3.82, -1.2]} material={m.cedarTrim}>
        <boxGeometry args={[2.8, 0.22, 0.22]} />
      </mesh>
      <mesh position={[1.2, 3.82, 0]} material={m.cedarTrim}>
        <boxGeometry args={[0.22, 0.22, 2.6]} />
      </mesh>
      <mesh position={[-1.2, 3.82, 0]} material={m.cedarTrim}>
        <boxGeometry args={[0.22, 0.22, 2.6]} />
      </mesh>

      {/* Interactive suspended bronze temple bell (bonshō) pivoted from top hook */}
      <group
        ref={bellPivotRef}
        position={[0, 3.62, 0]}
        onClick={handleBellClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {/* Top suspension rod */}
        <mesh position={[0, -0.22, 0]} material={m.bronze}>
          <cylinderGeometry args={[0.06, 0.06, 0.62, 8]} />
        </mesh>
        {/* Main bell body */}
        <mesh position={[0, -1.3, 0]} material={m.bronze} castShadow={castShadow}>
          <cylinderGeometry args={[0.42, 0.56, 1.35, 16]} />
        </mesh>
        {/* Domed bell crown */}
        <mesh position={[0, -0.62, 0]} material={m.bronze}>
          <sphereGeometry args={[0.42, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        </mesh>
        {/* Gold strike rim */}
        <mesh position={[0, -1.96, 0]} rotation={[Math.PI * 0.5, 0, 0]} material={m.goldAccent}>
          <torusGeometry args={[0.56, 0.04, 6, 16]} />
        </mesh>
        {/* Invisible expanded touch hit cylinder (keeps visible bell geometry unchanged) */}
        <mesh position={[0, -1.25, 0]}>
          <cylinderGeometry args={[0.82, 0.88, 1.95, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
        {/* Expanding golden acoustic shimmer ring visible during strike */}
        <mesh
          ref={pulseRingRef}
          position={[0, -1.95, 0]}
          rotation={[-Math.PI * 0.5, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.62, 0.72, 28]} />
          <meshBasicMaterial
            color="#ffcb78"
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Subtle hanging paper lantern glowing inside the pavilion */}
      <mesh position={[0, 1.48, 0.85]} material={m.lanternCore}>
        <cylinderGeometry args={[0.11, 0.09, 0.28, 6]} />
      </mesh>

      {/* Curved tiled roof */}
      <JapaneseRoof
        position={[0, 3.92, 0]}
        width={5.6}
        depth={5.6}
        ridgeLength={1.2}
        height={1.65}
        thickness={0.16}
        cornerLift={0.42}
        rafterCountX={9}
        rafterCountZ={9}
        useSmallTiles
        showRidgeFinials
        castShadow={castShadow}
      />
    </group>
  );
}
