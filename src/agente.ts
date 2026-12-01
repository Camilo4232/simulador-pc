// Registra las herramientas del simulador para agentes de IA con WebMCP (document.modelContext). Si el navegador no
// lo ofrece (lo normal hoy fuera de Chrome/Edge con la opción experimental activada), no hace nada.
import { HERRAMIENTAS, type Contexto } from './logic/herramientas';

interface HerramientaWebMcp {
  name: string;
  description: string;
  inputSchema: object;
  execute: (entrada: Record<string, unknown> | undefined) => Promise<string>;
}

interface ModelContext {
  registerTool: (h: HerramientaWebMcp, opciones?: { signal?: AbortSignal }) => unknown;
}

function contextoDelNavegador(): ModelContext | null {
  const d = document as unknown as { modelContext?: ModelContext };
  const n = navigator as unknown as { modelContext?: ModelContext };
  const mc = d.modelContext ?? n.modelContext;
  return mc && typeof mc.registerTool === 'function' ? mc : null;
}

/** Registra todas las herramientas; devuelve la función que las quita. */
export function registrarHerramientas(ctx: Contexto): () => void {
  const mc = contextoDelNavegador();
  if (!mc) return () => {};
  const control = new AbortController();
  for (const h of HERRAMIENTAS) {
    try {
      const r = mc.registerTool(
        {
          name: h.name,
          description: h.description,
          inputSchema: h.inputSchema,
          execute: async (entrada) => {
            try {
              return JSON.stringify(h.ejecutar(ctx, entrada ?? {}));
            } catch (err) {
              return JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) });
            }
          },
        },
        { signal: control.signal },
      );
      if (r instanceof Promise) r.catch(() => {});
    } catch {
      // Una herramienta que el navegador rechaza no impide registrar las demás
    }
  }
  return () => control.abort();
}

/** Hay soporte de WebMCP en este navegador. */
export const hayWebMcp = () => contextoDelNavegador() !== null;
