// Reliable HTML5 <audio> sample engine for THE SILENT SANCTUARY.
// Replaces synthetic Web Audio oscillators with real locally bundled recordings in /public/audio/.
// Features: preloading, per-file load/playback status tracking, structured diagnostic logging,
// safe mute/unmute across all elements (including layered looping ambience), and clean unmount disposal.

const TRACK_DEFS = {
  bell: {
    id: 'bell',
    label: 'Temple Bell',
    src: `${import.meta.env.BASE_URL}audio/temple-bell.ogg`,
    volume: 0.85,
    loop: false,
  },
  bowl: {
    id: 'bowl',
    label: 'Singing Bowl',
    src: `${import.meta.env.BASE_URL}audio/singing-bowl.ogg`,
    volume: 0.78,
    loop: false,
  },
  shoji: {
    id: 'shoji',
    label: 'Shoji Doors',
    src: `${import.meta.env.BASE_URL}audio/shoji-slide.ogg`,
    volume: 0.72,
    loop: false,
  },
  candleLight: {
    id: 'candleLight',
    label: 'Candle Light',
    src: `${import.meta.env.BASE_URL}audio/candle-light.wav`,
    volume: 0.75,
    loop: false,
  },
  candleBlow: {
    id: 'candleBlow',
    label: 'Candle Blow',
    src: `${import.meta.env.BASE_URL}audio/candle-blow.wav`,
    volume: 0.65,
    loop: false,
  },
  crickets: {
    id: 'crickets',
    label: 'Night Crickets',
    src: `${import.meta.env.BASE_URL}audio/night-crickets.ogg`,
    volume: 0.22,
    loop: true,
  },
  stream: {
    id: 'stream',
    label: 'Garden Stream',
    src: `${import.meta.env.BASE_URL}audio/garden-stream.ogg`,
    volume: 0.16,
    loop: true,
  },
  waterfall: {
    id: 'waterfall',
    label: 'Waterfall',
    src: `${import.meta.env.BASE_URL}audio/waterfall.ogg`,
    volume: 0.12,
    loop: true,
  },
};

const elements = {};
const trackStatus = {};
const listeners = new Set();
const eventLog = [];

let initialized = false;
let isMuted = true; // Starts muted/explicitly off so ambience only starts after user enables Sound ON.
let ambienceWanted = false;

function pushLog(message, level = 'info') {
  const entry = {
    time: new Date().toLocaleTimeString(),
    message,
    level,
  };
  eventLog.unshift(entry);
  if (eventLog.length > 10) eventLog.pop();

  if (level === 'error') {
    console.error(`[SanctuaryAudio] ${message}`);
  } else {
    console.info(`[SanctuaryAudio] ${message}`);
  }
  notify();
}

function notify() {
  const snapshot = getAudioSnapshot();
  listeners.forEach((fn) => fn(snapshot));
}

function setStatus(id, patch) {
  trackStatus[id] = { ...(trackStatus[id] || {}), ...patch };
  notify();
}

export function subscribeAudioStatus(listener) {
  listeners.add(listener);
  listener(getAudioSnapshot());
  return () => listeners.delete(listener);
}

export function getAudioSnapshot() {
  return {
    initialized,
    muted: isMuted,
    ambiencePlaying:
      !isMuted &&
      ambienceWanted &&
      Boolean(
        (elements.crickets && !elements.crickets.paused) ||
          (elements.stream && !elements.stream.paused)
      ),
    tracks: Object.keys(TRACK_DEFS).map((id) => ({
      ...TRACK_DEFS[id],
      loadState: trackStatus[id]?.loadState || 'pending',
      playState: trackStatus[id]?.playState || 'idle',
      lastError: trackStatus[id]?.lastError || null,
      readyState: elements[id]?.readyState ?? 0,
      duration: Number.isFinite(elements[id]?.duration)
        ? Number(elements[id].duration.toFixed(1))
        : null,
      currentTime: Number((elements[id]?.currentTime ?? 0).toFixed(2)),
    })),
    eventLog: [...eventLog],
  };
}

// Preload every audio sample once on the client.
export function initSanctuaryAudio() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  Object.values(TRACK_DEFS).forEach((def) => {
    const audio = new Audio();
    audio.src = def.src;
    audio.preload = 'auto';
    audio.loop = def.loop;
    audio.volume = def.volume;
    audio.muted = isMuted;
    audio.crossOrigin = 'anonymous';

    trackStatus[def.id] = {
      loadState: 'loading',
      playState: 'idle',
      lastError: null,
    };

    audio.addEventListener('canplaythrough', () => {
      setStatus(def.id, { loadState: 'loaded', lastError: null });
    });

    audio.addEventListener('loadeddata', () => {
      if (trackStatus[def.id]?.loadState !== 'loaded') {
        setStatus(def.id, { loadState: 'loaded', lastError: null });
      }
    });

    audio.addEventListener('playing', () => {
      setStatus(def.id, { playState: 'playing', lastError: null });
    });

    audio.addEventListener('ended', () => {
      if (!def.loop) {
        setStatus(def.id, { playState: 'succeeded' });
      }
    });

    audio.addEventListener('error', () => {
      const code = audio.error?.code;
      const msg = audio.error?.message || `Media error code ${code ?? 'unknown'}`;
      setStatus(def.id, { loadState: 'error', playState: 'failed', lastError: msg });
      pushLog(`Failed to load ${def.label} (${def.src}): ${msg}`, 'error');
    });

    elements[def.id] = audio;
    audio.load();
  });

  pushLog('Preloading 7 sanctuary audio samples from /audio/');
}

// Safe helper to trigger a single non-looping sound effect cleanly.
async function playTrack(id, { ignoreMute = false, source = 'interaction' } = {}) {
  initSanctuaryAudio();
  const def = TRACK_DEFS[id];
  const audio = elements[id];
  if (!def || !audio) {
    pushLog(`Missing audio element for "${id}"`, 'error');
    return false;
  }

  if (isMuted && !ignoreMute) {
    setStatus(id, { playState: 'muted' });
    pushLog(`Skipped ${def.label} (${source}) — Sound is currently MUTED`);
    return false;
  }

  try {
    audio.muted = false;
    audio.volume = def.volume;
    // Rewind cleanly so repeated clicks never distort or pile up overlapping copies.
    audio.currentTime = 0;

    setStatus(id, { playState: 'playing', lastError: null });
    await audio.play();
    pushLog(`Playing ${def.label} (${source}) [vol=${def.volume}, readyState=${audio.readyState}]`);
    return true;
  } catch (err) {
    // Ignore benign AbortError if the visitor rapidly re-clicked the same sound.
    if (err?.name === 'AbortError') {
      return false;
    }
    const msg = err?.message || String(err);
    setStatus(id, { playState: 'failed', lastError: msg });
    pushLog(`Playback failed for ${def.label} (${source}): ${msg}`, 'error');
    return false;
  }
}

// Start or pause the layered nighttime Japanese garden ambience (crickets + distant stream).
export async function setAmbienceActive(active, { forceUnmute = false } = {}) {
  initSanctuaryAudio();
  ambienceWanted = Boolean(active);

  if (forceUnmute && active) {
    isMuted = false;
    Object.values(elements).forEach((el) => {
      el.muted = false;
    });
  }

  const ambIds = ['crickets', 'stream', 'waterfall'];
  if (!active || isMuted) {
    ambIds.forEach((id) => {
      const el = elements[id];
      if (el) {
        el.pause();
        setStatus(id, { playState: isMuted && active ? 'muted' : 'idle' });
      }
    });
    pushLog(isMuted && active ? 'Ambience waiting for Sound ON' : 'Background ambience paused');
    notify();
    return false;
  }

  let ok = true;
  for (const id of ambIds) {
    const def = TRACK_DEFS[id];
    const el = elements[id];
    if (!el) continue;
    try {
      el.muted = false;
      el.volume = def.volume;
      el.loop = true;
      await el.play();
      setStatus(id, { playState: 'playing', lastError: null });
    } catch (err) {
      ok = false;
      const msg = err?.message || String(err);
      setStatus(id, { playState: 'failed', lastError: msg });
      pushLog(`Ambience ${def.label} failed: ${msg}`, 'error');
    }
  }
  if (ok) {
    pushLog('Background ambience playing (Crickets + Stream + Waterfall)');
  }
  notify();
  return ok;
}

// Smoothly adjusts waterfall loudness based on visitor proximity (quiet at monastery, fuller at Moon Lake/Waterfall).
export function setWaterfallProximity(level = 0) {
  const wf = elements.waterfall;
  if (!wf) return;
  const clamped = Math.max(0, Math.min(1, level));
  wf.volume = 0.06 + clamped * 0.36;
}

// Global Mute / Sound ON control governing EVERY audio element cleanly.
export function setMasterMuted(muted) {
  initSanctuaryAudio();
  isMuted = Boolean(muted);

  Object.entries(elements).forEach(([id, el]) => {
    el.muted = isMuted;
    if (isMuted) {
      el.pause();
      if (trackStatus[id]?.playState === 'playing') {
        setStatus(id, { playState: 'muted' });
      }
    }
  });

  if (!isMuted && ambienceWanted) {
    setAmbienceActive(true);
  } else {
    pushLog(isMuted ? 'Global audio MUTED (all tracks paused)' : 'Global audio enabled (Sound ON)');
  }
  notify();
}

// Explicitly start audio & ambience on user clicking Sound ON.
export async function enableSoundWithAmbience() {
  initSanctuaryAudio();
  isMuted = false;
  ambienceWanted = true;
  Object.values(elements).forEach((el) => {
    el.muted = false;
  });
  await setAmbienceActive(true);
  // Subtle welcoming bowl chime confirms real audio output immediately.
  return playTrack('bowl', { source: 'sound-on-button' });
}

// Public interaction API called by 3D objects and developer test panel.
export function playTempleBell(muted = false, source = '3d-bell') {
  if (muted) return Promise.resolve(false);
  return playTrack('bell', { source });
}

export function playSingingBowl(muted = false, source = '3d-bowl') {
  if (muted) return Promise.resolve(false);
  return playTrack('bowl', { source });
}

export function playShojiSlide(muted = false, source = '3d-shoji') {
  if (muted) return Promise.resolve(false);
  return playTrack('shoji', { source });
}

export function playCandleToggle(isLighting, muted = false, source = '3d-candle') {
  if (muted) return Promise.resolve(false);
  return playTrack(isLighting ? 'candleLight' : 'candleBlow', { source });
}

export async function ensureAudioReady() {
  initSanctuaryAudio();
  return true;
}

export function getAudioDebugState() {
  return getAudioSnapshot();
}

// Graceful cleanup when the app unmounts.
export function cleanupSanctuaryAudio() {
  Object.values(elements).forEach((el) => {
    el.pause();
    el.currentTime = 0;
  });
  listeners.clear();
  initialized = false;
}
