import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { SKY_CONFIG } from '../../config/sceneConfig.js';
import { createDawnSkyTexture } from '../../utils/proceduralTextures.js';

// Real 3D inverted sphere surrounding the entire valley with a procedural Dawn Mist sky gradient
// and subtle integrated sunrise glow. Uses fog={false} so distant haze never flattens the sky.
export default function DawnSkyDome() {
  const [skyTexture, setSkyTexture] = useState(null);

  // Create and dispose the CanvasTexture inside useEffect so React 19 StrictMode stays safe.
  useEffect(() => {
    const texture = createDawnSkyTexture(SKY_CONFIG);
    setSkyTexture(texture);

    return () => {
      texture.dispose();
    };
  }, []);

  if (!skyTexture) return null;

  // In Three.js SphereGeometry, u = 0.5 starts facing +X.
  // Rotating +PI/2 aims u = 0.5 straight ahead (-Z); subtracting sunAzimuth shifts it softly right.
  const domeRotationY = Math.PI / 2 - SKY_CONFIG.sun.azimuthOffset;

  return (
    <mesh
      name="dawn-sky-dome"
      rotation={[0, domeRotationY, 0]}
      renderOrder={-1}
    >
      <sphereGeometry
        args={[
          SKY_CONFIG.radius,
          SKY_CONFIG.widthSegments,
          SKY_CONFIG.heightSegments,
        ]}
      />
      <meshBasicMaterial
        map={skyTexture}
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}
