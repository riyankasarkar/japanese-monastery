// Minimal cinematic loading screen that fades smoothly once the 3D scene renders its first frame.
export default function LoadingScreen({ ready }) {
  return (
    <div className={`loading-screen ${ready ? 'is-hidden' : ''}`} role="status" aria-live="polite">
      <p className="loading-jp">静寂の聖域</p>
      <h1 className="loading-title">THE SILENT SANCTUARY</h1>
      <div className="loading-rule" />
      <p className="loading-caption">Preparing twilight sanctuary</p>
    </div>
  );
}
