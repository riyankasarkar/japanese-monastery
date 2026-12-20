import { Component, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMERA_CONFIG } from '../config/sceneConfig.js';
import SceneShell from './SceneShell.jsx';

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError?.('webgl-unavailable');
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export default function SanctuaryCanvas({
  quality,
  scrollProgress = 0,
  scrollProgressRef,
  rawScrollProgressRef = null,
  exploreMode,
  activeActIndex,
  muted = false,
  isInteractiveHover = false,
  onInteractHover = null,
  onWebGLError,
  onWebGLRecovered,
  onSceneReady,
}) {
  const cleanupListenersRef = useRef(null);

  useEffect(() => {
    return () => {
      cleanupListenersRef.current?.();
      cleanupListenersRef.current = null;
    };
  }, []);

  const handleCreated = ({ gl }) => {
    const canvas = gl.domElement;

    const handleContextLost = (event) => {
      event.preventDefault();
      onWebGLError?.('context-lost');
    };

    const handleContextRestored = () => {
      onWebGLRecovered?.();
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    cleanupListenersRef.current = () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
    };

    // Signal loading screen after first frame paints.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        onSceneReady?.();
      });
    });
  };

  const handleWheelCapture = (event) => {
    // Prevent wheel zooming in Explore mode from scrolling the underlying narrative chapters.
    if (exploreMode) {
      event.stopPropagation();
    }
  };

  return (
    <div
      className={`canvas-wrapper ${isInteractiveHover ? 'is-pointer' : ''}`}
      aria-label="Interactive 3D Japanese mountain monastery"
      onWheel={handleWheelCapture}
      style={exploreMode ? { touchAction: 'none', overscrollBehavior: 'none' } : undefined}
    >
      <CanvasErrorBoundary onError={onWebGLError}>
        <Canvas
          shadows={quality.shadows}
          dpr={quality.dpr}
          camera={{
            position: CAMERA_CONFIG.position,
            fov: CAMERA_CONFIG.fov,
            near: CAMERA_CONFIG.near,
            far: CAMERA_CONFIG.far,
          }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: quality.toneMappingExposure,
          }}
          onCreated={handleCreated}
        >
          <SceneShell
            quality={quality}
            scrollProgress={scrollProgress}
            scrollProgressRef={scrollProgressRef}
            rawScrollProgressRef={rawScrollProgressRef}
            exploreMode={exploreMode}
            activeActIndex={activeActIndex}
            muted={muted}
            onInteractHover={onInteractHover}
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
