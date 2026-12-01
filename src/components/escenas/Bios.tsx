import { useEffect, useState, type ReactNode } from 'react';
import { componente } from '../../data/componentes';
import { montajeDe, type Accion, type ArmadoEstado } from '../../logic/armado';
import { evaluar } from '../../logic/compatibilidad';

const NOMBRE_M2: Record<string, string> = { M2_1: 'M.2_1', M2_2: 'M.2_2', M2_3: 'M.2_3' };

/** Texto del panel lateral: la parte de la justificación de la RAM sobre la velocidad (sección 4.3). */
function textoVelocidad(): string {
  const j = componente('ram').justificacion ?? '';
  const ini = j.indexOf('Velocidad:');
  const fin = j.indexOf('Ancho de banda');
  return ini >= 0 && fin > ini ? j.slice(ini, fin).trim() : j;
}

interface Props {
  e: ArmadoEstado;
  dispatch: (a: Accion) => void;
  /** En "Completar automáticamente" no se espera la animación del POST. */
  rapido: boolean;
  /** Vista 3D: solo el contenido de la pantalla (el monitor es el 3D; el texto lateral va aparte). */
  soloPantalla?: boolean;
}

/** Texto al lado de la BIOS: por qué DDR5-6000 (sección 4.3). */
export function BiosLateral() {
  return (
    <aside className="bios-lateral">
      <h4>¿Por qué DDR5-6000 y no más?</h4>
      <p>{textoVelocidad()}</p>
    </aside>
  );
}

/** Marco de monitor alrededor de la pantalla (en 3D el monitor ya está dibujado: sin marco). */
function MarcoMonitor({ sinMarco, children }: { sinMarco: boolean; children: ReactNode }) {
  return sinMarco ? <>{children}</> : <div className="monitor-marco">{children}</div>;
}

/** Primer encendido (sección 9): POST, entrenamiento de memoria, BIOS con EXPO y "Sistema listo". */
export function Bios({ e, dispatch, rapido, soloPantalla = false }: Props) {
  const montaje = montajeDe(e);
  const ranuraSsd = montaje.ssd ? NOMBRE_M2[montaje.ssd.ranura] : '—';
  const lineasPost = [
    'Procesador: AMD Ryzen 5 9600X 6-Core detectado',
    'Memoria: 32 GB (2 × 16 GB) DDR5 detectada',
    `Almacenamiento: Kingston NV3 1 TB (${ranuraSsd}) detectado`,
    'Gráficos: NVIDIA GeForce RTX 5060 (PCIe 5.0 ×8) detectada',
  ];
  const avisoMonitor = evaluar(montaje).find((r) => r.id === 10 && r.estado === 'advertencia');
  const esperandoAviso = !!avisoMonitor && !e.flags['aviso-visto'];
  const [visibles, setVisibles] = useState(0);
  const [entrenando, setEntrenando] = useState(false);

  useEffect(() => {
    if (!e.flags.encendido || e.flags.post || esperandoAviso || rapido) return;
    if (visibles < lineasPost.length) {
      const t = setTimeout(() => setVisibles((v) => v + 1), 700);
      return () => clearTimeout(t);
    }
    if (!entrenando) {
      setEntrenando(true);
      return;
    }
    // Entrenamiento de memoria: unos 4 segundos en el simulador.
    const t = setTimeout(() => dispatch({ tipo: 'hacer', id: 'post' }), 4000);
    return () => clearTimeout(t);
  }, [e.flags.encendido, e.flags.post, esperandoAviso, rapido, visibles, entrenando, lineasPost.length, dispatch]);

  if (!e.flags.encendido) {
    return (
      <MarcoMonitor sinMarco={soloPantalla}>
      <div className="pantalla pantalla-apagada">
        <p>El equipo está apagado.</p>
        <p>El encendido se habilita cuando el armado está completo y las reglas 1 a 10 cumplen.</p>
      </div>
      </MarcoMonitor>
    );
  }

  if (esperandoAviso && avisoMonitor) {
    return (
      <MarcoMonitor sinMarco={soloPantalla}>
      <div className="pantalla">
        <p className="pantalla-aviso">Advertencia (regla 10): {avisoMonitor.explicacion}</p>
        <button className="boton boton-pantalla" data-accion="aviso-visto" onClick={() => dispatch({ tipo: 'hacer', id: 'aviso-visto' })}>
          Continuar de todos modos
        </button>
      </div>
      </MarcoMonitor>
    );
  }

  if (!e.flags.post) {
    return (
      <MarcoMonitor sinMarco={soloPantalla}>
      <div className="pantalla" aria-live="polite">
        <p className="pantalla-titulo">POST</p>
        {lineasPost.slice(0, rapido ? lineasPost.length : visibles).map((l) => (
          <p key={l}>{l}</p>
        ))}
        {(entrenando || rapido) && (
          <p className="pantalla-parpadeo">
            Entrenando memoria DDR5… (en un equipo real puede tardar unos minutos; no apagar)
          </p>
        )}
      </div>
      </MarcoMonitor>
    );
  }

  if (e.flags.guardar) {
    return (
      <MarcoMonitor sinMarco={soloPantalla}>
      <div className="pantalla">
        <p className="pantalla-titulo pantalla-ok">✓ Sistema listo</p>
        <ul className="pantalla-lista">
          <li>{componente('cpu').referencia}</li>
          <li>{componente('board').referencia}</li>
          <li>{componente('ram').referencia} · {e.flags.expo ? 'DDR5-6000 (EXPO)' : 'perfil JEDEC por defecto'}</li>
          <li>{componente('ssd').referencia} ({ranuraSsd})</li>
          <li>{componente('gpu').referencia}</li>
          <li>{componente('psu').referencia} · {componente('case').referencia} · {componente('cooler').referencia}</li>
          <li>{componente('monitor').referencia}</li>
        </ul>
      </div>
      </MarcoMonitor>
    );
  }

  const principal = (
      <div className="pantalla bios-principal">
        <p className="pantalla-titulo">CONFIGURACIÓN DEL SISTEMA (BIOS)</p>
        <dl className="bios-datos">
          <dt>Procesador</dt>
          <dd>AMD Ryzen 5 9600X 6-Core</dd>
          <dt>Memoria</dt>
          <dd>32 GB (2 × 16 GB) DDR5</dd>
          <dt>Velocidad</dt>
          <dd>{e.flags.expo ? 'DDR5-6000 (EXPO)' : 'Perfil JEDEC por defecto'}</dd>
          <dt>UCLK:MCLK</dt>
          <dd>{e.flags.expo ? '1:1' : '—'}</dd>
          <dt>Almacenamiento</dt>
          <dd>Kingston NV3 1 TB ({ranuraSsd})</dd>
          <dt>Gráficos</dt>
          <dd>NVIDIA GeForce RTX 5060 (PCIe 5.0 ×8)</dd>
          <dt>Ventilador CPU_FAN</dt>
          <dd>{e.cables['cable-cooler-fan'] === 'CPU_FAN' ? 'Detectado' : 'No detectado'}</dd>
          <dt>EXPO</dt>
          <dd>
            <button className="boton boton-pantalla" aria-pressed={!!e.flags.expo} data-accion="expo" onClick={() => dispatch({ tipo: 'hacer', id: 'expo' })}
              disabled={!!e.flags.expo}>
              {e.flags.expo ? 'Activado' : 'Desactivado — activar'}
            </button>
          </dd>
        </dl>
        <button className="boton boton-pantalla" data-accion="guardar" onClick={() => dispatch({ tipo: 'hacer', id: 'guardar' })}>
          Guardar y salir
        </button>
      </div>
  );
  if (soloPantalla) return principal;
  return (
    <div className="bios">
      <MarcoMonitor sinMarco={false}>{principal}</MarcoMonitor>
      <BiosLateral />
    </div>
  );
}
