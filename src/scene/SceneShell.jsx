import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { LANDMARKS, NIGHT_THEME } from '../config/sceneConfig.js';
import { getAudioDebugState } from '../utils/sanctuaryAudio.js';
import { SanctuaryMaterialsProvider } from './architecture/useSanctuaryMaterials.js';
import MonasteryHall from './architecture/MonasteryHall.jsx';
import Pagoda from './architecture/Pagoda.jsx';
import BellPavilion from './architecture/BellPavilion.jsx';
import ToriiGate from './architecture/ToriiGate.jsx';
import KoiPond from './garden/KoiPond.jsx';
import SecretFlowerGarden from './garden/SecretFlowerGarden.jsx';
import MoonLake from './garden/MoonLake.jsx';
import StoneBridge from './garden/StoneBridge.jsx';
import StoneLanterns from './garden/StoneLanterns.jsx';
import ValleyTerrain from './terrain/ValleyTerrain.jsx';
import MistyMountains from './terrain/MistyMountains.jsx';
import NightSkyDome from './atmosphere/NightSkyDome.jsx';
import MistLayers from './atmosphere/MistLayers.jsx';
import SakuraPetals from './atmosphere/SakuraPetals.jsx';
import CedarForest from './vegetation/CedarForest.jsx';
import BambooGroves from './vegetation/BambooGroves.jsx';
import SakuraTrees from './vegetation/SakuraTrees.jsx';
import CameraRig from './CameraRig.jsx';

// Applies quality preset changes directly onto the live WebGLRenderer & directional light shadow map
// without tearing down the WebGL context or resetting the camera position.
function QualityApplier({ quality, moonLightRef }) {
  const { gl, setDpr } = useThree();

  useEffect(() => {
    const targetDpr = Array.isArray(quality.dpr)
      ? Math.min(window.devicePixelRatio || 1, quality.dpr[1])
      : quality.dpr;
    setDpr(quality.dpr);
    gl.setPixelRatio(targetDpr);
    gl.toneMappingExposure = quality.toneMappingExposure;
    gl.shadowMap.enabled = quality.shadows;
    gl.shadowMap.needsUpdate = true;

    const light = moonLightRef.current;
    if (light) {
      light.castShadow = quality.shadows;
      if (light.shadow) {
        if (light.shadow.mapSize.x !== quality.shadowMapSize) {
          light.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
          if (light.shadow.map) {
            light.shadow.map.dispose();
            light.shadow.map = null;
          }
        }
        light.shadow.needsUpdate = true;
      }
    }

    // Read-only diagnostic snapshot for runtime verification.
    window.__SANCTUARY_DEBUG__ = {
      getQuality: () => ({
        id: quality.id,
        dpr: gl.getPixelRatio(),
        shadowsEnabled: gl.shadowMap.enabled,
        shadowMapSize: moonLightRef.current?.shadow?.mapSize?.x ?? 0,
        pondReflection: quality.pondReflection,
        reflectionRes: quality.reflectionRes,
        envResolution: quality.envResolution,
        cedarCount: quality.cedarCount,
        bambooCulms: quality.bambooCulms,
        petalCount: quality.petalCount,
        starCount: quality.starCount,
        sprayCount: quality.sprayCount,
        splashCount: quality.splashCount,
        lakeFireflyCount: quality.lakeFireflyCount,
        enableSecondaryLights: quality.enableSecondaryLights,
        exposure: gl.toneMappingExposure,
      }),
      getAudio: () => getAudioDebugState(),
    };
  }, [quality, gl, setDpr, moonLightRef]);

  return null;
}

// Full cinematic Dark Indigo Night + Warm Amber Japanese Sanctuary 3D Scene.
export default function SceneShell({
  quality,
  scrollProgress,
  scrollProgressRef,
  rawScrollProgressRef = null,
  exploreMode,
  activeActIndex,
  muted = false,
  onInteractHover = null,
}) {
  const moonLightRef = useRef(null);

  return (
    <SanctuaryMaterialsProvider>
      <QualityApplier quality={quality} moonLightRef={moonLightRef} />
      <color attach="background" args={[NIGHT_THEME.backgroundColor]} />
      <fogExp2 attach="fog" args={[NIGHT_THEME.fogColor, NIGHT_THEME.fogDensity]} />

      {/* Procedural HDR-like twilight environment map scaling dynamically with quality preset */}
      <Environment
        key={`env-${quality.envResolution}`}
        resolution={quality.envResolution}
        frames={1}
        environmentIntensity={0.82}
      >
        <Lightformer
          form="ring"
          intensity={2.2}
          color="#6490d6"
          position={[0, 14, -8]}
          rotation={[Math.PI * 0.5, 0, 0]}
          scale={28}
        />
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#c8ddff"
          position={[-16, 16, 14]}
          rotation={[0.4, -0.5, 0]}
          scale={[22, 14, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#ffb25e"
          position={[0, 5, -8]}
          rotation={[0, 0, 0]}
          scale={[16, 7, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.75}
          color="#243659"
          position={[0, -6, 0]}
          rotation={[-Math.PI * 0.5, 0, 0]}
          scale={[42, 42, 1]}
        />
      </Environment>

      {/* Cool twilight sky / mossy ground ambient bounce */}
      <hemisphereLight
        args={[
          NIGHT_THEME.hemiSkyColor,
          NIGHT_THEME.hemiGroundColor,
          NIGHT_THEME.hemiIntensity,
        ]}
      />

      {/* Primary cool moonlight directional key light with crisp soft shadows */}
      <directionalLight
        ref={moonLightRef}
        color={NIGHT_THEME.moonColor}
        intensity={NIGHT_THEME.moonIntensity}
        position={NIGHT_THEME.moonPosition}
        castShadow={quality.shadows}
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={26}
        shadow-camera-bottom={-22}
        shadow-camera-near={5}
        shadow-camera-far={90}
        shadow-bias={-0.0005}
      />

      {/* Back-right indigo rim light separating dark curved tiled eaves from the midnight sky */}
      <directionalLight
        color={NIGHT_THEME.rimColor}
        intensity={NIGHT_THEME.rimIntensity}
        position={NIGHT_THEME.rimPosition}
      />

      {/* Subtle front fill so weathered cedar wood and granite bridge retain readable grain */}
      <directionalLight
        color={NIGHT_THEME.fillColor}
        intensity={NIGHT_THEME.fillIntensity}
        position={NIGHT_THEME.fillPosition}
      />

      {/* Warm amber glow radiating outward from the monumental monastery facade & upper gallery */}
      <pointLight
        color={NIGHT_THEME.amberMain}
        intensity={28}
        distance={24}
        decay={1.7}
        position={[0.8, 5.4, -5.6]}
      />
      <pointLight
        color={NIGHT_THEME.amberWarm}
        intensity={20}
        distance={18}
        decay={1.7}
        position={[0.8, 9.8, -7.0]}
      />
      {/* Warm pagoda & optional bell pavilion accent glows */}
      <pointLight
        color={NIGHT_THEME.amberSoft}
        intensity={22}
        distance={18}
        decay={1.8}
        position={[-13.4, 6.2, -9.2]}
      />
      {quality.enableSecondaryLights && (
        <pointLight
          color={NIGHT_THEME.amberSoft}
          intensity={14}
          distance={14}
          decay={1.8}
          position={[12.0, 3.8, -6.8]}
        />
      )}

      {/* Atmosphere & Distant Backdrop */}
      <NightSkyDome starCount={quality.starCount} />
      <MistyMountains />
      <MistLayers opacityScale={quality.mistOpacityScale} />
      <SakuraPetals count={quality.petalCount} />

      {/* Ground Terrain & Stepping Stones */}
      <ValleyTerrain />

      {/* Hero Architecture */}
      <MonasteryHall
        position={LANDMARKS.monastery.position}
        rotationY={LANDMARKS.monastery.rotationY}
        castShadow={quality.shadows}
        scrollProgressRef={scrollProgressRef}
        muted={muted}
        onInteractHover={onInteractHover}
      />
      <Pagoda
        position={LANDMARKS.pagoda.position}
        rotationY={LANDMARKS.pagoda.rotationY}
        castShadow={quality.shadows}
      />
      <BellPavilion
        position={LANDMARKS.bellPavilion.position}
        rotationY={LANDMARKS.bellPavilion.rotationY}
        castShadow={quality.shadows}
        muted={muted}
        onInteractHover={onInteractHover}
      />
      <ToriiGate
        position={LANDMARKS.torii.position}
        rotationY={LANDMARKS.torii.rotationY}
        castShadow={quality.shadows}
      />

      {/* Water, Bridge & Lanterns */}
      <KoiPond
        pondReflection={quality.pondReflection}
        reflectionRes={quality.reflectionRes}
      />
      <SecretFlowerGarden
        density={quality.flowerDensity}
        butterflyCount={quality.butterflyCount}
        enableSecondaryLights={quality.enableSecondaryLights}
        castShadow={quality.shadows}
      />
      <MoonLake
        pondReflection={quality.pondReflection}
        reflectionRes={quality.lakeReflectionRes}
        sprayCount={quality.sprayCount}
        splashCount={quality.splashCount}
        lakeFireflyCount={quality.lakeFireflyCount}
        castShadow={quality.shadows}
      />
      <StoneBridge castShadow={quality.shadows} />
      <StoneLanterns
        castShadow={quality.shadows}
        enableSecondaryLights={quality.enableSecondaryLights}
      />

      {/* Forest, Bamboo & Cherry Blossoms */}
      <CedarForest count={quality.cedarCount} castShadow={quality.shadows} />
      <BambooGroves count={quality.bambooCulms} />
      <SakuraTrees />

      {/* GSAP Cinematic Camera Journey & Exploration Mode */}
      <CameraRig
        scrollProgress={scrollProgress}
        scrollProgressRef={scrollProgressRef}
        rawScrollProgressRef={rawScrollProgressRef}
        exploreMode={exploreMode}
        activeActIndex={activeActIndex}
      />
    </SanctuaryMaterialsProvider>
  );
}
