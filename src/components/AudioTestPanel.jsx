import { useEffect, useState } from 'react';
import {
  playCandleToggle,
  playShojiSlide,
  playSingingBowl,
  playTempleBell,
  setAmbienceActive,
  subscribeAudioStatus,
} from '../utils/sanctuaryAudio.js';

// Compact collapsible developer Audio Test Panel for verifying each local audio sample independently
// from 3D object click handlers. Shows live load state, playback state, and recent diagnostic log.
export default function AudioTestPanel({ muted, onRequestUnmute }) {
  const [open, setOpen] = useState(false);
  const [snap, setSnap] = useState(null);

  useEffect(() => {
    return subscribeAudioStatus(setSnap);
  }, []);

  const ensureUnmuted = () => {
    if (muted) onRequestUnmute?.();
  };

  const trackMap = {};
  snap?.tracks?.forEach((t) => {
    trackMap[t.id] = t;
  });

  const renderBadge = (t) => {
    if (!t) return null;
    const loadClass =
      t.loadState === 'loaded' ? 'is-ok' : t.loadState === 'error' ? 'is-err' : 'is-wait';
    const playClass =
      t.playState === 'playing' || t.playState === 'succeeded'
        ? 'is-ok'
        : t.playState === 'failed'
          ? 'is-err'
          : 'is-wait';
    return (
      <span className="audio-badges">
        <span className={`audio-badge ${loadClass}`}>{t.loadState}</span>
        <span className={`audio-badge ${playClass}`}>{t.playState}</span>
      </span>
    );
  };

  return (
    <div className="audio-lab">
      {!open ? (
        <button
          type="button"
          className="audio-lab-toggle"
          onClick={() => setOpen(true)}
          aria-expanded="false"
        >
          Audio Test
        </button>
      ) : (
        <aside className="audio-lab-panel" aria-label="Developer audio diagnostics">
          <div className="audio-lab-head">
            <span>Audio Test Panel</span>
            <button
              type="button"
              className="audio-lab-close"
              onClick={() => setOpen(false)}
              aria-label="Close audio test panel"
            >
              &times;
            </button>
          </div>

          <p className="audio-lab-meta">
            State: <strong>{muted ? 'MUTED' : 'SOUND ON'}</strong> &middot; Ambience:{' '}
            <strong>{snap?.ambiencePlaying ? 'PLAYING' : 'STOPPED'}</strong>
          </p>

          <div className="audio-lab-list">
            <button
              type="button"
              className="audio-lab-btn"
              onClick={() => {
                ensureUnmuted();
                playTempleBell(false, 'test-panel');
              }}
            >
              <span>Test Temple Bell</span>
              {renderBadge(trackMap.bell)}
            </button>

            <button
              type="button"
              className="audio-lab-btn"
              onClick={() => {
                ensureUnmuted();
                playSingingBowl(false, 'test-panel');
              }}
            >
              <span>Test Singing Bowl</span>
              {renderBadge(trackMap.bowl)}
            </button>

            <button
              type="button"
              className="audio-lab-btn"
              onClick={() => {
                ensureUnmuted();
                playShojiSlide(false, 'test-panel');
              }}
            >
              <span>Test Shoji</span>
              {renderBadge(trackMap.shoji)}
            </button>

            <button
              type="button"
              className="audio-lab-btn"
              onClick={() => {
                ensureUnmuted();
                playCandleToggle(true, false, 'test-panel');
              }}
            >
              <span>Test Candle</span>
              {renderBadge(trackMap.candleLight)}
            </button>

            <button
              type="button"
              className="audio-lab-btn"
              onClick={() => {
                ensureUnmuted();
                setAmbienceActive(!snap?.ambiencePlaying, { forceUnmute: true });
              }}
            >
              <span>
                {snap?.ambiencePlaying ? 'Stop Ambience' : 'Test Background Ambience'}
              </span>
              {renderBadge(trackMap.crickets)}
            </button>

            <button
              type="button"
              className="audio-lab-btn"
              onClick={() => {
                ensureUnmuted();
                setAmbienceActive(true, { forceUnmute: true });
              }}
            >
              <span>Test Waterfall</span>
              {renderBadge(trackMap.waterfall)}
            </button>
          </div>

          {snap?.eventLog?.length > 0 && (
            <div className="audio-lab-log">
              {snap.eventLog.slice(0, 4).map((item, idx) => (
                <p key={`${item.time}-${idx}`} className={item.level === 'error' ? 'is-err' : ''}>
                  [{item.time}] {item.message}
                </p>
              ))}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
