import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { initPsrt } from '@psrt/sdk';
import { App } from './App';
import './styles/global.css';
import { PsrtInteractiveProvider } from '@psrt/react-image';
import { SpoilerConst } from './interative-const-handlers';

if (import.meta.env.PROD) {
  void import('virtual:pwa-register').then(({ registerSW }) => {
    registerSW({ immediate: true });
  });
}

function Bootstrap() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await initPsrt();
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return <p style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', color: '#7a7a85' }}>Carregando…</p>;
  }

  return <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PsrtInteractiveProvider handlers={[
      SpoilerConst
    ]}>
      <Bootstrap />
    </PsrtInteractiveProvider>
  </StrictMode>,
);
