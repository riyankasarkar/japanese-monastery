import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MIST_LAYERS } from '../../config/sceneConfig.js';
import { createMistTextures } from '../../utils/proceduralTextures.js';

// Adapted existing drifting 3D mist clouds tuned for deep indigo twilight depth.
export default function MistLayers({ opacityScale = 1 }) {
  const [mistTextures, setMistTextures] = useState(null);
  const meshRefs = useRef([]);

  useEffect(() => {
    const textures = createMistTextures();
    setMistTextures(textures);
    return () => {
      textures.forEach((texture) => texture.dispose());
    };
  }, []);

  useFrame((state, delta) => {
    const elapsed = state.clock.elapsedTime;
    const step = Math.min(delta, 0.05);

    for (let i = 0; i < MIST_LAYERS.length; i += 1) {
      const mesh = meshRefs.current[i];
      if (!mesh) continue;

      const layer = MIST_LAYERS[i];
      const exitBound = layer.wrapLimit + layer.width * 0.5;
      const nextX = mesh.position.x + layer.speed * step;

      if (layer.speed > 0 && nextX > exitBound) {
        mesh.position.x = -exitBound;
      } else if (layer.speed < 0 && nextX < -exitBound) {
        mesh.position.x = exitBound;
      } else {
        mesh.position.x = nextX;
      }

      mesh.position.y =
        layer.y + Math.sin(elapsed * 0.32 + layer.phase) * layer.bobAmplitude;
    }
  });

  if (!mistTextures) return null;

  return (
    <group name="valley-mist-layers">
      {MIST_LAYERS.map((layer, index) => (
        <mesh
          key={layer.id}
          name={layer.id}
          ref={(el) => {
            meshRefs.current[index] = el;
          }}
          position={[layer.x, layer.y, layer.z]}
          rotation={[0, layer.rotationY || 0, 0]}
          renderOrder={index + 2}
        >
          <planeGeometry args={[layer.width, layer.height]} />
          <meshBasicMaterial
            map={mistTextures[layer.textureIndex % mistTextures.length]}
            color={layer.color}
            transparent
            opacity={layer.opacity * opacityScale}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      ))}
    </group>
  );
}
