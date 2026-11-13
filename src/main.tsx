import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Artwork overview for development: open the app with `?gallery`.
const Gallery = lazy(() => import('./screens/Gallery').then((m) => ({ default: m.Gallery })));
const showGallery = new URLSearchParams(window.location.search).has('gallery');
if (showGallery) document.getElementById('root')!.style.maxWidth = 'none';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showGallery ? (
      <Suspense fallback={null}>
        <Gallery />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
