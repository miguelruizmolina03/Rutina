import type { Exercise } from '../../domain/types';

interface Props {
  ex: Exercise;
  value: string;
  onChange(id: string): void;
}

/* Grupo de radios nativo con aspecto de píldoras: flechas del teclado y lectores de pantalla funcionan solos. */
export function VariantPicker({ ex, value, onChange }: Props) {
  if (ex.variants.length < 2) return null;
  return (
    <fieldset className="variants">
      <legend className="field-label">Variante</legend>
      <div className="variant-list">
        {ex.variants.map(v => (
          <label key={v.id} className="variant">
            <input type="radio" name={`variant-${ex.id}`} value={v.id} checked={v.id === value} onChange={() => onChange(v.id)} />
            <span>{v.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
