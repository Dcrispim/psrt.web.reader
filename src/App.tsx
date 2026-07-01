import { useEffect, useState } from 'react';
import { Nav } from './components/Nav';
import { Icon } from './components/Icon';
import { MirrorsDrawer } from './reader/MirrorsDrawer';
import { parseHash, subscribeHashRoute, type Route } from './lib/hashRoute';
import { useAppBootstrap } from './hooks/useAppBootstrap';
import { LoaderPage } from './pages/LoaderPage';
import { LibraryPage } from './pages/LibraryPage';
import { TitlePage } from './pages/TitlePage';
import { ReaderPage } from './pages/ReaderPage';
import navStyles from './components/Nav.module.css';
import s from './App.module.css';

function isReaderRoute(route: Route): route is Extract<Route, { name: 'reader-mirror' | 'reader-local' }> {
  return route.name === 'reader-mirror' || route.name === 'reader-local';
}

function Home() {
  const state = useAppBootstrap();
  if (state.status === 'checking') return <p className={s.loading}>Carregando…</p>;
  if (state.status === 'loader') return <LoaderPage />;
  return <LibraryPage sections={state.sections} refreshing={state.refreshing} />;
}

export function App() {
  const [route, setRoute] = useState<Route>(() => parseHash());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showTexts, setShowTexts] = useState(true);
  const [showTopbar, setShowTopbar] = useState(true);

  useEffect(() => subscribeHashRoute(setRoute), []);

  useEffect(() => {
    if (!isReaderRoute(route)) {
      setShowTopbar(true);
      return;
    }
    const onWheel = (e: WheelEvent) => setShowTopbar(e.deltaY <= 0);
    window.addEventListener('wheel', onWheel);
    return () => window.removeEventListener('wheel', onWheel);
  }, [route]);

  const captionToggle = isReaderRoute(route) ? (
    <button
      type="button"
      className={navStyles.iconBtn}
      onClick={() => setShowTexts((v) => !v)}
      data-active={showTexts || undefined}
      title={showTexts ? 'Ocultar legendas' : 'Mostrar legendas'}
      aria-pressed={showTexts}
      aria-label="Alternar legendas"
    >
      <Icon name={showTexts ? 'caption' : 'captionOff'} />
    </button>
  ) : undefined;

  return (
    <>
      <Nav route={route} onOpenMirrors={() => setDrawerOpen(true)} visible={showTopbar} extra={captionToggle} />

      {route.name === 'home' ? <Home /> : null}
      {route.name === 'loader' ? <LoaderPage /> : null}
      {route.name === 'title' ? <TitlePage sku={route.sku} /> : null}
      {isReaderRoute(route) ? <ReaderPage route={route} showTexts={showTexts} /> : null}

      <MirrorsDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
