// Datos del consumo eléctrico (SIMULADOR_SPEC.md, sección 7).

/** Placa, memoria, SSD, 5 ventiladores y USB (reserva). */
export const RESERVA_W = 60;

/** Interruptor "Simular mejora a RTX 5060 Ti (180 W)": fuente recomendada 600 W. */
export const MEJORA_GPU = { nombre: 'RTX 5060 Ti', consumoW: 180, fuenteRecomendadaW: 600 };

export const NOTA_EFICIENCIA = 'Las fuentes 80 PLUS alcanzan su mejor eficiencia cerca del 50 % de carga.';
