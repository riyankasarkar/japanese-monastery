import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { LANDMARKS, SKY_CONFIG } from '../../config/sceneConfig.js';
import { createNightSkyTexture } from '../../utils/proceduralTextures.js';
import { createMoonSurfaceTexture } from '../../utils/beautificationTextures.js';
import { createSeededRandom } from '../../utils/terrainMath.js';

// Deep midnight-blue & indigo twilight sky dome with integrated moon halo, clouds,
// and lightweight GPU point starfield.
export default function NightSkyDome({ starCount = 650 }) {
  const [skyTexture, setSkyTexture] = useState(null);

  useEffect(() => {
    const texture = createNightSkyTexture(SKY_CONFIG);
    setSkyTexture(texture);
    return () => texture.dispose();
  }, []);

  const starGeometry = useMemo(() => {
    const rand = createSeededRandom(1201);
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const color = new THREE.Color();

    for (let i = 0; i < starCount; i += 1) {
      const azimuth = rand() * Math.PI * 2;
      const elevation = 0.08 + Math.pow(rand(), 0.78) * (Math.PI * 0.42);
      const radius = SKY_CONFIG.radius - 12;

      positions[i * 3] = Math.cos(elevation) * Math.cos(azimuth) * radius;
      positions[i * 3 + 1] = Math.sin(elevation) * radius;
      positions[i * 3 + 2] = Math.cos(elevation) * Math.sin(azimuth) * radius;

      const hue = rand() < 0.25 ? 0.6 : rand() < 0.5 ? 0.12 : 0.58;
      const sat = rand() < 0.35 ? 0.38 : 0.14;
      const light = 0.72 + rand() * 0.28;
      color.setHSL(hue, sat, light);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geometry;
  }, [starCount]);

  useEffect(() => {
    return () => starGeometry.dispose();
  }, [starGeometry]);

  const moonGlowTexture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
    g.addColorStop(0.0, 'rgba(242, 247, 255, 0.85)');
    g.addColorStop(0.24, 'rgba(182, 210, 255, 0.42)');
    g.addColorStop(0.55, 'rgba(92, 134, 210, 0.14)');
    g.addColorStop(1.0, 'rgba(40, 68, 128, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const moonSurfaceTexture = useMemo(() => createMoonSurfaceTexture(), []);
  useEffect(() => () => moonSurfaceTexture.dispose(), [moonSurfaceTexture]);

  useEffect(() => () => moonGlowTexture.dispose(), [moonGlowTexture]);

  if (!skyTexture) return null;

  const domeRotationY = Math.PI / 2 - SKY_CONFIG.moon.azimuthOffset;

  return (
    <group name="night-sky-group">
      <mesh name="night-sky-dome" rotation={[0, domeRotationY, 0]} renderOrder={-2}>
        <sphereGeometry
          args={[SKY_CONFIG.radius, SKY_CONFIG.widthSegments, SKY_CONFIG.heightSegments]}
        />
        <meshBasicMaterial
          map={skyTexture}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      <points name="night-starfield" geometry={starGeometry} renderOrder={-1}>
        <pointsMaterial
          size={1.05}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.78}
          depthWrite={false}
          fog={false}
        />
      </points>

      {/* Luminous 3D Full Moon with cratered lunar surface detail & silky radial atmospheric glow */}
      <group name="luminous-full-moon" position={LANDMARKS.fullMoon.position}>
        <mesh rotation={[0, -Math.PI * 0.5, 0]}>
          <sphereGeometry args={[LANDMARKS.fullMoon.radius, 32, 24]} />
          <meshBasicMaterial map={moonSurfaceTexture} color="#f5f8ff" fog={false} />
        </mesh>
        <sprite scale={[LANDMARKS.fullMoon.radius * 5.2, LANDMARKS.fullMoon.radius * 5.2, 1]}>
          <spriteMaterial
            map={moonGlowTexture}
            transparent
            opacity={0.78}
            depthWrite={false}
            fog={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      </group>
    </group>
  );
}
