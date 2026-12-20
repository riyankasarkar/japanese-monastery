// Shown only if WebGL is disabled or the browser loses the GPU context.
export default function WebGLFallback({ reason }) {
  const message =
    reason === 'context-lost'
      ? 'The graphics context was temporarily paused by your system to free memory. Please reload the page to return to the sanctuary.'
      : 'Your browser could not start WebGL 3D graphics. Please enable hardware acceleration or try a modern browser.';

  return (
    <div className="webgl-fallback" role="alert">
      <div className="webgl-fallback-card">
        <h2>Unable to Display 3D Scene</h2>
        <p>{message}</p>
      </div>
    </div>
  );
}
