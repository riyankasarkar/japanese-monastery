import { useEffect, useState } from 'react';
import { CAMERA_ACTS, QUALITY_PRESETS } from '../config/sceneConfig.js';

// Editorial navigation keeping the 6 original monastery stages unchanged in the top navbar,
// paired with a separate elegant DESTINATIONS bar for The Secret Flower Garden, Moon Lake & Waterfall,
// plus a touch-friendly slide-over navigation drawer for tablet and mobile viewports (<= 1120px).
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
  const [menuOpen, setMenuOpen] = useState(false);

  const activeAct = CAMERA_ACTS[activeActIndex] || CAMERA_ACTS[0];
  const monasteryStages = CAMERA_ACTS.map((act, idx) => ({ act, idx })).filter(
    ({ act }) => act.kind !== 'destination'
  );
  const destinationStages = CAMERA_ACTS.map((act, idx) => ({ act, idx })).filter(
    ({ act }) => act.kind === 'destination'
  );
  const inDestination = activeAct.kind === 'destination';

  // Close drawer on Escape key or when crossing back into full desktop layout.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 1120) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  const handleSelectActAndClose = (idx) => {
    setMenuOpen(false);
    onSelectAct(idx);
  };

  const handleToggleExploreAndClose = () => {
    setMenuOpen(false);
    onToggleExplore();
  };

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
            <span className="sound-label">{muted ? 'Muted' : 'Sound ON'}</span>
          </button>

          <button
            type="button"
            className={`explore-btn ${exploreMode ? 'is-active' : ''}`}
            onClick={onToggleExplore}
          >
            {exploreMode ? 'Guided Journey' : 'Explore'}
          </button>

          <button
            type="button"
            className={`mobile-menu-btn ${menuOpen ? 'is-open' : ''}`}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="sanctuary-nav-drawer"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            <svg
              className="menu-icon"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              {menuOpen ? (
                <path
                  d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M2.25 4H13.75M2.25 8H13.75M2.25 12H13.75"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              )}
            </svg>
            <span className="mobile-menu-label--tablet">Stages</span>
            <span className="mobile-menu-label--mobile">Menu</span>
          </button>
        </div>
      </header>

      {/* Touch-friendly slide-over navigation drawer for tablets & phones (<= 1120px) */}
      {menuOpen && (
        <div
          className="mobile-drawer-backdrop"
          role="presentation"
          onClick={() => setMenuOpen(false)}
        >
          <aside
            id="sanctuary-nav-drawer"
            className="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Sanctuary navigation"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-drawer-head">
              <div>
                <p className="mobile-drawer-jp">静寂の聖域</p>
                <p className="mobile-drawer-title">Sanctuary Guide</p>
              </div>
              <button
                type="button"
                className="mobile-drawer-close"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                &times;
              </button>
            </div>

            <div className="mobile-drawer-section">
              <p className="mobile-drawer-label">Monastery Journey</p>
              <nav className="mobile-drawer-list" aria-label="Monastery tour stages mobile">
                {monasteryStages.map(({ act, idx }) => (
                  <button
                    key={`m-${act.id}`}
                    type="button"
                    className={`mobile-drawer-link ${
                      !exploreMode && activeActIndex === idx ? 'is-active' : ''
                    }`}
                    onClick={() => handleSelectActAndClose(idx)}
                  >
                    <span className="mobile-drawer-step">0{idx + 1}</span>
                    <span>{act.navLabel}</span>
                  </button>
                ))}
              </nav>
            </div>

            <div className="mobile-drawer-section">
              <p className="mobile-drawer-label">Destinations</p>
              <nav className="mobile-drawer-list" aria-label="Sanctuary destinations mobile">
                {destinationStages.map(({ act, idx }) => (
                  <button
                    key={`md-${act.id}`}
                    type="button"
                    className={`mobile-drawer-link ${
                      !exploreMode && activeActIndex === idx ? 'is-active' : ''
                    }`}
                    onClick={() => handleSelectActAndClose(idx)}
                  >
                    <span className="mobile-drawer-step">&rarr;</span>
                    <span>{act.navLabel}</span>
                  </button>
                ))}
                {inDestination && !exploreMode && (
                  <button
                    type="button"
                    className="mobile-drawer-link mobile-drawer-link--return"
                    onClick={() => handleSelectActAndClose(0)}
                  >
                    <span className="mobile-drawer-step">&larr;</span>
                    <span>Return to Monastery</span>
                  </button>
                )}
              </nav>
            </div>

            <div className="mobile-drawer-section mobile-drawer-controls">
              <p className="mobile-drawer-label">Graphics Quality</p>
              <div className="mobile-quality-group" role="group" aria-label="Graphics quality mobile">
                {Object.values(QUALITY_PRESETS).map((preset) => (
                  <button
                    key={`mq-${preset.id}`}
                    type="button"
                    className={`mobile-quality-btn ${qualityId === preset.id ? 'is-active' : ''}`}
                    onClick={() => onSelectQuality(preset.id)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="mobile-drawer-actions">
                <button
                  type="button"
                  className={`mobile-action-btn ${!muted ? 'is-on' : ''}`}
                  onClick={onToggleMute}
                  aria-pressed={!muted}
                >
                  <span className="sound-dot" aria-hidden="true" />
                  <span>{muted ? 'Sound: Muted' : 'Sound: ON'}</span>
                </button>
                <button
                  type="button"
                  className={`mobile-action-btn mobile-action-btn--explore ${
                    exploreMode ? 'is-active' : ''
                  }`}
                  onClick={handleToggleExploreAndClose}
                >
                  {exploreMode ? 'Return to Guided Journey' : 'Free Explore Mode'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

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
        <div
          className={`interact-pill ${exploreMode ? 'interact-pill--raised' : ''}`}
          role="status"
          aria-live="polite"
        >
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
