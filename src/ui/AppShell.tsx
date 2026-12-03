import type { ReactNode } from 'react';
import { personClass } from '../domain/colors';
import type { Plate } from '../domain/types';
import { useSnapshot, useStore } from '../state/useApp';
import { Avatar } from './Avatar';
import { Icon, type IconName } from './Icon';
import { Brand, BRAND_NAME } from './Brand';
import { RestTimer } from './RestTimer';
import { Toaster } from './Toaster';
import { toHash, type Route } from './useHashRoute';
import './AppShell.css';

const TABS: Array<{ tab: Route['tab']; label: string; icon: IconName }> = [
  { tab: 'entreno', label: 'Entreno', icon: 'barbell' },
  { tab: 'progreso', label: 'Progreso', icon: 'chart-bar' },
  { tab: 'historial', label: 'Historial', icon: 'clock-counter-clockwise' },
  { tab: 'ajustes', label: 'Ajustes', icon: 'gear-six' },
];

function PersonSwitch() {
  const store = useStore();
  const { data } = useSnapshot();
  return (
    <div className="who" role="group" aria-label="Quién entrena">
      {data.profiles.map(p => {
        const active = p.id === data.activeProfileId;
        return (
          <button
            key={p.id}
            type="button"
            className={`who-btn ${personClass(p.color)}`}
            aria-pressed={active}
            onClick={() => store.setActiveProfile(p.id)}
          >
            <Avatar profile={p} />
            <span className="who-name">{p.name}</span>
          </button>
        );
      })}
    </div>
  );
}

function Nav({ route, className }: { route: Route; className: string }) {
  return (
    <nav className={className} aria-label="Secciones">
      <ul>
        {TABS.map(t => (
          <li key={t.tab}>
            <a href={toHash({ tab: t.tab })} aria-current={route.tab === t.tab ? 'page' : undefined}>
              <Icon name={t.icon} />
              <span>{t.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Banners() {
  const store = useStore();
  const { saveError, loadIssue } = useSnapshot();
  return (
    <>
      {saveError && (
        <p className="banner" role="alert">
          <Icon name="warning" />
          {saveError === 'quota'
            ? 'No queda espacio en este navegador: los cambios no se están guardando. Exporta una copia desde Ajustes.'
            : 'Este navegador no deja guardar (¿modo privado?). Los cambios se perderán al cerrar.'}
        </p>
      )}
      {loadIssue === 'corrupt' && (
        <p className="banner" role="alert">
          <Icon name="warning" />
          <span>Los datos guardados estaban dañados y se ha empezado de cero. Se ha guardado una copia por si hay que recuperarlos.</span>
          <button type="button" className="banner-close" onClick={store.dismissLoadIssue} aria-label="Cerrar aviso"><Icon name="x" /></button>
        </p>
      )}
    </>
  );
}

export function AppShell({ route, plate, children }: { route: Route; plate?: Plate | undefined; children: ReactNode }) {
  return (
    <div className="app">
      <div className={`ambient${plate ? ` plate-${plate}` : ''}`} aria-hidden="true" />
      <a className="skip" href="#contenido">Saltar al contenido</a>
      <aside className="side">
        <a className="brand" href={toHash({ tab: 'entreno' })} aria-label={`${BRAND_NAME}, inicio`}>
          <Brand />
        </a>
        <Nav route={route} className="side-nav" />
      </aside>
      <header className="topbar">
        <a className="brand brand-top" href={toHash({ tab: 'entreno' })} aria-label={`${BRAND_NAME}, inicio`}>
          <Brand />
        </a>
        <PersonSwitch />
      </header>
      <main className="main" id="contenido" tabIndex={-1}>
        <Banners />
        {children}
      </main>
      <Nav route={route} className="tabbar" />
      <RestTimer where="app" />
      <Toaster />
    </div>
  );
}
