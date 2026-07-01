import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { navigateTo, type Route } from '../lib/hashRoute';
import s from './Nav.module.css';

type Props = {
  route: Route;
  onOpenMirrors: () => void;
  visible?: boolean;
  extra?: ReactNode;
};

export function Nav({ route, onOpenMirrors, visible = true, extra }: Props) {
  return (
    <div
      className={s.topbar}
      role="toolbar"
      aria-label="Navegação"
      style={{
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      <button
        type="button"
        className={s.iconBtn}
        onClick={() => navigateTo({ name: 'home' })}
        data-active={route.name === 'home' || undefined}
        title="Biblioteca"
        aria-label="Biblioteca"
      >
        <Icon name="library" />
      </button>
      <span className={s.divider} />
      <button
        type="button"
        className={s.iconBtn}
        onClick={() => navigateTo({ name: 'loader' })}
        data-active={route.name === 'loader' || undefined}
        title="Carregar arquivo"
        aria-label="Carregar arquivo"
      >
        <Icon name="upload" />
      </button>
      {extra}
      <span className={s.divider} />
      <button
        type="button"
        className={s.iconBtn}
        onClick={onOpenMirrors}
        title="Mirrors"
        aria-label="Configurar mirrors"
      >
        <Icon name="settings" />
      </button>
    </div>
  );
}
