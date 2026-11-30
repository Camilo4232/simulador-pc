interface Props {
  titulo: string;
  items: string[];
  hechos: string[];
  onCambiar: (item: string) => void;
  nota?: string;
}

/** Lista de verificación (pasos 14 y 15). Sin resultados inventados: solo qué se hace. */
export function Checklist({ titulo, items, hechos, onCambiar, nota }: Props) {
  return (
    <div className="checklist">
      <h3>{titulo}</h3>
      <ul>
        {items.map((it) => (
          <li key={it}>
            <label className="interruptor">
              <input type="checkbox" checked={hechos.includes(it)} onChange={() => onCambiar(it)} />
              {it}
            </label>
          </li>
        ))}
      </ul>
      {nota && <p className="nota">{nota}</p>}
    </div>
  );
}
