import { useCallback, useEffect, useRef, useState } from 'react';
import { CAMERA_ACTS, PERFORMANCE_CONFIG, QUALITY_PRESETS } from './config/sceneConfig.js';
import {
  cleanupSanctuaryAudio,
  enableSoundWithAmbience,
  ensureAudioReady,
  initSanctuaryAudio,
  setMasterMuted,
  setWaterfallProximity,
} from './utils/sanctuaryAudio.js';
import SanctuaryCanvas from './scene/SanctuaryCanvas.jsx';
import EditorialUI from './components/EditorialUI.jsx';
import AudioTestPanel from './components/AudioTestPanel.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import WebGLFallback from './components/WebGLFallback.jsx';

// Select LOW automatically on low-memory or compact mobile devices ONLY when the user has
// not already saved a quality preference in localStorage.
function detectDefaultQuality() {
  if (typeof window === 'undefined') return PERFORMANCE_CONFIG.defaultQuality;
  const lowMemory =
    typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
  const isCompactTouch =
    window.matchMedia?.('(pointer: coarse)').matches && window.innerWidth <= 768;
  const lowCoreMobile =
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 4 &&
    window.innerWidth <= 900;
  if (lowMemory || isCompactTouch || lowCoreMobile) {
    return 'low';
  }
  return PERFORMANCE_CONFIG.defaultQuality;
}

export default function App() {
  const [webglIssue, setWebglIssue] = useState(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [qualityId, setQualityId] = useState(() => {
    try {
      const saved = window.localStorage.getItem('sanctuary-quality');
      return saved && QUALITY_PRESETS[saved] ? saved : detectDefaultQuality();
    } catch {
      return detectDefaultQuality();
    }
  });
  const [activeActIndex, setActiveActIndex] = useState(0);
  const [exploreMode, setExploreMode] = useState(false);
  // Start muted so background ambience ONLY begins after visitor explicitly enables Sound ON.
  const [muted, setMuted] = useState(true);
  const [interactHint, setInteractHint] = useState(null);
  const scrollProgressRef = useRef(0);
  const rawScrollProgressRef = useRef(0);
  const activeActIndexRef = useRef(0);
  const hintClearTimer = useRef(null);

  const quality = QUALITY_PRESETS[qualityId] || QUALITY_PRESETS.medium;

  const handleWebGLError = useCallback((reason) => {
    setWebglIssue(reason);
    setSceneReady(true);
  }, []);

  const handleWebGLRecovered = useCallback(() => {
    setWebglIssue(null);
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  // Safety timeout so loading overlay clears briskly once the GPU initializes.
  useEffect(() => {
    const timer = setTimeout(() => setSceneReady(true), 1800);
    return () => clearTimeout(timer);
  }, []);

  // Lock page scrolling strictly when Explore mode is active so wheel zooms never drift chapters.
  useEffect(() => {
    document.documentElement.style.overflow = exploreMode ? 'hidden' : '';
    document.body.classList.toggle('explore-active', exploreMode);
    return () => {
      document.documentElement.style.overflow = '';
      document.body.classList.remove('explore-active');
    };
  }, [exploreMode]);

  // Passive scroll listener writing directly to a ref so scrolling NEVER re-renders React per frame.
  // activeActIndex state updates ONLY when the visitor actually crosses into a different stage.
  useEffect(() => {
    const updateScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) {
        rawScrollProgressRef.current = 0;
        if (activeActIndexRef.current !== 0) {
          activeActIndexRef.current = 0;
          setActiveActIndex(0);
        }
        return;
      }
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      rawScrollProgressRef.current = p;
      // Swell waterfall ambience smoothly as visitor approaches Moon Lake (0.78) & Waterfall (1.0).
      const wfLevel = Math.max(0, Math.min(1, (p - 0.62) / 0.35));
      setWaterfallProximity(wfLevel);
      // Match nearest narrative stage by act progress threshold.
      let nearest = 0;
      let bestDist = Infinity;
      CAMERA_ACTS.forEach((act, idx) => {
        const d = Math.abs(p - act.progress);
        if (d < bestDist) {
          bestDist = d;
          nearest = idx;
        }
      });
      if (nearest !== activeActIndexRef.current) {
        activeActIndexRef.current = nearest;
        setActiveActIndex(nearest);
      }
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  const handleSelectAct = useCallback((idx) => {
    setExploreMode(false);
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const act = CAMERA_ACTS[idx] || CAMERA_ACTS[0];
    const targetY = act.progress * Math.max(0, maxScroll);
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const handleToggleExplore = useCallback(() => {
    setExploreMode((prev) => !prev);
  }, []);

  // Persist quality preset cleanly across stage changes and reloads.
  const handleSelectQuality = useCallback((id) => {
    if (!QUALITY_PRESETS[id]) return;
    setQualityId(id);
    try {
      window.localStorage.setItem('sanctuary-quality', id);
    } catch {
      // Ignore storage failures in restricted browsing modes.
    }
  }, []);

  // Preload local audio samples on mount and pause/clean up gracefully on unmount.
  useEffect(() => {
    initSanctuaryAudio();
    return () => {
      cleanupSanctuaryAudio();
    };
  }, []);

  // Prepare audio safely on first pointer/keyboard gesture.
  useEffect(() => {
    const unlock = () => {
      ensureAudioReady();
    };
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    if (next) {
      setMasterMuted(true);
    } else {
      // Run side effect strictly OUTSIDE setState updater so React 19 StrictMode never double-fires!
      enableSoundWithAmbience();
    }
  }, [muted]);

  const handleRequestUnmute = useCallback(() => {
    setMuted(false);
    setMasterMuted(false);
  }, []);

  const handleInteractHover = useCallback((id, label) => {
    clearTimeout(hintClearTimer.current);
    if (!id || !label) {
      setInteractHint(null);
      return;
    }
    setInteractHint({ id, label });
    // Gently clear transient touch tap / cooldown labels after a few seconds.
    if (label === 'Resonating…') {
      hintClearTimer.current = setTimeout(() => setInteractHint(null), 2400);
    }
  }, []);

  useEffect(() => () => clearTimeout(hintClearTimer.current), []);

  return (
    <main className="app-shell">
      <SanctuaryCanvas
        quality={quality}
        scrollProgressRef={scrollProgressRef}
        rawScrollProgressRef={rawScrollProgressRef}
        exploreMode={exploreMode}
        activeActIndex={activeActIndex}
        muted={muted}
        isInteractiveHover={Boolean(interactHint)}
        onInteractHover={handleInteractHover}
        onWebGLError={handleWebGLError}
        onWebGLRecovered={handleWebGLRecovered}
        onSceneReady={handleSceneReady}
      />

      {webglIssue ? (
        <WebGLFallback reason={webglIssue} />
      ) : (
        <EditorialUI
          activeActIndex={activeActIndex}
          qualityId={qualityId}
          exploreMode={exploreMode}
          muted={muted}
          interactHint={interactHint}
          onSelectAct={handleSelectAct}
          onSelectQuality={handleSelectQuality}
          onToggleExplore={handleToggleExplore}
          onToggleMute={handleToggleMute}
        />
      )}

      <LoadingScreen ready={sceneReady} />
      {!webglIssue && (
        <AudioTestPanel muted={muted} onRequestUnmute={handleRequestUnmute} />
      )}
    </main>
  );
}
