import { lazy, Suspense, useState } from 'react';

const CreativeAnatomyStudio = lazy(() => import('./bp3d/CreativeAnatomyStudio'));
const AnatomyAtlas = lazy(() => import('./AnatomyAtlas'));

export default function PublicAnatomy() {
  const [mode, setMode] = useState<'exploded' | 'layered'>('layered');

  return (
    <Suspense
      fallback={
        <div style={{ padding: 48, background: '#10171d', color: '#8da4b8', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
          Loading 3D Anatomy Studio…
        </div>
      }
    >
      {mode === 'exploded' ? (
        <CreativeAnatomyStudio onSwitchToZAnatomy={() => setMode('layered')} />
      ) : (
        <AnatomyAtlas onExit={() => setMode('exploded')} />
      )}
    </Suspense>
  );
}
