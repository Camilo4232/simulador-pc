// Íconos de las piezas (SVG en código, sin imágenes ni logos). Usan los degradados globales de Defs.
import type { ReactNode } from 'react';

const RAM = new Set(['ram', 'ram-1', 'ram-2', 'test-ram-ddr4', 'test-ram-ddr4-1', 'test-ram-ddr4-2']);

function tipo(id: string): string {
  if (RAM.has(id)) return 'ram';
  if (id === 'cpu' || id === 'test-cpu-intel') return 'cpu';
  if (id === 'cooler' || id === 'test-cooler-alto') return 'cooler';
  if (id === 'psu' || id === 'test-psu-450') return 'psu';
  if (id === 'cable-monitor') return 'dp';
  if (id === 'cable-torre') return 'enchufe';
  if (id.startsWith('cable-')) return 'cable';
  return id;
}

const DIBUJOS: Record<string, ReactNode> = {
  board: (
    <g>
      <rect x={6} y={6} width={36} height={36} rx={3} fill="url(#g-pcb)" />
      <rect x={13} y={12} width={12} height={12} rx={1} fill="url(#g-metal)" />
      <rect x={29} y={10} width={3} height={16} fill="#0e0f11" />
      <rect x={34} y={10} width={3} height={16} fill="#0e0f11" />
      <rect x={10} y={29} width={28} height={3} fill="#0e0f11" />
      <rect x={10} y={35} width={28} height={2} fill="#0e0f11" />
    </g>
  ),
  cpu: (
    <g>
      <rect x={8} y={8} width={32} height={32} rx={4} fill="url(#g-metal)" stroke="#6f737a" />
      <rect x={13} y={13} width={22} height={22} rx={3} fill="none" stroke="#a7abb0" />
      <path d="M 11 37 l 7 0 l -7 -7 z" fill="url(#g-dorado)" />
    </g>
  ),
  ram: (
    <g>
      <rect x={4} y={16} width={40} height={18} rx={2} fill="url(#g-oscuro)" stroke="#0d0e10" />
      <rect x={6} y={17} width={36} height={2} rx={1} fill="#f2f3f5" opacity={0.85} />
      {Array.from({ length: 9 }, (_, i) => <rect key={i} x={7 + i * 4} y={34} width={2} height={4} fill="url(#g-dorado)" />)}
    </g>
  ),
  ssd: (
    <g>
      <rect x={4} y={18} width={40} height={12} rx={2} fill="#1f2a24" />
      <rect x={10} y={20} width={9} height={8} fill="#111" />
      <rect x={21} y={20} width={7} height={8} fill="#111" />
      <rect x={30} y={19} width={12} height={10} rx={1} fill="#eceff2" />
      <circle cx={42} cy={24} r={1.6} fill="#8a8e94" />
    </g>
  ),
  cooler: (
    <g>
      <rect x={4} y={8} width={9} height={32} rx={2} fill="#17181b" />
      <rect x={35} y={8} width={9} height={32} rx={2} fill="#17181b" />
      <rect x={14} y={6} width={20} height={36} rx={2} fill="url(#p-aletas-h)" stroke="#80848a" />
      <circle cx={19} cy={10} r={2} fill="url(#g-metal)" />
      <circle cx={29} cy={10} r={2} fill="url(#g-metal)" />
    </g>
  ),
  gpu: (
    <g>
      <rect x={3} y={14} width={42} height={22} rx={4} fill="url(#g-oscuro)" stroke="#0c0d0f" />
      <circle cx={15} cy={25} r={8} fill="#111214" stroke="#55595f" />
      <circle cx={33} cy={25} r={8} fill="#111214" stroke="#55595f" />
      <rect x={10} y={36} width={26} height={3} fill="url(#g-dorado)" />
    </g>
  ),
  psu: (
    <g>
      <rect x={5} y={10} width={38} height={28} rx={3} fill="url(#g-oscuro)" stroke="#0c0d0f" />
      <circle cx={24} cy={24} r={10} fill="url(#p-rejilla)" stroke="#3b3e43" />
    </g>
  ),
  case: (
    <g>
      <rect x={11} y={4} width={26} height={40} rx={3} fill="#17191c" stroke="#55595f" />
      <rect x={14} y={8} width={14} height={32} rx={1} fill="#2b2e33" />
      <circle cx={32} cy={14} r={3} fill="#3b3e43" />
      <circle cx={32} cy={24} r={3} fill="#3b3e43" />
      <circle cx={32} cy={34} r={3} fill="#3b3e43" />
    </g>
  ),
  monitor: (
    <g>
      <rect x={4} y={6} width={40} height={26} rx={2} fill="#111214" />
      <rect x={6} y={8} width={36} height={22} fill="url(#g-pantalla)" />
      <rect x={21} y={32} width={6} height={7} fill="url(#g-metal)" />
      <rect x={14} y={39} width={20} height={3} rx={1} fill="url(#g-metal)" />
    </g>
  ),
  tablet: (
    <g>
      <rect x={4} y={10} width={36} height={26} rx={4} fill="#1b1d20" />
      <rect x={8} y={14} width={28} height={18} rx={1} fill="#2b2e33" />
      <line x1={43} y1={8} x2={44} y2={40} stroke="#2b2e33" strokeWidth={3} strokeLinecap="round" />
    </g>
  ),
  combo: (
    <g>
      <rect x={3} y={18} width={32} height={16} rx={2} fill="#1f2125" />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={5 + (i % 6) * 5} y={21 + Math.floor(i / 6) * 6} width={4} height={4} rx={0.5} fill="#3a3d42" />)}
      <ellipse cx={41} cy={27} rx={4} ry={6} fill="#1f2125" />
    </g>
  ),
  ups: (
    <g>
      <rect x={10} y={6} width={28} height={36} rx={3} fill="url(#g-oscuro)" />
      <rect x={15} y={11} width={18} height={8} rx={1} fill="#2a3b2f" />
      <circle cx={24} cy={30} r={4} fill="#1b1d20" stroke="#8a8e94" />
    </g>
  ),
  backup: (
    <g>
      <rect x={10} y={6} width={28} height={36} rx={5} fill="#2b2e33" />
      <rect x={14} y={10} width={20} height={28} rx={3} fill="#3b3e43" />
      <rect x={20} y={38} width={8} height={3} fill="#8a8e94" />
    </g>
  ),
  windows: (
    <g>
      <rect x={8} y={8} width={32} height={32} rx={4} fill="#2b2e33" />
      <rect x={13} y={13} width={10} height={10} fill="#d6d9dd" />
      <rect x={25} y={13} width={10} height={10} fill="#d6d9dd" />
      <rect x={13} y={25} width={10} height={10} fill="#d6d9dd" />
      <rect x={25} y={25} width={10} height={10} fill="#d6d9dd" />
    </g>
  ),
  cable: (
    <g>
      <path d="M 4 40 C 14 40, 14 20, 26 20" stroke="#16171a" strokeWidth={4} fill="none" strokeLinecap="round" />
      <rect x={26} y={12} width={16} height={16} rx={2} fill="#141517" stroke="#55595f" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={29 + (i % 2) * 6} y={15 + Math.floor(i / 2) * 6} width={4} height={4} fill="url(#g-dorado)" />)}
    </g>
  ),
  dp: (
    <g>
      <path d="M 4 40 C 14 40, 14 24, 24 24" stroke="#16171a" strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M 24 16 H 42 V 30 H 28 L 24 26 Z" fill="url(#g-metal)" stroke="#6f737a" />
    </g>
  ),
  enchufe: (
    <g>
      <path d="M 4 40 C 14 40, 14 24, 24 24" stroke="#16171a" strokeWidth={4} fill="none" strokeLinecap="round" />
      <rect x={24} y={14} width={18} height={20} rx={3} fill="#1b1d20" />
      <rect x={28} y={19} width={3} height={8} fill="#c9ccd0" />
      <rect x={35} y={19} width={3} height={8} fill="#c9ccd0" />
    </g>
  ),
};

export function IconoPieza({ id, tam = 40 }: { id: string; tam?: number }) {
  const d = DIBUJOS[tipo(id)];
  if (!d) return null;
  return (
    <svg viewBox="0 0 48 48" width={tam} height={tam} className="icono-pieza" aria-hidden="true">
      {d}
    </svg>
  );
}
