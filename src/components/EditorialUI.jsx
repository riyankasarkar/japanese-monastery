import { CAMERA_ACTS, QUALITY_PRESETS } from '../config/sceneConfig.js';

// Editorial navigation keeping the 6 original monastery stages unchanged in the top navbar,
// paired with a separate elegant DESTINATIONS bar for The Secret Flower Garden, Moon Lake & Waterfall.
export default function EditorialUI({
  activeActIndex,
  qualityId,
  exploreMode,
  muted = false,
  interactHint = null,
  onSelectAct,
  onSelectQuality,
  onToggleExplore,
  onToggleMute,
}) {
  const activeAct = CAMERA_ACTS[activeActIndex] || CAMERA_ACTS[0];
  const monasteryStages = CAMERA_ACTS.map((act, idx) => ({ act, idx })).filter(
    ({ act }) => act.kind !== 'destination'
  );
  const destinationStages = CAMERA_ACTS.map((act, idx) => ({ act, idx })).filter(
    ({ act }) => act.kind === 'destination'
  );
  const inDestination = activeAct.kind === 'destination';

  return (
    <>
      <div className="cinematic-vignette" aria-hidden="true" />

      {/* Minimal top navigation (unchanged 6 monastery stages) */}
      <header className="top-nav">
        <button
          type="button"
          className="brand-mark"
          onClick={() => onSelectAct(0)}
          aria-label="Return to exterior approach"
        >
          <span className="brand-title">THE SILENT SANCTUARY</span>
          <span className="brand-jp">静寂の聖域</span>
        </button>

        <div className="nav-controls">
          {!exploreMode && (
            <nav className="nav-links" aria-label="Monastery tour stages">
              {monasteryStages.map(({ act, idx }) => (
                <button
                  key={act.id}
                  type="button"
                  className={`nav-link ${activeActIndex === idx ? 'is-active' : ''}`}
                  onClick={() => onSelectAct(idx)}
                >
                  {act.navLabel}
                </button>
              ))}
            </nav>
          )}

          <div className="quality-group" role="group" aria-label="Graphics quality">
            {Object.values(QUALITY_PRESETS).map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`quality-btn ${qualityId === preset.id ? 'is-active' : ''}`}
                onClick={() => onSelectQuality(preset.id)}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`sound-btn ${muted ? 'is-muted' : 'is-on'}`}
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sanctuary sounds' : 'Mute sanctuary sounds'}
            aria-pressed={!muted}
            title={muted ? 'Sound muted — click to enable' : 'Sound on — click to mute'}
          >
            <span className="sound-dot" aria-hidden="true" />
            <span>{muted ? 'Muted' : 'Sound ON'}</span>
          </button>

          <button
            type="button"
            className={`explore-btn ${exploreMode ? 'is-active' : ''}`}
            onClick={onToggleExplore}
          >
            {exploreMode ? 'Guided Journey' : 'Explore'}
          </button>
        </div>
      </header>

      {/* Separate elegant DESTINATIONS bar tucked cleanly beneath top-left brand */}
      <nav className="destinations-bar" aria-label="Sanctuary destinations">
        <span className="destinations-label">Destinations</span>
        {destinationStages.map(({ act, idx }) => (
          <button
            key={act.id}
            type="button"
            className={`dest-btn ${!exploreMode && activeActIndex === idx ? 'is-active' : ''}`}
            onClick={() => onSelectAct(idx)}
          >
            {act.navLabel}
          </button>
        ))}
        {inDestination && !exploreMode && (
          <button
            type="button"
            className="dest-btn dest-btn--return"
            onClick={() => onSelectAct(0)}
          >
            &larr; Return to Monastery
          </button>
        )}
      </nav>

      {/* Vertical 9-stage progress rail (6 monastery + 3 expansion destinations) */}
      {!exploreMode && (
        <aside className="progress-rail" aria-label="Journey progress">
          {CAMERA_ACTS.map((act, idx) => (
            <button
              key={act.id}
              type="button"
              className={`progress-dot ${activeActIndex === idx ? 'is-active' : ''} ${
                act.kind === 'destination' ? 'is-dest' : ''
              }`}
              title={act.navLabel}
              aria-label={`Jump to ${act.navLabel}`}
              onClick={() => onSelectAct(idx)}
            />
          ))}
        </aside>
      )}

      {/* Subtle interactive object discovery label */}
      {interactHint && (
        <div className="interact-pill" role="status" aria-live="polite">
          <span className="interact-dot" aria-hidden="true" />
          <span>{interactHint.label}</span>
        </div>
      )}

      {/* Free-exploration hint */}
      {exploreMode && (
        <p className="explore-hint">Drag to orbit &middot; Scroll to zoom around the sanctuary</p>
      )}

      {/* Fixed stage caption overlay */}
      {!exploreMode && (
        <div
          className={`stage-overlay stage-overlay--${activeAct.align || 'left'}`}
          key={activeAct.id}
        >
          {activeAct.id === 'approach' ? (
            <>
              <div className="hero-copy">
                <p className="hero-jp">{activeAct.eyebrow}</p>
                <h1 className="hero-title">
                  THE SILENT
                  <br />
                  SANCTUARY
                </h1>
                <p className="hero-tagline">{activeAct.subtitle}</p>
              </div>
              <div className="scroll-cue" aria-hidden="true">
                <span>Scroll to Explore</span>
                <span className="scroll-cue-line" />
              </div>
            </>
          ) : (
            <article className="chapter-card chapter-card--slim stage-card-enter">
              <p className="chapter-eyebrow">{activeAct.eyebrow}</p>
              <h2 className="chapter-title">{activeAct.title}</h2>
              <p className="chapter-body">{activeAct.subtitle}</p>
              {activeAct.id === 'waterfall' && (
                <div className="closing-actions" style={{ justifyContent: 'flex-start' }}>
                  <button type="button" className="cta-btn" onClick={onToggleExplore}>
                    Explore Freely
                  </button>
                  <button
                    type="button"
                    className="cta-btn cta-btn--ghost"
                    onClick={() => onSelectAct(0)}
                  >
                    Return to Monastery
                  </button>
                </div>
              )}
            </article>
          )}
        </div>
      )}

      {/* Clean invisible vertical scroll track driving bidirectional GSAP camera progress */}
      <div className="scroll-spacer" aria-hidden="true" />
    </>
  );
}
