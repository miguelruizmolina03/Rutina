import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import { App } from './App';

/* La entrada animada (Motion) va en un trozo aparte para no engordar la carga de la app.
   Mientras llega, un fondo liso del mismo color; si no puede cargarse, la app sigue sin animación. */
const Intro = lazy(() => import('./ui/Intro').catch(() => ({ default: () => null })));
const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
      {!reduceMotion && (
        <Suspense fallback={<div className="intro" aria-hidden="true" />}>
          <Intro />
        </Suspense>
      )}
    </StrictMode>,
  );
}
