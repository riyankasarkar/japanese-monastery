import { createContext, createElement, useContext, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  createCalligraphyPlaqueTexture,
  createCedarWoodTextures,
  createFloorboardTexture,
  createGraniteStoneTextures,
  createHangingScrollTexture,
  createRoofTileTextures,
  createShojiTexture,
  createTatamiTexture,
} from '../../utils/proceduralTextures.js';
import { NIGHT_THEME } from '../../config/sceneConfig.js';

const MaterialsContext = createContext(null);

// Provides one shared set of procedural PBR textures & materials for all architecture
// and stonework so GPU memory and shader compilation stay minimal on 8GB RAM laptops.
export function SanctuaryMaterialsProvider({ children }) {
  const bundle = useMemo(() => {
    const roofTex = createRoofTileTextures(5, 3);
    const roofTexSmall = createRoofTileTextures(3, 2);
    const cedarTex = createCedarWoodTextures(2, 2);
    const graniteTex = createGraniteStoneTextures(3, 2);
    const shojiTex = createShojiTexture(4, 7);
    const shojiTexWide = createShojiTexture(6, 6);
    const plaqueTex = createCalligraphyPlaqueTexture('静寂');
    const tatamiTex = createTatamiTexture(1, 1);
    const floorTex = createFloorboardTexture(4, 3);
    const scrollTex = createHangingScrollTexture();

    const roofMaterial = new THREE.MeshStandardMaterial({
      color: '#63789c',
      map: roofTex.map,
      bumpMap: roofTex.bumpMap,
      bumpScale: 0.14,
      roughnessMap: roofTex.roughnessMap,
      roughness: 0.72,
      metalness: 0.18,
    });

    const roofMaterialSmall = new THREE.MeshStandardMaterial({
      color: '#5f7496',
      map: roofTexSmall.map,
      bumpMap: roofTexSmall.bumpMap,
      bumpScale: 0.11,
      roughnessMap: roofTexSmall.roughnessMap,
      roughness: 0.74,
      metalness: 0.16,
    });

    const ridgeMaterial = new THREE.MeshStandardMaterial({
      color: '#3c4b66',
      roughness: 0.56,
      metalness: 0.28,
    });

    const cedarDark = new THREE.MeshStandardMaterial({
      color: '#735340',
      map: cedarTex.map,
      bumpMap: cedarTex.bumpMap,
      bumpScale: 0.05,
      roughness: 0.82,
      metalness: 0.04,
    });

    const cedarTrim = new THREE.MeshStandardMaterial({
      color: '#573c2e',
      map: cedarTex.map,
      bumpMap: cedarTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.78,
      metalness: 0.05,
    });

    const cedarWarm = new THREE.MeshStandardMaterial({
      color: '#8e664b',
      map: cedarTex.map,
      bumpMap: cedarTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.76,
      metalness: 0.03,
    });

    const lacquerRed = new THREE.MeshStandardMaterial({
      color: '#913830',
      map: cedarTex.map,
      bumpMap: cedarTex.bumpMap,
      bumpScale: 0.025,
      roughness: 0.52,
      metalness: 0.1,
    });

    const granite = new THREE.MeshStandardMaterial({
      color: '#7e8899',
      map: graniteTex.map,
      bumpMap: graniteTex.bumpMap,
      bumpScale: 0.1,
      roughness: 0.88,
      metalness: 0.04,
    });

    const graniteLight = new THREE.MeshStandardMaterial({
      color: '#99a4b5',
      map: graniteTex.map,
      bumpMap: graniteTex.bumpMap,
      bumpScale: 0.07,
      roughness: 0.86,
      metalness: 0.03,
    });

    const graniteDark = new THREE.MeshStandardMaterial({
      color: '#586070',
      map: graniteTex.map,
      bumpMap: graniteTex.bumpMap,
      bumpScale: 0.09,
      roughness: 0.92,
      metalness: 0.04,
    });

    const plasterWall = new THREE.MeshStandardMaterial({
      color: '#b0aba0',
      roughness: 0.92,
      metalness: 0.02,
    });

    const bronze = new THREE.MeshStandardMaterial({
      color: '#6b6049',
      roughness: 0.4,
      metalness: 0.72,
    });

    const goldAccent = new THREE.MeshStandardMaterial({
      color: '#d4ab55',
      roughness: 0.34,
      metalness: 0.76,
    });

    const plaqueMaterial = new THREE.MeshStandardMaterial({
      map: plaqueTex,
      emissive: new THREE.Color('#6b481b'),
      emissiveMap: plaqueTex,
      emissiveIntensity: 0.35,
      roughness: 0.58,
      metalness: 0.18,
    });

    const shojiMain = new THREE.MeshStandardMaterial({
      map: shojiTex,
      emissive: new THREE.Color(NIGHT_THEME.shojiGlow),
      emissiveMap: shojiTex,
      emissiveIntensity: 1.65,
      roughness: 0.88,
      metalness: 0.0,
    });

    const shojiUpper = new THREE.MeshStandardMaterial({
      map: shojiTexWide,
      emissive: new THREE.Color(NIGHT_THEME.amberMain),
      emissiveMap: shojiTexWide,
      emissiveIntensity: 1.35,
      roughness: 0.88,
      metalness: 0.0,
    });

    const lanternCore = new THREE.MeshBasicMaterial({
      color: '#ffbe61',
    });

    const tatamiMaterial = new THREE.MeshStandardMaterial({
      map: tatamiTex,
      roughness: 0.92,
      metalness: 0.0,
    });

    const floorboardMaterial = new THREE.MeshStandardMaterial({
      color: '#8f694c',
      map: floorTex,
      roughness: 0.54,
      metalness: 0.06,
    });

    const scrollMaterial = new THREE.MeshStandardMaterial({
      map: scrollTex,
      roughness: 0.86,
      metalness: 0.02,
    });

    // Double-sided shoji paper for physical sliding entrance & balcony doors (visible outside AND inside!).
    const shojiDoor = new THREE.MeshStandardMaterial({
      map: shojiTex,
      emissive: new THREE.Color(NIGHT_THEME.shojiGlow),
      emissiveMap: shojiTex,
      emissiveIntensity: 1.35,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });

    const plasterInterior = new THREE.MeshStandardMaterial({
      color: '#4c4036',
      roughness: 0.94,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });

    const cushionRed = new THREE.MeshStandardMaterial({
      color: '#6b2c2a',
      roughness: 0.9,
      metalness: 0.0,
    });

    const cushionIndigo = new THREE.MeshStandardMaterial({
      color: '#25354f',
      roughness: 0.9,
      metalness: 0.0,
    });

    const textures = [
      roofTex.map,
      roofTex.bumpMap,
      roofTex.roughnessMap,
      roofTexSmall.map,
      roofTexSmall.bumpMap,
      roofTexSmall.roughnessMap,
      cedarTex.map,
      cedarTex.bumpMap,
      graniteTex.map,
      graniteTex.bumpMap,
      shojiTex,
      shojiTexWide,
      plaqueTex,
      tatamiTex,
      floorTex,
      scrollTex,
    ];

    const materials = [
      roofMaterial,
      roofMaterialSmall,
      ridgeMaterial,
      cedarDark,
      cedarTrim,
      cedarWarm,
      lacquerRed,
      granite,
      graniteLight,
      graniteDark,
      plasterWall,
      bronze,
      goldAccent,
      plaqueMaterial,
      shojiMain,
      shojiUpper,
      lanternCore,
      tatamiMaterial,
      floorboardMaterial,
      scrollMaterial,
      shojiDoor,
      plasterInterior,
      cushionRed,
      cushionIndigo,
    ];

    return {
      roofMaterial,
      roofMaterialSmall,
      ridgeMaterial,
      cedarDark,
      cedarTrim,
      cedarWarm,
      lacquerRed,
      granite,
      graniteLight,
      graniteDark,
      plasterWall,
      bronze,
      goldAccent,
      plaqueMaterial,
      shojiMain,
      shojiUpper,
      lanternCore,
      tatamiMaterial,
      floorboardMaterial,
      scrollMaterial,
      shojiDoor,
      plasterInterior,
      cushionRed,
      cushionIndigo,
      dispose: () => {
        textures.forEach((t) => t.dispose());
        materials.forEach((m) => m.dispose());
      },
    };
  }, []);

  useEffect(() => () => bundle.dispose(), [bundle]);

  return createElement(MaterialsContext.Provider, { value: bundle }, children);
}

export function useSanctuaryMaterials() {
  const ctx = useContext(MaterialsContext);
  if (!ctx) {
    throw new Error('useSanctuaryMaterials must be used within SanctuaryMaterialsProvider');
  }
  return ctx;
}
