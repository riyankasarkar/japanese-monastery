// Cross-browser Web Audio API + GainNode sample engine for THE SILENT SANCTUARY.
// - Supports iOS Safari, Android Chrome, Desktop Chrome, Edge, and Firefox.
// - Serves universal MP3 / WAV local recordings with OGG Vorbis fallback (no external URLs).
// - Uses Web Audio API Master + Per-Track GainNodes so volume & waterfall proximity work
//   reliably even on iOS Safari (where HTMLAudioElement.volume is read-only).
// - Respects autoplay policies: AudioContext unlocks only on explicit user interaction and
//   starts muted by default. Deduplicates fetches & decodes and cleans up cleanly on unmount.

const BASE = import.meta.env.BASE_URL;

const TRACK_DEFS = {
  bell: {
    id: 'bell',
    label: 'Temple Bell',
    src: `${BASE}audio/temple-bell.mp3`,
    sources: [`${BASE}audio/temple-bell.mp3`, `${BASE}audio/temple-bell.ogg`],
    mimeTypes: ['audio/mpeg', 'audio/ogg; codecs="vorbis"'],
    volume: 0.85,
    loop: false,
  },
  bowl: {
    id: 'bowl',
    label: 'Singing Bowl',
    src: `${BASE}audio/singing-bowl.mp3`,
    sources: [`${BASE}audio/singing-bowl.mp3`, `${BASE}audio/singing-bowl.ogg`],
    mimeTypes: ['audio/mpeg', 'audio/ogg; codecs="vorbis"'],
    volume: 0.78,
    loop: false,
  },
  shoji: {
    id: 'shoji',
    label: 'Shoji Doors',
    src: `${BASE}audio/shoji-slide.mp3`,
    sources: [`${BASE}audio/shoji-slide.mp3`, `${BASE}audio/shoji-slide.ogg`],
    mimeTypes: ['audio/mpeg', 'audio/ogg; codecs="vorbis"'],
    volume: 0.72,
    loop: false,
  },
  candleLight: {
    id: 'candleLight',
    label: 'Candle Light',
    src: `${BASE}audio/candle-light.wav`,
    sources: [`${BASE}audio/candle-light.wav`],
    mimeTypes: ['audio/wav'],
    volume: 0.75,
    loop: false,
  },
  candleBlow: {
    id: 'candleBlow',
    label: 'Candle Blow',
    src: `${BASE}audio/candle-blow.wav`,
    sources: [`${BASE}audio/candle-blow.wav`],
    mimeTypes: ['audio/wav'],
    volume: 0.65,
    loop: false,
  },
  crickets: {
    id: 'crickets',
    label: 'Night Crickets',
    src: `${BASE}audio/night-crickets.mp3`,
    sources: [`${BASE}audio/night-crickets.mp3`, `${BASE}audio/night-crickets.ogg`],
    mimeTypes: ['audio/mpeg', 'audio/ogg; codecs="vorbis"'],
    volume: 0.22,
    loop: true,
  },
  stream: {
    id: 'stream',
    label: 'Garden Stream',
    src: `${BASE}audio/garden-stream.mp3`,
    sources: [`${BASE}audio/garden-stream.mp3`, `${BASE}audio/garden-stream.ogg`],
    mimeTypes: ['audio/mpeg', 'audio/ogg; codecs="vorbis"'],
    volume: 0.16,
    loop: true,
  },
  waterfall: {
    id: 'waterfall',
    label: 'Waterfall',
    src: `${BASE}audio/waterfall.mp3`,
    sources: [`${BASE}audio/waterfall.mp3`, `${BASE}audio/waterfall.ogg`],
    mimeTypes: ['audio/mpeg', 'audio/ogg; codecs="vorbis"'],
    volume: 0.12,
    loop: true,
  },
};

const AMBIENCE_IDS = ['crickets', 'stream', 'waterfall'];

let audioCtx = null;
let masterGain = null;
let trackGains = {};
let activeSources = {};
let sourceStartedAt = {};
let rawBuffers = {};
let decodedBuffers = {};
let activeSrcMap = {};
let fetchPromises = {};
let decodePromises = {};
let fallbackElements = {};
let trackStatus = {};
let listeners = new Set();
let eventLog = [];
let visibilityHandler = null;

let initialized = false;
let isMuted = true; // Starts muted so ambience plays only after explicit user interaction.
let ambienceWanted = false;
let waterfallLevel = 0; // Persisted 0..1 proximity value so volume is accurate before/after unmute.

function getAudioContextCtor() {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function getCandidateSources(def) {
  if (typeof document === 'undefined') return def.sources;
  const probe = document.createElement('audio');
  const supported = [];
  const unknown = [];
  def.sources.forEach((url, idx) => {
    const mime = def.mimeTypes?.[idx] || '';
    const answer = mime ? probe.canPlayType(mime) : 'maybe';
    if (answer === 'probably' || answer === 'maybe') {
      supported.push(url);
    } else {
      unknown.push(url);
    }
  });
  return supported.length > 0 ? supported.concat(unknown) : def.sources;
}

function getTargetVolume(id) {
  if (id === 'waterfall') {
    return 0.06 + waterfallLevel * 0.36;
  }
  return TRACK_DEFS[id]?.volume ?? 0.5;
}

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

function isAmbienceCurrentlyPlaying() {
  if (isMuted || !ambienceWanted) return false;
  return AMBIENCE_IDS.some(
    (id) =>
      Boolean(activeSources[id]) ||
      Boolean(fallbackElements[id] && !fallbackElements[id].paused)
  );
}

function ensureAudioContext() {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;

  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new Ctor();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = isMuted ? 0 : 1;
    masterGain.connect(audioCtx.destination);
    trackGains = {};
    // Previously decoded buffers stay valid only for their AudioContext; clear safely if recreated.
    Object.keys(TRACK_DEFS).forEach((id) => {
      const gain = audioCtx.createGain();
      gain.gain.value = getTargetVolume(id);
      gain.connect(masterGain);
      trackGains[id] = gain;
    });
  }

  return audioCtx;
}

async function resumeAudioContext() {
  const ctx = ensureAudioContext();
  if (!ctx) return null;
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
    try {
      await ctx.resume();
    } catch (err) {
      pushLog(`AudioContext resume deferred: ${err?.message || err}`, 'error');
    }
  }
  return ctx;
}

function applyMasterGainSmooth() {
  if (masterGain && audioCtx && audioCtx.state !== 'closed') {
    const target = isMuted ? 0 : 1;
    try {
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.025);
    } catch {
      masterGain.gain.value = target;
    }
  }
}

function stopTrackPlayback(id) {
  const src = activeSources[id];
  if (src) {
    src.onended = null;
    try {
      src.stop();
    } catch {
      // Ignore if already ended.
    }
    try {
      src.disconnect();
    } catch {
      // Ignore disconnect errors.
    }
    delete activeSources[id];
  }

  const el = fallbackElements[id];
  if (el) {
    el.pause();
    el.currentTime = 0;
  }
}

async function fetchTrackBytes(id) {
  if (decodedBuffers[id] || rawBuffers[id]) return rawBuffers[id];
  if (fetchPromises[id]) return fetchPromises[id];

  const def = TRACK_DEFS[id];
  if (!def) return null;

  const candidates = getCandidateSources(def);
  setStatus(id, { loadState: 'loading', lastError: null });

  const task = (async () => {
    let lastErr = null;
    for (const url of candidates) {
      try {
        const res = await fetch(url, { cache: 'default' });
        if (!res.ok) {
          lastErr = `HTTP ${res.status} for ${url}`;
          continue;
        }
        const bytes = await res.arrayBuffer();
        if (!bytes || bytes.byteLength === 0) {
          lastErr = `Empty audio response for ${url}`;
          continue;
        }
        rawBuffers[id] = bytes;
        activeSrcMap[id] = url;
        setStatus(id, { loadState: 'loaded', lastError: null });
        return bytes;
      } catch (err) {
        lastErr = err?.message || String(err);
      }
    }
    const msg = lastErr || 'No supported audio format loaded';
    setStatus(id, { loadState: 'error', playState: 'failed', lastError: msg });
    pushLog(`Failed to load ${def.label}: ${msg}`, 'error');
    return null;
  })().finally(() => {
    delete fetchPromises[id];
  });

  fetchPromises[id] = task;
  return task;
}

// Decode cached ArrayBuffer ONCE into an AudioBuffer for the live AudioContext.
async function getDecodedBuffer(id) {
  if (decodedBuffers[id]) return decodedBuffers[id];
  if (decodePromises[id]) return decodePromises[id];

  const task = (async () => {
    const ctx = await resumeAudioContext();
    if (!ctx) return null;

    const bytes = rawBuffers[id] || (await fetchTrackBytes(id));
    if (!bytes || audioCtx !== ctx) return null;

    try {
      // Slice so decodeAudioData never detaches rawBuffers[id] in case of retry/fallback.
      const copy = bytes.slice(0);
      const buffer = await new Promise((resolve, reject) => {
        const ret = ctx.decodeAudioData(copy, resolve, reject);
        if (ret && typeof ret.then === 'function') {
          ret.then(resolve, reject);
        }
      });
      if (audioCtx !== ctx) return null;
      decodedBuffers[id] = buffer;
      // Release raw compressed bytes once decoded to save memory on mobile & 8GB laptops.
      rawBuffers[id] = null;
      setStatus(id, { loadState: 'loaded', lastError: null });
      return buffer;
    } catch (err) {
      pushLog(`Decode failed for ${TRACK_DEFS[id].label}, trying fallback: ${err?.message || err}`, 'error');
      return null;
    }
  })().finally(() => {
    delete decodePromises[id];
  });

  decodePromises[id] = task;
  return task;
}

// Fallback HTML5 <audio> playback if Web Audio decoding fails or AudioContext is unavailable.
async function playFallbackElement(id, def, sourceLabel) {
  const candidates = getCandidateSources(def);
  let el = fallbackElements[id];
  if (!el) {
    el = new Audio();
    el.preload = 'auto';
    el.loop = def.loop;
    el.src = activeSrcMap[id] || candidates[0];
    el.addEventListener('ended', () => {
      if (!def.loop) setStatus(id, { playState: 'succeeded' });
    });
    fallbackElements[id] = el;
  }

  try {
    el.muted = false;
    el.loop = def.loop;
    el.volume = getTargetVolume(id);
    if (!def.loop) el.currentTime = 0;
    setStatus(id, { playState: 'playing', lastError: null });
    await el.play();
    pushLog(`Playing ${def.label} via HTML5 fallback (${sourceLabel})`);
    return true;
  } catch (err) {
    if (err?.name === 'AbortError') return false;
    const msg = err?.message || String(err);
    setStatus(id, { playState: 'failed', lastError: msg });
    pushLog(`Fallback playback failed for ${def.label} (${sourceLabel}): ${msg}`, 'error');
    return false;
  }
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
    audioContextState: audioCtx?.state || 'uninitialized',
    ambiencePlaying: isAmbienceCurrentlyPlaying(),
    tracks: Object.keys(TRACK_DEFS).map((id) => {
      const def = TRACK_DEFS[id];
      const buffer = decodedBuffers[id];
      const fallback = fallbackElements[id];
      const duration = buffer
        ? Number(buffer.duration.toFixed(1))
        : Number.isFinite(fallback?.duration)
          ? Number(fallback.duration.toFixed(1))
          : null;
      const currentTime = activeSources[id] && audioCtx
        ? Number(Math.max(0, audioCtx.currentTime - (sourceStartedAt[id] || 0)).toFixed(2))
        : Number((fallback?.currentTime ?? 0).toFixed(2));
      return {
        ...def,
        src: activeSrcMap[id] || getCandidateSources(def)[0],
        loadState: trackStatus[id]?.loadState || 'pending',
        playState: trackStatus[id]?.playState || 'idle',
        lastError: trackStatus[id]?.lastError || null,
        readyState: buffer ? 4 : fallback?.readyState ?? 0,
        duration,
        currentTime,
      };
    }),
    eventLog: [...eventLog],
  };
}

// Prefetch lightweight local audio bytes once on the client (no AudioContext created until gesture).
export function initSanctuaryAudio() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const saveData = Boolean(navigator.connection?.saveData);

  Object.values(TRACK_DEFS).forEach((def) => {
    trackStatus[def.id] = {
      loadState: saveData ? 'pending' : 'loading',
      playState: 'idle',
      lastError: null,
    };
  });

  if (!visibilityHandler) {
    visibilityHandler = () => {
      if (document.visibilityState === 'visible' && !isMuted && audioCtx?.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', visibilityHandler);
  }

  if (saveData) {
    pushLog('Data Saver active — audio will load on first interaction');
  } else {
    pushLog('Preloading 8 sanctuary audio samples (MP3/WAV with OGG fallback)');
    Object.keys(TRACK_DEFS).forEach((id) => {
      fetchTrackBytes(id);
    });
  }
}

// Play a single non-looping SFX cleanly (stops prior copy of the same SFX to avoid clipping).
async function playTrack(id, { ignoreMute = false, source = 'interaction' } = {}) {
  initSanctuaryAudio();
  const def = TRACK_DEFS[id];
  if (!def) {
    pushLog(`Unknown audio track "${id}"`, 'error');
    return false;
  }

  if (isMuted && !ignoreMute) {
    setStatus(id, { playState: 'muted' });
    pushLog(`Skipped ${def.label} (${source}) — Sound is currently MUTED`);
    return false;
  }

  const ctx = await resumeAudioContext();
  applyMasterGainSmooth();

  if (ctx) {
    const buffer = await getDecodedBuffer(id);
    if (buffer) {
      // Stop previous playback of the exact same SFX to prevent distortion/overlap.
      if (!def.loop) stopTrackPlayback(id);
      else if (activeSources[id]) return true; // Keep existing loop running without doubling.

      try {
        const gainNode = trackGains[id];
        if (gainNode) {
          gainNode.gain.setTargetAtTime(getTargetVolume(id), ctx.currentTime, 0.015);
        }
        const node = ctx.createBufferSource();
        node.buffer = buffer;
        node.loop = def.loop;
        node.connect(gainNode || masterGain);
        node.onended = () => {
          if (activeSources[id] === node) {
            delete activeSources[id];
            try {
              node.disconnect();
            } catch {
              // Ignore disconnect error.
            }
            if (!def.loop) setStatus(id, { playState: 'succeeded' });
          }
        };

        activeSources[id] = node;
        sourceStartedAt[id] = ctx.currentTime;
        node.start(0);
        setStatus(id, { playState: 'playing', lastError: null });
        pushLog(
          `Playing ${def.label} (${source}) [vol=${getTargetVolume(id).toFixed(2)}, ${
            (activeSrcMap[id] || def.src).split('/').pop()
          }]`
        );
        return true;
      } catch (err) {
        const msg = err?.message || String(err);
        setStatus(id, { playState: 'failed', lastError: msg });
        pushLog(`Web Audio playback failed for ${def.label} (${source}): ${msg}`, 'error');
      }
    }
  }

  return playFallbackElement(id, def, source);
}

// Start or pause the layered looping nighttime garden ambience (crickets + stream + waterfall).
export async function setAmbienceActive(active, { forceUnmute = false } = {}) {
  initSanctuaryAudio();
  ambienceWanted = Boolean(active);

  if (forceUnmute && active) {
    isMuted = false;
    applyMasterGainSmooth();
  }

  if (!active || isMuted) {
    AMBIENCE_IDS.forEach((id) => {
      stopTrackPlayback(id);
      setStatus(id, { playState: isMuted && active ? 'muted' : 'idle' });
    });
    pushLog(isMuted && active ? 'Ambience waiting for Sound ON' : 'Background ambience paused');
    notify();
    return false;
  }

  await resumeAudioContext();
  applyMasterGainSmooth();

  const results = await Promise.all(
    AMBIENCE_IDS.map((id) => playTrack(id, { source: 'ambience' }))
  );
  const ok = results.every(Boolean);
  if (ok) {
    pushLog('Background ambience playing (Crickets + Stream + Waterfall)');
  }
  notify();
  return ok;
}

// Smoothly adjusts waterfall loudness based on visitor proximity via Web Audio GainNode
// (works reliably on iOS Safari where HTMLAudioElement.volume is read-only).
export function setWaterfallProximity(level = 0) {
  const clamped = Math.max(0, Math.min(1, level));
  waterfallLevel = clamped;
  const target = getTargetVolume('waterfall');

  const gainNode = trackGains.waterfall;
  if (gainNode && audioCtx && audioCtx.state !== 'closed') {
    try {
      gainNode.gain.setTargetAtTime(target, audioCtx.currentTime, 0.08);
    } catch {
      gainNode.gain.value = target;
    }
  }

  const fb = fallbackElements.waterfall;
  if (fb) {
    fb.volume = target;
  }
}

// Global Mute / Sound ON control governing EVERY Web Audio source & fallback element.
export function setMasterMuted(muted) {
  initSanctuaryAudio();
  isMuted = Boolean(muted);
  applyMasterGainSmooth();

  if (isMuted) {
    Object.keys(TRACK_DEFS).forEach((id) => {
      stopTrackPlayback(id);
      if (trackStatus[id]?.playState === 'playing') {
        setStatus(id, { playState: 'muted' });
      }
    });
    pushLog('Global audio MUTED (all tracks stopped)');
  } else if (ambienceWanted) {
    setAmbienceActive(true);
  } else {
    resumeAudioContext();
    pushLog('Global audio enabled (Sound ON)');
  }
  notify();
}

// Explicitly unlock AudioContext & start ambience when visitor clicks Sound ON.
export async function enableSoundWithAmbience() {
  initSanctuaryAudio();
  isMuted = false;
  ambienceWanted = true;
  await resumeAudioContext();
  applyMasterGainSmooth();
  await setAmbienceActive(true);
  return playTrack('bowl', { source: 'sound-on-button' });
}

// Public interaction API called by 3D objects and Audio Test Panel.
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

// Unlock AudioContext on first user gesture without auto-playing any sound while muted.
export async function ensureAudioReady() {
  initSanctuaryAudio();
  await resumeAudioContext();
  return true;
}

export function getAudioDebugState() {
  return getAudioSnapshot();
}

// Graceful cleanup when the app unmounts (safe under React 19 StrictMode remounts).
export function cleanupSanctuaryAudio() {
  Object.keys(TRACK_DEFS).forEach((id) => stopTrackPlayback(id));

  if (visibilityHandler) {
    document.removeEventListener('visibilitychange', visibilityHandler);
    visibilityHandler = null;
  }

  if (audioCtx && audioCtx.state !== 'closed') {
    audioCtx.close().catch(() => {});
  }

  audioCtx = null;
  masterGain = null;
  trackGains = {};
  activeSources = {};
  sourceStartedAt = {};
  decodedBuffers = {};
  decodePromises = {};
  fallbackElements = {};
  listeners.clear();
  initialized = false;
}
