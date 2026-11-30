import { useCallback, useEffect, useState } from 'react';
import { Inicio } from './views/Inicio';
import { Componentes } from './views/Componentes';
import { Compatibilidad } from './views/Compatibilidad';
import { Consumo } from './views/Consumo';
import { Presupuesto } from './views/Presupuesto';
import type { Montaje } from './logic/compatibilidad';
import type { IdComponente } from './data/componentes';

export type Modo = 'guiado' | 'libre';
export type Vista = 'inicio' | 'armado' | 'componentes' | 'compatibilidad' | 'consumo' | 'presupuesto' | 'encendido';

export const VISTAS: { id: Vista; texto: string }[] = [
  { id: 'inicio', texto: 'Inicio' },
  { id: 'armado', texto: 'Armado' },
  { id: 'componentes', texto: 'Componentes' },
  { id: 'compatibilidad', texto: 'Compatibilidad' },
  { id: 'consumo', texto: 'Consumo' },
  { id: 'presupuesto', texto: 'Presupuesto' },
  { id: 'encendido', texto: 'Encendido' },
];

function leerPresentacion(): boolean {
  try {
    return localStorage.getItem('simulador-presentacion') === '1';
  } catch {
    return false;
  }
}

/** Pestaña y modo iniciales desde la dirección: index.html#presupuesto o #compatibilidad-libre. */
function leerDireccion(): { vista: Vista; modo: Modo } {
  const h = window.location.hash.replace('#', '');
  const [v, m] = h.split('-');
  const vista = VISTAS.find((x) => x.id === v)?.id ?? 'inicio';
  return { vista, modo: m === 'libre' ? 'libre' : 'guiado' };
}

export default function App() {
  const [vista, setVista] = useState<Vista>(() => leerDireccion().vista);
  const [modo, setModo] = useState<Modo>(() => leerDireccion().modo);
  const [presentacion, setPresentacion] = useState(leerPresentacion);
  const [mejoraGpu, setMejoraGpu] = useState(false);
  const [fuenteConsumo, setFuenteConsumo] = useState<IdComponente>('psu');
  const [montaje] = useState<Montaje>({});

  const cambiarPresentacion = useCallback(() => {
    setPresentacion((p) => {
      try {
        localStorage.setItem('simulador-presentacion', p ? '0' : '1');
      } catch {
        // sin almacenamiento: el modo no se recuerda, no pasa nada
      }
      return !p;
    });
  }, []);

  // Teclado global: P = modo presentación; ← → cambian de pestaña (en Armado mueven los pasos, fase 3).
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      const destino = e.target as HTMLElement | null;
      if (destino && ['INPUT', 'SELECT', 'TEXTAREA'].includes(destino.tagName)) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === 'p' || e.key === 'P') {
        cambiarPresentacion();
        e.preventDefault();
      } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && vista !== 'armado') {
        const i = VISTAS.findIndex((v) => v.id === vista);
        const j = Math.max(0, Math.min(VISTAS.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)));
        const v = VISTAS[j];
        if (v) setVista(v.id);
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [vista, cambiarPresentacion]);

  const empezar = (m: Modo) => {
    setModo(m);
    setVista('armado');
  };

  return (
    <div className={`app${presentacion ? ' presentacion' : ''}`}>
      <header className="barra-superior">
        <nav className="pestanas" aria-label="Secciones">
          {VISTAS.map((v) => (
            <button
              key={v.id}
              className={`pestana${vista === v.id ? ' activa' : ''}`}
              aria-current={vista === v.id ? 'page' : undefined}
              onClick={() => setVista(v.id)}
            >
              {v.texto}
            </button>
          ))}
        </nav>
        <div className="barra-derecha">
          <span className="modo-actual">{modo === 'guiado' ? 'Modo guiado' : 'Modo libre'}</span>
          <button className="boton boton-chico" onClick={cambiarPresentacion} aria-pressed={presentacion}>
            {presentacion ? 'Salir de presentación (P)' : 'Modo presentación (P)'}
          </button>
        </div>
      </header>
      <main className="contenido">
        {vista === 'inicio' && <Inicio empezar={empezar} />}
        {vista === 'armado' && <p className="nota">El simulador de armado llega en la fase 3.</p>}
        {vista === 'componentes' && <Componentes mostrarPruebas={modo === 'libre'} />}
        {vista === 'compatibilidad' && <Compatibilidad montaje={montaje} libre={modo === 'libre'} />}
        {vista === 'consumo' && (
          <Consumo
            mejoraGpu={mejoraGpu}
            setMejoraGpu={setMejoraGpu}
            fuente={fuenteConsumo}
            libre={modo === 'libre'}
            setFuente={setFuenteConsumo}
          />
        )}
        {vista === 'presupuesto' && <Presupuesto />}
        {vista === 'encendido' && <p className="nota">El encendido llega en la fase 4.</p>}
      </main>
    </div>
  );
}
