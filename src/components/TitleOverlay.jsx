// Minimal UI layer that floats calmly over the 3D scene.
export default function TitleOverlay() {
  return (
    <header className="title-overlay">
      <div>
        <p className="title-kicker">A Digital Zen Experience</p>
        <h1 className="title-heading">THE SILENT SANCTUARY</h1>
        <p className="title-subtitle">Dawn Mist &middot; Sky Dome &amp; Mist</p>
      </div>

      <span className="phase-badge">Phase 2B &middot; Sky Dome &amp; Mist</span>
    </header>
  );
}
