import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import type { ControlEscena3D } from './components/escena3d/Escena3D';
import { registrarHerramientas } from './agente';
import { Inicio } from './views/Inicio';
import { Armado } from './views/Armado';
import { PcArmado } from './views/PcArmado';
import { Componentes } from './views/Componentes';
import { Compatibilidad } from './views/Compatibilidad';
import { Consumo } from './views/Consumo';
import { Presupuesto } from './views/Presupuesto';
import { Encendido } from './views/Encendido';
import { Defs } from './components/escenas/Defs';
import type { IdComponente } from './data/componentes';
import { estadoInicial, montajeDe, reducir, siguienteAccionAutomatica, type ArmadoEstado, type Modo } from './logic/armado';

export type { Modo };
export type Vista = 'inicio' | 'armado' | 'ensamblado' | 'componentes' | 'compatibilidad' | 'consumo' | 'presupuesto' | 'encendido';

export const VISTAS: { id: Vista; texto: string }[] = [
  { id: 'inicio', texto: 'Inicio' },
  { id: 'armado', texto: 'Armado' },
  { id: 'ensamblado', texto: 'PC armado' },
  { id: 'componentes', texto: 'Componentes' },
  { id: 'compatibilidad', texto: 'Compatibilidad' },
  { id: 'consumo', texto: 'Consumo' },
  { id: 'presupuesto', texto: 'Presupuesto' },
  { id: 'encendido', texto: 'Encendido' },
];

function leerVista3d(): boolean {
  if (window.location.hash.includes('-2d')) return false;
  try {
    return localStorage.getItem('simulador-vista3d') !== '0';
  } catch {
    return true;
  }
}

function leerPresentacion(): boolean {
  if (window.location.hash.endsWith('-p')) return true;
  try {
    return localStorage.getItem('simulador-presentacion') === '1';
  } catch {
    return false;
  }
}

/**
 * Pestaña, modo y paso iniciales desde la dirección (útil para preparar la sustentación):
 * index.html#presupuesto, #compatibilidad-libre, #armado-guiado-8 (armado ya hecho hasta el paso 8).
 */
function leerDireccion(): { vista: Vista; modo: Modo; paso: number } {
  const h = window.location.hash.replace('#', '');
  const [v, m, p] = h.split('-');
  const vista = VISTAS.find((x) => x.id === v)?.id ?? 'inicio';
  return { vista, modo: m === 'libre' ? 'libre' : 'guiado', paso: Number(p) || 1 };
}

function inicial(): ArmadoEstado {
  const d = leerDireccion();
  let e = estadoInicial(d.modo);
  for (let i = 0; i < 500 && e.paso < d.paso; i++) {
    const a = siguienteAccionAutomatica(e);
    if (!a) break;
    e = reducir(e, a);
  }
  return { ...e, mensaje: null };
}

export default function App() {
  const [vista, setVista] = useState<Vista>(() => leerDireccion().vista);
  const [armado, dispatch] = useReducer(reducir, undefined, inicial);
  const [presentacion, setPresentacion] = useState(leerPresentacion);
  const [mejoraGpu, setMejoraGpu] = useState(false);
  const [fuenteConsumo, setFuenteConsumo] = useState<IdComponente>('psu');
  const [automatico, setAutomatico] = useState(false);
  const [vista3d, setVista3dEstado] = useState(leerVista3d);
  const control3d = useRef<ControlEscena3D | null>(null);
  const modo = armado.modo;
  const montaje = montajeDe(armado);

  const setVista3d = useCallback((v: boolean) => {
    setVista3dEstado(v);
    try {
      localStorage.setItem('simulador-vista3d', v ? '1' : '0');
    } catch {
      // sin almacenamiento: no se recuerda
    }
  }, []);

  // Herramientas para agentes (WebMCP): leen y cambian el mismo estado que la persona.
  const estadoRef = useRef(armado);
  useLayoutEffect(() => {
    estadoRef.current = armado;
  }, [armado]);
  useEffect(
    () =>
      registrarHerramientas({
        estado: () => estadoRef.current,
        despachar: (a) => {
          const nuevo = reducir(estadoRef.current, a);
          estadoRef.current = nuevo;
          dispatch(a);
          return nuevo;
        },
        irAPestana: (p) => setVista(p),
        enfocar: (z) => control3d.current?.enfocar(z) ?? false,
      }),
    [],
  );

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

  // Teclado global: P = modo presentación; Esc cancela la selección; ← → mueven los pasos en Armado y las
  // pestañas en el resto (sirve con un presentador inalámbrico).
  useEffect(() => {
    const alPulsar = (ev: KeyboardEvent) => {
      const destino = ev.target as HTMLElement | null;
      if (destino && ['INPUT', 'SELECT', 'TEXTAREA'].includes(destino.tagName)) return;
      if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
      if (ev.key === 'Escape') {
        dispatch({ tipo: 'cancelar' });
        return;
      }
      if (ev.key === 'p' || ev.key === 'P') {
        cambiarPresentacion();
        ev.preventDefault();
        return;
      }
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      // En "PC armado" las flechas recorren las piezas (lo maneja la vista)
      if (vista === 'ensamblado') return;
      const adelante = ev.key === 'ArrowRight';
      if (vista === 'armado' && modo === 'guiado') {
        dispatch({ tipo: adelante ? 'siguiente' : 'anterior' });
      } else {
        const i = VISTAS.findIndex((v) => v.id === vista);
        const v = VISTAS[Math.max(0, Math.min(VISTAS.length - 1, i + (adelante ? 1 : -1)))];
        if (v) setVista(v.id);
      }
      ev.preventDefault();
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [vista, modo, cambiarPresentacion]);

  const empezar = (m: Modo) => {
    setAutomatico(false);
    dispatch({ tipo: 'reiniciar', modo: m });
    setVista('armado');
  };

  return (
    <div className={`app${presentacion ? ' presentacion' : ''}`}>
      {/* Degradados y texturas que usan los íconos y las escenas */}
      <svg className="defs-globales" aria-hidden="true"><Defs /></svg>
      <header className="barra-superior">
        <div className="marca">
          <svg viewBox="0 0 48 48" width={30} height={30} aria-hidden="true">
            <rect x={11} y={4} width={26} height={40} rx={4} fill="#2b2e33" stroke="#8a9097" />
            <circle cx={30} cy={13} r={3.5} fill="#c9ccd0" />
            <circle cx={30} cy={24} r={3.5} fill="#c9ccd0" />
            <rect x={15} y={36} width={10} height={3} rx={1} fill="#4cc26a" />
          </svg>
          <span>
            Simulador de armado
            <small>Estación para diseño gráfico</small>
          </span>
        </div>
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
        {vista === 'armado' && (
          <Armado e={armado} dispatch={dispatch} automatico={automatico} setAutomatico={setAutomatico}
            vista3d={vista3d} setVista3d={setVista3d} control3d={control3d} />
        )}
        {vista === 'ensamblado' && <PcArmado />}
        {vista === 'componentes' && <Componentes mostrarPruebas={modo === 'libre'} />}
        {vista === 'compatibilidad' && <Compatibilidad montaje={montaje} libre={modo === 'libre'} />}
        {vista === 'consumo' && (
          <Consumo
            mejoraGpu={mejoraGpu}
            setMejoraGpu={setMejoraGpu}
            fuente={montaje.psu === 'test-psu-450' ? 'test-psu-450' : fuenteConsumo}
            libre={modo === 'libre'}
            setFuente={setFuenteConsumo}
          />
        )}
        {vista === 'presupuesto' && <Presupuesto />}
        {vista === 'encendido' && <Encendido e={armado} dispatch={dispatch} irAlArmado={() => setVista('armado')} />}
      </main>
    </div>
  );
}
